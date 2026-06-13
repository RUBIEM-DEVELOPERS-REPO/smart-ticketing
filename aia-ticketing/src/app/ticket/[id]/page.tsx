import React from 'react';
import Link from 'next/link';
import { getAttendee } from '@/lib/db';
import { buildQRPayload, generateQRCodeDataURL } from '@/lib/qr';
import TicketClient from './TicketClient';
import { AlertCircle } from 'lucide-react';

// Always render at request time — never statically prerendered at build
export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TicketPage({ params }: PageProps) {
  const { id } = await params;

  // Guard: build-time or missing param
  if (!id) {
    return null;
  }

  const attendee = await getAttendee(id);

  if (!attendee) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-20 px-6 max-w-md mx-auto text-center font-mono">
        <div className="w-16 h-16 rounded-full bg-red-50 border border-red-200 text-red-650 flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-space font-black text-slate-900 mb-2 uppercase tracking-widest">PASS NOT FOUND</h2>
        <p className="text-xs text-slate-500 font-sans leading-relaxed mb-8">
          The Registration ID <span className="text-red-600 font-mono font-bold">{id}</span> does not match any registered seats. Please check your spelling or verify payment settlement with the admin council.
        </p>
        <div className="flex flex-col gap-3 w-full">
          <Link 
            href="/register" 
            className="w-full bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold py-3.5 px-6 rounded-xl hover:scale-102 transition-transform shadow-md"
          >
            REGISTER NEW SEAT
          </Link>
          <Link 
            href="/" 
            className="w-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold py-3.5 px-6 rounded-xl transition-all shadow-xs"
          >
            RETURN HOME
          </Link>
        </div>
      </div>
    );
  }

  // Build secure QR payload using the attendee's linked event(s)
  const eventName = attendee.event?.name ?? 'SMART EVENT SUMMIT';
  
  // Build summits array from all registered events, including base attendee.event for imported delegates
  const summitEntries = [
    ...(attendee.events || []).filter(ae => ae.event).map(ae => ae.event!),
  ];

  if (attendee.event && !summitEntries.some((ev) => ev.id === attendee.event!.id)) {
    summitEntries.unshift(attendee.event);
  }

  const summitsForQR = summitEntries.map((event) => ({
    name: event.name,
    startDate: event.start_date,
    endDate: event.end_date,
    venue: event.venue,
  }));

  const qrPayload = buildQRPayload({
    registrationId: attendee.registration_id,
    fullName: attendee.full_name,
    ticketType: attendee.ticket_category,
    eventName: eventName,
    token: attendee.qr_token,
    summits: summitsForQR.length > 0 ? summitsForQR : undefined,
  });

  // Generate QR Code PNG
  const qrCodeUrl = await generateQRCodeDataURL(qrPayload);

  return (
    <TicketClient 
      attendee={attendee} 
      qrCodeUrl={qrCodeUrl} 
    />
  );
}
