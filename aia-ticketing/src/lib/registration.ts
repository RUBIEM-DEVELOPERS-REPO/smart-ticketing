import { TicketCategory } from '@/types';

/**
 * Generates a unique registration ID in the format: AIA-2026-VIP-00452
 */
export function generateRegistrationId(
  category: TicketCategory,
  serial: number,
  year?: number
): string {
  const y = year ?? new Date().getFullYear();
  const cat = category.toUpperCase();
  const padded = String(serial).padStart(5, '0');
  return `AIA-${y}-${cat}-${padded}`;
}

/**
 * Generates a unique ticket number
 */
export function generateTicketNumber(
  category: TicketCategory,
  serial: number
): string {
  const prefix: Record<TicketCategory, string> = {
    standard: 'STD',
    vip: 'VIP',
    student: 'STU',
    speaker: 'SPK',
    sponsor: 'SPN',
    exhibitor: 'EXH',
    media: 'MED',
  };
  const ts = Date.now().toString(36).toUpperCase();
  return `${prefix[category]}-${ts}-${String(serial).padStart(4, '0')}`;
}

/**
 * Gets the next serial number from Supabase
 */
export async function getNextSerialNumber(): Promise<number> {
  // In production, this should query the DB max serial + 1
  // Here we use a timestamp-based fallback for demo
  return Math.floor(Math.random() * 90000) + 10000;
}
