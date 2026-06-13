import { NextRequest, NextResponse } from 'next/server';
import { getEvents, createEvent, updateEvent, deleteEvent } from '@/lib/db';
import { ApiResponse, EventFormData } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const list = await getEvents();
    return NextResponse.json<ApiResponse>({
      success: true,
      data: list
    });
  } catch (error: any) {
    console.error('Events GET API Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'Error loading events list.'
    }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as EventFormData;

    if (!body.name || !body.venue || !body.start_date || !body.end_date) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: 'Missing required event fields (name, venue, start_date, end_date).'
      }, { status: 400 });
    }

    const event = await createEvent(body);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: event,
      message: 'Event successfully created.'
    });
  } catch (error: any) {
    console.error('Event POST API Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'Error creating event.'
    }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, ...formData } = body;

    if (!id) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: 'Missing required event ID.'
      }, { status: 400 });
    }

    const event = await updateEvent(id, formData);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: event,
      message: 'Event successfully updated.'
    });
  } catch (error: any) {
    console.error('Event PATCH API Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'Error updating event.'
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
        error: 'Missing required event ID parameter.'
      }, { status: 400 });
    }

    const success = await deleteEvent(id);

    return NextResponse.json<ApiResponse>({
      success: success,
      message: 'Event successfully deleted.'
    });
  } catch (error: any) {
    console.error('Event DELETE API Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'Error deleting event.'
    }, { status: 500 });
  }
}
