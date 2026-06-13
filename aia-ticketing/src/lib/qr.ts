import QRCode from 'qrcode';
import crypto from 'crypto';

const SECRET_KEY = process.env.QR_SECRET_KEY ?? 'aia-summit-secret-key-2026';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

/**
 * Signs a registration ID to create a tamper-proof QR token
 */
export function generateQRToken(registrationId: string): string {
  return crypto
    .createHmac('sha256', SECRET_KEY)
    .update(registrationId)
    .digest('hex');
}

/**
 * Verifies a QR token is valid for a given registration ID
 */
export function verifyQRToken(registrationId: string, token: string): boolean {
  const expected = generateQRToken(registrationId);
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'hex'),
      Buffer.from(token, 'hex')
    );
  } catch {
    return false;
  }
}

/**
 * Builds the QR payload object — includes validity window and multi-summit support
 */
export function buildQRPayload(params: {
  registrationId: string;
  fullName: string;
  ticketType: string;
  eventName: string;
  token: string;
  validFrom?: string;
  validUntil?: string;
  summits?: Array<{ name: string; startDate: string; endDate: string; venue: string }>;
}) {
  const basePayload: any = {
    id: params.registrationId,
    name: params.fullName,
    type: params.ticketType,
    event: params.eventName,
    token: params.token,
    valid_from: params.validFrom ?? null,
    valid_until: params.validUntil ?? null,
    verify: `${APP_URL}/verify/${params.token}`,
    issued: new Date().toISOString(),
  };

  // Add summits array if provided (multi-summit registration)
  if (params.summits && params.summits.length > 0) {
    basePayload.summits = params.summits.map(s => ({
      event: s.name,
      dates: formatDateRange(s.startDate, s.endDate),
      venue: s.venue,
    }));
  }

  return basePayload;
}

/**
 * Format date range for QR payload display
 */
function formatDateRange(start: string, end: string): string {
  if (!start) return 'TBC';
  const s = new Date(start);
  const e = end ? new Date(end) : new Date(start);
  const mo = s.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const startDay = s.getDate();
  const endDay = e.getDate();
  const year = s.getFullYear();

  if (s.toDateString() === e.toDateString()) {
    return `${mo} ${startDay}, ${year}`;
  }
  if (s.getMonth() === e.getMonth()) {
    return `${mo} ${startDay}-${endDay}, ${year}`;
  }
  const endMo = e.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  return `${mo} ${startDay} - ${endMo} ${endDay}, ${year}`;
}

/**
 * Checks if a ticket's validity window is currently active
 */
export function isTicketValidNow(validFrom?: string | null, validUntil?: string | null): {
  valid: boolean;
  reason?: string;
} {
  if (!validFrom && !validUntil) return { valid: true };
  const now = new Date();
  if (validFrom && new Date(validFrom) > now) {
    return { valid: false, reason: 'Ticket is not yet active.' };
  }
  if (validUntil && new Date(validUntil) < now) {
    return { valid: false, reason: 'Ticket has expired.' };
  }
  return { valid: true };
}

/**
 * Generates a high-resolution QR code as a data URL (PNG)
 */
export async function generateQRCodeDataURL(payload: object): Promise<string> {
  const data = JSON.stringify(payload);
  return QRCode.toDataURL(data, {
    width: 400,
    margin: 2,
    color: {
      dark: '#0B1120',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'H',
  });
}

/**
 * Generates QR code as a Buffer (for PDF embedding)
 */
export async function generateQRCodeBuffer(payload: object): Promise<Buffer> {
  const data = JSON.stringify(payload);
  return QRCode.toBuffer(data, {
    width: 400,
    margin: 2,
    color: {
      dark: '#0B1120',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'H',
  });
}
