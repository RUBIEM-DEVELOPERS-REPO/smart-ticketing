import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';
import { Attendee, Event, EmailLog, EmailStatus } from '@/types';

const resendApiKey = process.env.RESEND_API_KEY;
const resendFromEmail = process.env.RESEND_FROM_EMAIL ?? 'noreply@aiinstituteafrica.com';

interface EmailAttachment {
  filename: string;
  content?: Buffer;
  cid?: string;
  contentType?: string;
  data?: string;
}

const isResendConfigured = !!resendApiKey && resendApiKey !== 'your_resend_api_key';

const resend = isResendConfigured ? new Resend(resendApiKey) : null;

// ─── SMTP (nodemailer) Configuration ────────────────────────────────────────
const smtpHost = process.env.SMTP_HOST ?? process.env.EMAIL_HOST;
const smtpPort = parseInt(process.env.SMTP_PORT ?? process.env.EMAIL_PORT ?? '587', 10);
const smtpUser = process.env.SMTP_USER ?? process.env.EMAIL_HOST_USER;
const smtpPass = process.env.SMTP_PASS ?? process.env.EMAIL_HOST_PASSWORD;
const smtpFrom = process.env.SMTP_FROM ?? resendFromEmail ?? process.env.DEFAULT_FROM_EMAIL;
const smtpUseTls = (process.env.SMTP_USE_TLS ?? process.env.EMAIL_USE_TLS ?? 'false').toLowerCase() === 'true';
import { buildQRPayload, generateQRCodeDataURL, generateQRCodeBuffer } from '@/lib/qr';

const isSmtpConfigured = !!smtpHost && !!smtpUser && !!smtpPass;

function createSmtpTransport() {
  return nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    requireTLS: smtpUseTls,
    auth: { user: smtpUser, pass: smtpPass },
    tls: { rejectUnauthorized: false },
  });
}

// Mock Mailbox configuration
const MOCK_MAILBOX_PATH = path.join(process.cwd(), 'src', 'lib', 'mock_mailbox.json');

export interface SimulatedEmail {
  id: string;
  to: string;
  from: string;
  subject: string;
  html: string;
  sentAt: string;
  attendeeName: string;
  registrationId: string;
  ticketCategory: string;
  emailType: 'registration' | 'payment_confirmed' | 'general';
}

// Helper: Read mock mailbox
export function readMockMailbox(): SimulatedEmail[] {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('aia_mock_mailbox');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  try {
    if (!fs.existsSync(MOCK_MAILBOX_PATH)) {
      fs.writeFileSync(MOCK_MAILBOX_PATH, JSON.stringify([], null, 2), 'utf8');
      return [];
    }
    const data = fs.readFileSync(MOCK_MAILBOX_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading mock mailbox file:', error);
    return [];
  }
}

// Helper: Write mock mailbox
function writeMockMailbox(mailbox: SimulatedEmail[]) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('aia_mock_mailbox', JSON.stringify(mailbox));
    } catch (e) {
      console.error('LocalStorage write failed:', e);
    }
    return;
  }

  try {
    fs.mkdirSync(path.dirname(MOCK_MAILBOX_PATH), { recursive: true });
    fs.writeFileSync(MOCK_MAILBOX_PATH, JSON.stringify(mailbox, null, 2), 'utf8');
  } catch (error) {
    console.error('Error writing mock mailbox file:', error);
  }
}

// Clear mock mailbox (admin action)
export function clearMockMailbox() {
  writeMockMailbox([]);
}

// Helper: Format a date nicely
function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-GB', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
  } catch {
    return iso;
  }
}

// Helper: Format date and time nicely
function formatDateTime(iso: string | undefined): string {
  if (!iso) return 'N/A';
  try {
    return new Date(iso).toLocaleString('en-GB', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  } catch {
    return iso;
  }
}

// Helper: Category accent colour
function categoryColor(cat: string): string {
  const map: Record<string, string> = {
    vip: '#F59E0B', student: '#3B82F6', speaker: '#7C3AED',
    sponsor: '#10B981', exhibitor: '#F97316', media: '#6B7280'
  };
  return map[cat] ?? '#06B6D4';
}

/**
 * Builds the premium HTML ticket email template
 */
async function buildTicketEmailHtml(
  attendee: Attendee,
  ticketUrl: string,
  event: Event | undefined,
  emailType: 'registration' | 'payment_confirmed'
): Promise<{ html: string; attachments: EmailAttachment[] }> {
  const accentColor = categoryColor(attendee.ticket_category);
  const eventName = event?.name ?? 'AI FOR NATIONAL TRANSFORMATION SUMMIT';
  const venue = event?.venue ?? 'Conference Venue';
  const city = event?.city ?? 'TBC';
  const country = event?.country ?? '';
  const startDate = event?.start_date ? formatDate(event.start_date) : 'August 12, 2026';
  const endDate = event?.end_date ? formatDate(event.end_date) : 'August 14, 2026';
  const validFrom = event?.valid_from ? formatDate(event.valid_from) : startDate;
  const validUntil = event?.valid_until ? formatDate(event.valid_until) : endDate;
  const contactEmail = event?.contact_email ?? 'info@aiinstituteafrica.com';
  const issuedAt = formatDateTime(attendee.created_at);
  const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/verify/${attendee.qr_token}`;
  const qrToken = attendee.qr_token ?? 'N/A';

  const isPaid = emailType === 'payment_confirmed';
  const headerText = isPaid
    ? '🎉 THANK YOU — YOUR QR TICKET PASS IS READY'
    : '🎉 THANK YOU — YOUR TICKET PASS IS GENERATED';
  const introParagraph = isPaid
    ? `Congratulations, <strong>${attendee.full_name}</strong>! Your payment has been confirmed and your ticket pass was generated successfully. Your QR ticket is ready for gate access.`
    : `Thank you, <strong>${attendee.full_name}</strong>! Your registration is confirmed and your ticket pass has been generated successfully. Your QR ticket is ready for gate access.`;

  // Build summits array from all registered events (multi-summit support)
  const summitEntries = [
    ...(attendee.events || []).filter(ae => ae.event).map(ae => ae.event!),
  ];
  if (attendee.event && !summitEntries.some((ev) => ev.id === attendee.event!.id)) {
    summitEntries.unshift(attendee.event);
  }

  const isMultiSummit = summitEntries.length > 1;
  const primaryEvent = summitEntries[0];
  const allStartDates = summitEntries.map((ev) => ev.start_date).filter(Boolean);
  const allEndDates = summitEntries.map((ev) => ev.end_date || ev.start_date).filter(Boolean);
  const earliestStart = allStartDates.length
    ? allStartDates.reduce((prev, next) => (new Date(prev).getTime() <= new Date(next).getTime() ? prev : next))
    : primaryEvent?.start_date ?? '';
  const latestEnd = allEndDates.length
    ? allEndDates.reduce((prev, next) => (new Date(prev).getTime() >= new Date(next).getTime() ? prev : next))
    : primaryEvent?.end_date ?? '';
  const validFromIso = summitEntries
    .map((ev) => ev.valid_from)
    .filter(Boolean)
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0] ?? primaryEvent?.valid_from ?? '';
  const validUntilIso = summitEntries
    .map((ev) => ev.valid_until)
    .filter(Boolean)
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0] ?? primaryEvent?.valid_until ?? '';
  const combinedLocations = Array.from(
    new Set(
      summitEntries
        .map((ev) => [ev.venue, ev.city, ev.country].filter(Boolean).join(', '))
        .filter(Boolean)
    )
  );
  const combinedVenue = combinedLocations.length === 1 ? combinedLocations[0] : combinedLocations.join(' • ');
  const displayEventName = summitEntries.length > 0
    ? summitEntries.map((ev) => ev.name).join(' • ')
    : primaryEvent?.name ?? eventName;
  const eventDatesDisplay = earliestStart && latestEnd
    ? `${formatDate(earliestStart)} to ${formatDate(latestEnd)}`
    : `${startDate} to ${endDate}`;
  const validFromLabel = validFromIso ? formatDate(validFromIso) : eventDatesDisplay;
  const validUntilLabel = validUntilIso ? formatDate(validUntilIso) : eventDatesDisplay;
  const eventListMarkup = summitEntries
    .map((ev) =>
      `<div style="margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,0.08);">
         <div style="font-size:13px;font-weight:700;color:#ffffff;">${ev.name}</div>
         <div style="font-size:12px;color:#9ca3af;">${formatDate(ev.start_date)} – ${formatDate(ev.end_date)}</div>
         <div style="font-size:11px;color:#6b7280;margin-top:4px;">${ev.venue}, ${ev.city}${ev.country ? `, ${ev.country}` : ''}</div>
       </div>`
    )
    .join('');

  const summitsForQR = summitEntries.map((ev) => ({
    name: ev.name,
    startDate: ev.start_date,
    endDate: ev.end_date,
    venue: ev.venue,
  }));

  // Build QR payload and generate an inline attachment for email delivery
  const qrPayload = buildQRPayload({
    registrationId: attendee.registration_id,
    fullName: attendee.full_name,
    ticketType: attendee.ticket_category,
    eventName: displayEventName,
    token: qrToken,
    validFrom: validFromIso || undefined,
    validUntil: validUntilIso || undefined,
    summits: summitsForQR.length > 0 ? summitsForQR : undefined,
  });

  const inlineCid = 'ticket-qr-code@aia';
  let qrDataUrl = '';
  let qrBuffer: Buffer | null = null;
  try {
    qrBuffer = await generateQRCodeBuffer(qrPayload);
    qrDataUrl = await generateQRCodeDataURL(qrPayload);
  } catch (e) {
    console.error('QR code generation failed for email:', e);
  }

  const qrImageMarkup = qrBuffer
    ? `<img src="cid:${inlineCid}" alt="QR code" style="width:160px;height:160px;border-radius:8px;background:#fff;padding:6px;" />`
    : qrDataUrl
      ? `<img src="${qrDataUrl}" alt="QR code" style="width:160px;height:160px;border-radius:8px;background:#fff;padding:6px;" />`
      : `<span style="word-break:break-all;">${qrToken}</span>`;

  const attachments: EmailAttachment[] = qrBuffer
    ? [{
        filename: 'ticket-qr-code.png',
        content: qrBuffer,
        cid: inlineCid,
        contentType: 'image/png',
        data: qrBuffer.toString('base64')
      }]
    : [];

  return {
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${displayEventName} — Your Ticket</title>
</head>
<body style="margin:0;padding:0;background:#030712;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#030712;padding:30px 10px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#0b1329;border-radius:20px;overflow:hidden;border:1px solid #1f2937;box-shadow:0 20px 60px rgba(0,0,0,0.6);">
        
        <!-- TOP ACCENT BAR -->
        <tr><td style="background:linear-gradient(90deg,${accentColor},#3b82f6,#7c3aed);height:4px;"></td></tr>

        <!-- HEADER -->
        <tr>
          <td style="background:linear-gradient(135deg,#0e1e38 0%,#030712 100%);padding:35px 30px;text-align:center;border-bottom:1px solid #1f2937;">
            <div style="font-size:28px;font-weight:900;color:${accentColor};letter-spacing:3px;margin-bottom:6px;">AI SUMMIT</div>
            <div style="font-size:11px;color:#6b7280;letter-spacing:2px;text-transform:uppercase;">${displayEventName}</div>
          </td>
        </tr>

        <!-- STATUS BANNER -->
        <tr>
          <td style="padding:0 30px;">
            <div style="margin:25px 0 0;background:rgba(59,130,246,0.08);border:1px solid rgba(59,130,246,0.24);border-radius:12px;padding:14px 20px;text-align:center;">
              <span style="font-size:13px;font-weight:800;color:#60a5fa;letter-spacing:1px;">${headerText}</span>
            </div>
          </td>
        </tr>

        <!-- INTRO TEXT -->
        <tr>
          <td style="padding:25px 30px 0;color:#d1d5db;font-size:15px;line-height:1.7;">
            <p style="margin:0;">${introParagraph}</p>
          </td>
        </tr>

        <!-- TICKET CARD -->
        <tr>
          <td style="padding:25px 30px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#030712;border:1px dashed #374151;border-radius:16px;overflow:hidden;">
              <!-- Ticket top bar -->
              <tr><td style="background:${accentColor};height:3px;"></td></tr>
              <tr>
                <td style="padding:25px;">
                  <!-- Category badge -->
                  <div style="display:inline-block;padding:5px 16px;background:${accentColor}22;color:${accentColor};border:1px solid ${accentColor}55;border-radius:999px;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:2px;margin-bottom:15px;">${attendee.ticket_category.toUpperCase()} PASS</div>
                  
                  <!-- Attendee Name -->
                  <div style="font-size:22px;font-weight:900;color:#ffffff;margin-bottom:4px;">${attendee.full_name}</div>
                  <div style="font-size:13px;color:#6b7280;margin-bottom:20px;">${attendee.organization ?? 'Independent Attendee'}${attendee.position ? ` · ${attendee.position}` : ''}</div>
                  
                  <!-- Details Grid -->
                  <table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #1f2937;padding-top:20px;">
                    <tr>
                      <td style="width:50%;padding-right:15px;vertical-align:top;padding-top:15px;">
                        <div style="font-size:9px;color:#4b5563;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;">Registration ID</div>
                        <div style="font-size:14px;font-weight:700;color:${accentColor};">${attendee.registration_id}</div>
                      </td>
                      <td style="width:50%;padding-left:15px;vertical-align:top;padding-top:15px;">
                        <div style="font-size:9px;color:#4b5563;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;">Ticket Number</div>
                        <div style="font-size:14px;font-weight:700;color:#ffffff;">${attendee.ticket_number}</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="width:50%;padding-right:15px;vertical-align:top;padding-top:15px;">
                        <div style="font-size:9px;color:#4b5563;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;">Event Dates</div>
                        <div style="font-size:12px;font-weight:600;color:#d1d5db;">${eventDatesDisplay}</div>
                        ${isMultiSummit ? `<div style="font-size:11px;color:#6b7280;margin-top:8px;line-height:1.6;">${summitEntries
                          .map((ev) => `${ev.name}: ${formatDate(ev.start_date)} – ${formatDate(ev.end_date)}`)
                          .join('<br />')}</div>` : ''}
                      </td>
                      <td style="width:50%;padding-left:15px;vertical-align:top;padding-top:15px;">
                        <div style="font-size:9px;color:#4b5563;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;">Venue</div>
                        <div style="font-size:12px;font-weight:600;color:#d1d5db;">${combinedVenue}</div>
                      </td>
                    </tr>
                    <tr>
                      <td colspan="2" style="padding-top:15px;">
                        <div style="background:rgba(6,182,212,0.08);border:1px solid rgba(6,182,212,0.2);border-radius:10px;padding:12px 15px;">
                          <div style="font-size:9px;color:#4b5563;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">⏱ Ticket Validity Period</div>
                          <div style="font-size:12px;font-weight:700;color:#06b6d4;">${validFromLabel} → ${validUntilLabel}</div>
                          <div style="font-size:10px;color:#6b7280;margin-top:3px;">Present this pass within the validity window at the gate scanner.</div>
                        </div>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        ${isMultiSummit ? `
        <tr>
          <td style="padding:0 30px 20px;color:#d1d5db;">
            <div style="background:#111827;border:1px solid #1f2937;border-radius:16px;padding:20px;">
              <div style="font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:1px;margin-bottom:12px;font-weight:800;">Events Included</div>
              ${eventListMarkup}
            </div>
          </td>
        </tr>
        ` : ''}

        <!-- QR PAYLOAD DETAILS -->
        <tr>
          <td style="padding:0 30px 20px;color:#d1d5db;">
            <div style="background:#111827;border:1px solid #1f2937;border-radius:16px;padding:20px;">
              <div style="font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:1px;margin-bottom:12px;font-weight:800;">QR Code Payload Details</div>
              <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;line-height:1.7;color:#e5e7eb;">
                <tr>
                  <td style="padding:5px 0; width:40%; color:#9ca3af;">Ticket Type</td>
                  <td style="padding:5px 0;color:#fff;font-weight:600;">${attendee.ticket_category}</td>
                </tr>
                <tr>
                  <td style="padding:5px 0;color:#9ca3af;">QR Code</td>
                  <td style="padding:5px 0;color:#fff;font-weight:600;">${qrImageMarkup}</td>
                </tr>
                <tr>
                  <td style="padding:5px 0;color:#9ca3af;">Verify Link</td>
                  <td style="padding:5px 0;color:#93c5fd;font-weight:600;word-break:break-all;"><a href="${verifyUrl}" style="color:#93c5fd;text-decoration:none;">${verifyUrl}</a></td>
                </tr>
                <tr>
                  <td style="padding:5px 0;color:#9ca3af;">Issued At</td>
                  <td style="padding:5px 0;color:#fff;font-weight:600;">${issuedAt}</td>
                </tr>
              </table>
            </div>
          </td>
        </tr>

        <!-- CTA BUTTON -->
        <tr>
          <td style="padding:5px 30px 30px;text-align:center;">
            <a href="${ticketUrl}" style="display:inline-block;background:linear-gradient(90deg,${accentColor},#3b82f6);color:#ffffff;font-weight:800;text-decoration:none;padding:16px 40px;border-radius:12px;font-size:13px;letter-spacing:1px;box-shadow:0 4px 20px rgba(6,182,212,0.4);">
              VIEW DIGITAL PASS &amp; QR CODE →
            </a>
            <p style="font-size:11px;color:#4b5563;margin-top:15px;">Present the QR code on your ticket page at the event entrance gate.</p>
          </td>
        </tr>

        <!-- FOOTER -->
        <tr>
          <td style="background:#030712;padding:20px 30px;text-align:center;border-top:1px solid #1f2937;">
            <div style="font-size:11px;color:#374151;">© 2026 ${displayEventName}. All rights reserved.</div>
            <div style="font-size:11px;color:#374151;margin-top:4px;">${combinedVenue ? `${combinedVenue} | ` : ''}${contactEmail}</div>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    attachments,
  };
}

/**
 * Sends a real email via Resend API or nodemailer SMTP.
 * Falls back to mock mailbox only when neither is configured.
 */
async function dispatchEmail(
  attendee: Attendee,
  subject: string,
  htmlContent: string,
  emailType: 'registration' | 'payment_confirmed',
  fromName?: string,
  attachments: EmailAttachment[] = []
): Promise<{ success: boolean; id?: string; error?: string }> {

  // ── 1. Resend API (primary) ──────────────────────────────────────────────
  if (isResendConfigured && resend) {
    try {
      const fromAddress = fromName
        ? `${fromName} <${resendFromEmail}>`
        : resendFromEmail;
      const resendAttachments: any[] = attachments
        .map((att) => ({
          type: att.contentType ?? 'application/octet-stream',
          name: att.filename,
          data: att.data ?? (att.content ? att.content.toString('base64') : ''),
          cid: att.cid,
        }))
        .filter((att) => !!att.data);

      const result = await resend.emails.send({
        from: fromAddress,
        to: attendee.email,
        subject,
        html: htmlContent,
        attachments: resendAttachments.length > 0 ? resendAttachments : undefined,
      });
      if (result.error) return { success: false, error: result.error.message };
      console.log(`[RESEND] Sent ${emailType} email to ${attendee.email} | id=${result.data?.id}`);
      return { success: true, id: result.data?.id };
    } catch (err: any) {
      console.error('Resend delivery failed:', err);
      return { success: false, error: err.message ?? 'Unknown Resend error' };
    }
  }

  // ── 2. SMTP via nodemailer (actual fallback) ──────────────────────────────
  if (isSmtpConfigured) {
    try {
      const transport = createSmtpTransport();
      const fromAddress = fromName
        ? `"${fromName}" <${smtpFrom}>`
        : smtpFrom;
      const info = await transport.sendMail({
        from: fromAddress,
        to: attendee.email,
        subject,
        html: htmlContent,
        attachments: attachments.map((att) => ({
          filename: att.filename,
          content: att.content,
          cid: att.cid,
          contentType: att.contentType,
        })),
      });
      console.log(`[SMTP] Sent ${emailType} email to ${attendee.email} | messageId=${info.messageId}`);
      return { success: true, id: info.messageId };
    } catch (err: any) {
      console.error('SMTP delivery failed:', err);
      return { success: false, error: err.message ?? 'Unknown SMTP error' };
    }
  }

  // ── 3. Mock mailbox (development only — no real credentials set) ──────────
  const mailbox = readMockMailbox();
  const newSimEmail: SimulatedEmail = {
    id: `email-${Date.now()}`,
    to: attendee.email,
    from: fromName ? `${fromName} <${resendFromEmail}>` : resendFromEmail,
    subject,
    html: htmlContent,
    sentAt: new Date().toISOString(),
    attendeeName: attendee.full_name,
    registrationId: attendee.registration_id,
    ticketCategory: attendee.ticket_category,
    emailType,
  };
  mailbox.unshift(newSimEmail);
  writeMockMailbox(mailbox);
  console.warn(`[MOCK EMAIL — no SMTP/Resend configured] type=${emailType} to: ${attendee.email} | Subject: ${subject}`);
  return { success: true, id: newSimEmail.id };
}

/**
 * Sends initial registration acknowledgement email (payment may still be pending).
 * The From name is set to the actual event name so recipients know what event they paid for.
 */
export async function sendTicketEmail(
  attendee: Attendee,
  event?: Event
): Promise<{ success: boolean; id?: string; error?: string }> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const ticketUrl = `${appUrl}/ticket/${attendee.registration_id}`;
  const eventName = attendee.events && attendee.events.length > 0
    ? attendee.events
        .map((ae) => ae.event?.name)
        .filter(Boolean)
        .join(' • ')
    : event?.name ?? 'AI FOR NATIONAL TRANSFORMATION SUMMIT 2026';
  const subject = `Thank You! Your QR Ticket Pass is Ready — ${eventName} | ${attendee.registration_id}`;
  const payload = await buildTicketEmailHtml(attendee, ticketUrl, event, 'registration');
  return dispatchEmail(attendee, subject, payload.html, 'registration', eventName, payload.attachments);
}

/**
 * Sends payment-approved email with fully activated ticket — triggered when admin approves payment.
 * The From name is set to the actual event name so recipients know what event the payment is for.
 */
export async function sendPaymentConfirmedEmail(
  attendee: Attendee,
  event?: Event
): Promise<{ success: boolean; id?: string; error?: string }> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const ticketUrl = `${appUrl}/ticket/${attendee.registration_id}`;
  const eventName = attendee.events && attendee.events.length > 0
    ? attendee.events
        .map((ae) => ae.event?.name)
        .filter(Boolean)
        .join(' • ')
    : event?.name ?? 'AI FOR NATIONAL TRANSFORMATION SUMMIT 2026';
  const subject = `🎉 Congratulations! Your Ticket is Active — ${eventName} | ${attendee.registration_id}`;
  const payload = await buildTicketEmailHtml(attendee, ticketUrl, event, 'payment_confirmed');
  return dispatchEmail(attendee, subject, payload.html, 'payment_confirmed', eventName, payload.attachments);
}
