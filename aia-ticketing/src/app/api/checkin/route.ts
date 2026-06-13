import { NextRequest, NextResponse } from 'next/server';
import { getAttendee, getAttendeeByQRToken, checkInAttendee } from '@/lib/db';
import { verifyQRToken } from '@/lib/qr';
import { ApiResponse } from '@/types';

/**
 * GET Handler: Fetches attendee info by token or registrationId for inspection
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');
    const registrationId = searchParams.get('registrationId');

    if (!token && !registrationId) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: 'Missing query parameters token or registrationId.'
      }, { status: 400 });
    }

    let attendee = null;

    if (token) {
      attendee = await getAttendeeByQRToken(token);
    } else if (registrationId) {
      attendee = await getAttendee(registrationId);
    }

    if (!attendee) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: 'Ticket not found: Registration credentials invalid.'
      }, { status: 404 });
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { attendee }
    });

  } catch (error: any) {
    console.error('Checkin GET API Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'Error loading gate check-in data.'
    }, { status: 500 });
  }
}

/**
 * POST Handler: Executes check-in validation
 */
export async function POST(req: NextRequest) {
  try {
    const { token, registrationId, checkerName } = await req.json();

    if (!token && !registrationId) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: 'Missing security token or registration ID.'
      }, { status: 400 });
    }

    let attendee = null;

    if (token) {
      attendee = await getAttendeeByQRToken(token);
    } else if (registrationId) {
      attendee = await getAttendee(registrationId);
    }

    if (!attendee) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: 'Invalid ticket: Seat record not found.'
      }, { status: 404 });
    }

    // Cryptographic signature check (Only for QR scans containing token)
    if (token) {
      const isAuthentic = verifyQRToken(attendee.registration_id, token);
      if (!isAuthentic) {
        return NextResponse.json<ApiResponse>({
          success: false,
          error: 'Security Warning: Cryptographic signature mismatch! Ticket is cloned or tampered.'
        }, { status: 403 });
      }
    }

    // Call check-in database handler
    const checker = checkerName || 'Gate Scanner Lane';
    const checkinResult = await checkInAttendee(attendee.id, checker, token ? 'qr_scan' : 'manual');

    if (!checkinResult.success) {
      return NextResponse.json<ApiResponse>({
        success: false,
        error: checkinResult.message,
        data: {
          status: checkinResult.status,
          attendee
        }
      });
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      message: checkinResult.message,
      data: {
        status: 'verified',
        attendee: await getAttendee(attendee.id) // Return updated record
      }
    });

  } catch (error: any) {
    console.error('Checkin POST API Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'An error occurred during gate verification.'
    }, { status: 500 });
  }
}
