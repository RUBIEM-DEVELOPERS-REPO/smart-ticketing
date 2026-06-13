import { NextRequest, NextResponse } from 'next/server';
import { sendTicketEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const to = url.searchParams.get('to');

    // Minimal mock attendee
    const attendee = {
      id: 'test-1',
      registration_id: `TEST-${Date.now()}`,
      ticket_number: 'TST-0001',
      serial_number: 99999,
      full_name: 'Test Recipient',
      gender: 'other',
      phone: process.env.SMTP_USER ?? process.env.EMAIL_HOST_USER ?? 'test@example.com',
      email: to ?? (process.env.SMTP_USER ?? process.env.EMAIL_HOST_USER ?? 'test@example.com'),
      country: 'Zimbabwe',
      city: 'Harare',
      event_id: 'evt-test',
      ticket_category: 'standard',
      attendance_days: ['Day 1'],
      preferred_sessions: [],
      qr_token: 'TEST-TOKEN',
      created_at: new Date().toISOString(),
    } as any;

    const event = {
      id: 'evt-test',
      name: process.env.NEXT_PUBLIC_APP_NAME ?? 'AI SUMMIT (Test)',
      venue: 'Test Venue',
      city: 'Harare',
      country: 'Zimbabwe',
      start_date: new Date().toISOString().slice(0,10),
      end_date: new Date().toISOString().slice(0,10),
      valid_from: new Date().toISOString(),
      valid_until: new Date().toISOString(),
      is_active: true,
      created_at: new Date().toISOString(),
    } as any;

    const result = await sendTicketEmail(attendee, event);
    return NextResponse.json({ success: result.success, id: result.id, error: result.error });
  } catch (err: any) {
    console.error('Test mail route error:', err);
    return NextResponse.json({ success: false, error: err?.message ?? 'Unknown error' }, { status: 500 });
  }
}
