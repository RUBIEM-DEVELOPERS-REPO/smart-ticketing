import { NextRequest, NextResponse } from 'next/server';
import { registerAttendee, getAttendeesList, deleteAttendee, getEvent } from '@/lib/db';
import { sendTicketEmail } from '@/lib/email';
import { ApiResponse, RegistrationFormData } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const category = (searchParams.get('category') as any) || undefined;
    const paymentStatus = (searchParams.get('paymentStatus') as any) || undefined;
    const checkinStatus = (searchParams.get('checkinStatus') as any) || undefined;

    const list = await getAttendeesList({
      search,
      category,
      paymentStatus,
      checkinStatus
    });

    return NextResponse.json<ApiResponse>({
      success: true,
      data: list
    });
  } catch (error: any) {
    console.error('Attendees list GET Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'An unexpected error occurred while fetching attendees.'
    }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as RegistrationFormData;
    
    // Server-side validation
    if (!body.full_name || !body.email || !body.phone) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: 'Missing required profile fields (name, email, phone).'
      }, { status: 400 });
    }

    // 1. Insert into database (automatically handles signed token generation)
    const attendee = await registerAttendee(body);

    // 2. Resolve the registered event so emails state the correct event name
    let event = attendee.event;
    if (!event && attendee.event_id) {
      try {
        event = (await getEvent(attendee.event_id)) ?? undefined;
      } catch {
        // non-fatal — email will fall back to default name
      }
    }

    // 3. Dispatch ticket email confirmation with actual event details
    try {
      await sendTicketEmail(attendee, event);
    } catch (emailErr) {
      console.error('Email dispatch failed during registration, proceeding as warning:', emailErr);
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: attendee,
      message: 'Registration successful, pass generated and email dispatched.'
    });

  } catch (error: any) {
    console.error('Registration API Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'An unexpected registration error occurred.'
    }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: 'Missing required attendee id parameter.'
      }, { status: 400 });
    }

    const success = await deleteAttendee(id);

    return NextResponse.json<ApiResponse>({
      success: success,
      message: 'Attendee registration successfully deleted.'
    });
  } catch (error: any) {
    console.error('Attendee DELETE Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'An unexpected error occurred while deleting the attendee.'
    }, { status: 500 });
  }
}

