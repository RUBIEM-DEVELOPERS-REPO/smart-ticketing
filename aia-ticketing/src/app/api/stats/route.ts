import { NextRequest, NextResponse } from 'next/server';
import { getDashboardStats, approvePayment, getAttendee, disconnectDatabase, reconnectDatabase, getDbStatus } from '@/lib/db';
import { sendTicketEmail, sendPaymentConfirmedEmail } from '@/lib/email';
import { ApiResponse } from '@/types';

/**
 * GET Handler: Fetches dashboard stats and metrics
 */
export async function GET(req: NextRequest) {
  try {
    const statsData = await getDashboardStats();
    return NextResponse.json<ApiResponse>({
      success: true,
      data: statsData
    });
  } catch (error: any) {
    console.error('Stats API Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'Error loading dashboard statistics.'
    }, { status: 500 });
  }
}

/**
 * PATCH Handler: Manually approves payments
 */
export async function PATCH(req: NextRequest) {
  try {
    const { attendeeId } = await req.json();

    if (!attendeeId) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: 'Missing attendeeId for payment approval.'
      }, { status: 400 });
    }

    // 1. Update payment status in database
    await approvePayment(attendeeId);

    // 2. Load attendee and send their ticket email immediately upon approval
    const attendee = await getAttendee(attendeeId);
    
    if (attendee) {
      try {
        await sendPaymentConfirmedEmail(attendee);
      } catch (err) {
        console.error('Bypass email dispatch error:', err);
      }
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Payment approved, pass activated, and email dispatched.'
    });

  } catch (error: any) {
    console.error('Stats PATCH Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'An error occurred during administrative bypass.'
    }, { status: 500 });
  }
}

/**
 * POST Handler: Manages database connection (disconnect/reconnect)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'disconnect') {
      const result = await disconnectDatabase();
      return NextResponse.json<ApiResponse>({
        success: result.success,
        message: result.message,
        data: await getDbStatus()
      }, { status: result.success ? 200 : 400 });
    }

    if (action === 'reconnect') {
      const result = await reconnectDatabase();
      return NextResponse.json<ApiResponse>({
        success: result.success,
        message: result.message,
        data: await getDbStatus()
      }, { status: result.success ? 200 : 400 });
    }

    if (action === 'status') {
      const status = await getDbStatus();
      return NextResponse.json<ApiResponse>({
        success: true,
        data: status
      });
    }

    return NextResponse.json<ApiResponse>({
      success: false,
      error: 'Invalid action. Use: disconnect, reconnect, or status'
    }, { status: 400 });

  } catch (error: any) {
    console.error('Database action error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'Unknown error'
    }, { status: 500 });
  }
}
