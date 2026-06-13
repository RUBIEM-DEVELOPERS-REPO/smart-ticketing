'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import {
  Search,
  Cpu,
  ShieldCheck,
  User,
  Mail,
  Phone,
  Building2,
  MapPin,
  Calendar,
  CreditCard,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ChevronRight,
  ArrowLeft,
  RotateCcw,
  Ticket,
  QrCode,
  Eye,
  Loader2,
  BadgeCheck,
  Clock
} from 'lucide-react';

// ─── Colour helpers ──────────────────────────────────────────────────────────
const CATEGORY_STYLES: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  vip:      { bg: 'bg-amber-50',   text: 'text-amber-700',  border: 'border-amber-300',  dot: 'bg-amber-500' },
  standard: { bg: 'bg-cyan-50',    text: 'text-cyan-700',   border: 'border-cyan-300',   dot: 'bg-cyan-500'  },
  student:  { bg: 'bg-blue-50',    text: 'text-blue-700',   border: 'border-blue-300',   dot: 'bg-blue-500'  },
  speaker:  { bg: 'bg-purple-50',  text: 'text-purple-700', border: 'border-purple-300', dot: 'bg-purple-500'},
  sponsor:  { bg: 'bg-emerald-50', text: 'text-emerald-700',border: 'border-emerald-300',dot: 'bg-emerald-500'},
  exhibitor:{ bg: 'bg-rose-50',    text: 'text-rose-700',   border: 'border-rose-300',   dot: 'bg-rose-500'  },
  media:    { bg: 'bg-slate-50',   text: 'text-slate-700',  border: 'border-slate-300',  dot: 'bg-slate-500' },
};

const PAYMENT_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  paid:           { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  pending:        { bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-500'   },
  complimentary:  { bg: 'bg-purple-50',  text: 'text-purple-700',  dot: 'bg-purple-500'  },
};

function formatDate(iso?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-GB', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

// ─── Field Row Component ─────────────────────────────────────────────────────
function FieldRow({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-400">{label}</span>
      <span className={`text-xs ${mono ? 'font-mono' : 'font-sans'} text-slate-800 font-medium leading-relaxed`}>
        {value || <span className="text-slate-300 italic">Not provided</span>}
      </span>
    </div>
  );
}

// ─── Status Badge ────────────────────────────────────────────────────────────
function StatusBadge({ status, label }: { status: string; label: string }) {
  const s = PAYMENT_STYLES[status] ?? PAYMENT_STYLES.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase border ${s.bg} ${s.text} border-current/20`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {label}
    </span>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function TicketLookupPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [attendee, setAttendee] = useState<any>(null);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const id = query.trim().toUpperCase();
    if (!id) return;

    setLoading(true);
    setError('');
    setAttendee(null);

    try {
      const res = await fetch(`/api/checkin?registrationId=${encodeURIComponent(id)}`);
      const data = await res.json();
      if (data.success && data.data?.attendee) {
        setAttendee(data.data.attendee);
      } else {
        setError(data.error || 'No matching record found. Please check the Registration ID and try again.');
      }
    } catch {
      setError('Network error — please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setAttendee(null);
    setError('');
    setQuery('');
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const catStyles = attendee ? (CATEGORY_STYLES[attendee.ticket_category] ?? CATEGORY_STYLES.standard) : null;
  const isCheckedIn = !!(attendee?.checkin?.is_valid);

  return (
    <div className="w-full max-w-3xl mx-auto my-12 px-6 font-sans">

      {/* ─── Back nav ─────────────────────────────────────────────────────── */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-600 hover:text-cyan-700 transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" /> RETURN TO PORTAL
      </Link>

      {/* ─── Page heading ─────────────────────────────────────────────────── */}
      <div className="text-center mb-10">
        <div className="inline-flex p-3 rounded-2xl bg-cyan-50 border border-cyan-200 text-cyan-600 mb-5 animate-pulse">
          <Ticket className="w-7 h-7" />
        </div>
        <h1 className="text-3xl font-space font-extrabold text-slate-900 tracking-tight mb-2">
          DELEGATE TICKET LOOKUP
        </h1>
        <p className="text-sm text-slate-500 max-w-lg mx-auto leading-relaxed">
          Enter a Registration ID (e.g. <span className="font-mono text-cyan-700 font-semibold">AIA-2026-VIP-10000</span>) to instantly retrieve a registered delegate&apos;s full profile, payment record, and gate status.
        </p>
      </div>

      {/* ─── Search form ──────────────────────────────────────────────────── */}
      <form
        onSubmit={handleSearch}
        className="flex gap-3 mb-8"
      >
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-500/70 pointer-events-none" />
          <input
            ref={inputRef}
            id="ticket-lookup-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value.toUpperCase())}
            placeholder="AIA-2026-VIP-10000"
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-white border-2 border-slate-200 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 rounded-2xl py-4 pl-11 pr-4 text-slate-900 font-mono text-sm placeholder:text-slate-400 placeholder:font-sans placeholder:text-xs outline-none transition-all shadow-sm"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          id="ticket-lookup-submit"
          className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-mono text-xs font-bold py-4 px-6 rounded-2xl shadow-lg shadow-cyan-600/20 flex items-center gap-2 hover:scale-[1.02] transition-all cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Search className="w-4 h-4" />
          )}
          {loading ? 'SEARCHING...' : 'FIND TICKET'}
        </button>
      </form>

      {/* ─── Error State ──────────────────────────────────────────────────── */}
      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-4 mb-6 shadow-sm">
          <XCircle className="w-6 h-6 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-700 mb-1 font-mono">RECORD NOT FOUND</p>
            <p className="text-xs text-red-600 leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      {/* ─── Loading skeleton ─────────────────────────────────────────────── */}
      {loading && (
        <div className="bg-white border border-slate-200 rounded-3xl p-8 space-y-5 shadow-lg animate-pulse">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-slate-100 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-slate-100 rounded w-1/2" />
              <div className="h-3 bg-slate-100 rounded w-1/3" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-2 bg-slate-100 rounded w-2/3" />
                <div className="h-3 bg-slate-100 rounded w-full" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Result Card ──────────────────────────────────────────────────── */}
      {attendee && !loading && (
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xl">

          {/* Tier accent bar */}
          <div className={`h-1.5 w-full ${
            attendee.ticket_category === 'vip'      ? 'bg-gradient-to-r from-amber-400 to-amber-600' :
            attendee.ticket_category === 'student'  ? 'bg-gradient-to-r from-blue-400 to-blue-600' :
            attendee.ticket_category === 'speaker'  ? 'bg-gradient-to-r from-purple-400 to-purple-600' :
            attendee.ticket_category === 'sponsor'  ? 'bg-gradient-to-r from-emerald-400 to-emerald-600' :
                                                      'bg-gradient-to-r from-cyan-400 to-cyan-600'
          }`} />

          {/* ── Card Header ─────────────────────────────────────────────── */}
          <div className="px-8 pt-8 pb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-5 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center border-2 ${catStyles?.border} ${catStyles?.bg} shrink-0`}>
                <User className={`w-7 h-7 ${catStyles?.text}`} />
              </div>
              <div>
                <h2 className="text-xl font-space font-extrabold text-slate-900 tracking-tight">
                  {attendee.full_name}
                </h2>
                <p className="text-xs text-slate-500 font-mono mt-0.5">{attendee.email}</p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  {/* Ticket category badge */}
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${catStyles?.bg} ${catStyles?.text} ${catStyles?.border}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${catStyles?.dot}`} />
                    {attendee.ticket_category.toUpperCase()} PASS
                  </span>
                  {/* Check-in status */}
                  {isCheckedIn ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle className="w-3 h-3" /> CHECKED IN
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-slate-50 text-slate-500 border border-slate-200">
                      <Clock className="w-3 h-3" /> PENDING GATE
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* IDs + Quick actions */}
            <div className="text-right shrink-0 space-y-2">
              <div>
                <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest block">Registration ID</span>
                <span className="font-mono font-extrabold text-cyan-600 text-sm">{attendee.registration_id}</span>
              </div>
              <div>
                <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest block">Ticket No.</span>
                <span className="font-mono text-slate-700 text-xs">{attendee.ticket_number}</span>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Link
                  href={`/ticket/${attendee.registration_id}`}
                  className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-3 py-1.5 rounded-lg bg-cyan-50 border border-cyan-200 text-cyan-700 hover:bg-cyan-100 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" /> VIEW PASS
                </Link>
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> NEW LOOKUP
                </button>
              </div>
            </div>
          </div>

          {/* ── Section: Personal Info ───────────────────────────────────── */}
          <div className="px-8 py-6 border-b border-slate-100">
            <h3 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <User className="w-3.5 h-3.5" /> PERSONAL DETAILS
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
              <FieldRow label="Full Legal Name" value={attendee.full_name} />
              <FieldRow label="Gender" value={attendee.gender?.toUpperCase()} mono />
              <FieldRow label="Date of Birth" value={attendee.date_of_birth || '—'} mono />
              <FieldRow label="National ID" value={attendee.national_id || '—'} mono />
              <FieldRow label="Phone Number" value={attendee.phone} mono />
              <FieldRow label="Email Address" value={attendee.email} />
            </div>
          </div>

          {/* ── Section: Location ───────────────────────────────────────── */}
          <div className="px-8 py-6 border-b border-slate-100">
            <h3 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5" /> LOCATION &amp; ORGANISATION
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
              <FieldRow label="Country" value={attendee.country} />
              <FieldRow label="City" value={attendee.city} />
              <FieldRow label="Address" value={attendee.address || '—'} />
              <FieldRow label="Organisation" value={attendee.organization || 'Independent'} />
              <FieldRow label="Job Title / Position" value={attendee.position || '—'} />
            </div>
          </div>

          {/* ── Section: Event Preferences ──────────────────────────────── */}
          <div className="px-8 py-6 border-b border-slate-100">
            <h3 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5" /> CONFERENCE PREFERENCES
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              <FieldRow
                label="Attendance Days"
                value={(attendee.attendance_days || []).join(' · ') || 'All Days'}
              />
              <FieldRow
                label="Preferred Session Tracks"
                value={(attendee.preferred_sessions || []).join(' · ') || 'All general sessions'}
              />
              <FieldRow
                label="Dietary Requirement"
                value={attendee.dietary_preference || 'None'}
              />
              <FieldRow
                label="Special Requirements"
                value={attendee.special_requirements || 'None'}
              />
            </div>
          </div>

          {/* ── Section: Payment ────────────────────────────────────────── */}
          <div className="px-8 py-6 border-b border-slate-100">
            <h3 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <CreditCard className="w-3.5 h-3.5" /> PAYMENT RECORD
            </h3>
            {attendee.payment ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-400">Status</span>
                  <StatusBadge status={attendee.payment.status} label={attendee.payment.status.toUpperCase()} />
                </div>
                <FieldRow label="Amount Charged" value={`$${attendee.payment.amount} ${attendee.payment.currency}`} mono />
                <FieldRow label="Payment Method" value={attendee.payment.payment_method?.toUpperCase()} mono />
                <FieldRow label="Transaction Reference" value={attendee.payment.transaction_reference || 'N/A'} mono />
                <FieldRow label="Payment Date" value={attendee.payment.approved_at ? formatDate(attendee.payment.approved_at) : '—'} mono />
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic font-sans">No payment record linked to this registration.</p>
            )}
          </div>

          {/* ── Section: Check-in Status ─────────────────────────────────── */}
          <div className="px-8 py-6">
            <h3 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5" /> GATE CHECK-IN STATUS
            </h3>
            {isCheckedIn ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex items-start gap-4">
                <BadgeCheck className="w-8 h-8 text-emerald-600 shrink-0" />
                <div className="space-y-2 w-full">
                  <p className="text-sm font-space font-extrabold text-emerald-800">ACCESS GRANTED — VENUE VERIFIED</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                    <FieldRow label="Checked In At" value={formatDate(attendee.checkin.checked_in_at)} mono />
                    <FieldRow label="Checked In By" value={attendee.checkin.checked_in_by || 'Gate Scanner'} mono />
                    <FieldRow label="Method" value={attendee.checkin.method?.replace('_', ' ').toUpperCase() || 'MANUAL'} mono />
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
                <Clock className="w-7 h-7 text-slate-400 shrink-0" />
                <div>
                  <p className="text-sm font-mono font-bold text-slate-700">PENDING GATE ENTRANCE</p>
                  <p className="text-xs text-slate-400 mt-0.5">This delegate has not yet been scanned at any gate checkpoint.</p>
                </div>
              </div>
            )}

            {/* Registration timestamp */}
            <p className="text-[10px] text-slate-400 font-mono mt-4 text-right">
              Registered: {formatDate(attendee.created_at)}
            </p>
          </div>

        </div>
      )}

      {/* ─── Hint when idle ───────────────────────────────────────────────── */}
      {!attendee && !error && !loading && (
        <div className="text-center py-16 space-y-3">
          <QrCode className="w-12 h-12 mx-auto text-slate-200" />
          <p className="text-xs text-slate-400 font-mono">Enter a Registration ID above to retrieve a delegate&apos;s full record.</p>
          <p className="text-[10px] text-slate-300 font-sans">
            Format: <span className="font-mono">AIA-2026-[CATEGORY]-[SERIAL]</span>
          </p>
        </div>
      )}

    </div>
  );
}
