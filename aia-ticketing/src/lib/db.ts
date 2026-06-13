import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import {
  Attendee,
  AttendeeEvent,
  Payment,
  CheckinLog,
  EmailLog,
  DashboardStats,
  DailyRegistration,
  CategoryBreakdown,
  RegistrationFormData,
  TicketCategory,
  PaymentStatus,
  Event,
  TicketTier,
  EventFormData,
  DEFAULT_TICKET_TIERS,
} from '@/types';
import { generateRegistrationId, generateTicketNumber } from './registration';
import { generateQRToken } from './qr';
import { sendTicketEmail, sendPaymentConfirmedEmail } from './email';

// ─── Supabase Connection Detection ─────────────────────────────────────────
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const isSupabaseConfigured =
  !!supabaseUrl &&
  supabaseUrl !== 'your_supabase_project_url' &&
  !!supabaseAnonKey &&
  supabaseAnonKey !== 'your_supabase_anon_key';

const supabaseClient = isSupabaseConfigured ? createClient(supabaseUrl!, supabaseAnonKey!) : null;
const supabaseAdmin =
  isSupabaseConfigured && supabaseServiceKey && supabaseServiceKey !== 'your_supabase_service_role_key'
    ? createClient(supabaseUrl!, supabaseServiceKey, { auth: { autoRefreshToken: false, persistSession: false } })
    : null;

// ─── Mock Database Types ────────────────────────────────────────────────────
const MOCK_DB_PATH = path.join(process.cwd(), 'src', 'lib', 'mock_db.json');

interface MockDatabase {
  events: Event[];
  ticket_tiers: TicketTier[];
  attendees: Attendee[];
  payments: Payment[];
  checkin_logs: CheckinLog[];
  attendee_events: AttendeeEvent[];
  email_logs: EmailLog[];
  uploads?: Array<{ id: string; filename: string; path: string; uploaded_at: string; uploaded_by?: string; event_id?: string }>;
}

const DEFAULT_MOCK_DB: MockDatabase = {
  events: [],
  ticket_tiers: [],
  attendees: [],
  payments: [],
  checkin_logs: [],
  attendee_events: [],
  email_logs: [],
  uploads: [],
};

// ─── Mock DB Helpers ────────────────────────────────────────────────────────
function readMockDb(): MockDatabase {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('aia_mock_db');
      return stored ? JSON.parse(stored) : DEFAULT_MOCK_DB;
    } catch {
      return DEFAULT_MOCK_DB;
    }
  }
  try {
    if (!fs.existsSync(MOCK_DB_PATH)) {
      fs.mkdirSync(path.dirname(MOCK_DB_PATH), { recursive: true });
      fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(DEFAULT_MOCK_DB, null, 2), 'utf8');
      return DEFAULT_MOCK_DB;
    }
    const data = fs.readFileSync(MOCK_DB_PATH, 'utf8');
    const parsed = JSON.parse(data);
    // Ensure new tables exist in older db files
    return { ...DEFAULT_MOCK_DB, ...parsed };
  } catch (error) {
    console.error('Error reading mock database file:', error);
    return DEFAULT_MOCK_DB;
  }
}

function writeMockDb(db: MockDatabase) {
  if (typeof window !== 'undefined') {
    try { localStorage.setItem('aia_mock_db', JSON.stringify(db)); } catch (e) { console.error(e); }
    return;
  }
  try {
    fs.mkdirSync(path.dirname(MOCK_DB_PATH), { recursive: true });
    fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch (error) {
    console.error('Error writing to mock database file:', error);
  }
}

const SUMMIT_SESSIONS_MOCK = [
  'AI & National Development Keynote',
  'Machine Learning for Agriculture',
  'AI in Healthcare & Medicine',
  'Digital Finance & FinTech',
  'Cybersecurity in the AI Era',
  'Youth in Tech Workshop',
];

// ─── Seed Default Event & Attendees ────────────────────────────────────────
export function seedMockDbIfEmpty() {
  const db = readMockDb();

  // Seed a default event if none exists
  if (!db.events || db.events.length === 0) {
    const defaultEvent: Event = {
      id: '11111111-1111-1111-1111-111111111111',
      name: 'AI FOR NATIONAL TRANSFORMATION SUMMIT 2026',
      theme: "Harnessing AI for Africa's Future",
      description:
        'The definitive summit shaping the convergence of machine learning, mobile fintech, cybersecurity and national policy across Africa.',
      venue: 'Harare International Conference Centre',
      city: 'Harare',
      country: 'Zimbabwe',
      start_date: '2026-05-01',
      end_date: '2026-08-14',
      valid_from: '2026-05-01T07:00:00.000Z',
      valid_until: '2026-08-14T18:00:00.000Z',
      registration_open: new Date().toISOString(),
      registration_close: '2026-08-11T23:59:59.000Z',
      website: 'www.aiinstituteafrica.com',
      contact_email: 'info@aiinstituteafrica.com',
      contact_phone: '+263 78 000 0000',
      is_active: true,
      created_at: new Date().toISOString(),
    };

    const tiers: TicketTier[] = DEFAULT_TICKET_TIERS.map((t, i) => ({
      ...t,
      id: `tier-${i + 1}-${defaultEvent.id}`,
      event_id: defaultEvent.id,
    }));

    if (!db.events) db.events = [];
    if (!db.ticket_tiers) db.ticket_tiers = [];
    db.events.push(defaultEvent);
    db.ticket_tiers.push(...tiers);
  }

  // Seed demo attendees if none exist
  if (db.attendees.length > 0) {
    writeMockDb(db);
    return;
  }

  const eventId = db.events[0].id;
  const demoNames = [
    'Tinashe Moyo', 'Sarah Mthembu', 'Farai Chigovera', 'Kudzaishe Mutasa',
    'Samantha Sibanda', 'John Doe', 'Grace Nyathi', 'Elena Rostova'
  ];
  const demoOrgs = [
    'AI Institute Africa', 'TechZim', 'EcoCash', 'University of Zimbabwe',
    'NUST', 'Sasai Fintech', 'Africom', 'DeepMind Robotics'
  ];
  const demoPositions = [
    'Lead AI Researcher', 'Full Stack Engineer', 'Product Manager', 'Computer Science Student',
    'Research Assistant', 'Chief Technology Officer', 'Data Scientist', 'Robotics Specialist'
  ];
  const countries = ['Zimbabwe', 'South Africa', 'Kenya', 'Rwanda', 'United Kingdom'];
  const categories: TicketCategory[] = ['vip', 'standard', 'student', 'speaker', 'sponsor', 'exhibitor'];
  const createdDate = new Date();

  for (let i = 0; i < 15; i++) {
    const name = demoNames[i % demoNames.length] + ` ${10 + i}`;
    const category = categories[i % categories.length];
    const serial = 1000 + i;
    const regId = generateRegistrationId(category, serial);
    const tNum = generateTicketNumber(category, serial);
    const emailStr = `${name.toLowerCase().replace(/ /g, '.')}@example.com`;
    const token = generateQRToken(regId);

    const att: Attendee = {
      id: `att-uuid-${i}`,
      registration_id: regId,
      ticket_number: tNum,
      serial_number: serial,
      full_name: name,
      gender: i % 2 === 0 ? 'male' : 'female',
      phone: `+263 77 ${1000000 + i}`,
      email: emailStr,
      country: countries[i % countries.length],
      city: 'Harare',
      organization: demoOrgs[i % demoOrgs.length],
      position: demoPositions[i % demoPositions.length],
      event_id: eventId,
      ticket_category: category,
      attendance_days: ['Day 1', 'Day 2', 'Day 3'],
      preferred_sessions: [SUMMIT_SESSIONS_MOCK[i % SUMMIT_SESSIONS_MOCK.length]],
      qr_token: token,
      created_at: new Date(createdDate.getTime() - i * 24 * 60 * 60 * 1000).toISOString(),
    };

    const paymentStatus: PaymentStatus =
      i % 5 === 0 ? 'pending' : category === 'speaker' || category === 'sponsor' ? 'complimentary' : 'paid';
    const pmt: Payment = {
      id: `pmt-uuid-${i}`,
      attendee_id: att.id,
      amount: category === 'vip' ? 250 : category === 'student' ? 25 : 100,
      currency: 'USD',
      payment_method: i % 3 === 0 ? 'ecocash' : 'usd',
      transaction_reference: paymentStatus === 'paid' ? `TXN-REF-${10000 + i}` : undefined,
      status: paymentStatus,
    };

    db.attendees.push(att);
    db.payments.push(pmt);

    if (i % 3 !== 0 && paymentStatus !== 'pending') {
      db.checkin_logs.push({
        id: `chk-uuid-${i}`,
        attendee_id: att.id,
        checked_in_at: new Date(createdDate.getTime() - (i % 3) * 60 * 60 * 1000).toISOString(),
        checked_in_by: 'Gate Scanner A',
        method: 'qr_scan',
        is_valid: true,
      });
    }
  }

  writeMockDb(db);
}

// Seed on startup in mock environment
if (typeof window === 'undefined' && !isSupabaseConfigured) {
  seedMockDbIfEmpty();
}

// ─── DB Status & Connection Management ──────────────────────────────────────
let forceUseMockDb = false;

export function setForceUseMockDb(value: boolean) {
  forceUseMockDb = value;
}

export function isUsingMockDb(): boolean {
  return forceUseMockDb || !isSupabaseConfigured;
}

export async function getDbStatus(): Promise<{ isSupabase: boolean; url?: string; forceLocal?: boolean; supabaseConfigured?: boolean }> {
  return {
    isSupabase: isSupabaseConfigured && !forceUseMockDb,
    url: forceUseMockDb 
      ? 'Local persistent JSON simulated DB (Forced)' 
      : isSupabaseConfigured 
        ? supabaseUrl 
        : 'Local persistent JSON simulated DB',
    forceLocal: forceUseMockDb,
    supabaseConfigured: isSupabaseConfigured,
  };
}

export async function disconnectDatabase(): Promise<{ success: boolean; message: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase not configured. Already using local database.' };
  }
  setForceUseMockDb(true);
  return { success: true, message: 'Disconnected from Supabase. Switched to local database.' };
}

export async function reconnectDatabase(): Promise<{ success: boolean; message: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase credentials not configured.' };
  }
  setForceUseMockDb(false);
  return { success: true, message: 'Reconnected to Supabase.' };
}

// ─── EVENT CRUD ─────────────────────────────────────────────────────────────

export async function getEvents(): Promise<Event[]> {
  if (isSupabaseConfigured && supabaseClient) {
    const { data, error } = await supabaseClient
      .from('events')
      .select('*, ticket_tiers(*)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as Event[];
  }
  const db = readMockDb();
  return (db.events ?? []).map(e => ({
    ...e,
    ticket_tiers: (db.ticket_tiers ?? []).filter(t => t.event_id === e.id),
  }));
}

export async function getEvent(id: string): Promise<Event | null> {
  if (isSupabaseConfigured && supabaseClient) {
    const { data, error } = await supabaseClient
      .from('events')
      .select('*, ticket_tiers(*)')
      .eq('id', id)
      .maybeSingle();
    if (error) return null;
    return data as Event | null;
  }
  const db = readMockDb();
  const event = (db.events ?? []).find(e => e.id === id);
  if (!event) return null;
  return {
    ...event,
    ticket_tiers: (db.ticket_tiers ?? []).filter(t => t.event_id === id),
  };
}

export async function getActiveEvents(): Promise<Event[]> {
  if (isSupabaseConfigured && supabaseClient) {
    const { data, error } = await supabaseClient
      .from('events')
      .select('*, ticket_tiers(*)')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as Event[];
  }

  const db = readMockDb();
  const activeEvents = (db.events ?? []).filter(e => e.is_active);
  return activeEvents.map(event => ({
    ...event,
    ticket_tiers: (db.ticket_tiers ?? []).filter(t => t.event_id === event.id),
  }));
}

export async function getActiveEvent(): Promise<Event | null> {
  const activeEvents = await getActiveEvents();
  if (activeEvents.length > 0) return activeEvents[0];

  if (isSupabaseConfigured && supabaseClient) {
    const { data, error } = await supabaseClient
      .from('events')
      .select('*, ticket_tiers(*)')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return null;
    return data as Event | null;
  }

  const db = readMockDb();
  const event = (db.events ?? [])[0] ?? null;
  if (!event) return null;
  return {
    ...event,
    ticket_tiers: (db.ticket_tiers ?? []).filter(t => t.event_id === event.id),
  };
}

export async function createEvent(formData: EventFormData): Promise<Event> {
  const now = new Date().toISOString();
  const id = `evt-${Date.now()}`;

  if (isSupabaseConfigured && supabaseClient) {
    const { data: ev, error: evErr } = await supabaseClient
      .from('events')
      .insert({ ...formData, id, created_at: now, ticket_tiers: undefined })
      .select()
      .single();
    if (evErr) throw evErr;

    // Insert tiers
    const tiers = (formData.ticket_tiers ?? []).map((t, i) => ({
      ...t, id: `tier-${i}-${id}`, event_id: id,
    }));
    if (tiers.length > 0) {
      await supabaseClient.from('ticket_tiers').insert(tiers);
    }
    return ev as Event;
  }

  const db = readMockDb();

  const newEvent: Event = {
    id,
    name: formData.name,
    theme: formData.theme,
    description: formData.description,
    venue: formData.venue,
    city: formData.city,
    country: formData.country,
    start_date: formData.start_date,
    end_date: formData.end_date,
    valid_from: formData.valid_from,
    valid_until: formData.valid_until,
    registration_open: formData.registration_open,
    registration_close: formData.registration_close,
    website: formData.website,
    contact_email: formData.contact_email,
    contact_phone: formData.contact_phone,
    banner_url: formData.banner_url,
    is_active: formData.is_active,
    created_at: now,
  };

  const newTiers: TicketTier[] = (formData.ticket_tiers ?? DEFAULT_TICKET_TIERS).map((t, i) => ({
    ...t, id: `tier-${i}-${id}`, event_id: id,
  }));

  if (!db.events) db.events = [];
  if (!db.ticket_tiers) db.ticket_tiers = [];
  db.events.unshift(newEvent);
  db.ticket_tiers.push(...newTiers);
  writeMockDb(db);

  return { ...newEvent, ticket_tiers: newTiers };
}

export async function updateEvent(id: string, formData: Partial<EventFormData>): Promise<Event> {
  if (isSupabaseConfigured && supabaseClient) {
    const { data, error } = await supabaseClient
      .from('events')
      .update({ ...formData, ticket_tiers: undefined })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as Event;
  }

  const db = readMockDb();
  const idx = (db.events ?? []).findIndex(e => e.id === id);
  if (idx === -1) throw new Error('Event not found');

  db.events[idx] = { ...db.events[idx], ...formData } as Event;

  // Replace tiers if provided
  if (formData.ticket_tiers) {
    db.ticket_tiers = (db.ticket_tiers ?? []).filter(t => t.event_id !== id);
    const newTiers: TicketTier[] = formData.ticket_tiers.map((t, i) => ({
      ...t, id: `tier-${i}-${id}`, event_id: id,
    }));
    db.ticket_tiers.push(...newTiers);
  }

  writeMockDb(db);
  return {
    ...db.events[idx],
    ticket_tiers: (db.ticket_tiers ?? []).filter(t => t.event_id === id),
  };
}

export async function deleteEvent(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabaseClient) {
    const { error } = await supabaseClient.from('events').delete().eq('id', id);
    if (error) throw error;
    return true;
  }
  const db = readMockDb();
  db.events = (db.events ?? []).filter(e => e.id !== id);
  db.ticket_tiers = (db.ticket_tiers ?? []).filter(t => t.event_id !== id);
  writeMockDb(db);
  return true;
}

export async function setActiveEvent(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabaseClient) {
    const { error } = await supabaseClient
      .from('events')
      .update({ is_active: true })
      .eq('id', id);
    if (error) throw error;
    return true;
  }

  const db = readMockDb();
  db.events = (db.events ?? []).map(e => ({
    ...e,
    is_active: e.id === id ? true : e.is_active,
  }));
  writeMockDb(db);
  return true;
}

// ─── ATTENDEE CRUD ──────────────────────────────────────────────────────────

export async function registerAttendee(data: RegistrationFormData): Promise<Attendee> {
  const serial = Math.floor(Math.random() * 90000) + 10000;
  const regId = generateRegistrationId(data.ticket_category, serial);
  const eventRefId = data.event_id || (Array.isArray(data.events) && data.events.length > 0 ? data.events[0].event_id : undefined);
  // Use provided ticket_number if given, otherwise generate one
  let ticketNum = data.ticket_number?.trim() || generateTicketNumber(data.ticket_category, serial);
  const ticketOrg = data.organization?.trim();
  const token = generateQRToken(regId);

  // Only lookup organization for ticket sharing if no ticket_number was provided
  if (!data.ticket_number && ticketOrg) {
    const normalizedOrg = ticketOrg.toLowerCase();
    if (isSupabaseConfigured && supabaseClient) {
      const { data: existing } = await supabaseClient
        .from('attendees')
        .select('ticket_number')
        .ilike('organization', ticketOrg)
        .limit(1)
        .single();
      if (existing?.ticket_number) {
        ticketNum = existing.ticket_number;
      }
    } else {
      const db = readMockDb();
      const existingAttendee = (db.attendees || []).find((att) =>
        att.organization && att.organization.trim().toLowerCase() === normalizedOrg
      );
      if (existingAttendee?.ticket_number) {
        ticketNum = existingAttendee.ticket_number;
      }
    }
  }

  if (isSupabaseConfigured && supabaseClient) {
    const { data: att, error: attError } = await supabaseClient
      .from('attendees')
      .insert({
        registration_id: regId, ticket_number: ticketNum, serial_number: serial,
        full_name: data.full_name, gender: data.gender,
        date_of_birth: data.date_of_birth || null,
        national_id: data.national_id || null,
        phone: data.phone, email: data.email,
        country: data.country, city: data.city,
        address: data.address || null, organization: data.organization || null,
        position: data.position || null,
        event_id: data.event_id,
        ticket_category: data.ticket_category,
        attendance_days: data.attendance_days,
        preferred_sessions: data.preferred_sessions,
        dietary_preference: data.dietary_preference || null,
        special_requirements: data.special_requirements || null,
        qr_token: token,
      })
      .select()
      .single();

    if (attError) throw attError;

    await supabaseClient.from('payments').insert({
      attendee_id: att.id, amount: data.amount, currency: data.currency,
      payment_method: data.payment_method,
      transaction_reference: data.transaction_reference || null,
      status: data.payment_status,
    });

    if (data.events && Array.isArray(data.events) && data.events.length > 0) {
      const eventRows = data.events.map((ev, index) => ({
        id: `aevt-${Date.now()}-${index}`,
        attendee_id: att.id,
        event_id: ev.event_id,
        ticket_category: ev.ticket_category,
        ticket_tier_id: ev.ticket_tier_id,
        amount: ev.amount,
        currency: ev.currency,
        created_at: new Date().toISOString(),
      }));
      const { error: aeError } = await supabaseClient.from('attendee_events').insert(eventRows);
      if (aeError) throw aeError;
    }

    const fullAttendee = await getAttendee(att.id);
    return fullAttendee ?? (att as Attendee);
  }

  const db = readMockDb();
  const newAttendee: Attendee = {
    id: `att-uuid-${Date.now()}`,
    registration_id: regId, ticket_number: ticketNum, serial_number: serial,
    full_name: data.full_name, gender: data.gender,
    date_of_birth: data.date_of_birth, national_id: data.national_id,
    phone: data.phone, email: data.email,
    country: data.country, city: data.city,
    address: data.address, organization: data.organization, position: data.position,
    event_id: data.event_id,
    ticket_category: data.ticket_category,
    ticket_tier_id: data.ticket_tier_id,
    attendance_days: data.attendance_days,
    preferred_sessions: data.preferred_sessions,
    dietary_preference: data.dietary_preference,
    special_requirements: data.special_requirements,
    qr_token: token,
    created_at: new Date().toISOString(),
  };

  const newPayment: Payment = {
    id: `pmt-uuid-${Date.now()}`,
    attendee_id: newAttendee.id, amount: data.amount, currency: data.currency,
    payment_method: data.payment_method,
    transaction_reference: data.transaction_reference,
    status: data.payment_status,
  };

  db.attendees.push(newAttendee);
  db.payments.push(newPayment);
  // Persist any multi-summit attendee_events provided at registration
  if (data.events && Array.isArray(data.events) && data.events.length > 0) {
    if (!db.attendee_events) db.attendee_events = [];
    for (const ev of data.events) {
      const ae: AttendeeEvent = {
        id: `aevt-${Date.now()}-${Math.floor(Math.random()*1000)}`,
        attendee_id: newAttendee.id,
        event_id: ev.event_id,
        ticket_category: ev.ticket_category,
        ticket_tier_id: ev.ticket_tier_id,
        amount: ev.amount,
        currency: ev.currency,
        created_at: new Date().toISOString(),
      };
      db.attendee_events.push(ae);
    }
  }
  writeMockDb(db);

  // Attach payment and any linked events to returned attendee object
  newAttendee.payment = newPayment;
  if (db.attendee_events) {
    newAttendee.events = db.attendee_events.filter(ae => ae.attendee_id === newAttendee.id).map(ae => ({ ...ae, event: (db.events || []).find(e => e.id === ae.event_id) }));
  }
  return newAttendee;
}

/**
 * Attach one or more attendee_events (multi-summit) to an existing attendee
 */
export async function addAttendeeEvents(attendeeId: string, events: Array<{ event_id: string; ticket_category: TicketCategory; ticket_tier_id?: string; amount?: number; currency?: string }>): Promise<void> {
  if (isSupabaseConfigured && supabaseClient) {
    const rows = events.map((ev, i) => ({
      id: `aevt-${Date.now()}-${i}`,
      attendee_id: attendeeId,
      event_id: ev.event_id,
      ticket_category: ev.ticket_category,
      ticket_tier_id: ev.ticket_tier_id,
      amount: ev.amount ?? null,
      currency: ev.currency ?? null,
      created_at: new Date().toISOString(),
    }));

    const { error } = await supabaseClient.from('attendee_events').insert(rows);
    if (error) throw error;
    return;
  }

  const db = readMockDb();
  if (!db.attendee_events) db.attendee_events = [];
  for (const ev of events) {
    db.attendee_events.push({
      id: `aevt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      attendee_id: attendeeId,
      event_id: ev.event_id,
      ticket_category: ev.ticket_category,
      ticket_tier_id: ev.ticket_tier_id,
      amount: ev.amount,
      currency: ev.currency,
      created_at: new Date().toISOString(),
    });
  }
  writeMockDb(db);
}

export async function getAttendee(idOrRegId: string): Promise<Attendee | null> {
  if (isSupabaseConfigured && supabaseClient) {
    const isUuid = idOrRegId.length === 36 && idOrRegId.includes('-');
    const isEmail = idOrRegId.includes('@');
    const query = supabaseClient.from('attendees').select('*, payment:payments(*), checkin:checkin_logs(*), event:events(*), attendee_events(*, event:events(*))');
    const { data, error } = isUuid
      ? await query.eq('id', idOrRegId).maybeSingle()
      : isEmail
        ? await query.eq('email', idOrRegId.toLowerCase()).maybeSingle()
        : await query.eq('registration_id', idOrRegId.toUpperCase()).maybeSingle();

    if (error || !data) return null;
    const formatted = { ...data };
    if (Array.isArray(data.payment) && data.payment.length > 0) {
      formatted.payment = data.payment[0];
      if (formatted.payment?.transaction_reference && formatted.payment.status !== 'paid') {
        formatted.payment.status = 'paid';
        if (!formatted.payment.approved_at) formatted.payment.approved_at = new Date().toISOString();
      }
      if (!formatted.payment.approved_at) delete (formatted.payment as any).approved_at;
    }
    if (Array.isArray(data.checkin) && data.checkin.length > 0) formatted.checkin = data.checkin[data.checkin.length - 1];
    if (Array.isArray(data.attendee_events)) formatted.events = data.attendee_events;

    if (!formatted.date_of_birth) delete (formatted as any).date_of_birth;
    if (!formatted.national_id) delete (formatted as any).national_id;

    return formatted as Attendee;
  }

  const db = readMockDb();
  const isEmail = idOrRegId.includes('@');
  const attendee = db.attendees.find(
    a => a.id === idOrRegId || 
         (isEmail ? a.email.toLowerCase() === idOrRegId.toLowerCase() : a.registration_id.toUpperCase() === idOrRegId.toUpperCase())
  );
  if (!attendee) return null;

  const payment = db.payments.find(p => p.attendee_id === attendee.id);
  const checkins = db.checkin_logs.filter(c => c.attendee_id === attendee.id);
  const event = (db.events ?? []).find(e => e.id === attendee.event_id);

  // Resolve any linked attendee_events (multi-summit entries)
  const linkedEvents = (db.attendee_events || []).filter(ae => ae.attendee_id === attendee.id).map(ae => ({
    ...ae,
    event: (db.events || []).find(e => e.id === ae.event_id) || undefined,
  }));

  // Normalize payment: treat presence of transaction_reference as paid and avoid empty fields
  const paymentNormalized = payment ? { ...payment } : undefined;
  if (paymentNormalized && paymentNormalized.transaction_reference && paymentNormalized.status !== 'paid') {
    paymentNormalized.status = 'paid';
    if (!paymentNormalized.approved_at) paymentNormalized.approved_at = new Date().toISOString();
  }
  if (paymentNormalized && !paymentNormalized.approved_at) delete (paymentNormalized as any).approved_at;

  const result: any = {
    ...attendee,
    payment: paymentNormalized,
    checkin: checkins.length > 0 ? checkins[checkins.length - 1] : undefined,
    event,
    events: linkedEvents.length > 0 ? linkedEvents : undefined,
  };

  // Remove empty personal fields
  if (!result.date_of_birth) delete result.date_of_birth;
  if (!result.national_id) delete result.national_id;

  return result as Attendee;
}

export async function getAttendeeByQRToken(token: string): Promise<Attendee | null> {
  if (isSupabaseConfigured && supabaseClient) {
    const { data, error } = await supabaseClient
      .from('attendees')
      .select('*, payment:payments(*), checkin:checkin_logs(*), event:events(*), attendee_events(*, event:events(*))')
      .eq('qr_token', token)
      .maybeSingle();
    if (error || !data) return null;
    const formatted = { ...data };
    if (Array.isArray(data.payment) && data.payment.length > 0) {
      formatted.payment = data.payment[0];
      if (formatted.payment?.transaction_reference && formatted.payment.status !== 'paid') {
        formatted.payment.status = 'paid';
        if (!formatted.payment.approved_at) formatted.payment.approved_at = new Date().toISOString();
      }
      if (!formatted.payment.approved_at) delete (formatted.payment as any).approved_at;
    }
    if (Array.isArray(data.checkin) && data.checkin.length > 0) formatted.checkin = data.checkin[data.checkin.length - 1];
    if (Array.isArray(data.attendee_events)) formatted.events = data.attendee_events;

    if (!formatted.date_of_birth) delete (formatted as any).date_of_birth;
    if (!formatted.national_id) delete (formatted as any).national_id;

    return formatted as Attendee;
  }

  const db = readMockDb();
  const attendee = db.attendees.find(a => a.qr_token === token);
  if (!attendee) return null;
  const payment = db.payments.find(p => p.attendee_id === attendee.id);
  const checkins = db.checkin_logs.filter(c => c.attendee_id === attendee.id);
  const event = (db.events ?? []).find(e => e.id === attendee.event_id);
  return {
    ...attendee, payment,
    checkin: checkins.length > 0 ? checkins[checkins.length - 1] : undefined,
    event,
  };
}

export async function checkInAttendee(
  attendeeId: string,
  checkerName = 'Gate Scanner',
  method: 'qr_scan' | 'manual' = 'qr_scan'
): Promise<{ success: boolean; status: 'verified' | 'already_checked_in' | 'payment_pending' | 'expired'; checked_in_at?: string; message: string }> {
  const attendee = await getAttendee(attendeeId);
  if (!attendee) return { success: false, status: 'payment_pending', message: 'Attendee record not found.' };

  if (attendee.payment && attendee.payment.status === 'pending') {
    return { success: false, status: 'payment_pending', message: 'Check-in blocked: Payment is still pending approval.' };
  }

  // Validity window check
  if (attendee.event) {
    const now = new Date();
    const validFrom = attendee.event.valid_from ? new Date(attendee.event.valid_from) : null;
    const validUntil = attendee.event.valid_until ? new Date(attendee.event.valid_until) : null;
    if (validFrom && now < validFrom) {
      return { success: false, status: 'expired', message: `Ticket not yet active. Valid from ${validFrom.toLocaleDateString()}.` };
    }
    if (validUntil && now > validUntil) {
      return { success: false, status: 'expired', message: `Ticket has expired on ${validUntil.toLocaleDateString()}.` };
    }
  }

  if (attendee.checkin && attendee.checkin.is_valid) {
    return {
      success: false, status: 'already_checked_in',
      checked_in_at: attendee.checkin.checked_in_at,
      message: `${attendee.full_name} is already checked in (at ${new Date(attendee.checkin.checked_in_at).toLocaleTimeString()}).`,
    };
  }

  const checkinTime = new Date().toISOString();

  if (isSupabaseConfigured && supabaseClient) {
    const { error } = await supabaseClient.from('checkin_logs').insert({
      attendee_id: attendeeId, checked_in_by: checkerName, method, is_valid: true,
    });
    if (error) throw error;
  } else {
    const db = readMockDb();
    db.checkin_logs.push({ id: `chk-uuid-${Date.now()}`, attendee_id: attendeeId, checked_in_at: checkinTime, checked_in_by: checkerName, method, is_valid: true });
    writeMockDb(db);
  }

  return { success: true, status: 'verified', checked_in_at: checkinTime, message: `Check-in successful! Welcome, ${attendee.full_name} (${attendee.ticket_category.toUpperCase()}).` };
}

export async function getDashboardStats(): Promise<{ stats: DashboardStats; daily: DailyRegistration[]; categories: CategoryBreakdown[] }> {
  if (isSupabaseConfigured && supabaseClient) {
    const { data: attendees, error } = await supabaseClient.from('attendees').select('*, payment:payments(*), checkin:checkin_logs(*)');
    if (error) throw error;
    return calculateStats(attendees ?? []);
  }
  const db = readMockDb();
  const full = db.attendees.map(a => {
    const payment = db.payments.find(p => p.attendee_id === a.id);
    const checkins = db.checkin_logs.filter(c => c.attendee_id === a.id);
    return { ...a, payment, checkin: checkins.length > 0 ? checkins[checkins.length - 1] : undefined };
  });
  return calculateStats(full);
}

function calculateStats(fullAttendees: any[]): { stats: DashboardStats; daily: DailyRegistration[]; categories: CategoryBreakdown[] } {
  let paid_count = 0, pending_count = 0, complimentary_count = 0, vip_count = 0, total_revenue = 0, checked_in_count = 0;
  const dailyMap: Record<string, number> = {};
  const categoryMap: Record<string, number> = { standard: 0, vip: 0, student: 0, speaker: 0, sponsor: 0, exhibitor: 0, media: 0 };

  fullAttendees.forEach(a => {
    if (a.payment) {
      if (a.payment.status === 'paid') { paid_count++; total_revenue += Number(a.payment.amount); }
      else if (a.payment.status === 'pending') pending_count++;
      else if (a.payment.status === 'complimentary') complimentary_count++;
    }
    if (a.ticket_category === 'vip') vip_count++;
    categoryMap[a.ticket_category] = (categoryMap[a.ticket_category] || 0) + 1;
    if (a.checkin && a.checkin.is_valid) checked_in_count++;
    const dateStr = new Date(a.created_at || new Date()).toISOString().split('T')[0];
    dailyMap[dateStr] = (dailyMap[dateStr] || 0) + 1;
  });

  return {
    stats: { total_registrations: fullAttendees.length, paid_count, pending_count, complimentary_count, vip_count, total_revenue, checked_in_count },
    daily: Object.keys(dailyMap).sort().map(date => ({ date, count: dailyMap[date] })),
    categories: Object.keys(categoryMap).map(cat => ({ category: cat as TicketCategory, count: categoryMap[cat] })),
  };
}

export async function getAttendeesList(params: {
  search?: string;
  category?: TicketCategory | 'all';
  paymentStatus?: PaymentStatus | 'all';
  checkinStatus?: 'checked_in' | 'not_checked_in' | 'all';
  eventId?: string;
}): Promise<Attendee[]> {
  let all: Attendee[] = [];

  if (isSupabaseConfigured && supabaseClient) {
    const { data, error } = await supabaseClient.from('attendees').select('*, payment:payments(*), checkin:checkin_logs(*)');
    if (error) throw error;
    if (data) {
      all = data.map(a => {
        const f = { ...a };
        if (Array.isArray(a.payment) && a.payment.length > 0) f.payment = a.payment[0];
        if (Array.isArray(a.checkin) && a.checkin.length > 0) f.checkin = a.checkin[a.checkin.length - 1];
        return f;
      }) as Attendee[];
    }
  } else {
    const db = readMockDb();
    all = db.attendees.map(a => {
      const payment = db.payments.find(p => p.attendee_id === a.id);
      const checkins = db.checkin_logs.filter(c => c.attendee_id === a.id);
      return { ...a, payment, checkin: checkins.length > 0 ? checkins[checkins.length - 1] : undefined };
    });
  }

  return all.filter(a => {
    if (params.eventId && params.eventId !== 'all' && a.event_id !== params.eventId) return false;
    if (params.search) {
      const q = params.search.toLowerCase();
      if (
        !a.full_name.toLowerCase().includes(q) &&
        !a.email.toLowerCase().includes(q) &&
        !a.registration_id.toLowerCase().includes(q) &&
        !a.ticket_number.toLowerCase().includes(q) &&
        !(a.organization || '').toLowerCase().includes(q)
      ) return false;
    }
    if (params.category && params.category !== 'all' && a.ticket_category !== params.category) return false;
    if (params.paymentStatus && params.paymentStatus !== 'all') {
      if (!a.payment || a.payment.status !== params.paymentStatus) return false;
    }
    if (params.checkinStatus && params.checkinStatus !== 'all') {
      const isChecked = !!(a.checkin && a.checkin.is_valid);
      if (params.checkinStatus === 'checked_in' && !isChecked) return false;
      if (params.checkinStatus === 'not_checked_in' && isChecked) return false;
    }
    return true;
  });
}

/**
 * Approve payment — updates status to paid AND sends confirmation email
 */
export async function approvePayment(attendeeId: string, approvedBy = 'Super Admin'): Promise<boolean> {
  if (isSupabaseConfigured && supabaseClient) {
    const { error } = await supabaseClient.from('payments').update({
      status: 'paid',
      approved_by: '11111111-1111-1111-1111-111111111111',
      approved_at: new Date().toISOString(),
    }).eq('attendee_id', attendeeId);
    if (error) throw error;
  } else {
    const db = readMockDb();
    const payment = db.payments.find(p => p.attendee_id === attendeeId);
    if (payment) {
      payment.status = 'paid';
      payment.approved_at = new Date().toISOString();
      writeMockDb(db);
    }
  }

  // Send payment confirmed email
  try {
    const attendee = await getAttendee(attendeeId);
    if (attendee) {
      const event = attendee.event ?? (await getEvent(attendee.event_id)) ?? undefined;
      await sendPaymentConfirmedEmail(attendee, event);
    }
  } catch (emailErr) {
    console.error('Payment confirmed email failed (non-fatal):', emailErr);
  }

  return true;
}

export async function deleteAttendee(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabaseClient) {
    const { error } = await supabaseClient.from('attendees').delete().eq('id', id);
    if (error) throw error;
  } else {
    const db = readMockDb();
    db.attendees = db.attendees.filter(a => a.id !== id);
    db.payments = db.payments.filter(p => p.attendee_id !== id);
    db.checkin_logs = db.checkin_logs.filter(c => c.attendee_id !== id);
    db.email_logs = db.email_logs.filter(e => e.attendee_id !== id);
    writeMockDb(db);
  }
  return true;
}

// ─── UPLOADS (Excel/CSV) METADATA ───────────────────────────────────────
export async function saveUploadedFileMetadata(opts: { filename: string; path: string; uploaded_by?: string; event_id?: string }) {
  if (isSupabaseConfigured && supabaseClient) {
    // For Supabase-enabled setups, storing metadata in a dedicated table is recommended.
    try {
      const id = `upl-${Date.now()}`;
      const { data, error } = await supabaseClient.from('uploads').insert({ id, filename: opts.filename, path: opts.path, uploaded_by: opts.uploaded_by || null, event_id: opts.event_id || null, uploaded_at: new Date().toISOString() }).select().single();
      if (error) throw error;
      return data;
    } catch (err) {
      console.error('Supabase upload metadata save failed:', err);
    }
  }

  const db = readMockDb();
  if (!db.uploads) db.uploads = [];
  const entry = { id: `upl-${Date.now()}`, filename: opts.filename, path: opts.path, uploaded_at: new Date().toISOString(), uploaded_by: opts.uploaded_by, event_id: opts.event_id };
  db.uploads.push(entry as any);
  writeMockDb(db);
  return entry;
}

export async function getUploadedFiles() {
  if (isSupabaseConfigured && supabaseClient) {
    try {
      const { data, error } = await supabaseClient.from('uploads').select('*').order('uploaded_at', { ascending: false });
      if (error) throw error;
      return data || [];
    } catch (err) {
      console.error('Supabase list uploads failed:', err);
      return [];
    }
  }
  const db = readMockDb();
  return db.uploads || [];
}

const SYNC_SETTINGS_PATH = path.join(process.cwd(), 'src', 'lib', 'sync_settings.json');

export async function getSyncSettings() {
  try {
    if (fs.existsSync(SYNC_SETTINGS_PATH)) {
      const data = fs.readFileSync(SYNC_SETTINGS_PATH, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error reading sync settings:', error);
  }
  return {
    host: "",
    port: 5432,
    database: "",
    user: "",
    password: "",
    database_url: "",
    ssl: false,
    query: "SELECT * FROM registrations WHERE payment_status = 'paid'",
    mappings: {
      full_name: "full_name",
      email: "email",
      phone: "phone",
      organization: "organization",
      position: "position",
      ticket_category: "ticket_category",
      amount: "amount",
      payment_method: "payment_method",
      transaction_reference: "transaction_reference"
    },
    default_category: "standard",
    default_gender: "other",
    send_email: true
  };
}

export async function saveSyncSettings(settings: any) {
  try {
    fs.mkdirSync(path.dirname(SYNC_SETTINGS_PATH), { recursive: true });
    fs.writeFileSync(SYNC_SETTINGS_PATH, JSON.stringify(settings, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error writing sync settings:', error);
    return false;
  }
}

