import { NextRequest, NextResponse } from 'next/server';
import { readMockMailbox } from '@/lib/email';
import { ApiResponse } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const registrationId = searchParams.get('registrationId');

    const emails = readMockMailbox();

    if (registrationId) {
      const filtered = emails.filter((e: any) => e.registrationId === registrationId);
      return NextResponse.json<ApiResponse>({
        success: true,
        data: filtered
      });
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: emails
    });
  } catch (error: any) {
    console.error('Mailbox GET Error:', error);
    return NextResponse.json<ApiResponse>({
      success: false,
      error: error.message || 'An unexpected error occurred while fetching emails.'
    }, { status: 500 });
  }
}
