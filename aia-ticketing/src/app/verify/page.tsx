'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { 
  ShieldCheck, 
  Camera, 
  Keyboard, 
  Search, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  User, 
  ChevronRight,
  RotateCcw,
  Cpu
} from 'lucide-react';
import { EVENT_CONFIG } from '@/types';
import { getTicketCategoryColor } from '@/lib/utils';

export default function VerifyPortal() {
  const [scanMethod, setScanMethod] = useState<'camera' | 'manual'>('camera');
  const [manualId, setManualId] = useState('');
  const [scannerActive, setScannerActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeEvent, setActiveEvent] = useState<any>(null);

  // Result overlay state
  const [result, setResult] = useState<{
    status: 'idle' | 'verified' | 'invalid' | 'already_checked_in' | 'payment_pending';
    message: string;
    attendee?: any;
    checked_in_at?: string;
  }>({ status: 'idle', message: '' });

  // Camera Scanning references
  const scannerRef = useRef<any>(null);
  const qrRegionId = "html5qr-code-full-reader";

  // Fetch active event on mount
  useEffect(() => {
    async function fetchActiveEvent() {
      try {
        const res = await fetch('/api/events/active');
        const data = await res.json();
        if (data.success && data.data) {
          const events = Array.isArray(data.data) ? data.data : [data.data];
          setActiveEvent(events[0] || null);
        }
      } catch (err) {
        console.error('Failed to fetch active event:', err);
      }
    }
    fetchActiveEvent();
  }, []);

  // Cleanup scanner on unmount
  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  // Initialize html5-qrcode
  const startScanner = async () => {
    setResult({ status: 'idle', message: '' });
    setScannerActive(true);
    
    // Dynamic import to prevent Next SSR build errors
    const { Html5QrcodeScanner } = await import('html5-qrcode');

    setTimeout(() => {
      try {
        const scanner = new Html5QrcodeScanner(
          qrRegionId,
          { 
            fps: 10, 
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0,
            showTorchButtonIfSupported: true
          },
          /* verbose= */ false
        );

        scanner.render(onScanSuccess, onScanFailure);
        scannerRef.current = scanner;
      } catch (err) {
        console.error("Scanner startup failed:", err);
        setScannerActive(false);
      }
    }, 100);
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      try {
        scannerRef.current.clear();
        scannerRef.current = null;
      } catch (e) {
        console.error(e);
      }
    }
    setScannerActive(false);
  };

  // Success Scan Handler
  const onScanSuccess = async (decodedText: string) => {
    stopScanner();
    setLoading(true);

    try {
      // 1. Try to parse JSON from the QR code
      let token = '';
      let regId = '';

      try {
        const payload = JSON.parse(decodedText);
        token = payload.token || '';
        regId = payload.id || '';
      } catch {
        // Fallback if they scanned the raw verification link
        if (decodedText.includes('/verify/')) {
          token = decodedText.split('/verify/')[1];
        } else {
          token = decodedText; // assume raw token
        }
      }

      // 2. Query gate validation route
      const response = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: token || undefined,
          registrationId: regId || undefined,
          checkerName: 'Main Gate Cam'
        })
      });

      const res = await response.json();
      if (res.success) {
        setResult({
          status: 'verified',
          message: res.message,
          attendee: res.data.attendee,
          checked_in_at: res.data.checked_in_at
        });
      } else {
        const status = res.data?.status || 'invalid';
        setResult({
          status: status,
          message: res.error || 'Invalid ticket.',
          attendee: res.data?.attendee,
          checked_in_at: res.data?.attendee?.checkin?.checked_in_at
        });
      }

    } catch (err: any) {
      console.error(err);
      setResult({
        status: 'invalid',
        message: 'Could not resolve scanned code. Make sure this is an official AI Summit ticket.'
      });
    } finally {
      setLoading(false);
    }
  };

  const onScanFailure = (error: any) => {
    // Console spam prevention
  };

  // Manual Checkin Handler
  const handleManualCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualId) return;

    setLoading(true);
    setResult({ status: 'idle', message: '' });

    try {
      const response = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          registrationId: manualId,
          checkerName: 'Manual Gate Keyboard'
        })
      });

      const res = await response.json();
      if (res.success) {
        setResult({
          status: 'verified',
          message: res.message,
          attendee: res.data.attendee,
          checked_in_at: res.data.checked_in_at
        });
      } else {
        const status = res.data?.status || 'invalid';
        setResult({
          status: status,
          message: res.error || 'Invalid ticket.',
          attendee: res.data?.attendee,
          checked_in_at: res.data?.attendee?.checkin?.checked_in_at
        });
      }
    } catch (err) {
      console.error(err);
      setResult({ status: 'invalid', message: 'Manual lookup server request failed.' });
    } finally {
      setLoading(false);
    }
  };

  // Admin instant bypass for pending payments
  const handleAdminBypass = async () => {
    if (!result.attendee) return;
    setLoading(true);

    try {
      // 1. Approve payment
      const pResponse = await fetch('/api/checkin', { // Wait, we can hit an admin approval endpoint or update payment
        method: 'POST', // Let's mock approve payment then check-in
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          registrationId: result.attendee.registration_id,
          checkerName: 'Admin Counter Override'
        })
      });

      // Call database update directly through manual checkin endpoint mock. 
      // For this check-in flow, let's trigger a POST to approval endpoint.
      const approveRes = await fetch('/api/stats', { // using dynamic fallback, let's approve payment
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendeeId: result.attendee.id })
      });
      
      const pRes = await approveRes.json();

      if (pRes.success) {
        // Re-run check-in
        const checkinResponse = await fetch('/api/checkin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            registrationId: result.attendee.registration_id,
            checkerName: 'Admin Counter Override'
          })
        });
        const cRes = await checkinResponse.json();
        
        if (cRes.success) {
          setResult({
            status: 'verified',
            message: 'Admin Bypass: Payment Approved & Checked In successfully!',
            attendee: cRes.data.attendee,
            checked_in_at: cRes.data.checked_in_at
          });
        } else {
          alert('Gate check-in bypass failed.');
        }
      } else {
        alert('Payment approval override failed.');
      }
    } catch (e) {
      console.error(e);
      alert('Error updating payment credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto my-12 px-6">
      
      {/* Header link */}
      <div className="flex items-center justify-between mb-8">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-600 hover:text-cyan-700 transition-colors">
          <RotateCcw className="w-4 h-4" /> RETURN TO PORTAL
        </Link>
        <Link href="/admin" className="text-xs font-mono text-purple-700 hover:text-purple-800 bg-purple-50 hover:bg-purple-100/85 border border-purple-200 px-3 py-1.5 rounded-lg shadow-sm transition-all">
          ADMIN CONSOLE
        </Link>
      </div>

      <div className="glass-panel rounded-3xl border border-slate-200/60 overflow-hidden shadow-xl relative">
        <div className="absolute top-0 left-0 w-full h-[3px] bg-cyan-500"></div>

        <div className="p-8 sm:p-10 text-center space-y-6">
          
          <div>
            <div className="inline-flex p-3 rounded-2xl bg-cyan-50 border border-cyan-200 text-cyan-600 mb-4 animate-float">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-space font-extrabold text-slate-900">GATE VERIFICATION SCANNER</h2>
            <p className="text-xs text-slate-550 max-w-md mx-auto mt-1 leading-relaxed">
              Official {activeEvent?.venue || 'HICC'} entrance validator. Authenticates signed attendee passes and monitors seating tracks in real-time.
            </p>
          </div>

          {/* Toggle scan method */}
          <div className="flex bg-slate-50 border border-slate-200 p-1 rounded-xl w-60 mx-auto font-mono text-xs font-bold shadow-inner">
            <button
              onClick={() => { setScanMethod('camera'); stopScanner(); setResult({ status: 'idle', message: '' }); }}
              className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                scanMethod === 'camera' 
                  ? 'bg-cyan-600 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <Camera className="w-4 h-4" /> CAMERA
            </button>
            <button
              onClick={() => { setScanMethod('manual'); stopScanner(); setResult({ status: 'idle', message: '' }); }}
              className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                scanMethod === 'manual' 
                  ? 'bg-cyan-600 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <Keyboard className="w-4 h-4" /> MANUAL
            </button>
          </div>

          {/* ================= CAMERA SCANNING CHAMBER ================= */}
          {scanMethod === 'camera' && result.status === 'idle' && (
            <div className="space-y-6">
              {!scannerActive ? (
                <div 
                  onClick={startScanner}
                  className="w-full aspect-video sm:aspect-[2/1] border border-dashed border-slate-200 rounded-2xl bg-slate-50 flex flex-col items-center justify-center cursor-pointer hover:border-cyan-300 hover:bg-cyan-50/30 transition-all group p-6"
                >
                  <Camera className="w-10 h-10 text-cyan-500/60 group-hover:scale-105 group-hover:text-cyan-600 transition-all mb-3" />
                  <span className="font-mono text-xs font-bold text-slate-700 mb-1">START GATE CAMERA STREAM</span>
                  <span className="text-[10px] text-slate-400">Requires camera permissions for QR captures</span>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Container for scanner */}
                  <div className="relative border border-slate-200 rounded-2xl overflow-hidden bg-black max-w-md mx-auto aspect-square shadow-md">
                    
                    {/* Laser overlay animation */}
                    <div className="absolute top-0 left-0 w-full h-full laser-line opacity-30 z-20"></div>
                    
                    <div id={qrRegionId} className="w-full h-full min-h-[300px]"></div>
                  </div>

                  <button
                    onClick={stopScanner}
                    className="border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 font-mono text-xs font-bold py-2.5 px-6 rounded-xl transition-all cursor-pointer"
                  >
                    CANCEL SCANNING
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================= MANUAL LOOKUP FIELD ================= */}
          {scanMethod === 'manual' && result.status === 'idle' && (
            <form onSubmit={handleManualCheckin} className="max-w-md mx-auto space-y-4 text-left font-mono">
              <div className="space-y-2">
                <label className="text-slate-500 font-bold block text-[10px] uppercase tracking-wider">REGISTRATION ID / TICKET NUMBER</label>
                <div className="relative">
                  <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-cyan-500/70" />
                  <input
                    type="text"
                    required
                    value={manualId}
                    onChange={(e) => setManualId(e.target.value)}
                    placeholder="e.g. AIA-2026-VIP-10382"
                    className="w-full bg-white border border-slate-200 rounded-xl py-3.5 pl-10 pr-4 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 text-xs shadow-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !manualId}
                className="w-full bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white font-mono text-xs font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-cyan-600/15 flex items-center justify-center gap-1.5 hover:scale-[1.01] transition-transform cursor-pointer"
              >
                {loading ? 'RETRIEVING PROFILE...' : 'VALIDATE & REGISTER'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* ================= LOAD LOADING PANEL ================= */}
          {loading && result.status === 'idle' && (
            <div className="py-12 text-center space-y-3 font-mono text-cyan-600">
              <Cpu className="w-10 h-10 mx-auto animate-spin" />
              <p className="text-xs font-bold text-slate-700">CROSS-CHECKING CRYPTO SECURE KEYS...</p>
            </div>
          )}

          {/* ================= SCAN RESULT OUTCOMES ================= */}
          {result.status !== 'idle' && (
            <div className="space-y-6 animate-float">
              
              {/* Success verified */}
              {result.status === 'verified' && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 shadow-md max-w-md mx-auto text-left relative overflow-hidden font-mono text-xs space-y-4">
                  <div className="absolute top-0 right-0 bg-emerald-600 border-b border-l border-emerald-700 text-[9px] font-bold px-3 py-1 text-white tracking-widest uppercase rounded-bl-lg">
                    VERIFIED PASS
                  </div>

                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-8 h-8 text-emerald-600 shrink-0" />
                    <div>
                      <h4 className="text-sm font-space font-black text-slate-900">ACCESS GRANTED</h4>
                      <p className="text-[10px] text-emerald-700 mt-0.5">{result.message}</p>
                    </div>
                  </div>

                  {result.attendee && (
                    <div className="border-t border-emerald-200 pt-4 space-y-3">
                      <div>
                        <span className="text-slate-500 block text-[9px]">DELEGATE LEGAL NAME</span>
                        <span className="text-sm font-space font-extrabold text-slate-900">{result.attendee.full_name}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="text-slate-500 block text-[9px]">SEAT TICKET CLASS</span>
                          <span className="text-xs text-emerald-700 font-bold uppercase">{result.attendee.ticket_category}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[9px]">REG ID</span>
                          <span className="text-xs text-slate-900 font-bold">{result.attendee.registration_id}</span>
                        </div>
                      </div>

                      <div>
                        <span className="text-slate-500 block text-[9px]">ORGANIZATION</span>
                        <span className="text-xs text-slate-600 font-sans">{result.attendee.organization || 'Independent Delegate'}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Already Checked in */}
              {result.status === 'already_checked_in' && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 shadow-md max-w-md mx-auto text-left relative overflow-hidden font-mono text-xs space-y-4">
                  <div className="absolute top-0 right-0 bg-amber-600 border-b border-l border-amber-700 text-[9px] font-bold px-3 py-1 text-white tracking-widest uppercase rounded-bl-lg">
                    RE-ENTRY SCAN
                  </div>

                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-8 h-8 text-amber-600 shrink-0 animate-pulse" />
                    <div>
                      <h4 className="text-sm font-space font-black text-slate-900">DUPLICATE ENTRY</h4>
                      <p className="text-[10px] text-amber-700 mt-0.5">Seat code registered check-in earlier.</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 font-sans leading-relaxed">
                    This pass was successfully checked in previously. Gate monitors should verify government issued identification cards to ensure passenger integrity.
                  </p>

                  {result.attendee && (
                    <div className="border-t border-amber-200 pt-4 space-y-3">
                      <div>
                        <span className="text-slate-500 block text-[9px]">DELEGATE HOLDER</span>
                        <span className="text-sm font-space font-extrabold text-slate-900">{result.attendee.full_name}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="text-slate-500 block text-[9px]">SEAT TICKET CLASS</span>
                          <span className="text-xs text-amber-700 font-bold uppercase">{result.attendee.ticket_category}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[9px]">PREVIOUS TIMESTAMP</span>
                          <span className="text-xs text-slate-900 font-bold">{new Date(result.checked_in_at || '').toLocaleTimeString()}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Payment pending block */}
              {result.status === 'payment_pending' && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 shadow-md max-w-md mx-auto text-left relative overflow-hidden font-mono text-xs space-y-4">
                  <div className="absolute top-0 right-0 bg-amber-600 border-b border-l border-amber-700 text-[9px] font-bold px-3 py-1 text-white tracking-widest uppercase rounded-bl-lg">
                    BLOCKED PASS
                  </div>

                  <div className="flex items-center gap-3">
                    <XCircle className="w-8 h-8 text-amber-600 shrink-0" />
                    <div>
                      <h4 className="text-sm font-space font-black text-slate-900">PAYMENT UNAPPROVED</h4>
                      <p className="text-[10px] text-amber-700 mt-0.5">Blocked check-in: EcoCash or cash settlement pending approval.</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 font-sans leading-relaxed">
                    This registration seat exists but is blocked at checkout because the payment reference has not been approved by the treasury team.
                  </p>

                  {result.attendee && (
                    <div className="border-t border-amber-200 pt-4 space-y-3">
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <span className="text-slate-500 block text-[9px]">DELEGATE HOLDER</span>
                          <span className="text-sm font-space font-extrabold text-slate-900">{result.attendee.full_name}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-500 block text-[9px]">AMOUNT CHARGED</span>
                          <span className="text-sm text-slate-900 font-bold">${result.attendee.payment?.amount || 0} USD</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="text-slate-500 block text-[9px]">PAYMENT MODE</span>
                          <span className="text-xs text-slate-900 uppercase font-bold">{result.attendee.payment?.payment_method || 'ecocash'}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[9px]">REFERENCE GIVEN</span>
                          <span className="text-xs text-amber-700 font-bold block truncate max-w-[120px]">{result.attendee.payment?.transaction_reference || 'NONE'}</span>
                        </div>
                      </div>
                      
                      {/* Administrative Bypass button */}
                      <button
                        onClick={handleAdminBypass}
                        className="w-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold py-3 px-4 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-amber-600/15"
                      >
                        APPROVE PAYMENT & CHECK-IN NOW
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Invalid ticket */}
              {result.status === 'invalid' && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-6 shadow-md max-w-md mx-auto text-left relative overflow-hidden font-mono text-xs space-y-4">
                  <div className="absolute top-0 right-0 bg-red-600 border-b border-l border-red-700 text-[9px] font-bold px-3 py-1 text-white tracking-widest uppercase rounded-bl-lg">
                    GATE ALERT
                  </div>

                  <div className="flex items-center gap-3">
                    <XCircle className="w-8 h-8 text-red-600 shrink-0" />
                    <div>
                      <h4 className="text-sm font-space font-black text-slate-900">INVALID/CLONED BADGE</h4>
                      <p className="text-[10px] text-red-700 mt-0.5">Verification failed.</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 font-sans leading-relaxed">
                    {result.message} Make sure that the scanned barcode has not been altered, or check that they are presenting the official ticket issued by the registrar.
                  </p>
                </div>
              )}

              {/* Reset view button */}
              <button
                onClick={() => setResult({ status: 'idle', message: '' })}
                className="bg-cyan-600 hover:bg-cyan-700 text-white font-mono text-xs font-bold py-3 px-8 rounded-xl hover:scale-[1.01] transition-transform shadow-lg shadow-cyan-600/15 cursor-pointer"
              >
                NEXT SCAN VALIDATION
              </button>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
