'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Download, 
  Share2, 
  MapPin, 
  Calendar, 
  Cpu, 
  ShieldCheck, 
  CheckCircle,
  HelpCircle,
  Mail,
  Eye,
  AlertTriangle
} from 'lucide-react';
import { Attendee, EVENT_CONFIG, TICKET_CATEGORY_LABELS } from '@/types';
import { getTicketCategoryColor, getPaymentStatusColor, formatDateTime } from '@/lib/utils';
import jsPDF from 'jspdf';

interface TicketClientProps {
  attendee: Attendee;
  qrCodeUrl: string;
}

export default function TicketClient({ attendee, qrCodeUrl }: TicketClientProps) {
  const [downloading, setDownloading] = useState(false);
  const [showMailbox, setShowMailbox] = useState(false);
  const [mockEmails, setMockEmails] = useState<any[]>([]);
  const [showManage, setShowManage] = useState(false);
  const [activeEventsList, setActiveEventsList] = useState<any[]>([]);
  const [selectedEventMap, setSelectedEventMap] = useState<Record<string, { ticket_category: string }>>({});

const registeredSummits = (() => {
    const linkedSummits = (attendee.events || [])
      .filter((ae) => ae.event)
      .map((ae) => ({
        id: ae.event!.id,
        attendeeEventId: ae.id,
        event: ae.event!,
        ticket_category: ae.ticket_category,
        amount: ae.amount,
        currency: ae.currency,
      }));

    const baseEvent = attendee.event;
    if (baseEvent && !linkedSummits.some((entry) => entry.id === baseEvent.id)) {
      linkedSummits.unshift({
        id: baseEvent.id,
        attendeeEventId: `base-${baseEvent.id}`,
        event: baseEvent,
        ticket_category: attendee.ticket_category,
        amount: undefined,
        currency: undefined,
      });
    }

    return linkedSummits;
  })();

  const isMultiSummit = registeredSummits.length > 1;
  const allStartDates = registeredSummits
    .map((ae) => ae.event.start_date)
    .filter(Boolean);
  const allEndDates = registeredSummits
    .map((ae) => ae.event.end_date || ae.event.start_date)
    .filter(Boolean);
  const earliestDate = allStartDates.length ? allStartDates.reduce((prev, next) => (new Date(prev).getTime() <= new Date(next).getTime() ? prev : next)) : '';
  const latestDate = allEndDates.length ? allEndDates.reduce((prev, next) => (new Date(prev).getTime() >= new Date(next).getTime() ? prev : next)) : '';
  const uniqueVenues = Array.from(new Set(
    registeredSummits.map((ae) => [ae.event.venue, ae.event.city, ae.event.country].filter(Boolean).join(', ')))
  );
  const combinedVenue = uniqueVenues.length === 0 ? 'TBC' : uniqueVenues.join(' • ');

  const eventNames = registeredSummits.map((ae) => ae.event.name).join(' • ');
  const eventName = registeredSummits.length > 0
    ? eventNames
    : attendee.event?.name ?? 'SMART EVENT SUMMIT';
  const eventLocation = combinedVenue;

  // Format date range for display
  const formatEventDates = (start: string, end: string): string => {
    if (!start) return 'TBC';
    const s = new Date(start);
    const e = new Date(end);
    const opts: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric' };
    if (!end || s.toDateString() === e.toDateString()) {
      return s.toLocaleDateString('en-US', { ...opts, year: 'numeric' });
    }
    if (s.getMonth() === e.getMonth()) {
      return `${s.toLocaleDateString('en-US', opts)} - ${e.getDate()}, ${e.getFullYear()}`;
    }
    return `${s.toLocaleDateString('en-US', opts)} - ${e.toLocaleDateString('en-US', { ...opts, year: 'numeric' })}`;
  };

  const eventDatesDisplay = formatEventDates(earliestDate, latestDate);
  // Compact version for the PDF header line
  const eventDateCompact = (() => {
    if (!earliestDate) return 'DATE TBC';
    const s = new Date(earliestDate);
    const e = latestDate ? new Date(latestDate) : null;
    const mo = s.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    return e ? `${mo} ${s.getDate()}-${e.getDate()}, ${s.getFullYear()}` : `${mo} ${s.getDate()}, ${s.getFullYear()}`;
  })();

  const catColors = getTicketCategoryColor(attendee.ticket_category);
  const payColors = attendee.payment ? getPaymentStatusColor(attendee.payment.status) : { bg: 'bg-red-500/10', text: 'text-red-400', dot: 'bg-red-400' };

  // For attendees who have submitted a payment reference (pending) or been approved (paid)
  // we always show PAID with the amount — never expose the internal "pending" status to the holder
  const paymentStatus = attendee.payment?.status ?? 'pending';
  const paymentAmount = attendee.payment?.amount;
  const paymentCurrency = attendee.payment?.currency ?? 'USD';
  const isPaidOrPending = paymentStatus === 'paid' || paymentStatus === 'pending';
  const paymentDisplayLabel = isPaidOrPending
    ? paymentAmount
      ? `PAID \$${paymentAmount} ${paymentCurrency}`
      : 'PAID'
    : paymentStatus.toUpperCase();
  // Use green accent for paid/pending display
  const payDisplayColors = isPaidOrPending
    ? { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400' }
    : payColors;

  // Load mock mailbox emails to inspect locally
  const inspectMockMailbox = async () => {
    try {
      const res = await fetch(`/api/mailbox?registrationId=${attendee.registration_id}`);
      const data = await res.json();
      if (data.success && data.data) {
        setMockEmails(data.data);
      } else {
        // Fallback to local storage
        const stored = localStorage.getItem('aia_mock_mailbox');
        if (stored) {
          const emails = JSON.parse(stored);
          const filtered = emails.filter((e: any) => e.registrationId === attendee.registration_id);
          setMockEmails(filtered);
        }
      }
      setShowMailbox(true);
    } catch (e) {
      console.error(e);
      setShowMailbox(true);
    }
  };

  // Manage adding extra summit registrations for this attendee
  const openManage = async () => {
    setShowManage(true);
    try {
      const res = await fetch('/api/events/active');
      const data = await res.json();
      const events = Array.isArray(data.data) ? data.data : data.data ? [data.data] : [];
      setActiveEventsList(events);
      // pre-select any existing attendee.events
      const map: Record<string, { ticket_category: string }> = {};
      (attendee.events || []).forEach((ae: any) => {
        if (ae.event_id) map[ae.event_id] = { ticket_category: ae.ticket_category };
      });
      setSelectedEventMap(map);
    } catch (e) {
      console.error('Failed to load active events:', e);
    }
  };

  const toggleSelectEvent = (eventId: string) => {
    setSelectedEventMap(prev => {
      const out = { ...prev };
      if (out[eventId]) delete out[eventId];
      else out[eventId] = { ticket_category: 'standard' };
      return out;
    });
  };

  const handleTierForEvent = (eventId: string, tier: string) => {
    setSelectedEventMap(prev => ({ ...prev, [eventId]: { ticket_category: tier } }));
  };

  const submitAddEvents = async () => {
    const payload = Object.keys(selectedEventMap).map(eventId => ({ event_id: eventId, ticket_category: selectedEventMap[eventId].ticket_category }));
    if (payload.length === 0) return alert('Select at least one summit to attach.');
    try {
      const res = await fetch('/api/attendee/events', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendeeId: attendee.id, events: payload })
      });
      const data = await res.json();
      if (data.success) {
        // refresh to show updated summits
        window.location.reload();
      } else {
        alert(data.error || 'Failed to attach events.');
      }
    } catch (e) {
      console.error(e);
      alert('Network error while attaching events.');
    }
  };

  // Generate printable vertical badge PDF client-side
  const downloadPdfBadge = async () => {
    setDownloading(true);
    try {
      // 1. Initialize vertical A6 badge (105mm x 148mm)
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a6'
      });

      const width = doc.internal.pageSize.getWidth(); // 105mm
      const height = doc.internal.pageSize.getHeight(); // 148mm

      // 2. Background Fill (Cyber Light Slate)
      doc.setFillColor(248, 250, 252);
      doc.rect(0, 0, width, height, 'F');

      // 3. Top Accent Line (Vibrant print-friendly color matching tier)
      let r = 8, g = 145, b = 178; // Default standard Cyan (cyan-600)
      if (attendee.ticket_category === 'vip') { r = 180; g = 83; b = 9; } // VIP Gold (amber-700)
      else if (attendee.ticket_category === 'student') { r = 37; g = 99; b = 235; } // Student Blue (blue-600)
      else if (attendee.ticket_category === 'speaker') { r = 124; g = 58; b = 237; } // Speaker Purple (purple-600)
      else if (attendee.ticket_category === 'sponsor') { r = 5; g = 150; b = 105; } // Sponsor Emerald (emerald-600)
      
      doc.setFillColor(r, g, b);
      doc.rect(0, 0, width, 4, 'F');

      // 4. Header: Check if multi-summit
      const isMultiSummit = registeredSummits.length > 1;
      const headerText = isMultiSummit
        ? multiEventHeader.toUpperCase()
        : (eventName.length > 30 ? eventName.substring(0, 28).toUpperCase() + '...' : eventName.toUpperCase());
      
      doc.setTextColor(15, 23, 42); // dark slate
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(headerText, width / 2, 14, { align: 'center' });
      
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(71, 85, 105); // slate-600
      const subLine = `${uniqueVenues.length === 1 ? uniqueVenues[0].toUpperCase() : 'MULTIPLE VENUES'} | ${eventDateCompact}`;
      doc.text(subLine, width / 2, 19, { align: 'center' });

      // Fine dotted line
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.setLineDashPattern([1, 1], 0);
      doc.line(8, 22, width - 8, 22);
      doc.setLineDashPattern([], 0); // reset

      // 5. Large Tier Badge in Center
      doc.setFillColor(r, g, b, 0.1);
      doc.rect(15, 25, width - 30, 9, 'F');
      doc.setDrawColor(r, g, b);
      doc.rect(15, 25, width - 30, 9, 'S');

      doc.setTextColor(r, g, b);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(`${TICKET_CATEGORY_LABELS[attendee.ticket_category].toUpperCase()} PASS`, width / 2, 31, { align: 'center' });

      // 6. Attendee Details
      doc.setTextColor(15, 23, 42); // dark slate
      doc.setFontSize(12);
      doc.text(attendee.full_name, width / 2, 43, { align: 'center' });

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105); // slate-600
      doc.text(attendee.organization || 'Independent Attendee', width / 2, 48, { align: 'center' });

      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text(attendee.position || '', width / 2, 51.5, { align: 'center' });

      // 7. Multi-Summit Section (if applicable)
      let yOffset = 55;
      if (isMultiSummit) {
        doc.setFontSize(6);
        doc.setTextColor(100, 116, 139);
        doc.setFont('Helvetica', 'bold');
        doc.text('REGISTERED SUMMITS:', 10, yOffset);
        yOffset += 3;

        // List all registered summits, including the base event, so every selected event appears on the printable pass.
        const eventsToList = registeredSummits;
        const perItemHeight = eventsToList.length > 6 ? 2.2 : 2.8;
        const fontSize = eventsToList.length > 8 ? 4.5 : eventsToList.length > 6 ? 5 : 6;

        eventsToList.forEach((ae, idx) => {
          if (ae.event) {
            doc.setFontSize(fontSize);
            doc.setFont('Helvetica', 'bold');
            doc.setTextColor(r, g, b);
            const eventNameShort = ae.event.name.length > 28 ? ae.event.name.substring(0, 25) + '...' : ae.event.name;
            doc.text(`${idx + 1}. ${eventNameShort}`, 10, yOffset);
            yOffset += perItemHeight;

            doc.setFont('Helvetica', 'normal');
            doc.setTextColor(71, 85, 105);
            const s = new Date(ae.event.start_date);
            const e = ae.event.end_date ? new Date(ae.event.end_date) : s;
            const dateStr = s.toDateString() === e.toDateString()
              ? `${s.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}`
              : `${s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${e.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}`;
            doc.setFontSize(Math.max(4, fontSize - 1));
            doc.text(dateStr, 10, yOffset);
            yOffset += perItemHeight;
          }
        });
      }

      // 7. QR Code Embedding (adjusted position for multi-summit)
      // qrCodeUrl is a base64 png data URL
      const qrY = isMultiSummit ? 75 : 65;
      if (qrCodeUrl) {
        doc.addImage(qrCodeUrl, 'PNG', width / 2 - 18, qrY, 36, 36);
      }

      // 8. Bottom Footer Coordinates
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.line(8, 114, width - 8, 114);

      doc.setTextColor(15, 23, 42); // dark slate
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(7);
      doc.text(`REG ID: ${attendee.registration_id}`, 10, 120);

      // Compute payment label
      const pdfPayStatus = attendee.payment?.status ?? 'pending';
      const pdfPayAmount = attendee.payment?.amount;
      const pdfPayCurrency = attendee.payment?.currency ?? 'USD';
      const pdfIsPaidOrPending = pdfPayStatus === 'paid' || pdfPayStatus === 'pending';
      const pdfPayLabel = pdfIsPaidOrPending
        ? pdfPayAmount ? `PAID: $${pdfPayAmount}` : 'PAID'
        : pdfPayStatus.toUpperCase();

      // Colour the status text green for paid/pending, amber otherwise (using readable print-friendly tones)
      if (pdfIsPaidOrPending) {
        doc.setTextColor(4, 120, 87); // emerald-700
      } else {
        doc.setTextColor(180, 83, 9); // amber-700
      }
      doc.text(pdfPayLabel, width - 10, 120, { align: 'right' });
      doc.setTextColor(15, 23, 42); // reset to dark slate

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(6);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text('Mathematically signed & unique to holder', 10, 127);
      doc.text('Scan verification at gate validation lanes', 10, 130);
      
      // Fine bottom credits logo
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(r, g, b);
      const orgText = attendee.event?.website ?? 'SMART TICKETING PLATFORM';
      doc.text(orgText.toUpperCase(), width / 2, 140, { align: 'center' });

      // 9. Save PDF file
      doc.save(`AI-Summit-Badge-${attendee.registration_id}.pdf`);
    } catch (err) {
      console.error('PDF generation failed:', err);
      alert('Could not compile PDF pass. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto my-12 px-6">
      
      {/* Back button */}
      <div className="flex items-center justify-between mb-8">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-600 hover:text-cyan-500 transition-colors">
          <Calendar className="w-4 h-4" /> BACK TO PORTAL
        </Link>
        <button
          onClick={inspectMockMailbox}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-purple-600 hover:text-purple-500 bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-md transition-all"
        >
          <Mail className="w-3.5 h-3.5" /> INSPECT MOCK EMAIL
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* ================= LEFT SECTION: CYBER TICKET PASS BADGE ================= */}
        <div className="lg:col-span-5 flex flex-col items-center">
          
          {/* Glowing Chassis Wrapper */}
          <div className={`cyber-clip w-[300px] h-[450px] p-0.5 rounded-2xl relative overflow-hidden transition-all duration-500 ${
            attendee.ticket_category === 'vip' 
              ? 'glow-gold bg-gradient-to-b from-amber-300 via-transparent to-amber-100/50' 
              : attendee.ticket_category === 'student'
                ? 'glow-purple bg-gradient-to-b from-indigo-300 via-transparent to-indigo-100/50'
                : 'glow-cyan bg-gradient-to-b from-cyan-300 via-transparent to-cyan-100/50'
          }`}>
            
            {/* Animated Laser line across the badge */}
            <div className="absolute top-[2px] left-0 w-full h-full laser-line opacity-30 pointer-events-none z-20"></div>

            {/* Inner Badge Frame */}
            <div className="w-full h-full bg-white rounded-2xl p-6 flex flex-col justify-between items-center text-center relative z-10 border border-slate-200/50">
              
              {/* Header */}
              <div className="w-full">
                <div className="flex items-center justify-between font-mono text-[9px] text-slate-400 tracking-wider mb-2">
                  <span>{registeredSummits.length > 1 ? `${registeredSummits.length} EVENTS` : eventName.split(' ').slice(0,3).join(' ')}</span>
                  <span>VENUE DETAILS</span>
                </div>
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="font-space font-black text-slate-900 text-base tracking-widest leading-none">
                    {registeredSummits.length > 1 ? eventNames.split(' • ').slice(0, 2).join(' • ') : eventName.split(' ').slice(0,2).join(' ')}
                  </h3>
                  <span className="text-[8px] text-cyan-600 tracking-widest font-mono uppercase">
                    {registeredSummits.length > 1 ? `${registeredSummits.length} EVENTS` : (eventName.split(' ').slice(2).join(' ') || eventLocation)}
                  </span>
                </div>
              </div>

              {/* Central Details and Badge Type Frame */}
              <div className="w-full my-4 flex flex-col items-center space-y-4">
                
                {/* Category Pill Banner */}
                <div className={`cyber-clip-sm px-6 py-2 border font-mono font-black text-sm uppercase tracking-widest shadow-md ${catColors.bg} ${catColors.text} ${catColors.border}`}>
                    {TICKET_CATEGORY_LABELS[attendee.ticket_category]}
                </div>

                {/* Profile credentials */}
                <div className="space-y-1">
                  <h2 className="text-xl font-space font-extrabold text-slate-900 leading-tight">{attendee.full_name}</h2>
                  <p className="text-xs text-slate-500 font-medium">{attendee.organization || 'Independent Delegate'}</p>
                  <p className="text-[10px] text-slate-400 font-mono italic">{attendee.position || ''}</p>
                </div>

                {/* QR Code Container */}
                <div className="p-3 bg-white rounded-2xl border border-slate-200 relative overflow-hidden group shadow-md">
                  <img 
                    src={qrCodeUrl} 
                    alt="TAMPER PROOF SIGNED QR PASS"
                    className="w-32 h-32 object-contain"
                  />
                  {/* Subtle holographic glare */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/5 via-transparent to-purple-500/5 opacity-60 pointer-events-none"></div>
                </div>
              </div>

              {/* Bottom Footer Details */}
              <div className="w-full border-t border-slate-100 pt-3 font-mono text-[10px]">
                <div className="flex justify-between items-center text-slate-400 mb-1">
                  <span>REGISTRATION ID</span>
                  <span>TOTAL DUE</span>
                </div>
                <div className="flex justify-between items-center font-bold">
                  <span className="text-cyan-600">{attendee.registration_id}</span>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] uppercase border ${payDisplayColors.bg} ${payDisplayColors.text} ${payDisplayColors.dot.replace('bg-', 'border-')}/30`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${payDisplayColors.dot}`}></span>
                    ${(() => {
                      let total = 0;
                      registeredSummits.forEach((ae, idx) => {
                        const basePrice = ae.amount || 0;
                        const finalPrice = idx > 0 ? Math.round(basePrice * 0.8 * 100) / 100 : basePrice;
                        total += finalPrice;
                      });
                      return total;
                    })()} {registeredSummits[0]?.currency || 'USD'}
                  </span>
                </div>
              </div>

            </div>
          </div>

          {/* Summit management panel */}
          {showManage && (
            <div className="bg-white border border-slate-200/60 rounded-3xl p-6 sm:p-8 space-y-4 text-xs font-mono text-left shadow-xs">
              <div className="flex items-center justify-between">
                <h4 className="text-xs text-slate-900 font-bold uppercase tracking-wider">Attach/Remove Summits</h4>
                <div className="flex items-center gap-2">
                  <button onClick={() => { setShowManage(false); }} className="text-xs text-slate-500">Cancel</button>
                  <button onClick={submitAddEvents} className="bg-cyan-600 text-white px-3 py-1.5 rounded text-xs">Save</button>
                </div>
              </div>

              <div className="space-y-3">
                {activeEventsList.length === 0 && (
                  <div className="text-xs text-slate-500">No active events found.</div>
                )}

                {activeEventsList.map(ev => (
                  <div key={ev.id} className="flex items-center justify-between border rounded-xl p-3">
                    <div className="flex items-start gap-3">
                      <input type="checkbox" checked={!!selectedEventMap[ev.id]} onChange={() => toggleSelectEvent(ev.id)} className="mt-1" />
                      <div>
                        <div className="font-bold text-sm">{ev.name}</div>
                        <div className="text-xs text-slate-500">{ev.venue} • {ev.city}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select disabled={!selectedEventMap[ev.id]} value={selectedEventMap[ev.id]?.ticket_category || 'standard'} onChange={(e) => handleTierForEvent(ev.id, e.target.value)} className="text-xs border rounded px-2 py-1">
                        {(ev.ticket_tiers && ev.ticket_tiers.length > 0 ? ev.ticket_tiers : [{ category: 'standard', label: 'Standard', price: 0 }]).map((t: any) => (
                          <option key={t.category} value={t.category}>{t.label || t.category} {t.price ? `- $${t.price}` : ''}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-[10px] font-mono text-slate-400 mt-4 max-w-[280px] text-center leading-relaxed">
            Scan authorization is secured with a SHA-256 digital signature to prevent badge cloning.
          </p>

        </div>

        {/* ================= RIGHT SECTION: VERIFICATION AND DOWNLOAD CONTROLS ================= */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Welcome Alert */}
          <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xs">
            <div>
              <span className="text-[10px] font-mono text-cyan-600 font-bold uppercase tracking-widest">REGISTRATION COMPLETE</span>
              <h2 className="text-2xl font-space font-extrabold text-slate-900 mt-1">Ready for the Future!</h2>
            </div>
            
            <p className="text-sm text-slate-600 leading-relaxed font-sans">
              Congratulations, your seat has been reserved{registeredSummits.length === 1 ? ` at ${registeredSummits[0].event?.venue || 'the event venue'}` : ` for ${registeredSummits.length} summits across multiple venues`}. We have generated your entry credentials and cryptographically signed your pass. You can now download the high-resolution badge to print, or keep this page open on your phone at the registration lanes.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 font-mono text-xs">
              <div className="flex items-center gap-3 bg-slate-50 border border-slate-150 rounded-xl p-3.5">
                <Calendar className="w-5 h-5 text-cyan-600 shrink-0" />
                <div>
                  <span className="text-slate-400 block text-[9px]">CONFERENCE DATES</span>
                  <span className="text-slate-800 font-bold font-sans">{eventDatesDisplay}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-slate-50 border border-slate-150 rounded-xl p-3.5">
                <MapPin className="w-5 h-5 text-cyan-600 shrink-0" />
                <div>
                  <span className="text-slate-400 block text-[9px]">VENUE DETAILS</span>
                  <span className="text-slate-800 font-bold font-sans text-ellipsis overflow-hidden block max-w-[180px] whitespace-nowrap">{eventLocation || 'TBC'}</span>
                </div>
              </div>
            </div>

            {/* Actions Grid */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={downloadPdfBadge}
                disabled={downloading}
                className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-mono text-xs font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-cyan-600/10 flex items-center justify-center gap-2 hover:scale-102 transition-transform cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {downloading ? 'COMPILING BADGE PDF...' : 'DOWNLOAD PRINTABLE BADGE PDF'}
              </button>
              <button
                onClick={openManage}
                className="border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-mono text-xs font-bold py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 transition-all shadow-xs"
              >
                <Share2 className="w-4 h-4 text-cyan-600" />
                MANAGE SUMMITS
              </button>
              
              <Link
                href="/verify"
                className="border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-mono text-xs font-bold py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 transition-all shadow-xs"
              >
                <ShieldCheck className="w-4 h-4 text-cyan-600" />
                TEST GATE CHECK-IN
              </Link>
            </div>
          </div>

          {/* Core Ticket metadata block */}
          <div className="bg-slate-50 border border-slate-200/60 rounded-3xl p-6 sm:p-8 space-y-4 text-xs font-mono text-left shadow-xs">
            <h4 className="text-xs text-slate-900 font-bold uppercase tracking-wider">REGISTRATION INFORMATION SHEET</h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-slate-150 pb-4">
              <div>
                <span className="text-slate-400 block text-[9px] mb-0.5">FULL NAME</span>
                <span className="text-slate-800 font-sans font-semibold text-sm">{attendee.full_name}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] mb-0.5">EMAIL REGISTERED</span>
                <span className="text-slate-800 font-sans text-xs">{attendee.email}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-b border-slate-150 pb-4">
              <div>
                <span className="text-slate-400 block text-[9px] mb-0.5">MOBILE TELEPHONE</span>
                <span className="text-slate-800 text-xs">{attendee.phone}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] mb-0.5">ATTENDANCE CAPACITY</span>
                <span className="text-slate-800 font-sans text-xs">{(attendee.attendance_days || []).join(', ') || 'All Days'}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-slate-400 block text-[9px] mb-0.5">SEAT CATEGORY CLASS</span>
                <span className="text-cyan-600 font-bold uppercase text-xs">{attendee.ticket_category}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px] mb-0.5">SUMMIT PREF TRACKS</span>
                <span className="text-slate-800 font-sans text-xs">
                  {(attendee.preferred_sessions || []).length > 0 ? (attendee.preferred_sessions || []).join(', ') : 'All general sessions.'}
                </span>
              </div>
            </div>
          </div>

          {/* Selected Registration with Pricing */}
          {registeredSummits.length > 0 && (
            <div className="bg-emerald-50 border border-emerald-200/60 rounded-3xl p-6 sm:p-8 space-y-4 text-xs font-mono text-left shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-2 h-2 rounded-full bg-emerald-600"></div>
                <h4 className="text-xs text-slate-900 font-bold uppercase tracking-wider">SELECTED REGISTRATION</h4>
                <div className="ml-auto bg-emerald-600 text-white px-3 py-1 rounded-full font-bold text-xs">
                  {registeredSummits.length} EVENT{registeredSummits.length !== 1 ? 'S' : ''}
                </div>
              </div>

              <div className="space-y-3">
                {registeredSummits.map((ae, idx) => {
                  // Calculate discounted price for second+ events (20% off)
                  const basePrice = ae.amount || 0;
                  const discountedPrice = idx > 0 ? Math.round(basePrice * 0.8 * 100) / 100 : basePrice;
                  const discount = idx > 0 ? basePrice - discountedPrice : 0;

                  return (
                    <div key={ae.attendeeEventId} className="bg-white border border-emerald-200/40 rounded-xl p-3.5 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-slate-400 block text-[8px] mb-0.5 font-bold">{ae.ticket_category.toUpperCase()} PASS</span>
                          <span className="text-slate-800 font-bold text-xs font-sans">{ae.event?.name || 'TBC'}</span>
                        </div>
                        {idx > 0 && (
                          <span className="text-emerald-600 font-bold text-[9px] uppercase bg-emerald-100 px-2 py-1 rounded">
                            -20% DISCOUNT
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-emerald-100">
                        <span className="text-slate-400 text-[8px]">Price</span>
                        <div className="text-right">
                          {idx > 0 && discount > 0 ? (
                            <>
                              <span className="text-slate-500 text-[8px] line-through">${basePrice}</span>
                              <div className="text-emerald-600 font-bold text-xs">${discountedPrice} {ae.currency || 'USD'}</div>
                            </>
                          ) : (
                            <span className="text-emerald-600 font-bold text-xs">${discountedPrice} {ae.currency || 'USD'}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Total calculation */}
              {registeredSummits.length > 0 && (
                <div className="pt-3 border-t border-emerald-200">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 font-bold text-xs">TOTAL AMOUNT</span>
                    <span className="text-emerald-700 font-bold text-sm">
                      ${(() => {
                        let total = 0;
                        registeredSummits.forEach((ae, idx) => {
                          const basePrice = ae.amount || 0;
                          const finalPrice = idx > 0 ? Math.round(basePrice * 0.8 * 100) / 100 : basePrice;
                          total += finalPrice;
                        });
                        return total;
                      })()} {registeredSummits[0]?.currency || 'USD'}
                    </span>
                  </div>
                  {registeredSummits.length > 1 && (
                    <div className="text-slate-500 text-[8px] mt-2">
                      {registeredSummits.length > 1 && `Multi-event discount: 20% off 2nd event`}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Registered Summits Display */}
          {registeredSummits.length > 0 && (
            <div className="bg-indigo-50 border border-indigo-200/60 rounded-3xl p-6 sm:p-8 space-y-4 text-xs font-mono text-left shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-2 h-2 rounded-full bg-indigo-600"></div>
                <h4 className="text-xs text-slate-900 font-bold uppercase tracking-wider">REGISTERED SUMMITS</h4>
                <div className="ml-auto bg-indigo-600 text-white px-3 py-1 rounded-full font-bold text-xs">
                  {registeredSummits.length} SUMMIT{registeredSummits.length !== 1 ? 'S' : ''}
                </div>
              </div>
              
              <div className="space-y-3">
                {registeredSummits.map((ae, idx) => (
                  <div key={ae.attendeeEventId} className="bg-white border border-indigo-200/40 rounded-xl p-3.5 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-slate-400 block text-[8px] mb-0.5 font-bold">SUMMIT {idx + 1}</span>
                        <span className="text-slate-800 font-bold text-xs font-sans">{ae.event?.name || 'TBC'}</span>
                      </div>
                      <span className="text-indigo-600 font-bold text-xs uppercase bg-indigo-100 px-2 py-1 rounded">
                        {ae.ticket_category}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-indigo-100">
                      <div>
                        <span className="text-slate-400 block text-[8px] mb-0.5">DATES</span>
                        <span className="text-slate-700 text-xs font-sans">
                          {ae.event ? (() => {
                            const s = new Date(ae.event.start_date);
                            const e = ae.event.end_date ? new Date(ae.event.end_date) : s;
                            const mo = s.toLocaleString('en-US', { month: 'short' }).toUpperCase();
                            return e.toDateString() === s.toDateString() 
                              ? `${mo} ${s.getDate()}, ${s.getFullYear()}`
                              : `${mo} ${s.getDate()}-${e.getDate()}, ${s.getFullYear()}`;
                          })() : 'TBC'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[8px] mb-0.5">VENUE</span>
                        <span className="text-slate-700 text-xs font-sans truncate">{ae.event?.venue || 'TBC'}</span>
                      </div>
                    </div>
                    {ae.amount && (
                      <div className="pt-2 border-t border-indigo-100">
                        <span className="text-slate-400 block text-[8px] mb-0.5">AMOUNT</span>
                        <span className="text-indigo-600 font-bold text-xs">${ae.amount} {ae.currency || 'USD'}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>

      {/* ================= MOCK EMAIL INSPECTOR MODAL ================= */}
      {showMailbox && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden relative shadow-2xl">
            
            {/* Header */}
            <div className="p-6 border-b border-slate-150 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-purple-600" />
                <h3 className="text-lg font-space font-extrabold text-slate-900">MOCK MAILBOX EMAIL INSPECTOR</h3>
              </div>
              <button 
                onClick={() => setShowMailbox(false)}
                className="text-slate-500 hover:text-slate-850 font-mono text-sm border border-slate-200 px-3 py-1 rounded bg-slate-50 hover:bg-slate-100 transition-all"
              >
                CLOSE
              </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {mockEmails.length === 0 ? (
                <div className="text-center py-12 text-slate-450 space-y-2">
                  <AlertTriangle className="w-8 h-8 mx-auto text-amber-500/70" />
                  <p className="font-mono text-xs">No local simulated emails found for Registration ID: {attendee.registration_id}</p>
                  <p className="text-[10px] text-slate-500 font-sans max-w-sm mx-auto">This happens if the registration was made in database mode before local mocks were enabled, or if mailbox logs were purged.</p>
                </div>
              ) : (
                mockEmails.map((email, idx) => (
                  <div key={email.id} className="border border-slate-200 rounded-2xl bg-slate-50/50 overflow-hidden text-left shadow-xs">
                    {/* Meta */}
                    <div className="p-4 border-b border-slate-150 bg-slate-50 font-mono text-[10px] space-y-1 text-slate-500">
                      <div><span className="text-slate-400 font-bold">FROM:</span> {email.from}</div>
                      <div><span className="text-slate-400 font-bold">TO:</span> {email.to}</div>
                      <div><span className="text-slate-400 font-bold">SUBJECT:</span> <span className="text-slate-800 font-bold">{email.subject}</span></div>
                      <div><span className="text-slate-400 font-bold">SENT AT:</span> {formatDateTime(email.sentAt)}</div>
                    </div>
                    {/* Rendered HTML */}
                    <div className="p-6 overflow-x-auto bg-slate-100">
                      <div 
                        className="scale-90 origin-top bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm max-w-full mx-auto"
                        dangerouslySetInnerHTML={{ __html: email.html }}
                      />
                    </div>
                  </div>
                ))
              )}

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
