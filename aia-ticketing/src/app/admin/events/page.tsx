'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  CalendarDays, Plus, Pencil, Trash2, CheckCircle2, Circle,
  X, Save, Cpu, MapPin, Globe, Phone, Mail, AlertTriangle,
  ChevronDown, ChevronUp, ToggleLeft, ToggleRight, Loader2,
  Tag, DollarSign, ListChecks, Sparkles
} from 'lucide-react';
import { Event, EventFormData, TicketTier, DEFAULT_TICKET_TIERS, TicketCategory } from '@/types';

// ─── Tier accent styling ────────────────────────────────────────────────────
const TIER_STYLE: Record<string, { ring: string; text: string; bg: string }> = {
  student:  { ring: 'ring-indigo-200', text: 'text-indigo-700', bg: 'bg-indigo-50' },
  standard: { ring: 'ring-cyan-200',   text: 'text-cyan-700',   bg: 'bg-cyan-50'   },
  vip:      { ring: 'ring-amber-200',  text: 'text-amber-700',  bg: 'bg-amber-50'  },
  speaker:  { ring: 'ring-purple-200', text: 'text-purple-700', bg: 'bg-purple-50' },
  sponsor:  { ring: 'ring-emerald-200',text: 'text-emerald-700',bg: 'bg-emerald-50'},
  exhibitor:{ ring: 'ring-orange-200', text: 'text-orange-700', bg: 'bg-orange-50' },
  media:    { ring: 'ring-slate-200',  text: 'text-slate-700',  bg: 'bg-slate-50'  },
};

const TIER_CATEGORIES: TicketCategory[] = ['student', 'standard', 'vip', 'speaker', 'sponsor', 'exhibitor', 'media'];

// ─── Empty event form ────────────────────────────────────────────────────────
function emptyFormData(): EventFormData {
  const now = new Date();
  const nextYear = now.getFullYear() + 1;
  return {
    name: '',
    theme: '',
    description: '',
    venue: '',
    city: '',
    country: '',
    start_date: `${nextYear}-01-01`,
    end_date: `${nextYear}-01-03`,
    valid_from: `${nextYear}-01-01T07:00:00`,
    valid_until: `${nextYear}-01-03T18:00:00`,
    registration_open: new Date().toISOString().slice(0, 16),
    registration_close: `${nextYear}-01-01T00:00:00`,
    website: '',
    contact_email: '',
    contact_phone: '',
    banner_url: '',
    is_active: false,
    ticket_tiers: DEFAULT_TICKET_TIERS.map(t => ({ ...t })),
  };
}

// ─── Inline label/input helper ───────────────────────────────────────────────
function Field({
  label, children, className = '',
}: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">
        {label}
      </label>
      {children}
    </div>
  );
}

const inputCls =
  'w-full bg-slate-50/80 border border-slate-200 rounded-xl py-3 px-4 text-slate-900 text-xs font-sans focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 transition-all placeholder-slate-400';

const textareaCls =
  'w-full bg-slate-50/80 border border-slate-200 rounded-xl py-3 px-4 text-slate-900 text-xs font-sans focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 transition-all placeholder-slate-400 resize-none';

// ─── Ticket Tier Sub-Editor ──────────────────────────────────────────────────
function TierEditor({
  tier,
  onChange,
  onRemove,
  canRemove,
}: {
  tier: Omit<TicketTier, 'id' | 'event_id'>;
  onChange: (updated: Omit<TicketTier, 'id' | 'event_id'>) => void;
  onRemove?: () => void;
  canRemove?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const style = TIER_STYLE[tier.category] ?? TIER_STYLE.standard;

  const handleFeatureChange = (idx: number, val: string) => {
    const feats = [...tier.features];
    feats[idx] = val;
    onChange({ ...tier, features: feats });
  };

  const addFeature = () => onChange({ ...tier, features: [...tier.features, ''] });
  const removeFeature = (idx: number) => {
    const feats = [...tier.features];
    feats.splice(idx, 1);
    onChange({ ...tier, features: feats });
  };

  return (
    <div className={`border rounded-xl overflow-hidden transition-all ${style.ring} ring-1 ${style.bg}`}>
      {/* Tier header row */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-100/50 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <Tag className={`w-4 h-4 ${style.text}`} />
          <span className={`font-mono font-bold text-xs uppercase tracking-widest ${style.text}`}>
            {tier.label || tier.category}
          </span>
          <span className="text-slate-500 font-mono text-[10px]">
            ${tier.price} {tier.currency}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full border ${style.bg} ${style.text} ${style.ring.replace('ring-', 'border-')}`}>
            {tier.is_active ? 'ACTIVE' : 'INACTIVE'}
          </span>
          {canRemove && onRemove && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onRemove(); }}
              className="text-[10px] font-mono font-bold text-red-600 hover:text-red-700 transition-colors px-2 py-1 rounded-lg border border-red-100 bg-red-50"
            >
              REMOVE
            </button>
          )}
          {open ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
        </div>
      </button>

      {/* Expanded tier editor */}
      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-slate-200/60">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
            <Field label="Category">
              <select
                className={inputCls}
                value={tier.category}
                onChange={e => onChange({ ...tier, category: e.target.value as TicketCategory })}
              >
                {TIER_CATEGORIES.map((option) => (
                  <option key={option} value={option}>{option.toUpperCase()}</option>
                ))}
              </select>
            </Field>
            <Field label="Label">
              <input
                className={inputCls}
                value={tier.label}
                onChange={e => onChange({ ...tier, label: e.target.value })}
                placeholder="e.g. Student Early Bird"
              />
            </Field>
            <Field label="Price (USD)">
              <input
                type="number"
                min={0}
                className={inputCls}
                value={tier.price}
                onChange={e => onChange({ ...tier, price: Number(e.target.value) })}
              />
            </Field>
          </div>

          <Field label="Description">
            <textarea
              rows={2}
              className={textareaCls}
              value={tier.description}
              onChange={e => onChange({ ...tier, description: e.target.value })}
              placeholder="Short pass description..."
            />
          </Field>

          <Field label="Requirements">
            <textarea
              rows={2}
              className={textareaCls}
              value={tier.requirements ?? ''}
              onChange={e => onChange({ ...tier, requirements: e.target.value })}
              placeholder="e.g. Valid student ID required at check-in"
            />
          </Field>

          <div>
            <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-2">
              Included Features
            </label>
            <div className="space-y-2">
              {tier.features.map((feat, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input
                    className={`${inputCls} flex-1`}
                    value={feat}
                    onChange={e => handleFeatureChange(idx, e.target.value)}
                    placeholder={`Feature ${idx + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => removeFeature(idx)}
                    className="text-red-500 hover:text-red-700 transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addFeature}
              className="mt-2 text-[10px] font-mono text-cyan-600 hover:text-cyan-700 transition-colors flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> ADD FEATURE
            </button>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onChange({ ...tier, is_active: !tier.is_active })}
              className={`flex items-center gap-1.5 text-[10px] font-mono font-bold transition-colors ${tier.is_active ? 'text-emerald-600' : 'text-slate-500'}`}
            >
              {tier.is_active
                ? <ToggleRight className="w-5 h-5 text-emerald-500" />
                : <ToggleLeft className="w-5 h-5 text-slate-400" />}
              {tier.is_active ? 'TIER ACTIVE' : 'TIER INACTIVE'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Event Form Modal ────────────────────────────────────────────────────────
function EventFormModal({
  initial,
  onClose,
  onSave,
  saving,
}: {
  initial: EventFormData | null;
  onClose: () => void;
  onSave: (data: EventFormData) => void;
  saving: boolean;
}) {
  const [form, setForm] = useState<EventFormData>(initial ?? emptyFormData());
  const [tab, setTab] = useState<'details' | 'tiers'>('details');

  const set = (key: keyof EventFormData, val: any) =>
    setForm(prev => ({ ...prev, [key]: val }));

  const handleTierChange = (idx: number, updated: Omit<TicketTier, 'id' | 'event_id'>) => {
    const tiers = [...form.ticket_tiers];
    tiers[idx] = updated;
    setForm(prev => ({ ...prev, ticket_tiers: tiers }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-xl overflow-hidden relative">
        {/* Top gradient accent */}
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-cyan-500 via-purple-500 to-amber-500 rounded-t-3xl" />

        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-slate-200/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-50 border border-cyan-100">
              <CalendarDays className="w-5 h-5 text-cyan-600" />
            </div>
            <div>
              <h2 className="font-space font-extrabold text-slate-900 text-lg">
                {initial ? 'EDIT EVENT' : 'CREATE NEW EVENT'}
              </h2>
              <p className="text-[10px] font-mono text-slate-500 tracking-widest">
                {initial ? 'MODIFY EVENT CONFIGURATION' : 'DEFINE A NEW EVENT FOR THIS PLATFORM'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex border-b border-slate-200/60 font-mono text-[10px] tracking-widest">
          {(['details', 'tiers'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-3 font-bold uppercase transition-all ${
                tab === t
                  ? 'text-cyan-600 border-b-2 border-cyan-500 bg-cyan-50/40'
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50/50'
              }`}
            >
              {t === 'details' ? '① EVENT DETAILS' : '② TICKET TIERS'}
            </button>
          ))}
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">

          {/* ── TAB 1: EVENT DETAILS ── */}
          {tab === 'details' && (
            <>
              <Field label="Event Name *">
                <input
                  className={inputCls}
                  required
                  value={form.name}
                  onChange={e => set('name', e.target.value)}
                  placeholder="e.g. AI SUMMIT AFRICA 2027"
                />
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Theme">
                  <input
                    className={inputCls}
                    value={form.theme}
                    onChange={e => set('theme', e.target.value)}
                    placeholder="e.g. Harnessing AI for Africa"
                  />
                </Field>
                <Field label="Website">
                  <input
                    className={inputCls}
                    value={form.website}
                    onChange={e => set('website', e.target.value)}
                    placeholder="www.example.com"
                  />
                </Field>
              </div>

              <Field label="Description">
                <textarea
                  rows={3}
                  className={textareaCls}
                  value={form.description}
                  onChange={e => set('description', e.target.value)}
                  placeholder="Brief event description shown on the landing page..."
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Venue *">
                  <input
                    className={inputCls}
                    required
                    value={form.venue}
                    onChange={e => set('venue', e.target.value)}
                    placeholder="HICC Auditorium"
                  />
                </Field>
                <Field label="City *">
                  <input
                    className={inputCls}
                    required
                    value={form.city}
                    onChange={e => set('city', e.target.value)}
                    placeholder="Harare"
                  />
                </Field>
                <Field label="Country *">
                  <input
                    className={inputCls}
                    required
                    value={form.country}
                    onChange={e => set('country', e.target.value)}
                    placeholder="Zimbabwe"
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Start Date *">
                  <input
                    type="date"
                    className={inputCls}
                    required
                    value={form.start_date}
                    onChange={e => set('start_date', e.target.value)}
                  />
                </Field>
                <Field label="End Date *">
                  <input
                    type="date"
                    className={inputCls}
                    required
                    value={form.end_date}
                    onChange={e => set('end_date', e.target.value)}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Ticket Valid From">
                  <input
                    type="datetime-local"
                    className={inputCls}
                    value={form.valid_from?.slice(0, 16)}
                    onChange={e => set('valid_from', e.target.value)}
                  />
                </Field>
                <Field label="Ticket Valid Until">
                  <input
                    type="datetime-local"
                    className={inputCls}
                    value={form.valid_until?.slice(0, 16)}
                    onChange={e => set('valid_until', e.target.value)}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Registration Opens">
                  <input
                    type="datetime-local"
                    className={inputCls}
                    value={form.registration_open?.slice(0, 16)}
                    onChange={e => set('registration_open', e.target.value)}
                  />
                </Field>
                <Field label="Registration Closes">
                  <input
                    type="datetime-local"
                    className={inputCls}
                    value={form.registration_close?.slice(0, 16)}
                    onChange={e => set('registration_close', e.target.value)}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Contact Email">
                  <input
                    type="email"
                    className={inputCls}
                    value={form.contact_email}
                    onChange={e => set('contact_email', e.target.value)}
                    placeholder="info@event.com"
                  />
                </Field>
                <Field label="Contact Phone">
                  <input
                    className={inputCls}
                    value={form.contact_phone}
                    onChange={e => set('contact_phone', e.target.value)}
                    placeholder="+263 78 000 0000"
                  />
                </Field>
              </div>

              {/* Active toggle */}
              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div>
                  <p className="text-xs font-mono font-bold text-slate-900">SET AS ACTIVE EVENT</p>
                  <p className="text-[10px] text-slate-500 font-sans mt-0.5">
                    Only one event can be active at a time. All others will be deactivated.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => set('is_active', !form.is_active)}
                  className={`transition-colors ${form.is_active ? 'text-emerald-500' : 'text-slate-400'}`}
                >
                  {form.is_active
                    ? <ToggleRight className="w-10 h-10 text-emerald-500" />
                    : <ToggleLeft className="w-10 h-10 text-slate-400" />}
                </button>
              </div>
            </>
          )}

          {/* ── TAB 2: TICKET TIERS ── */}
          {tab === 'tiers' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="text-[10px] font-mono text-slate-500 leading-relaxed sm:flex-1">
                  Configure each ticket type inside a category. Add multiple student or standard ticket types and set unique requirements for each.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const nextTier: Omit<TicketTier, 'id' | 'event_id'> = {
                      category: 'standard',
                      label: 'New Ticket Type',
                      price: 0,
                      currency: 'USD',
                      description: '',
                      requirements: '',
                      features: [],
                      is_active: true,
                    };
                    setForm(prev => ({ ...prev, ticket_tiers: [...prev.ticket_tiers, nextTier] }));
                  }}
                  className="inline-flex items-center gap-2 text-[10px] font-mono font-semibold uppercase text-cyan-600 hover:text-cyan-800 border border-cyan-200 bg-cyan-50 px-4 py-2 rounded-xl transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> ADD TICKET TYPE
                </button>
              </div>
              {form.ticket_tiers.map((tier, idx) => (
                <TierEditor
                  key={`tier-${idx}`}
                  tier={tier}
                  onChange={updated => handleTierChange(idx, updated)}
                  onRemove={() => {
                    const nextTiers = [...form.ticket_tiers];
                    nextTiers.splice(idx, 1);
                    setForm(prev => ({ ...prev, ticket_tiers: nextTiers }));
                  }}
                  canRemove={form.ticket_tiers.length > 1}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200/60 flex items-center justify-between gap-3 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-xs text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-350 bg-white hover:bg-slate-50 px-5 py-2.5 rounded-xl transition-all"
          >
            CANCEL
          </button>
          <button
            type="button"
            disabled={saving || !form.name || !form.venue || !form.start_date || !form.end_date}
            onClick={() => onSave(form)}
            className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 text-white font-mono text-xs font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-cyan-600/20 flex items-center gap-2 transition-all"
          >
            {saving
              ? <><Loader2 className="w-4 h-4 animate-spin" /> SAVING...</>
              : <><Save className="w-4 h-4" /> {initial ? 'SAVE CHANGES' : 'CREATE EVENT'}</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page Component ─────────────────────────────────────────────────────
export default function AdminEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Event | null>(null);
  const [saving, setSaving] = useState(false);

  // Active toggle loading
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Delete confirm
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ── Fetch all events ──────────────────────────────────────────────────────
  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/events');
      const data = await res.json();
      if (data.success) {
        setEvents(data.data ?? []);
      } else {
        setError(data.error ?? 'Failed to load events.');
      }
    } catch {
      setError('Network error loading events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadEvents(); }, [loadEvents]);

  // ── Set active event ──────────────────────────────────────────────────────
  const handleSetActive = async (id: string) => {
    setTogglingId(id);
    try {
      const res = await fetch('/api/events/active', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (data.success) {
        setEvents(prev => prev.map(e => e.id === id ? { ...e, is_active: true } : e));
      } else {
        alert(`Failed to set active event: ${data.error}`);
      }
    } catch {
      alert('Network error toggling active event.');
    } finally {
      setTogglingId(null);
    }
  };

  // ── Save (create or update) ───────────────────────────────────────────────
  const handleSave = async (formData: EventFormData) => {
    setSaving(true);
    try {
      let res: Response;
      if (editTarget) {
        res = await fetch('/api/events', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editTarget.id, ...formData }),
        });
      } else {
        res = await fetch('/api/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      }
      const data = await res.json();
      if (data.success) {
        setModalOpen(false);
        setEditTarget(null);
        await loadEvents();
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch {
      alert('Network error saving event.');
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/events?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setDeleteConfirmId(null);
        setEvents(prev => prev.filter(e => e.id !== id));
      } else {
        alert(`Delete failed: ${data.error}`);
      }
    } catch {
      alert('Network error deleting event.');
    } finally {
      setDeleting(false);
    }
  };

  // ── Format date helper ────────────────────────────────────────────────────
  const fmtDate = (d?: string) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const activeEvents = events.filter(e => e.is_active);

  return (
    <div className="max-w-6xl mx-auto space-y-8">

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="p-2 rounded-lg bg-cyan-50 border border-cyan-200">
              <CalendarDays className="w-5 h-5 text-cyan-600" />
            </div>
            <h1 className="font-space font-extrabold text-2xl text-slate-900 tracking-wide">
              EVENTS MANAGER
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-mono">
            Create, configure, and manage events. Set the active event to drive landing page, registration, and ticket generation.
          </p>
        </div>
        <button
          onClick={() => { setEditTarget(null); setModalOpen(true); }}
          className="flex items-center gap-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-50 hover:to-blue-50 text-white font-mono text-xs font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-cyan-600/20 transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          CREATE NEW EVENT
        </button>
      </div>

      {/* ── Active Event Banner ── */}
      {activeEvents.length > 0 && (
        <div className="relative overflow-hidden bg-gradient-to-r from-emerald-50/60 to-cyan-50/60 border border-emerald-200/80 rounded-2xl p-5 flex flex-col gap-4 shadow-sm">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_left,rgba(16,185,129,0.04),transparent)] pointer-events-none" />
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-100 border border-emerald-200 shrink-0">
              <Sparkles className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span className="text-[10px] font-mono font-bold text-emerald-700 tracking-widest uppercase">
                  {activeEvents.length > 1 ? 'ACTIVE EVENTS' : 'ACTIVE EVENT'}
                </span>
              </div>
              <p className="font-space font-extrabold text-slate-900 text-base leading-tight truncate">
                {activeEvents.length > 1
                  ? `${activeEvents.length} Events Are Live Now`
                  : activeEvents[0].name}
              </p>
              {activeEvents.length > 1 && (
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  {activeEvents.map(e => e.name).join(' • ')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}        {/* ── Content area ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-cyan-600 font-mono space-y-4">
          <Cpu className="w-10 h-10 animate-spin" />
          <p className="text-xs tracking-widest animate-pulse">LOADING EVENTS...</p>
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-2xl p-6 text-red-700 font-mono text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-24 space-y-4 bg-white border border-slate-200/80 rounded-2xl">
          <CalendarDays className="w-12 h-12 text-slate-350 mx-auto" />
          <p className="font-mono text-slate-500 text-sm">No events configured yet.</p>
          <button
            onClick={() => { setEditTarget(null); setModalOpen(true); }}
            className="inline-flex items-center gap-2 text-xs font-mono text-cyan-600 hover:text-cyan-700 border border-cyan-200 hover:border-cyan-300 bg-white hover:bg-cyan-50/50 px-5 py-2.5 rounded-xl transition-all shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> CREATE YOUR FIRST EVENT
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {events.map(event => {
            const isActive = event.is_active;
            const isToggling = togglingId === event.id;
            const tierCount = event.ticket_tiers?.length ?? 0;

            return (
              <div
                key={event.id}
                className={`relative border rounded-2xl p-5 sm:p-6 transition-all duration-300 group ${
                  isActive
                    ? 'border-emerald-300 bg-emerald-50/20 shadow-md shadow-emerald-100/25'
                    : 'border-slate-200/80 bg-white hover:border-slate-300 shadow-sm hover:shadow-md'
                }`}
              >
                {/* Active badge */}
                {isActive && (
                  <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-emerald-50 border border-emerald-250 px-2.5 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    <span className="text-[9px] font-mono font-bold text-emerald-700 tracking-widest">ACTIVE</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-start gap-4">

                  {/* Event icon */}
                  <div className={`p-3 rounded-xl border shrink-0 ${isActive ? 'bg-emerald-50 border-emerald-200' : 'bg-cyan-50/50 border-cyan-100'}`}>
                    <CalendarDays className={`w-6 h-6 ${isActive ? 'text-emerald-600' : 'text-cyan-600'}`} />
                  </div>

                  {/* Core info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-space font-extrabold text-slate-900 text-base leading-tight mb-1 truncate pr-16">
                      {event.name}
                    </h3>
                    {event.theme && (
                      <p className="text-[11px] text-slate-500 italic mb-2">"{event.theme}"</p>
                    )}

                    {/* Meta row */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-[10px] text-slate-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-cyan-600" />
                        {event.venue}, {event.city}, {event.country}
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarDays className="w-3 h-3 text-purple-600" />
                        {fmtDate(event.start_date)} – {fmtDate(event.end_date)}
                      </span>
                      {event.contact_email && (
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-amber-600" />
                          {event.contact_email}
                        </span>
                      )}
                    </div>

                    {/* Tier chips */}
                    {tierCount > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {(event.ticket_tiers ?? [])
                          .filter(t => t.is_active)
                          .map(t => {
                            const s = TIER_STYLE[t.category] ?? TIER_STYLE.standard;
                            return (
                              <span
                                key={t.id}
                                className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border ${s.bg} ${s.text} ${s.ring.replace('ring-', 'border-')}`}
                              >
                                {t.label} — ${t.price}
                              </span>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-slate-100">

                  {/* Set Active button */}
                  {!isActive ? (
                    <button
                      onClick={() => handleSetActive(event.id)}
                      disabled={!!togglingId}
                      className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-slate-500 hover:text-emerald-600 border border-slate-200 hover:border-emerald-300 bg-white hover:bg-emerald-50/50 px-3.5 py-2 rounded-xl transition-all disabled:opacity-40"
                    >
                      {isToggling
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <Circle className="w-3.5 h-3.5" />}
                      SET AS ACTIVE
                    </button>
                  ) : (
                    <span className="text-[10px] font-mono text-emerald-600 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      THIS IS THE ACTIVE EVENT
                    </span>
                  )}

                  {/* Edit / Delete */}
                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      onClick={() => { setEditTarget(event); setModalOpen(true); }}
                      className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-slate-500 hover:text-cyan-600 border border-slate-200 hover:border-cyan-300 bg-white hover:bg-cyan-50/50 px-3.5 py-2 rounded-xl transition-all"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      EDIT
                    </button>
                    <button
                      onClick={() => setDeleteConfirmId(event.id)}
                      disabled={isActive}
                      title={isActive ? 'Cannot delete the active event' : 'Delete event'}
                      className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-slate-500 hover:text-red-650 border border-slate-200 hover:border-red-300 bg-white hover:bg-red-50/50 px-3.5 py-2 rounded-xl transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      DELETE
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Create / Edit Modal ── */}
      {modalOpen && (
        <EventFormModal
          initial={
            editTarget
              ? {
                  name: editTarget.name,
                  theme: editTarget.theme ?? '',
                  description: editTarget.description ?? '',
                  venue: editTarget.venue,
                  city: editTarget.city,
                  country: editTarget.country,
                  start_date: editTarget.start_date,
                  end_date: editTarget.end_date,
                  valid_from: editTarget.valid_from,
                  valid_until: editTarget.valid_until,
                  registration_open: editTarget.registration_open ?? '',
                  registration_close: editTarget.registration_close ?? '',
                  website: editTarget.website ?? '',
                  contact_email: editTarget.contact_email ?? '',
                  contact_phone: editTarget.contact_phone ?? '',
                  banner_url: editTarget.banner_url ?? '',
                  is_active: editTarget.is_active,
                  ticket_tiers:
                    editTarget.ticket_tiers && editTarget.ticket_tiers.length > 0
                      ? editTarget.ticket_tiers.map(t => ({
                          category: t.category,
                          label: t.label,
                          price: t.price,
                          currency: t.currency,
                          description: t.description,
                          requirements: t.requirements ?? '',
                          features: t.features,
                          is_active: t.is_active,
                        }))
                      : DEFAULT_TICKET_TIERS.map(t => ({ ...t })),
                }
              : null
          }
          onClose={() => { setModalOpen(false); setEditTarget(null); }}
          onSave={handleSave}
          saving={saving}
        />
      )}

      {/* ── Delete Confirmation Dialog ── */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-red-150 rounded-2xl w-full max-w-sm p-6 space-y-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="font-space font-extrabold text-slate-900 text-base">DELETE EVENT</h3>
                <p className="text-[10px] font-mono text-slate-400">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 font-sans leading-relaxed">
              Are you sure you want to permanently delete this event and all its ticket tiers? Registered attendees will not be affected, but the event reference will be removed.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 font-mono text-xs text-slate-500 hover:text-slate-700 border border-slate-200 hover:border-slate-350 bg-white hover:bg-slate-50 py-2.5 rounded-xl transition-all"
              >
                CANCEL
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmId)}
                disabled={deleting}
                className="flex-1 flex items-center justify-center gap-2 font-mono text-xs font-bold text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 py-2.5 rounded-xl transition-all shadow-lg shadow-red-600/10"
              >
                {deleting ? <><Loader2 className="w-4 h-4 animate-spin" /> DELETING...</> : <><Trash2 className="w-4 h-4" /> CONFIRM DELETE</>}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
