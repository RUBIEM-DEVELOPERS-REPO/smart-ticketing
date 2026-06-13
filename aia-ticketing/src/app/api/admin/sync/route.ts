import { NextRequest, NextResponse } from 'next/server';
import { Client } from 'pg';
import {
  getSyncSettings,
  saveSyncSettings,
  getAttendeesList,
  getActiveEvent,
  registerAttendee,
  addAttendeeEvents,
  getAttendee,
  getEvent,
  getEvents,
} from '@/lib/db';
import { sendTicketEmail } from '@/lib/email';
import { ApiResponse } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const settings = await getSyncSettings();
    // Mask password
    const maskedSettings = {
      ...settings,
      password: settings.password ? '********' : ''
    };
    return NextResponse.json({
      success: true,
      settings: maskedSettings
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message || 'Failed to fetch sync settings.'
    }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, settings = {} } = body;

    const parseCsvArray = (value: string | undefined): string[] => {
      if (!value) return [];
      const trimmed = value.trim();
      if (!trimmed) return [];
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.map((item) => String(item).trim()).filter(Boolean);
      } catch {
        // ignore invalid JSON and fallback to comma-separated parsing
      }
      return trimmed.split(',').map((item) => item.trim()).filter(Boolean);
    };

    const normalizePaymentStatus = (value: string | undefined) => {
      const normalized = value?.toString().trim().toLowerCase() || '';
      if (normalized.includes('pending')) return 'pending';
      if (normalized.includes('compl') || normalized.includes('free')) return 'complimentary';
      return 'paid';
    };

    const resolveEventToken = async (token: string | undefined, fallbackEvent?: any) => {
      if (!token) return fallbackEvent ?? null;
      const trimmed = token.toString().trim();
      if (!trimmed) return fallbackEvent ?? null;
      let ev = await getEvent(trimmed).catch(() => null);
      if (ev) return ev;
      const allEvents = await getEvents();
      return allEvents.find((item) =>
        item.id === trimmed ||
        item.name.toLowerCase().includes(trimmed.toLowerCase()) ||
        item.theme?.toLowerCase().includes(trimmed.toLowerCase())
      ) ?? fallbackEvent ?? null;
    };

    if (!action) {
      return NextResponse.json({ success: false, error: 'Action parameter missing.' }, { status: 400 });
    }

    if (action === 'save') {
      const saved = await getSyncSettings();
      // If password is '********', retain the old password
      const passwordToSave = settings.password === '********' ? saved.password : settings.password;
      const settingsToSave = {
        ...settings,
        password: passwordToSave
      };
      await saveSyncSettings(settingsToSave);
      return NextResponse.json({ success: true, message: 'Settings saved successfully.' });
    }

    if (action === 'excel_sync') {
      const { rows } = body;
      if (!rows || !Array.isArray(rows)) {
        return NextResponse.json({ success: false, error: 'Excel rows are required.' }, { status: 400 });
      }

      const logs: string[] = [];
      let importedCount = 0;
      let skippedCount = 0;
      let errorCount = 0;

      logs.push(`[INFO] Starting Excel Import with ${rows.length} rows.`);

      const savedSettings = await getSyncSettings();
      const mappings = (settings && settings.mappings) || savedSettings.mappings;
      const defaultCategory = (settings && settings.default_category) || savedSettings.default_category || 'standard';
      const defaultGender = (settings && settings.default_gender) || savedSettings.default_gender || 'other';
      const sendEmail = (settings && settings.send_email !== undefined) ? settings.send_email : savedSettings.send_email;

      // Fetch active event
      const activeEvent = await getActiveEvent();
      if (!activeEvent) {
        throw new Error('No active event found. Please create or activate an event in the Events Manager before syncing.');
      }
      logs.push(`[INFO] Syncing with active event: "${activeEvent.name}"`);

      // Fetch existing attendees list for email lookup
      const existingAttendees = await getAttendeesList({});
      const existingEmails = new Set(existingAttendees.map(a => a.email.toLowerCase()));

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        
        const fullNameCol = mappings.full_name;
        const emailCol = mappings.email;
        const phoneCol = mappings.phone;

        const fullName = row[fullNameCol]?.toString().trim();
        const email = row[emailCol]?.toString().trim().toLowerCase();
        const phone = row[phoneCol]?.toString().trim();

        if (!fullName || !email) {
          logs.push(`[WARNING] Row ${i + 1} skipped: missing required fields. Name: "${fullName || 'N/A'}", Email: "${email || 'N/A'}"`);
          skippedCount++;
          continue;
        }

        // Check for duplicate
        if (existingEmails.has(email)) {
          logs.push(`[DUPLICATE] Skipped: ${fullName} (${email}) already registered.`);
          skippedCount++;
          continue;
        }

        try {
          // Map optional fields
          const organization = row[mappings.organization]?.toString().trim() || '';
          const position = row[mappings.position]?.toString().trim() || '';
          const ticketCategory = (row[mappings.ticket_category]?.toString().trim().toLowerCase() || defaultCategory) as any;
          const amount = parseFloat(row[mappings.amount]?.toString()) || (ticketCategory === 'vip' ? 250 : ticketCategory === 'student' ? 25 : 100);
          const paymentMethod = row[mappings.payment_method]?.toString().trim() || 'excel_import';
          const transactionReference = row[mappings.transaction_reference]?.toString().trim() || `XLS-${Date.now()}-${i}`;
          const country = row[mappings.country]?.toString().trim() || 'Zimbabwe';
          const city = row[mappings.city]?.toString().trim() || 'Harare';

          // Parse optional attached events column (comma-separated IDs or name fragments)
          const eventsColName = mappings.events || mappings.event_ids || mappings.attached_events;
          const rawEventsVal = eventsColName ? row[eventsColName]?.toString().trim() : '';
          const payloadEvents: Array<{ event_id: string; ticket_category: any }> = [];
          if (rawEventsVal) {
            const tokens = rawEventsVal.split(',').map((t: string) => t.trim()).filter(Boolean);
            for (const tok of tokens) {
              let ev = await getEvent(tok).catch(() => null);
              if (!ev) {
                const all = await getEvents();
                ev = all.find(e => e.name.toLowerCase().includes(tok.toLowerCase()));
              }
              if (ev) payloadEvents.push({ event_id: ev.id, ticket_category: ticketCategory });
            }
          }

          const primaryEventToken = row[mappings.event_id]?.toString().trim();
          const resolvedPrimaryEvent = await resolveEventToken(primaryEventToken, activeEvent);
          const payload = {
            event_id: resolvedPrimaryEvent?.id ?? activeEvent.id,
            full_name: fullName,
            gender: defaultGender,
            date_of_birth: row[mappings.date_of_birth]?.toString().trim() || undefined,
            national_id: row[mappings.national_id]?.toString().trim() || undefined,
            phone: phone || '+263 77 000 0000',
            email,
            country,
            city,
            address: row[mappings.address]?.toString().trim() || undefined,
            organization,
            position,
            ticket_category: ticketCategory,
            ticket_tier_id: row[mappings.ticket_tier_id]?.toString().trim() || undefined,
            attendance_days: parseCsvArray(row[mappings.attendance_days]?.toString()).length > 0 ? parseCsvArray(row[mappings.attendance_days]?.toString()) : ['Day 1', 'Day 2', 'Day 3'],
            preferred_sessions: parseCsvArray(row[mappings.preferred_sessions]?.toString()),
            dietary_preference: row[mappings.dietary_preference]?.toString().trim() || undefined,
            special_requirements: row[mappings.special_requirements]?.toString().trim() || undefined,
            amount,
            currency: row[mappings.currency]?.toString().trim() || 'USD',
            payment_method: paymentMethod,
            transaction_reference: transactionReference,
            payment_status: normalizePaymentStatus(row[mappings.payment_status]?.toString().trim()) as any,
            events: payloadEvents.length > 0 ? payloadEvents : undefined,
          };

          const attendee = await registerAttendee(payload);
          existingEmails.add(email);
          importedCount++;
          logs.push(`[IMPORT] Registered ${fullName} (${email}) - Ticket: ${attendee.ticket_number}, Pass: ${attendee.registration_id}`);

          if (sendEmail) {
            try {
              const fresh = await getAttendee(attendee.id) || attendee;
              await sendTicketEmail(fresh, resolvedPrimaryEvent || undefined as any);
              logs.push(`[EMAIL] Dispatched ticket pass to ${email}`);
            } catch (emailErr: any) {
              logs.push(`[EMAIL-ERR] Failed to send email to ${email}: ${emailErr.message}`);
            }
          }
        } catch (rowErr: any) {
          logs.push(`[ERROR] Failed to import row ${i + 1} (${fullName}): ${rowErr.message}`);
          errorCount++;
        }
      }

      logs.push(`[SUCCESS] Excel import completed. Imported: ${importedCount}, Skipped/Duplicate: ${skippedCount}, Failed: ${errorCount}`);
      return NextResponse.json({
        success: true,
        logs,
        summary: {
          total: rows.length,
          imported: importedCount,
          skipped: skippedCount,
          failed: errorCount
        }
      });
    }

    if (action === 'disconnect') {
      // Clear all PostgreSQL settings
      const defaultSettings = {
        host: '',
        port: 5432,
        database: '',
        user: '',
        password: '',
        database_url: '',
        ssl: false,
        query: "SELECT * FROM registrations WHERE payment_status = 'paid'",
        mappings: {
          full_name: 'full_name',
          email: 'email',
          phone: 'phone',
          date_of_birth: 'date_of_birth',
          national_id: 'national_id',
          organization: 'organization',
          position: 'position',
          event_id: 'event_id',
          ticket_category: 'ticket_category',
          ticket_tier_id: 'ticket_tier_id',
          attendance_days: 'attendance_days',
          preferred_sessions: 'preferred_sessions',
          dietary_preference: 'dietary_preference',
          special_requirements: 'special_requirements',
          amount: 'amount',
          currency: 'currency',
          payment_method: 'payment_method',
          payment_status: 'payment_status',
          transaction_reference: 'transaction_reference',
          address: 'address',
          country: 'country',
          city: 'city',
          events: 'events'
        },
        default_category: 'standard',
        default_gender: 'other',
        send_email: true
      };
      await saveSyncSettings(defaultSettings);
      return NextResponse.json({
        success: true,
        message: 'PostgreSQL connection and all settings cleared successfully.'
      });
    }

    // Load actual settings password if masked in the request
    const savedSettings = await getSyncSettings();
    const activeDatabaseUrl = settings.database_url || savedSettings.database_url || process.env.DATABASE_URL;
    const activeHost = settings.host || savedSettings.host;
    const activePort = settings.port || savedSettings.port;
    const activeDatabase = settings.database || savedSettings.database;
    const activeUser = settings.user || savedSettings.user;
    const activePassword = settings.password === '********' ? savedSettings.password : settings.password;
    const activeQuery = settings.query || savedSettings.query;
    const activeSsl = settings.ssl !== undefined ? settings.ssl : savedSettings.ssl;

    if (!activeDatabaseUrl && (!activeHost || !activeDatabase || !activeUser)) {
      return NextResponse.json({ success: false, error: 'Database host, database name, and user are required unless a DATABASE_URL is provided.' }, { status: 400 });
    }

    const pgConfig: any = activeDatabaseUrl
      ? { connectionString: activeDatabaseUrl }
      : {
          host: activeHost,
          port: parseInt(activePort) || 5432,
          database: activeDatabase,
          user: activeUser,
          password: activePassword,
        };

    if (activeSsl) {
      pgConfig.ssl = { rejectUnauthorized: false };
    }

    if (action === 'test') {
      const client = new Client(pgConfig);
      try {
        await client.connect();
        // Execute query with LIMIT 1 to test SQL and fetch columns
        const testRes = await client.query(`${activeQuery} LIMIT 1`);
        const columns = testRes.fields.map(f => f.name);
        await client.end();
        return NextResponse.json({
          success: true,
          message: 'Connection and query test successful.',
          columns
        });
      } catch (err: any) {
        try { await client.end(); } catch {}
        return NextResponse.json({
          success: false,
          error: err.message || 'Database connection failed.'
        });
      }
    }

    if (action === 'sync') {
      const client = new Client(pgConfig);
      const logs: string[] = [];
      let importedCount = 0;
      let skippedCount = 0;
      let errorCount = 0;

      const connectionInfo = activeDatabaseUrl ? 'connection string / DATABASE_URL' : `postgresql://${activeUser}@${activeHost}:${activePort}/${activeDatabase}`;
      logs.push(`[INFO] Connecting to external database via ${connectionInfo}`);
      
      try {
        await client.connect();
        logs.push(`[INFO] Connected successfully.`);
        logs.push(`[INFO] Executing synchronization query: ${activeQuery}`);
        
        const syncRes = await client.query(activeQuery);
        logs.push(`[INFO] Found ${syncRes.rows.length} rows in the external database.`);

        const mappings = settings.mappings || savedSettings.mappings;
        const defaultCategory = settings.default_category || savedSettings.default_category || 'standard';
        const defaultGender = settings.default_gender || savedSettings.default_gender || 'other';
        const sendEmail = settings.send_email !== undefined ? settings.send_email : savedSettings.send_email;

        // Fetch active event
        const activeEvent = await getActiveEvent();
        if (!activeEvent) {
          throw new Error('No active event found. Please create or activate an event in the Events Manager before syncing.');
        }
        logs.push(`[INFO] Syncing with active event: "${activeEvent.name}"`);

        // Fetch existing attendees list for email lookup
        const existingAttendees = await getAttendeesList({});
        const existingEmails = new Set(existingAttendees.map(a => a.email.toLowerCase()));

        for (let i = 0; i < syncRes.rows.length; i++) {
          const row = syncRes.rows[i];
          
          const fullNameCol = mappings.full_name;
          const emailCol = mappings.email;
          const phoneCol = mappings.phone;

          const fullName = row[fullNameCol]?.toString().trim();
          const email = row[emailCol]?.toString().trim().toLowerCase();
          const phone = row[phoneCol]?.toString().trim();

          if (!fullName || !email) {
            logs.push(`[WARNING] Row ${i + 1} skipped: missing required fields. Name: "${fullName || 'N/A'}", Email: "${email || 'N/A'}"`);
            skippedCount++;
            continue;
          }

          // Check for duplicate
          if (existingEmails.has(email)) {
            logs.push(`[DUPLICATE] Skipped: ${fullName} (${email}) already registered.`);
            skippedCount++;
            continue;
          }

          try {
            // Map optional fields
            const organization = row[mappings.organization]?.toString().trim() || '';
            const position = row[mappings.position]?.toString().trim() || '';
            const ticketCategory = (row[mappings.ticket_category]?.toString().trim().toLowerCase() || defaultCategory) as any;
            const amount = parseFloat(row[mappings.amount]?.toString()) || (ticketCategory === 'vip' ? 250 : ticketCategory === 'student' ? 25 : 100);
            const paymentMethod = row[mappings.payment_method]?.toString().trim() || 'external';
            const transactionReference = row[mappings.transaction_reference]?.toString().trim() || `SYNC-${Date.now()}-${i}`;
            const country = row[mappings.country]?.toString().trim() || 'Zimbabwe';
            const city = row[mappings.city]?.toString().trim() || 'Harare';

            const eventsColName = mappings.events || mappings.event_ids || mappings.attached_events;
            const rawEventsVal = eventsColName ? row[eventsColName]?.toString().trim() : '';
            const payloadEvents: Array<{ event_id: string; ticket_category: any; ticket_tier_id?: string; amount?: number; currency?: string }> = [];
            if (rawEventsVal) {
              const tokens = rawEventsVal.split(',').map((t: string) => t.trim()).filter(Boolean);
              for (const tok of tokens) {
                let ev = await getEvent(tok).catch(() => null);
                if (!ev) {
                  const all = await getEvents();
                  ev = all.find(e => e.name.toLowerCase().includes(tok.toLowerCase()));
                }
                if (ev) payloadEvents.push({ event_id: ev.id, ticket_category: ticketCategory });
              }
            }

            const primaryEventToken = row[mappings.event_id]?.toString().trim();
            const resolvedPrimaryEvent = await resolveEventToken(primaryEventToken, activeEvent);
            const payload = {
              event_id: resolvedPrimaryEvent?.id ?? activeEvent.id,
              full_name: fullName,
              gender: defaultGender,
              date_of_birth: row[mappings.date_of_birth]?.toString().trim() || undefined,
              national_id: row[mappings.national_id]?.toString().trim() || undefined,
              phone: phone || '+263 77 000 0000',
              email,
              country,
              city,
              address: row[mappings.address]?.toString().trim() || undefined,
              organization,
              position,
              ticket_category: ticketCategory,
              ticket_tier_id: row[mappings.ticket_tier_id]?.toString().trim() || undefined,
              attendance_days: parseCsvArray(row[mappings.attendance_days]?.toString()).length > 0 ? parseCsvArray(row[mappings.attendance_days]?.toString()) : ['Day 1', 'Day 2', 'Day 3'],
              preferred_sessions: parseCsvArray(row[mappings.preferred_sessions]?.toString()),
              dietary_preference: row[mappings.dietary_preference]?.toString().trim() || undefined,
              special_requirements: row[mappings.special_requirements]?.toString().trim() || undefined,
              amount,
              currency: row[mappings.currency]?.toString().trim() || 'USD',
              payment_method: paymentMethod,
              transaction_reference: transactionReference,
              payment_status: normalizePaymentStatus(row[mappings.payment_status]?.toString().trim()) as any,
              events: payloadEvents.length > 0 ? payloadEvents : undefined,
            };

            const attendee = await registerAttendee(payload);
            existingEmails.add(email);
            importedCount++;
            logs.push(`[IMPORT] Registered ${fullName} (${email}) - Ticket: ${attendee.ticket_number}, Pass: ${attendee.registration_id}`);

            if (sendEmail) {
              try {
                // Refresh attendee record to ensure any linked attendee_events are loaded
                const fresh = await getAttendee(attendee.id) || attendee;
                await sendTicketEmail(fresh, resolvedPrimaryEvent || undefined as any);
                logs.push(`[EMAIL] Dispatched ticket pass to ${email}`);
              } catch (emailErr: any) {
                logs.push(`[EMAIL-ERR] Failed to send email to ${email}: ${emailErr.message}`);
              }
            }
          } catch (rowErr: any) {
            logs.push(`[ERROR] Failed to import row ${i + 1} (${fullName}): ${rowErr.message}`);
            errorCount++;
          }
        }

        await client.end();
        logs.push(`[SUCCESS] Sync completed. Imported: ${importedCount}, Skipped/Duplicate: ${skippedCount}, Failed: ${errorCount}`);
        return NextResponse.json({
          success: true,
          logs,
          summary: {
            total: syncRes.rows.length,
            imported: importedCount,
            skipped: skippedCount,
            failed: errorCount
          }
        });

      } catch (err: any) {
        try { await client.end(); } catch {}
        logs.push(`[FATAL] Sync failed: ${err.message}`);
        return NextResponse.json({
          success: false,
          logs,
          error: err.message
        });
      }
    }

    return NextResponse.json({ success: false, error: 'Invalid action.' }, { status: 400 });

  } catch (error: any) {
    console.error('Sync API Error:', error);
    return NextResponse.json({
      success: false,
      error: error.message || 'An unexpected error occurred during database sync operations.'
    }, { status: 500 });
  }
}
