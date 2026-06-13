import { NextRequest, NextResponse } from 'next/server';
import { getActiveEvents, setActiveEvent } from '@/lib/db';
import { ApiResponse } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const activeEvents = await getActiveEvents();
    return NextResponse.json<ApiResponse>({
      success: true,
      data: activeEvents
    });
  } catch (error: any) {
    console.error('Active Event GET API Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'Error loading the active events.'
    }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: 'Missing event ID to set as active.'
      }, { status: 400 });
    }

    const success = await setActiveEvent(id);

    return NextResponse.json<ApiResponse>({
      success: success,
      message: 'Event successfully activated.'
    });
  } catch (error: any) {
    console.error('Active Event PATCH API Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'Error toggling active event.'
    }, { status: 500 });
  }
}
