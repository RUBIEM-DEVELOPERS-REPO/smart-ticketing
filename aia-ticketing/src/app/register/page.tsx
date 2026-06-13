'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  ArrowLeft, 
  ChevronRight, 
  ChevronLeft, 
  Cpu, 
  User, 
  Mail, 
  Building, 
  Briefcase, 
  Phone, 
  CreditCard,
  CheckCircle,
  Clock,
  Sparkles,
  Download,
  Eye
} from 'lucide-react';
import { 
  TicketCategory, 
  PaymentMethod, 
  RegistrationFormData,
  Event,
  COUNTRIES,
  SUMMIT_SESSIONS,
  TICKET_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
  DEFAULT_TICKET_TIERS
} from '@/types';

// Static fallback price mapping (used only if no active event is loaded)
const FALLBACK_PRICES: Record<TicketCategory, number> = {
  standard: 100,
  vip: 250,
  student: 25,
  speaker: 0,
  sponsor: 0,
  exhibitor: 0,
  media: 0
};

/** Build a live price map from an event's ticket_tiers array */
function buildPriceMap(event: Event | null): Record<TicketCategory, number> {
  if (!event?.ticket_tiers || event.ticket_tiers.length === 0) return FALLBACK_PRICES;
  const map = { ...FALLBACK_PRICES };
  for (const tier of event.ticket_tiers) {
    map[tier.category] = tier.price;
  }
  return map;
}

function findTierById(event: Event | null, tierId?: string) {
  return event?.ticket_tiers?.find((tier) => tier.id === tierId);
}

function findTierByCategory(event: Event | null, category: TicketCategory) {
  return event?.ticket_tiers?.find((tier) => tier.category === category);
}

function RegisterWizardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Synced registration pass lookup state
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');

  const handleClaimTicket = async (e?: React.FormEvent | React.MouseEvent | React.KeyboardEvent) => {
    if (e) e.preventDefault();
    if (!lookupQuery.trim()) return;
    setLookupLoading(true);
    setLookupError('');
    try {
      const res = await fetch(`/api/checkin?registrationId=${encodeURIComponent(lookupQuery.trim())}`);
      const data = await res.json();
      if (data.success && data.data?.attendee) {
        // Redirect straight to their digital ticket pass page
        router.push(`/ticket/${data.data.attendee.registration_id}`);
      } else {
        setLookupError(data.error || 'Registration record not found. Verify your ID or Email.');
      }
    } catch (err) {
      console.error(err);
      setLookupError('Network error. Failed to query attendee database.');
    } finally {
      setLookupLoading(false);
    }
  };

  // Active event state
  const [activeEvent, setActiveEvent] = useState<Event | null>(null);
  const [eventLoading, setEventLoading] = useState(true);
  // Multi-event selection support
  const [activeEventsList, setActiveEventsList] = useState<Event[]>([]);
  const [selectedEventsMap, setSelectedEventsMap] = useState<Record<string, { ticket_category: TicketCategory; ticket_tier_id?: string }>>({});

  // Wizard Step control
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successResult, setSuccessResult] = useState<any>(null);

  // Fetch the active event on mount
  useEffect(() => {
    async function fetchActiveEvent() {
      try {
        const res = await fetch('/api/events/active');
        const data = await res.json();
        if (data.success && data.data) {
          const events = Array.isArray(data.data) ? data.data : data.data ? [data.data] : [];
          setActiveEventsList(events);
          // pick the first as the primary activeEvent for backwards compatibility
          setActiveEvent(events[0] ?? null);
        }
      } catch (err) {
        console.error('Failed to fetch active event for registration:', err);
      } finally {
        setEventLoading(false);
      }
    }
    fetchActiveEvent();
  }, []);

  // Derived price map — updates whenever the active event changes
  const TICKET_PRICES = buildPriceMap(activeEvent);

  // Form State — event_id starts as empty string, filled once event is loaded
  const [formData, setFormData] = useState<RegistrationFormData>({
    full_name: '',
    gender: 'male',
    date_of_birth: '',
    national_id: '',
    phone: '',
    email: '',
    country: 'Zimbabwe',
    city: 'Harare',
    address: '',
    organization: '',
    position: '',
    event_id: '',
    ticket_category: 'standard',
    attendance_days: ['Day 1', 'Day 2', 'Day 3'],
    preferred_sessions: [],
    dietary_preference: 'none',
    special_requirements: '',
    amount: FALLBACK_PRICES.standard,
    currency: 'USD',
    payment_method: 'usd',
    transaction_reference: '',
    ticket_number: '',
    payment_status: 'pending'
  });

  // Once event loads, update event_id and price in form data
  useEffect(() => {
    if (activeEvent) {
      const existingTier = findTierById(activeEvent, formData.ticket_tier_id);
      const baseTier = existingTier ?? findTierByCategory(activeEvent, formData.ticket_category);
      const amount = baseTier?.price ?? TICKET_PRICES[formData.ticket_category];
      setFormData(prev => ({
        ...prev,
        event_id: activeEvent.id,
        ticket_category: baseTier?.category ?? prev.ticket_category,
        ticket_tier_id: baseTier?.id,
        amount,
        payment_status: amount === 0 ? 'complimentary' : 'pending'
      }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEvent]);

  // Handle preset tier from URL
  useEffect(() => {
    const tierId = searchParams.get('tier');
    if (tierId && activeEvent?.ticket_tiers?.length) {
      const matchTier = findTierById(activeEvent, tierId);
      if (matchTier) {
        setFormData(prev => ({
          ...prev,
          ticket_category: matchTier.category,
          ticket_tier_id: matchTier.id,
          amount: matchTier.price,
          payment_status: matchTier.price === 0 ? 'complimentary' : 'pending'
        }));
        return;
      }
    }

    const tierCategory = searchParams.get('tier') as TicketCategory;
    if (tierCategory && activeEvent) {
      const matchTier = findTierByCategory(activeEvent, tierCategory);
      if (matchTier) {
        setFormData(prev => ({
          ...prev,
          ticket_category: matchTier.category,
          ticket_tier_id: matchTier.id,
          amount: matchTier.price,
          payment_status: matchTier.price === 0 ? 'complimentary' : 'pending'
        }));
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, activeEvent]);

  // Update formData.events and total amount when selectedEventsMap changes
  useEffect(() => {
    const selectedIds = Object.keys(selectedEventsMap);
    if (selectedIds.length === 0) {
      // revert to default single active event amount if available
      if (activeEvent) {
        const price = TICKET_PRICES[formData.ticket_category] ?? FALLBACK_PRICES[formData.ticket_category];
        setFormData(prev => ({ ...prev, event_id: activeEvent.id, amount: price }));
      }
      setFormData(prev => ({ ...prev, events: undefined }));
      return;
    }

    const eventsArr = selectedIds.map(id => {
      const sel = selectedEventsMap[id];
      const ev = activeEventsList.find(e => e.id === id);
      const tier = ev?.ticket_tiers?.find(t => t.id === sel.ticket_tier_id) ?? ev?.ticket_tiers?.find(t => t.category === sel.ticket_category);
      const tierPrice = tier?.price ?? FALLBACK_PRICES[sel.ticket_category];
      return {
        event_id: id,
        ticket_category: sel.ticket_category,
        ticket_tier_id: sel.ticket_tier_id,
        amount: tierPrice,
        currency: tier?.currency ?? 'USD'
      };
    });

    const total = eventsArr.reduce((s, e) => s + (e.amount ?? 0), 0);
    setFormData(prev => ({ ...prev, events: eventsArr, amount: total, event_id: eventsArr[0].event_id }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEventsMap]);

  const toggleSelectEvent = (eventId: string) => {
    setSelectedEventsMap(prev => {
      const out = { ...prev };
      if (out[eventId]) {
        delete out[eventId];
      } else {
        const event = activeEventsList.find(e => e.id === eventId);
        const defaultTier = event?.ticket_tiers?.find(t => t.category === formData.ticket_category) ?? event?.ticket_tiers?.[0];
        out[eventId] = {
          ticket_category: defaultTier?.category ?? 'standard',
          ticket_tier_id: defaultTier?.id,
        };
      }
      return out;
    });
  };

  const handleEventTierChange = (eventId: string, tierId: string) => {
    const event = activeEventsList.find(e => e.id === eventId);
    const tier = event?.ticket_tiers?.find(t => t.id === tierId);
    if (!tier) return;
    setSelectedEventsMap(prev => ({
      ...prev,
      [eventId]: {
        ticket_category: tier.category,
        ticket_tier_id: tier.id,
      }
    }));
  };

  // Adjust prices if ticket category changes
  const handleTierSelection = (tierId: string, category: TicketCategory) => {
    const tier = findTierById(activeEvent, tierId);
    const price = tier?.price ?? TICKET_PRICES[category];
    setFormData(prev => ({
      ...prev,
      ticket_category: category,
      ticket_tier_id: tier?.id,
      amount: price,
      payment_status: price === 0 ? 'complimentary' : 'pending'
    }));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Checkbox/Arrays handler
  const handleSessionToggle = (session: string) => {
    setFormData(prev => {
      const current = [...prev.preferred_sessions];
      const idx = current.indexOf(session);
      if (idx > -1) {
        current.splice(idx, 1);
      } else {
        current.push(session);
      }
      return { ...prev, preferred_sessions: current };
    });
  };

  const handleDayToggle = (day: string) => {
    setFormData(prev => {
      const current = [...prev.attendance_days];
      const idx = current.indexOf(day);
      if (idx > -1) {
        current.splice(idx, 1);
      } else {
        current.push(day);
      }
      return { ...prev, attendance_days: current };
    });
  };

  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => prev - 1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const res = await response.json();
      if (res.success) {
        setSuccessResult(res.data);
        setStep(5); // Final confirmation step
      } else {
        alert(`Registration failed: ${res.error || 'Server error'}`);
      }
    } catch (err) {
      console.error(err);
      alert('Network request failed. Running local simulation...');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show loading skeleton while the active event is being fetched
  if (eventLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] text-cyan-600 font-mono space-y-4">
        <Cpu className="w-10 h-10 animate-spin filter drop-shadow-[0_0_10px_rgba(6,182,212,0.2)]" />
        <p className="text-xs font-bold tracking-widest animate-pulse">FETCHING EVENT CONFIGURATION...</p>
      </div>
    );
  }

  const formatDateRange = (start: string, end: string): string => {
    if (!start) return 'Date TBC';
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

  const selectedRegistrationEvents = (() => {
    const selected = (formData.events || [])
      .map((entry) => ({
        ...entry,
        event: activeEventsList.find((ev) => ev.id === entry.event_id),
      }))
      .filter((entry): entry is { event: Event; event_id: string; ticket_category: TicketCategory; ticket_tier_id?: string; amount?: number; currency?: string } => Boolean(entry.event));

    if (selected.length > 0) {
      return selected;
    }
    if (activeEvent) {
      return [{
        event_id: activeEvent.id,
        ticket_category: formData.ticket_category,
        ticket_tier_id: formData.ticket_tier_id,
        amount: formData.amount,
        currency: formData.currency,
        event: activeEvent,
      }];
    }
    return [];
  })();

  const selectedEventNames = selectedRegistrationEvents.map((entry) => entry.event.name).filter(Boolean);
  const selectedEventLabel = selectedEventNames.length > 1
    ? `${selectedEventNames.length} EVENTS SELECTED`
    : selectedEventNames[0] || activeEvent?.name || 'AI FOR NATIONAL TRANSFORMATION SUMMIT 2026';

  const selectedEventVenueLocation = (() => {
    const venues = Array.from(new Set(
      selectedRegistrationEvents
        .map((entry) => [entry.event.venue, entry.event.city, entry.event.country]
          .filter(Boolean)
          .join(', '))
        .filter(Boolean)
    ));
    return venues.length > 0 ? venues.join(' • ') : 'TBC';
  })();

  const selectedEventDateRange = (() => {
    const startDates = selectedRegistrationEvents
      .map((entry) => entry.event.start_date)
      .filter((value): value is string => Boolean(value));
    const endDates = selectedRegistrationEvents
      .map((entry) => entry.event.end_date || entry.event.start_date)
      .filter((value): value is string => Boolean(value));

    if (startDates.length === 0) return 'Date TBC';
    const earliest = startDates.reduce((prev, next) => (new Date(prev).getTime() <= new Date(next).getTime() ? prev : next));
    const latest = endDates.reduce((prev, next) => (new Date(prev).getTime() >= new Date(next).getTime() ? prev : next));
    return formatDateRange(earliest, latest);
  })();

  const successSelectedEvents = (() => {
    if (!successResult) return [];
    const selected = (successResult.events || [])
      .map((entry: any) => ({ ...entry, event: entry.event }))
      .filter((entry: any) => Boolean(entry.event));
    if (selected.length > 0) return selected;
    if (successResult.event) return [{ event: successResult.event }];
    return [];
  })();

  const successVenueLocation = (() => {
    const venues = Array.from(new Set(
      successSelectedEvents
        .map((entry: any) => [entry.event.venue, entry.event.city, entry.event.country]
          .filter(Boolean)
          .join(', '))
        .filter(Boolean)
    ));
    return venues.length > 0 ? venues.join(' • ') : 'TBC';
  })();

  const successEventDateRange = (() => {
    const startDates = successSelectedEvents
      .map((entry: any) => entry.event.start_date)
      .filter((value: string | undefined): value is string => Boolean(value));
    const endDates = successSelectedEvents
      .map((entry: any) => entry.event.end_date || entry.event.start_date)
      .filter((value: string | undefined): value is string => Boolean(value));
    if (startDates.length === 0) return 'Date TBC';
    const earliest = startDates.reduce((prev, next) => (new Date(prev).getTime() <= new Date(next).getTime() ? prev : next));
    const latest = endDates.reduce((prev, next) => (new Date(prev).getTime() >= new Date(next).getTime() ? prev : next));
    return formatDateRange(earliest, latest);
  })();

  const eventName = selectedEventLabel;

  return (
    <div className="w-full max-w-3xl mx-auto my-12 px-6">
      
      {/* Back button */}
      {step < 5 && (
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-600 hover:text-cyan-700 transition-colors mb-6">
          <ArrowLeft className="w-4 h-4" /> BACK TO HOMEPAGE
        </Link>
      )}

      {/* Main Glass Layout */}
      <div className="glass-panel rounded-3xl border border-slate-200/80 overflow-hidden shadow-2xl relative">
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-cyan-500 via-purple-500 to-amber-500"></div>
        <div className="absolute top-[2px] left-0 w-full h-full laser-line opacity-10 pointer-events-none"></div>

        {/* Wizard Progress bar */}
        {step < 5 && (
          <div className="grid grid-cols-4 border-b border-slate-200/60 font-mono text-[9px] sm:text-xs text-center">
            {[
              { num: 1, text: 'CATEGORY' },
              { num: 2, text: 'PERSONAL' },
              { num: 3, text: 'CONFERENCE' },
              { num: 4, text: 'PAYMENT' }
            ].map((s) => (
              <div 
                key={s.num} 
                className={`py-3.5 border-r border-slate-100 last:border-r-0 font-bold transition-all ${
                  step === s.num 
                    ? 'text-cyan-600 bg-cyan-50/50 shadow-[inset_0_-2px_0_#0891b2]' 
                    : step > s.num 
                      ? 'text-emerald-600 bg-emerald-50/30' 
                      : 'text-slate-400'
                }`}
              >
                {s.num}. {s.text}
              </div>
            ))}
          </div>
        )}

        <div className="p-8 sm:p-10">
          <form onSubmit={handleSubmit}>
            
            {/* ================= STEP 1: CATEGORY SELECTION ================= */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-space font-extrabold text-slate-900 mb-2">CHOOSE PASS TYPE</h2>
                  <p className="text-sm text-slate-500">Confirm your registration class. VIP and general attendees require credential authentication.</p>
                </div>

                {/* Already Synced / Pre-Registered Quick Claim */}
                <div className="bg-emerald-50/50 border border-emerald-200/80 rounded-2xl p-5 mb-6 relative overflow-hidden shadow-xs hover:border-emerald-300 transition-colors">
                  <div className="flex items-start gap-4">
                    <div className="p-2.5 rounded-xl bg-emerald-100/80 border border-emerald-200 text-emerald-700 mt-0.5 shrink-0">
                      <Sparkles className="w-5 h-5 animate-pulse" />
                    </div>
                    <div className="flex-1 space-y-3">
                      <div>
                        <h4 className="font-space font-bold text-emerald-800 text-sm tracking-wide uppercase">PRE-REGISTERED OR SYNCED DELEGATE?</h4>
                        <p className="text-xs text-emerald-700/80 leading-relaxed font-sans mt-0.5">
                          If you were imported from an external database or spreadsheet, you do not need to register again. Simply enter your **Registration ID** or **Email** to claim your digital pass.
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2.5 max-w-lg">
                        <input
                          type="text"
                          placeholder="e.g., VIP-1001 or email@domain.com"
                          value={lookupQuery}
                          onChange={(e) => setLookupQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleClaimTicket(e);
                            }
                          }}
                          className="flex-1 bg-white border border-emerald-300 rounded-xl px-4 py-2.5 text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-xs font-mono placeholder:font-sans placeholder:text-slate-400/85"
                        />
                        <button
                          type="button"
                          disabled={lookupLoading || !lookupQuery.trim()}
                          onClick={() => handleClaimTicket()}
                          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono text-[11px] font-bold px-5 py-2.5 rounded-xl transition-all cursor-pointer inline-flex items-center justify-center gap-1 shrink-0"
                        >
                          {lookupLoading ? 'CLAIMING...' : 'CLAIM TICKET'}
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {lookupError && (
                        <p className="text-[11px] text-red-600 font-mono font-bold mt-1.5 flex items-center gap-1">
                          ⚠️ {lookupError}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {activeEvent?.ticket_tiers?.
                    filter((tier) => ['student', 'standard', 'vip'].includes(tier.category) && tier.is_active)
                    .map((tier) => (
                      <div 
                        key={tier.id}
                        onClick={() => handleTierSelection(tier.id, tier.category)}
                        className={`border p-5 rounded-2xl cursor-pointer transition-all ${
                          formData.ticket_tier_id === tier.id
                            ? tier.category === 'vip' 
                              ? 'border-amber-500 bg-amber-50 text-amber-700' 
                              : tier.category === 'student' 
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700' 
                                : 'border-cyan-500 bg-cyan-50 text-cyan-700'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <h4 className="font-space font-bold text-slate-900 text-base mb-1">{tier.label}</h4>
                        <p className="text-2xl font-space font-black text-slate-900 mb-3">${tier.price} <span className="text-[10px] text-slate-500 font-mono">USD</span></p>
                        <p className="text-[11px] text-slate-500 leading-relaxed">{tier.description}</p>
                        {tier.requirements ? (
                          <p className="text-[10px] text-slate-400 mt-3">{tier.requirements}</p>
                        ) : null}
                      </div>
                    ))}
                </div>

                {/* Multi-event selection */}
                <div className="mt-6 bg-slate-50 border border-slate-200/80 rounded-2xl p-5">
                  <h4 className="text-sm font-space font-bold text-slate-900 mb-2">Select Summits (optional)</h4>
                  <p className="text-xs text-slate-500 mb-3">Register this ticket for one or more active summits. Choose a tier per summit; the total amount will be calculated.</p>
                  {eventLoading && (
                    <div className="text-xs text-slate-400">Loading events...</div>
                  )}
                  {!eventLoading && activeEventsList.length === 0 && (
                    <div className="text-xs text-slate-500">No active summits available right now.</div>
                  )}
                  <div className="space-y-3">
                    {activeEventsList.map(ev => (
                      <div key={ev.id} className="flex items-center justify-between border rounded-xl p-3 bg-white">
                        <div className="flex items-start gap-3">
                          <input type="checkbox" checked={!!selectedEventsMap[ev.id]} onChange={() => toggleSelectEvent(ev.id)} className="mt-1" />
                          <div>
                            <div className="font-bold text-sm">{ev.name}</div>
                            <div className="text-xs text-slate-500">{ev.venue} • {ev.city} • {ev.start_date}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                          disabled={!selectedEventsMap[ev.id]}
                          value={selectedEventsMap[ev.id]?.ticket_tier_id || selectedEventsMap[ev.id]?.ticket_category || ''}
                          onChange={(e) => handleEventTierChange(ev.id, e.target.value)}
                          className="text-xs border rounded px-2 py-1"
                        >
                          {(ev.ticket_tiers && ev.ticket_tiers.length > 0 ? ev.ticket_tiers : [{ id: 'default', category: 'standard', label: 'Standard', price: 0 }]).map((t: any) => (
                            <option key={t.id ?? t.category} value={t.id ?? t.category}>
                              {t.label || t.category}{t.price ? ` - $${t.price}` : ''}
                            </option>
                          ))}
                        </select>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="pt-3 text-xs text-slate-600">Total amount: <span className="font-bold text-slate-900">${formData.amount}</span></div>
                </div>

                {/* Complimentary Option Prompt */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 flex items-start gap-4">
                  <div className="p-2 rounded-lg bg-purple-50 border border-purple-200 text-purple-600 mt-0.5">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div className="text-xs">
                    <h5 className="font-semibold text-slate-900 mb-1">Invited Speaker, Sponsor, or Media Delegate?</h5>
                    <p className="text-slate-500 leading-relaxed mb-3">Complimentary invitation holders should select their corresponding category and insert their allocated invite passcodes during payment.</p>
                    <div className="flex gap-2 flex-wrap">
                      {['speaker', 'sponsor', 'exhibitor', 'media'].map((cat) => {
                        const tier = activeEvent ? findTierByCategory(activeEvent, cat as TicketCategory) : undefined;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              if (tier) handleTierSelection(tier.id, tier.category);
                            }}
                            className={`px-3 py-1.5 rounded-md border text-[10px] font-mono font-bold transition-all ${
                              formData.ticket_category === cat
                                ? 'border-purple-500 bg-purple-50 text-purple-700'
                                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            {TICKET_CATEGORY_LABELS[cat as TicketCategory].toUpperCase()}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="button"
                    onClick={nextStep}
                    className="bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-semibold py-3 px-6 rounded-xl shadow-lg shadow-cyan-600/10 inline-flex items-center gap-1 hover:scale-102 transition-transform cursor-pointer"
                  >
                    CONTINUE <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ================= STEP 2: PERSONAL INFORMATION ================= */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-space font-extrabold text-slate-900 mb-2">PERSONAL PROFILE</h2>
                  <p className="text-sm text-slate-500">Please capture your formal contact and professional coordinates accurately.</p>
                </div>

                {/* Form fields grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 font-mono text-xs">
                  
                  {/* Full Name */}
                  <div className="space-y-2">
                    <label className="text-slate-500 font-semibold block uppercase">FULL LEGAL NAME *</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 w-4 h-4 text-cyan-600/60" />
                      <input 
                        type="text" 
                        name="full_name" 
                        required
                        value={formData.full_name}
                        onChange={handleInputChange}
                        placeholder="John Doe"
                        className="w-full bg-white border border-slate-200 rounded-xl py-3.5 pl-10 pr-4 text-slate-900 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-xs font-sans"
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-2">
                    <label className="text-slate-500 font-semibold block uppercase">EMAIL ADDRESS *</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-cyan-600/60" />
                      <input 
                        type="email" 
                        name="email" 
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="john.doe@domain.com"
                        className="w-full bg-white border border-slate-200 rounded-xl py-3.5 pl-10 pr-4 text-slate-900 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-xs font-sans"
                      />
                    </div>
                  </div>

                  {/* Phone */}
                  <div className="space-y-2">
                    <label className="text-slate-500 font-semibold block uppercase">MOBILE PHONE *</label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-3.5 w-4 h-4 text-cyan-600/60" />
                      <input 
                        type="text" 
                        name="phone" 
                        required
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="+263 77 123 4567"
                        className="w-full bg-white border border-slate-200 rounded-xl py-3.5 pl-10 pr-4 text-slate-900 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-xs font-sans"
                      />
                    </div>
                  </div>

                  {/* Gender */}
                  <div className="space-y-2">
                    <label className="text-slate-500 font-semibold block uppercase">GENDER BIOGRAPHY</label>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleInputChange}
                      className="w-full bg-white border border-slate-200 rounded-xl py-3.5 px-4 text-slate-900 focus:outline-none focus:border-cyan-500 text-xs font-sans"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer_not_to_say">Prefer not to say</option>
                    </select>
                  </div>

                  {/* Organization */}
                  <div className="space-y-2">
                    <label className="text-slate-500 font-semibold block uppercase">ORGANIZATION / UNIVERSITY</label>
                    <div className="relative">
                      <Building className="absolute left-3.5 top-3.5 w-4 h-4 text-cyan-600/60" />
                      <input 
                        type="text" 
                        name="organization" 
                        value={formData.organization}
                        onChange={handleInputChange}
                        placeholder="AI Institute Africa"
                        className="w-full bg-white border border-slate-200 rounded-xl py-3.5 pl-10 pr-4 text-slate-900 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-xs font-sans"
                      />
                    </div>
                  </div>

                  {/* Position */}
                  <div className="space-y-2">
                    <label className="text-slate-500 font-semibold block uppercase">JOB TITLE / COURSE</label>
                    <div className="relative">
                      <Briefcase className="absolute left-3.5 top-3.5 w-4 h-4 text-cyan-600/60" />
                      <input 
                        type="text" 
                        name="position" 
                        value={formData.position}
                        onChange={handleInputChange}
                        placeholder="Lead Researcher"
                        className="w-full bg-white border border-slate-200 rounded-xl py-3.5 pl-10 pr-4 text-slate-900 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-xs font-sans"
                      />
                    </div>
                  </div>

                  {/* Country */}
                  <div className="space-y-2">
                    <label className="text-slate-500 font-semibold block uppercase">RESIDENT COUNTRY</label>
                    <select
                      name="country"
                      value={formData.country}
                      onChange={handleInputChange}
                      className="w-full bg-white border border-slate-200 rounded-xl py-3.5 px-4 text-slate-900 focus:outline-none focus:border-cyan-500 text-xs font-sans"
                    >
                      {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>

                  {/* City */}
                  <div className="space-y-2">
                    <label className="text-slate-500 font-semibold block uppercase">RESIDENT CITY</label>
                    <input 
                      type="text" 
                      name="city" 
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="Harare"
                      className="w-full bg-white border border-slate-200 rounded-xl py-3.5 px-4 text-slate-900 focus:outline-none focus:border-cyan-500 text-xs font-sans"
                    />
                  </div>

                </div>

                <div className="flex justify-between pt-4">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-mono text-xs font-semibold py-3 px-6 rounded-xl inline-flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" /> PREVIOUS
                  </button>
                  <button
                    type="button"
                    onClick={nextStep}
                    disabled={!formData.full_name || !formData.email || !formData.phone}
                    className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-mono text-xs font-semibold py-3 px-6 rounded-xl shadow-lg shadow-cyan-600/10 inline-flex items-center gap-1 transition-all cursor-pointer"
                  >
                    CONTINUE <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ================= STEP 3: CONFERENCE PREFERENCES ================= */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-space font-extrabold text-slate-900 mb-2">SUMMIT PREFERENCES</h2>
                  <p className="text-sm text-slate-500">Customize your session track schedule, attendance days, and hospitality needs.</p>
                </div>

                <div className="space-y-5 font-mono text-xs text-left">
                  
                  {/* Attendance Days */}
                  <div className="space-y-2">
                    <label className="text-slate-500 font-semibold block uppercase">ATTENDANCE CAPACITY DAYS *</label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        { day: 'Day 1', label: 'Day 1: Policy & Fintech (Aug 12)' },
                        { day: 'Day 2', label: 'Day 2: AgriTech & Health (Aug 13)' },
                        { day: 'Day 3', label: 'Day 3: Cybersecurity & AI Ethics (Aug 14)' }
                      ].map((item) => (
                        <div 
                          key={item.day}
                          onClick={() => handleDayToggle(item.day)}
                          className={`border p-3.5 rounded-xl cursor-pointer transition-all flex items-center gap-2.5 font-sans ${
                            formData.attendance_days.includes(item.day)
                              ? 'border-cyan-500 bg-cyan-50 text-cyan-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:text-slate-800'
                          }`}
                        >
                          <input 
                            type="checkbox"
                            checked={formData.attendance_days.includes(item.day)}
                            onChange={() => {}} // handled by parent div click
                            className="rounded accent-cyan-600"
                          />
                          <span className="text-xs font-semibold">{item.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Preferred Tracks */}
                  <div className="space-y-2.5">
                    <label className="text-slate-500 font-semibold block uppercase">PREFERRED FOCUS SESSIONS (SELECT MULTIPLE)</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {SUMMIT_SESSIONS.map((session) => (
                        <div 
                          key={session}
                          onClick={() => handleSessionToggle(session)}
                          className={`border p-3 rounded-xl cursor-pointer transition-all flex items-start gap-2.5 font-sans ${
                            formData.preferred_sessions.includes(session)
                              ? 'border-purple-500 bg-purple-50 text-purple-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:text-slate-800'
                          }`}
                        >
                          <input 
                            type="checkbox"
                            checked={formData.preferred_sessions.includes(session)}
                            onChange={() => {}} // handled by click
                            className="rounded accent-purple-600 mt-0.5"
                          />
                          <span className="text-xs leading-normal">{session}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Hospitality Preferences */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                    <div className="space-y-2">
                      <label className="text-slate-500 font-semibold block uppercase">DIETARY PREFERENCE</label>
                      <select
                        name="dietary_preference"
                        value={formData.dietary_preference}
                        onChange={handleInputChange}
                        className="w-full bg-white border border-slate-200 rounded-xl py-3.5 px-4 text-slate-900 focus:outline-none focus:border-cyan-500 text-xs font-sans"
                      >
                        <option value="none">Standard Meal Menu</option>
                        <option value="vegetarian">Vegetarian Menu</option>
                        <option value="vegan">Vegan Menu</option>
                        <option value="halal">Halal Certified</option>
                        <option value="gluten-free">Gluten Free</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-slate-500 font-semibold block uppercase">SPECIAL REQUIREMENTS</label>
                      <input 
                        type="text" 
                        name="special_requirements" 
                        value={formData.special_requirements}
                        onChange={handleInputChange}
                        placeholder="Accessibility support, severe allergies..."
                        className="w-full bg-white border border-slate-200 rounded-xl py-3.5 px-4 text-slate-900 focus:outline-none focus:border-cyan-500 text-xs font-sans"
                      />
                    </div>
                  </div>

                </div>

                <div className="flex justify-between pt-4">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-mono text-xs font-semibold py-3 px-6 rounded-xl inline-flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" /> PREVIOUS
                  </button>
                  <button
                    type="button"
                    onClick={nextStep}
                    className="bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-semibold py-3 px-6 rounded-xl shadow-lg shadow-cyan-600/10 inline-flex items-center gap-1 transition-all cursor-pointer"
                  >
                    CONTINUE <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ================= STEP 4: MOCK PAYMENT GATEWAY ================= */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-space font-extrabold text-slate-900 mb-2">SECURE PAYMENT GATEWAY</h2>
                  <p className="text-sm text-slate-500">Complete transaction validation to issue your digital pass.</p>
                </div>

                {/* Amount details card */}
                <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs">
                  <div>
                    <h5 className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">SELECTED REGISTRATION</h5>
                    <p className="text-lg font-space font-extrabold text-slate-900">{TICKET_CATEGORY_LABELS[formData.ticket_category]} Pass</p>
                    <p className="text-slate-500 font-sans">{selectedEventLabel}</p>
                    <p className="text-xs text-slate-500 mt-1">{selectedEventDateRange}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{selectedEventVenueLocation}</p>
                  </div>
                  <div className="text-right sm:border-l sm:border-slate-100 sm:pl-8">
                    <h5 className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">TOTAL CHARGED</h5>
                    <p className="text-3xl font-space font-black text-cyan-600">${formData.amount} <span className="text-xs font-mono text-slate-500">USD</span></p>
                  </div>
                </div>

                <div className="space-y-5 font-mono text-xs text-left">
                  
                  {/* Select Payment Method */}
                  <div className="space-y-2">
                    <label className="text-slate-500 font-semibold block uppercase">SELECT PAYMENT MODE *</label>
                    <select
                      name="payment_method"
                      value={formData.payment_method}
                      onChange={handleInputChange}
                      className="w-full bg-white border border-slate-200 rounded-xl py-3.5 px-4 text-slate-900 focus:outline-none focus:border-cyan-500 text-xs font-sans"
                    >
                      <option value="ecocash">EcoCash Mobile Wallet</option>
                      <option value="usd">USD Cash (Gate/Office)</option>
                      <option value="swipe">Card Swipe (Visa/Mastercard)</option>
                      <option value="bank_transfer">ZWG Bank Transfer</option>
                    </select>
                  </div>

                  {/* Conditional prompts based on payment method */}
                  <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-5 space-y-3 font-sans text-xs text-slate-600">
                    
                    {formData.payment_method === 'ecocash' && (
                      <>
                        <h6 className="font-mono text-[10px] font-bold text-slate-900 uppercase tracking-wider">ECOCASH PAYMENT INSTRUCTIONS</h6>
                        <ol className="list-decimal pl-4 space-y-2 leading-relaxed font-sans text-xs">
                          <li>Dial <span className="text-slate-900 font-mono font-bold">*151*2*2*281048#</span> or navigate to Pay Merchant inside EcoCash App.</li>
                          <li>Enter Merchant Code: <span className="text-cyan-600 font-mono font-bold">281048</span> (AI Summit).</li>
                          <li>Enter exact USD amount: <span className="text-slate-900 font-mono font-bold">${formData.amount}</span>.</li>
                          <li>Insert your wallet PIN to authorize transaction.</li>
                          <li>Locate the <span className="text-slate-900 font-bold">EcoCash Approval Reference Code</span> received via SMS (e.g. PP260521.1408.A0012).</li>
                        </ol>
                      </>
                    )}

                    {formData.payment_method === 'usd' && (
                      <>
                        <h6 className="font-mono text-[10px] font-bold text-slate-900 uppercase tracking-wider">USD CASH SETTLEMENT</h6>
                        <p className="leading-relaxed">Please present this pending registration invoice at the HICC Venue Ticketing Counter or official offices to settle the payment in USD cash. Your ticket badge will activate immediately upon invoice clearance.</p>
                      </>
                    )}

                    {formData.payment_method === 'swipe' && (
                      <>
                        <h6 className="font-mono text-[10px] font-bold text-slate-900 uppercase tracking-wider">CARD SWIPE / VISA CARD</h6>
                        <p className="leading-relaxed">Swipe settlement occurs during attendee registration gate collection. Bring your Visa, Mastercard, or local Zimswitch card. Enter swipe approval authorization code below if paid beforehand.</p>
                      </>
                    )}

                    {formData.payment_method === 'bank_transfer' && (
                      <>
                        <h6 className="font-mono text-[10px] font-bold text-slate-900 uppercase tracking-wider">BANK TRANSFER DETAILS</h6>
                        <p className="leading-relaxed">
                          Bank Name: <span className="text-slate-900 font-semibold">Standard Chartered Harare</span><br />
                          Account Name: <span className="text-slate-900 font-semibold">AI Institute Africa Trust</span><br />
                          USD Account: <span className="text-cyan-600 font-mono font-bold">9020081014820</span><br />
                          ZWG Account: <span className="text-cyan-600 font-mono font-bold">1020081014821</span>
                        </p>
                      </>
                    )}

                    {/* Ticket Number Input */}
                    <div className="pt-3 space-y-2 font-mono">
                      <label className="text-cyan-600 font-bold block uppercase">TICKET NUMBER (OPTIONAL)</label>
                      <input
                        type="text"
                        name="ticket_number"
                        value={formData.ticket_number}
                        onChange={handleInputChange}
                        placeholder="e.g. VIP-CUSTOM-99999"
                        className="w-full bg-white border border-slate-200 rounded-xl py-3.5 px-4 text-slate-900 focus:outline-none focus:border-cyan-500 text-xs font-sans"
                      />
                      <p className="text-[10px] text-slate-500">Provide a custom ticket number if you have one, otherwise one will be generated automatically.</p>
                    </div>

                    {/* Transaction Reference Code Input */}
                    {formData.payment_method !== 'usd' && (
                      <div className="pt-3 space-y-2 font-mono">
                        <label className="text-cyan-600 font-bold block uppercase">TRANSACTION REFERENCE CODE *</label>
                        <input 
                          type="text" 
                          name="transaction_reference" 
                          required
                          value={formData.transaction_reference}
                          onChange={handleInputChange}
                          placeholder={
                            formData.payment_method === 'ecocash' 
                              ? 'e.g. MP260521.1408.H00342' 
                              : formData.payment_method === 'swipe' 
                                ? 'e.g. Visa AppRef 7810342' 
                                : 'e.g. Bank Ref STC-2810-4812'
                          }
                          className="w-full bg-white border border-cyan-500/40 rounded-xl py-3.5 px-4 text-slate-900 focus:outline-none focus:border-cyan-500 text-xs font-sans"
                        />
                      </div>
                    )}
                  </div>

                </div>

                <div className="flex justify-between pt-4">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-mono text-xs font-semibold py-3 px-6 rounded-xl inline-flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" /> PREVIOUS
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || (formData.payment_method !== 'usd' && !formData.transaction_reference)}
                    className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 text-white font-mono text-xs font-bold py-3.5 px-8 rounded-xl shadow-lg shadow-cyan-600/30 inline-flex items-center gap-1 hover:scale-102 transition-transform cursor-pointer"
                  >
                    {isSubmitting ? 'VERIFYING TRANSACTIONS...' : 'SUBMIT REGISTRATION'}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ================= STEP 5: SUCCESS & BADGE PASS GENERATED ================= */}
            {step === 5 && successResult && (
              <div className="space-y-6 text-center">
                
                {/* Visual success beacon */}
                <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-600 flex items-center justify-center mx-auto mb-4 animate-cyber-pulse">
                  <CheckCircle className="w-8 h-8" />
                </div>

                <div>
                  <h2 className="text-3xl font-space font-black text-slate-900 mb-2">PASS RESERVED SECURELY!</h2>
                  <p className="text-sm text-slate-500 max-w-lg mx-auto">
                    Welcome to the AI Summit, <span className="text-slate-900 font-semibold">{successResult.full_name}</span>. Your high-tech cryptographically signed digital pass is ready.
                  </p>
                </div>

                {/* Highlighted Ticket Card */}
                <div className="bg-white border border-slate-200/80 shadow-md rounded-2xl p-6 max-w-md mx-auto text-left relative overflow-hidden font-mono text-xs space-y-4">
                  <div className="absolute top-0 right-0 bg-cyan-50 border-b border-l border-cyan-150 text-[9px] font-bold px-3 py-1 text-cyan-700 tracking-widest uppercase rounded-bl-lg">
                    {successResult.ticket_category.toUpperCase()} PASS
                  </div>
                  
                  <div>
                    <h5 className="text-[10px] text-slate-400 uppercase tracking-widest mb-0.5">ATTENDEE NAME</h5>
                    <p className="text-base font-space font-bold text-slate-900 leading-normal">{successResult.full_name}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h5 className="text-[10px] text-slate-400 uppercase tracking-widest mb-0.5">REGISTRATION ID</h5>
                      <p className="text-sm font-extrabold text-cyan-600">{successResult.registration_id}</p>
                    </div>
                    <div>
                      <h5 className="text-[10px] text-slate-400 uppercase tracking-widest mb-0.5">TICKET NUMBER</h5>
                      <p className="text-sm font-extrabold text-slate-900">{successResult.ticket_number}</p>
                    </div>
                  </div>

                  <div>
                    <h5 className="text-[10px] text-slate-400 uppercase tracking-widest mb-0.5">VENUE LOCATION</h5>
                    <p className="text-xs font-semibold text-slate-700">{successVenueLocation}</p>
                  </div>
                  <div>
                    <h5 className="text-[10px] text-slate-400 uppercase tracking-widest mb-0.5">VALIDITY PERIOD</h5>
                    <p className="text-xs font-semibold text-slate-700">{successEventDateRange}</p>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 max-w-md mx-auto text-xs text-slate-600 text-left font-sans flex items-start gap-3">
                  <Clock className="w-5 h-5 shrink-0 text-cyan-600 mt-0.5" />
                  <div>
                    <span className="text-slate-900 font-semibold block mb-0.5">Email Delivery Dispatched</span>
                    An HTML copy of your ticket and signed barcode has been emailed to <span className="text-cyan-600 font-mono">{successResult.email}</span>. Please verify your inbox/spam folder.
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
                  <Link 
                    href={`/ticket/${successResult.registration_id}`}
                    className="bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-cyan-600/20 inline-flex items-center justify-center gap-1.5 hover:scale-102 transition-transform cursor-pointer"
                  >
                    <Eye className="w-4 h-4" /> VIEW DIGITAL PASS
                  </Link>
                  <Link 
                    href="/"
                    className="border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-mono text-xs font-bold py-3.5 px-6 rounded-xl inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    RETURN TO SUMMIT
                  </Link>
                </div>

              </div>
            )}

          </form>
        </div>
      </div>
    </div>
  );
}

export default function RegisterWizard() {
  return (
    <Suspense fallback={<div className="text-center font-mono py-20 text-cyan-600 animate-pulse">BOOTING SUMMIT SECURE GATEWAY...</div>}>
      <RegisterWizardContent />
    </Suspense>
  );
}
