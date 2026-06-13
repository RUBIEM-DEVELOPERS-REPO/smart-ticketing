import { NextRequest, NextResponse } from 'next/server';
import { addAttendeeEvents, getAttendee } from '@/lib/db';
import { ApiResponse } from '@/types';

export async function POST(req: NextRequest) {
  try {
    const { attendeeId, events } = await req.json();

    if (!attendeeId || !events || !Array.isArray(events) || events.length === 0) {
      return NextResponse.json<ApiResponse>({ success: false, error: 'Missing attendeeId or events payload.' }, { status: 400 });
    }

    await addAttendeeEvents(attendeeId, events);

    const updated = await getAttendee(attendeeId);

    return NextResponse.json<ApiResponse>({ success: true, data: { attendee: updated }, message: 'Attendee events attached.' });
  } catch (error: any) {
    console.error('Attach attendee events API Error:', error);
    return NextResponse.json<ApiResponse>({ success: false, error: error.message || 'Failed to attach attendee events.' }, { status: 500 });
  }
}
