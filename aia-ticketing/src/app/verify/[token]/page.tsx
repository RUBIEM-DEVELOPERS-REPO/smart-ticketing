'use client';

// Always rendered at request time — never statically prerendered
export const dynamic = 'force-dynamic';
import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { 
  ShieldCheck, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  User, 
  Building,
  RotateCcw,
  Cpu,
  ArrowRight
} from 'lucide-react';
import { Attendee, ApiResponse } from '@/types';
import { getTicketCategoryColor, getPaymentStatusColor } from '@/lib/utils';

interface PageProps {
  params: Promise<{ token: string }>;
}

export default function VerifyTokenPage({ params }: PageProps) {
  const { token } = use(params);
  
  const [attendee, setAttendee] = useState<Attendee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [checkinResult, setCheckinResult] = useState<any>(null);

  // Fetch attendee details by token on load
  useEffect(() => {
    async function loadAttendee() {
      try {
        const response = await fetch(`/api/checkin?token=${token}`);
        // Let's implement a GET method in api/checkin or use custom fetch
        const dbRes = await fetch(`/api/register?token=${token}`); // Wait, let's hit a server get action or we can implement it in the db layer
        
        // Actually, we can hit checkin API route but we need a simple GET helper. Let's make an API endpoint GET in api/checkin to retrieve attendee by token
        const res = await fetch(`/api/checkin?token=${token}`);
        const data = await res.json();
        
        if (data.success) {
          setAttendee(data.data.attendee);
        } else {
          setError(data.error || 'Seat record not found.');
        }
      } catch (err) {
        console.error(err);
        setError('Network query failed.');
      } finally {
        setLoading(false);
      }
    }
    loadAttendee();
  }, [token]);

  // Handle single-tap checkin
  const handleCheckin = async () => {
    if (!attendee) return;
    setCheckinLoading(true);

    try {
      const response = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: token,
          checkerName: 'Direct Mobile URL Link'
        })
      });

      const res = await response.json();
      if (res.success) {
        setCheckinResult({
          success: true,
          status: 'verified',
          message: res.message,
          checked_at: res.data.checked_in_at
        });
        
        // Reload attendee details to update checkin status pill
        setAttendee(res.data.attendee);
      } else {
        const status = res.data?.status || 'invalid';
        setCheckinResult({
          success: false,
          status: status,
          message: res.error || 'Check-in blocked.'
        });
      }
    } catch (err) {
      console.error(err);
      setCheckinResult({
        success: false,
        status: 'invalid',
        message: 'Gate lookup network request failed.'
      });
    } finally {
      setCheckinLoading(false);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto my-12 px-6">
      
      {/* Header links */}
      <div className="flex items-center justify-between mb-8">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-600 hover:text-cyan-700 transition-colors">
          <RotateCcw className="w-4 h-4" /> RETURN HOME
        </Link>
        <Link href="/verify" className="text-xs font-mono text-cyan-700 hover:text-cyan-800 bg-cyan-50 hover:bg-cyan-100/85 border border-cyan-200 px-3 py-1.5 rounded-lg shadow-sm transition-all">
          BACK TO CAMERA SCANNER
        </Link>
      </div>

      <div className="glass-panel rounded-3xl border border-slate-200/60 overflow-hidden shadow-xl relative">
        <div className="absolute top-0 left-0 w-full h-[3px] bg-cyan-500"></div>

        <div className="p-8 sm:p-10">
          
          {/* 1. LOADING STATE */}
          {loading && (
            <div className="py-12 text-center space-y-3 font-mono text-cyan-600">
              <Cpu className="w-10 h-10 mx-auto animate-spin" />
              <p className="text-xs font-bold text-slate-700">CROSS-CHECKING CRYPTO SECURE KEYS...</p>
            </div>
          )}

          {/* 2. ERROR STATE */}
          {!loading && error && (
            <div className="text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto animate-pulse">
                <XCircle className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-space font-extrabold text-slate-900">INVALID/EXPIRED TOKEN</h3>
                <p className="text-xs text-slate-500 max-w-xs mx-auto mt-2 leading-relaxed">
                  {error}. Secure credentials signature expired or ticket registration was revoked.
                </p>
              </div>
              <Link 
                href="/verify"
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-mono text-xs font-bold py-3.5 px-6 rounded-xl shadow-lg inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                RETURN TO CAMERA SCANNER
              </Link>
            </div>
          )}

          {/* 3. ATTENDEE PROFILE DETAILS */}
          {!loading && attendee && !checkinResult && (
            <div className="space-y-6">
              
              <div className="text-center">
                <div className="inline-flex p-2.5 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-600 mb-3">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-space font-extrabold text-slate-900">SECURE KEY VERIFICATION</h3>
                <p className="text-xs text-slate-500">Cryptographic signature verified successfully.</p>
              </div>

              {/* Holographic Badge Ticket Class */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 relative overflow-hidden font-mono text-xs text-left space-y-4 shadow-sm">
                {(() => {
                  const catColors = getTicketCategoryColor(attendee.ticket_category as any);
                  return (
                    <div className={`absolute top-0 right-0 ${catColors.bg} border-b border-l border-slate-200 text-[9px] font-bold px-3 py-1 ${catColors.text} tracking-widest uppercase rounded-bl-lg`}>
                      {attendee.ticket_category.toUpperCase()} PASS
                    </div>
                  );
                })()}

                <div>
                  <span className="text-slate-500 block text-[9px]">DELEGATE HOLDER NAME</span>
                  <span className="text-base font-space font-bold text-slate-900 leading-normal">{attendee.full_name}</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-slate-500 block text-[9px]">REGISTRATION ID</span>
                    <span className="text-xs text-cyan-700 font-bold">{attendee.registration_id}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px]">TICKET NUMBER</span>
                    <span className="text-xs text-slate-900 font-bold">{attendee.ticket_number}</span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 block text-[9px]">ORGANIZATION</span>
                  <span className="text-xs text-slate-600 font-sans">{attendee.organization || 'Independent Delegate'}</span>
                </div>

                <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-[10px]">
                  <span className="text-slate-500">CURRENT GATE CAP:</span>
                  
                  {attendee.checkin && attendee.checkin.is_valid ? (
                    <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full text-[9px] font-bold">
                      <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                      CHECKED IN
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full text-[9px] font-bold">
                      <CheckCircle className="w-3 h-3 text-emerald-600 shrink-0" />
                      ELIGIBLE GATE ENTRY
                    </span>
                  )}
                </div>
              </div>

              {/* Big Action Submit button */}
              <button
                onClick={handleCheckin}
                disabled={checkinLoading}
                className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 disabled:opacity-50 text-white font-mono text-xs font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-cyan-600/20 flex items-center justify-center gap-1.5 hover:scale-[1.01] transition-transform cursor-pointer"
              >
                {checkinLoading ? 'VERIFYING CREDENTIAL KEYS...' : 'CONFIRM ACCESS GATE ENTRY'}
                <ArrowRight className="w-4 h-4" />
              </button>

            </div>
          )}

          {/* ================= 4. CHECK-IN OPERATION OUTCOMES ================= */}
          {checkinResult && (
            <div className="space-y-6 text-center animate-float">
              
              {checkinResult.status === 'verified' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-space font-extrabold text-slate-900">ACCESS GRANTED</h3>
                    <p className="text-xs text-emerald-700 font-mono mt-1">{checkinResult.message}</p>
                  </div>
                </>
              )}

              {checkinResult.status === 'already_checked_in' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                    <AlertTriangle className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-space font-extrabold text-slate-900">DUPLICATE ENTRY</h3>
                    <p className="text-xs text-amber-700 font-mono mt-1">{checkinResult.message}</p>
                  </div>
                </>
              )}

              {checkinResult.status === 'payment_pending' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
                    <XCircle className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-space font-extrabold text-slate-900">GATE BLOCKED</h3>
                    <p className="text-xs text-red-700 font-mono mt-1">{checkinResult.message}</p>
                  </div>
                </>
              )}

              {checkinResult.status === 'invalid' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
                    <XCircle className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-space font-extrabold text-slate-900">VERIFICATION FAILED</h3>
                    <p className="text-xs text-red-700 font-mono mt-1">{checkinResult.message}</p>
                  </div>
                </>
              )}

              <div className="flex flex-col gap-3 pt-4">
                <Link
                  href="/verify"
                  className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-mono text-xs font-bold py-3.5 px-6 rounded-xl hover:scale-[1.01] transition-transform shadow-md inline-flex items-center justify-center"
                >
                  RETURN TO CAMERA SCANNER
                </Link>
                <Link
                  href="/"
                  className="w-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-mono text-xs font-bold py-3.5 px-6 rounded-xl transition-all inline-flex items-center justify-center shadow-sm"
                >
                  RETURN TO PORTAL
                </Link>
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
