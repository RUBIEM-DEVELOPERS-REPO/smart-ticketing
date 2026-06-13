'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { 
  Calendar, 
  MapPin, 
  Clock, 
  Cpu, 
  ShieldCheck, 
  ChevronRight, 
  Award, 
  Users, 
  Sparkles,
  LayoutDashboard,
  CheckCircle2,
  Ticket,
  Search,
  Filter,
  QrCode,
  Bookmark,
  Check,
  Info,
  LogOut,
  User,
  Loader2
} from 'lucide-react';
import { EVENT_CONFIG } from '@/types';

// Interactive Agenda Track & Day Session Data
const AGENDA_DATA = [
  {
    id: 's1',
    title: 'Opening Plenary: Shaping African AI Governance',
    speaker: {
      name: 'Prof. Tariro Shumba',
      role: 'Director of AI Institute Africa',
      image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150&h=150'
    },
    day: 1,
    track: 'Policy',
    time: '09:00 - 10:30 CAT',
    room: 'Main Auditorium',
    capacity: 95,
    summary: 'An in-depth look at regulatory frameworks, cross-border data protection policies, and multi-lateral agreements required to accelerate ethical AI innovation across Africa.'
  },
  {
    id: 's2',
    title: 'Agentic AI & Mobile Financial Service Infrastructures',
    speaker: {
      name: 'Dr. Charles Sibanda',
      role: 'Head of Fintech at Sasai',
      image: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=150&h=150'
    },
    day: 1,
    track: 'Fintech',
    time: '11:00 - 12:30 CAT',
    room: 'Fintech Theatre',
    capacity: 88,
    summary: 'Exploring the next wave of agent-driven micro-transactions, cellular wallet protocols, and decentralized intelligence systems powering banking.'
  },
  {
    id: 's3',
    title: 'Panel: Decolonizing Data Sovereignty',
    speaker: {
      name: 'Kojo Mensah',
      role: 'Director, EthicAI Africa Council',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150&h=150'
    },
    day: 1,
    track: 'Policy',
    time: '14:00 - 15:30 CAT',
    room: 'Main Auditorium',
    capacity: 100,
    summary: 'Addressing algorithmic bias, domestic cloud infrastructure sovereignty, and building localized language models tailored for regional dialects.'
  },
  {
    id: 's4',
    title: 'Deep Learning for Precision Agriculture & Yield Modeling',
    speaker: {
      name: 'Amina Osei',
      role: 'Lead ML Engineer, AgriTech Labs',
      image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=150&h=150'
    },
    day: 2,
    track: 'AgriTech',
    time: '09:30 - 11:00 CAT',
    room: 'Innovation Hub',
    capacity: 74,
    summary: 'How convolutional neural networks and drone telemetry are helping smallholder farming collectives predict crop yields and adapt to climate patterns.'
  },
  {
    id: 's5',
    title: 'AI-Powered Diagnostics in Remote Clinical Networks',
    speaker: {
      name: 'Dr. Mary Dube',
      role: 'Chief Medical AI Researcher',
      image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150&h=150'
    },
    day: 2,
    track: 'Health',
    time: '11:30 - 13:00 CAT',
    room: 'Main Auditorium',
    capacity: 91,
    summary: 'Deploying lightweight computer vision models to rural clinic networks for automated malaria detection and maternal health monitoring.'
  },
  {
    id: 's6',
    title: 'Fireside Chat: Technology Infrastructure for Smallholder Supply Chains',
    speaker: {
      name: 'Amina Osei',
      role: 'Lead ML Engineer, AgriTech Labs',
      image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=150&h=150'
    },
    day: 2,
    track: 'AgriTech',
    time: '14:30 - 16:00 CAT',
    room: 'Innovation Hub',
    capacity: 62,
    summary: 'Investigating the distribution networks and mobile-first trading markets connecting rural crop producers directly to urban consumer bases.'
  },
  {
    id: 's7',
    title: 'Securing Edge API Networks Against Adversarial ML',
    speaker: {
      name: 'Tariq Al-Mansoor',
      role: 'Cybersecurity Architect, SecurEdge',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150&h=150'
    },
    day: 3,
    track: 'Security',
    time: '09:00 - 10:30 CAT',
    room: 'Cyber Theatre',
    capacity: 82,
    summary: 'Methods to defend mobile systems, edge endpoints, and IoT grids from poison-attacks, prompt-injection, and network penetration.'
  },
  {
    id: 's8',
    title: 'Algorithmic Ethics and Bias Mitigation in Credit Scoring',
    speaker: {
      name: 'Sarah Keita',
      role: 'Lead Data Ethicist, CreditTrust',
      image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=150&h=150'
    },
    day: 3,
    track: 'Fintech',
    time: '11:00 - 12:30 CAT',
    room: 'Fintech Theatre',
    capacity: 79,
    summary: 'Developing transparent and explainable machine learning models for alternative data credit profiling in underbanked communities.'
  },
  {
    id: 's9',
    title: 'Interactive Workshop: Red-Teaming LLM Implementations',
    speaker: {
      name: 'Tariq Al-Mansoor',
      role: 'Cybersecurity Architect, SecurEdge',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150&h=150'
    },
    day: 3,
    track: 'Security',
    time: '14:00 - 16:00 CAT',
    room: 'Cyber Theatre',
    capacity: 48,
    summary: 'A hands-on, sandbox security environment walkthrough on auditing, attacking, and subsequent hardening of custom corporate LLM nodes.'
  }
];

// Styling configurations for the dynamic ticket categories
const TIER_STYLE_MAPPING: Record<string, any> = {
  student: {
    accent: 'border-indigo-200 text-indigo-700 bg-indigo-50/50 hover:border-indigo-400',
    btnBg: 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/10',
    glowColor: 'shadow-indigo-500/5'
  },
  standard: {
    accent: 'border-cyan-200 text-cyan-700 bg-cyan-50/50 hover:border-cyan-400 scale-100 lg:scale-105 relative z-10',
    btnBg: 'bg-cyan-600 hover:bg-cyan-500 shadow-cyan-600/10',
    glowColor: 'shadow-cyan-500/5',
    popular: true
  },
  vip: {
    accent: 'border-amber-200 text-amber-700 bg-amber-50/50 hover:border-amber-400',
    btnBg: 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/10',
    glowColor: 'shadow-amber-500/5'
  }
};

const FallbackTiers = [
  {
    id: 'student',
    name: 'Student Pass',
    price: 25,
    description: 'Affordable academic pass to empower future leaders.',
    features: [
      'Full entry to all general sessions',
      'Digital attendance certificate',
      'Access to student hackathon area',
      'Networking lounge access',
      'Digital conference companion badge'
    ],
    ...TIER_STYLE_MAPPING.student
  },
  {
    id: 'standard',
    name: 'Standard Pass',
    price: 100,
    description: 'Perfect pass for professionals, researchers, and builders.',
    features: [
      'Full entry to all general sessions & workshops',
      'Mid-morning tea & premium buffet lunch',
      'Printable smart badge & PDF pass',
      'Event folder & academic abstracts package',
      'Invitation to the main networking mixer'
    ],
    ...TIER_STYLE_MAPPING.standard
  },
  {
    id: 'vip',
    name: 'VIP Pass',
    price: 250,
    description: 'Ultra-exclusive premium experience for executives.',
    features: [
      'Front-row seating in main auditorium',
      'Private VIP corporate dining lounge',
      'Private round-table networking with Speakers',
      'Signed physical VIP badge and premium pack',
      'Exclusive post-summit gala dinner invitation',
      'Complimentary airport shuttle (HICC hotel)'
    ],
    ...TIER_STYLE_MAPPING.vip
  }
];

export default function LandingPage() {
  const [activeEvents, setActiveEvents] = useState<any[]>([]);
  const primaryActive = activeEvents[0] ?? null;
  const [loading, setLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const router = useRouter();
  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0
  });
  const activeEvent = primaryActive;

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      router.push('/login');
    } catch (error) {
      console.error('Logout failed:', error);
      setIsLoggingOut(false);
    }
  };

  // Smart Badge Customizer states
  const [badgeName, setBadgeName] = useState('Tariro Shumba');
  const [badgeTier, setBadgeTier] = useState('standard');
  const [badgeDiet, setBadgeDiet] = useState('none');
  const [badgeAccess, setBadgeAccess] = useState(false);
  const [tiltStyle, setTiltStyle] = useState<React.CSSProperties>({});

  // Agenda Track Explorer states
  const [activeDay, setActiveDay] = useState(1);
  const [selectedTrack, setSelectedTrack] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [savedSessions, setSavedSessions] = useState<string[]>([]);

  // Calculate badge serial number deterministically
  const getBadgeSerialNumber = (name: string, tier: string) => {
    let hash = 0;
    const cleanName = name || 'PASS';
    for (let i = 0; i < cleanName.length; i++) {
      hash = cleanName.charCodeAt(i) + ((hash << 5) - hash);
    }
    const num = Math.abs(hash % 10000).toString().padStart(4, '0');
    return `AI-26-${tier.toUpperCase().slice(0, 3)}-${num}`;
  };

  // Holographic 3D mouse tilt glare effect
  const handleBadgeMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const box = card.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    const rX = (y / (box.height / 2)) * -12; // tilt X axis
    const rY = (x / (box.width / 2)) * 12;  // tilt Y axis
    const glareX = ((e.clientX - box.left) / box.width) * 100;
    const glareY = ((e.clientY - box.top) / box.height) * 100;

    setTiltStyle({
      transform: `perspective(1000px) rotateX(${rX}deg) rotateY(${rY}deg) scale3d(1.015, 1.015, 1.015)`,
      transition: 'transform 0.05s ease-out',
      backgroundImage: `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.25) 0%, rgba(255, 255, 255, 0) 65%)`
    });
  };

  const handleBadgeMouseLeave = () => {
    setTiltStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
      transition: 'transform 0.4s ease-out'
    });
  };

  // Handle personal agenda toggling
  const toggleSessionSave = (sessionId: string) => {
    setSavedSessions(prev => 
      prev.includes(sessionId) 
        ? prev.filter(id => id !== sessionId) 
        : [...prev, sessionId]
    );
  };

  // Fetch active event on mount
  useEffect(() => {
    async function fetchActiveEvents() {
      try {
        const res = await fetch('/api/events/active');
        const data = await res.json();
        if (data.success) {
          const events = Array.isArray(data.data) ? data.data : data.data ? [data.data] : [];
          setActiveEvents(events);
        }
      } catch (err) {
        console.error('Failed to fetch active events:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchActiveEvents();
  }, []);

  // Calculate live countdown to event start
  useEffect(() => {
    const startDate = activeEvent?.start_date || EVENT_CONFIG.start_date;
    const targetDate = new Date(`${startDate}T08:00:00`).getTime();

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const difference = targetDate - now;

      if (difference <= 0) {
        clearInterval(interval);
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      setCountdown({ days, hours, minutes, seconds });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeEvent]);

  // Premium helper to format date ranges beautifully
  const formatDateRange = (startStr: string, endStr: string) => {
    if (!startStr || !endStr) return 'August 12 - 14, 2026';
    const start = new Date(startStr);
    const end = new Date(endStr);
    
    const options: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric' };
    const startFormatted = start.toLocaleDateString('en-US', options);
    
    if (start.getMonth() === end.getMonth()) {
      return `${startFormatted} - ${end.getDate()}, ${end.getFullYear()}`;
    } else {
      const endFormatted = end.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      return `${startFormatted} - ${endFormatted}`;
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen bg-slate-50 text-cyan-600 font-mono space-y-4">
        <Cpu className="w-12 h-12 animate-spin text-cyan-600 filter drop-shadow-[0_0_10px_rgba(6,182,212,0.15)]" />
        <p className="text-sm font-bold tracking-widest animate-pulse">CONNECTING TO SECURE GATEWAY...</p>
      </div>
    );
  }

  // Map database ticket tiers dynamically to frontend styles
  const displayTiers = activeEvent?.ticket_tiers && activeEvent.ticket_tiers.length > 0
    ? activeEvent.ticket_tiers
        .filter((t: any) => ['student', 'standard', 'vip'].includes(t.category))
        .map((t: any) => {
          const styles = TIER_STYLE_MAPPING[t.category] || {
            accent: 'border-indigo-200 text-indigo-700 bg-indigo-50/50 hover:border-indigo-400',
            btnBg: 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/10',
            glowColor: 'shadow-indigo-500/5'
          };
          return {
            id: t.id,
            name: t.label,
            price: t.price,
            description: t.description,
            features: t.features,
            ...styles
          };
        })
    : FallbackTiers;

  const eventNameUpper = activeEvent?.name || EVENT_CONFIG.name;
  const nameParts = eventNameUpper.split(' ');
  const headerPart1 = nameParts.slice(0, 2).join(' ');
  const headerPart2 = nameParts.slice(2).join(' ');

  return (
    <div className="flex-1 flex flex-col min-h-screen font-sans">
      
      {/* 1. FUTURISTIC HEADER */}
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200/60 py-4 px-6 md:px-12 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <Cpu className="w-8 h-8 text-cyan-600 group-hover:rotate-90 transition-transform duration-500" />
          <div className="flex flex-col">
            <span className="font-space font-extrabold text-sm md:text-base tracking-widest text-slate-900 uppercase">{headerPart1}</span>
            <span className="text-[9px] text-cyan-600 font-mono tracking-widest uppercase">{headerPart2 || 'Africa'}</span>
          </div>
        </Link>
        
        {/* Navigation Actions */}
        <nav className="flex items-center gap-3 md:gap-6">
          {isAuthenticated && (
            <>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-md text-xs">
                <User className="w-3.5 h-3.5 text-slate-600" />
                <span className="text-slate-600 font-medium truncate max-w-[100px]">{user?.email}</span>
              </div>
              <Link href="/ticket" className="hidden sm:flex items-center gap-1.5 text-xs font-mono font-medium text-slate-600 hover:text-cyan-600 transition-colors">
                <Ticket className="w-4 h-4 text-cyan-600" />
                TICKET LOOKUP
              </Link>
            </>
          )}
          {!isAuthenticated && (
            <Link href="/ticket" className="hidden sm:flex items-center gap-1.5 text-xs font-mono font-medium text-slate-600 hover:text-cyan-600 transition-colors">
              <Ticket className="w-4 h-4 text-cyan-600" />
              TICKET LOOKUP
            </Link>
          )}
          <Link href="/verify" className="hidden sm:flex items-center gap-1.5 text-xs font-mono font-medium text-slate-600 hover:text-cyan-600 transition-colors">
            <ShieldCheck className="w-4 h-4 text-cyan-600" />
            GATE SCANNER
          </Link>
          {isAdmin && (
            <Link href="/admin" className="flex items-center gap-1.5 text-xs font-mono font-medium text-slate-600 hover:text-purple-600 transition-colors bg-purple-50 border border-purple-200/60 px-3 py-1.5 rounded-md">
              <LayoutDashboard className="w-3.5 h-3.5 text-purple-600" />
              ADMIN PANEL
            </Link>
          )}
          {isAuthenticated ? (
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex items-center gap-1.5 text-xs font-mono font-medium text-red-600 hover:text-red-700 bg-red-50 border border-red-200/60 px-3 py-1.5 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoggingOut ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  LOGGING OUT
                </>
              ) : (
                <>
                  <LogOut className="w-3.5 h-3.5" />
                  LOGOUT
                </>
              )}
            </button>
          ) : (
            <>
              <Link href="/login" className="text-xs font-mono font-medium text-slate-600 hover:text-slate-900 transition-colors border border-slate-300 px-3 py-1.5 rounded-md">
                LOGIN
              </Link>
              <Link href="/register" className="relative group overflow-hidden bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-mono text-xs font-semibold py-2 px-4 rounded-md shadow-lg shadow-cyan-600/20 hover:scale-102 transition-transform">
                REGISTER NOW
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* 2. HERO CHAMBER */}
      <section className="relative flex flex-col items-center justify-center py-20 px-6 md:px-12 text-center max-w-6xl mx-auto flex-1">
        
        {/* Decorative Badge */}
        <div className="inline-flex items-center gap-2 bg-cyan-50 border border-cyan-100 rounded-full px-4 py-1.5 mb-6 animate-float">
          <Sparkles className="w-4 h-4 text-cyan-600" />
          <span className="text-[11px] font-mono font-semibold tracking-wider text-cyan-700 uppercase">
            REGISTRATION PLATFORM LIVE
          </span>
        </div>

        {/* Breathtaking Glowing Header */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-space font-extrabold tracking-tight text-slate-900 mb-6 leading-tight">
          {activeEvent?.name ? (
            <>
              {activeEvent.name.split(' ').slice(0, 3).join(' ')} <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-cyan-600 via-purple-600 to-amber-600 bg-clip-text text-transparent filter drop-shadow-[0_0_10px_rgba(6,182,212,0.15)]">
                {activeEvent.name.split(' ').slice(3).join(' ') || 'TRANSFORMATION'}
              </span>
            </>
          ) : (
            <>
              AI FOR NATIONAL <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-cyan-600 via-purple-600 to-amber-600 bg-clip-text text-transparent filter drop-shadow-[0_0_10px_rgba(6,182,212,0.15)]">
                TRANSFORMATION
              </span>
            </>
          )}
        </h1>
        
        <p className="text-lg md:text-xl text-slate-600 font-sans max-w-3xl mb-12 leading-relaxed">
          {activeEvent?.description || (
            <>
              The definitive summit shaping the futuristic convergence of machine learning, mobile fintech, cybersecurity, and national policy. Join leaders at the <span className="text-slate-900 font-semibold">Harare International Conference Centre (HICC)</span> to design the digital future of Africa.
            </>
          )}
        </p>

        {/* 3. THE COUNTDOWN TIMER */}
        {activeEvents.length > 1 && (
          <div className="w-full max-w-4xl mx-auto mb-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {activeEvents.map((ev: any) => (
              <div key={ev.id} className="border rounded-2xl p-4 bg-white shadow-xs">
                <h4 className="font-space text-lg font-extrabold text-slate-900 mb-1 truncate">{ev.name}</h4>
                <p className="text-xs text-slate-500">{ev.venue} • {ev.city}</p>
                <p className="text-sm mt-2">{formatDateRange(ev.start_date, ev.end_date)}</p>
              </div>
            ))}
          </div>
        )}
        <div className="grid grid-cols-4 gap-2 sm:gap-4 max-w-lg w-full mx-auto mb-14 font-mono">
          {[
            { label: 'DAYS', value: countdown.days },
            { label: 'HOURS', value: countdown.hours },
            { label: 'MINS', value: countdown.minutes },
            { label: 'SECS', value: countdown.seconds }
          ].map((item, idx) => (
            <div key={idx} className="bg-white border border-slate-200/80 shadow-xs rounded-xl p-3 sm:p-5 relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-[1px] bg-cyan-500/20 group-hover:bg-cyan-500 transition-colors"></div>
              <div className="text-2xl sm:text-4xl font-extrabold text-slate-900 mb-1">
                {String(item.value).padStart(2, '0')}
              </div>
              <div className="text-[9px] sm:text-[10px] text-slate-500 tracking-widest">{item.label}</div>
            </div>
          ))}
        </div>

        {/* Event Key Coordinates Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-4xl mx-auto bg-white/60 border border-slate-200/80 shadow-xs rounded-2xl p-6 md:p-8 backdrop-blur-xs mb-16 text-left">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-lg bg-cyan-50 border border-cyan-200 text-cyan-600">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-mono text-xs text-slate-500 uppercase tracking-widest mb-1">DATE & TIME</h4>
              <p className="text-sm font-semibold text-slate-900">
                {formatDateRange(activeEvent?.start_date, activeEvent?.end_date)}
              </p>
              <p className="text-xs text-slate-500">08:00 AM - 05:00 PM CAT</p>
            </div>
          </div>
          
          <div className="flex items-start gap-4 border-t border-slate-100 pt-4 md:border-t-0 md:pt-0 md:border-l md:pl-6">
            <div className="p-3 rounded-lg bg-purple-50 border border-purple-200 text-purple-600">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-mono text-xs text-slate-500 uppercase tracking-widest mb-1">VENUE COORDINATES</h4>
              <p className="text-sm font-semibold text-slate-900">{activeEvent?.venue || 'HICC Auditorium'}</p>
              <p className="text-xs text-slate-500">
                {activeEvent ? `${activeEvent.city}, ${activeEvent.country}` : 'Penrose Road, Harare, Zimbabwe'}
              </p>
            </div>
          </div>
 
          <div className="flex items-start gap-4 border-t border-slate-100 pt-4 md:border-t-0 md:pt-0 md:border-l md:pl-6">
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-700">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-mono text-xs text-slate-500 uppercase tracking-widest mb-1">EVENT THEME</h4>
              <p className="text-sm font-semibold text-slate-900">{activeEvent?.theme || 'Harnessing AI for Africa'}</p>
              <p className="text-xs text-slate-500">Policy, Fintech, Tech-Agri, Youth</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CHOOSE TICKETS SECTION */}
      <section className="py-20 px-6 md:px-12 bg-gradient-to-b from-slate-50 to-white border-t border-slate-200/60 relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom,rgba(6,182,212,0.02),transparent)] pointer-events-none"></div>
        <div className="max-w-6xl mx-auto">
          
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-5xl font-space font-extrabold text-slate-900 mb-4">SMART TICKETS</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">
              Select your pass below. Each ticket is cryptographically signed, generates a printable PDF pass, and instantly registers your session track preferences.
            </p>
          </div>

          {/* Pricing Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch max-w-5xl mx-auto">
            {displayTiers.map((tier: any) => (
              <div 
                key={tier.id} 
                className={`border rounded-2xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 shadow-lg ${tier.accent} ${tier.glowColor}`}
              >
                {/* Header info */}
                <div>
                  {tier.popular && (
                    <span className="inline-block bg-cyan-600 text-white text-[9px] font-mono font-bold tracking-widest px-2.5 py-1 rounded-full uppercase mb-4 shadow-md shadow-cyan-600/20">
                      RECOMMENDED
                    </span>
                  )}
                  <h3 className="text-xl sm:text-2xl font-space font-extrabold text-slate-900 mb-2">{tier.name}</h3>
                  <p className="text-xs text-slate-500 mb-3">{tier.description}</p>
                  {tier.requirements ? (
                    <p className="text-[11px] text-slate-400 mb-4">{tier.requirements}</p>
                  ) : null}
                  {/* Price */}
                  <div className="flex items-baseline gap-1.5 mb-6">
                    <span className="text-4xl sm:text-5xl font-space font-extrabold text-slate-900">${tier.price}</span>
                    <span className="text-xs font-mono text-slate-500">USD</span>
                  </div>

                  <hr className="border-slate-100 mb-6" />

                  {/* Features list */}
                  <ul className="space-y-3.5 mb-8">
                    {tier.features.map((feat: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-600">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-cyan-600 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Register Action Button */}
                <Link 
                  href={`/register?tier=${tier.id}`}
                  className={`w-full text-center font-mono text-xs font-bold text-white py-3.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 ${tier.btnBg}`}
                >
                  SECURE PASS
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>

          <div className="text-center mt-10">
            <p className="text-xs font-mono text-slate-500">
              * Note: Press, Media, Exhibitors, and Invited Sponsors should contact the committee or request a complimentary VIP code directly.
            </p>
          </div>
        </div>
      </section>
 
      {/* 5. INTERACTIVE SUMMIT CHAMBERS */}
      <section className="py-24 px-6 md:px-12 border-t border-slate-200/60 bg-slate-50/50 relative overflow-hidden">
        {/* Subtle decorative backing glow */}
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-96 h-96 bg-cyan-100/30 rounded-full filter blur-3xl -z-10"></div>
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-purple-100/20 rounded-full filter blur-3xl -z-10"></div>

        <div className="max-w-6xl mx-auto space-y-28">
          
          {/* A. HOLOGRAPHIC SMART BADGE CUSTOMIZER */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Customize Controls */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 bg-purple-50 border border-purple-100 rounded-full px-3 py-1 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-purple-600 animate-pulse" />
                <span className="text-[10px] font-mono font-semibold tracking-wider text-purple-700 uppercase">
                  SIMULATION CHAMBER
                </span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-space font-extrabold text-slate-900 tracking-tight">
                HOLOGRAPHIC <br className="hidden sm:inline" />
                <span className="bg-gradient-to-r from-cyan-600 to-purple-600 bg-clip-text text-transparent">SMART BADGE</span>
              </h2>
              <p className="text-slate-600 leading-relaxed max-w-xl">
                Experience our contactless ticketing technology before you register. Type your details, choose your seating tier, and hover over your high-fidelity dynamic credentials badge to simulate the physical laser-etched light glare.
              </p>

              <div className="glass-panel p-6 rounded-2xl border border-slate-200 bg-white/70 shadow-xs space-y-4 max-w-xl">
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 uppercase tracking-widest mb-2">
                    Attendee Full Name
                  </label>
                  <input
                    type="text"
                    value={badgeName}
                    onChange={(e) => setBadgeName(e.target.value.slice(0, 24))}
                    placeholder="Enter your name..."
                    className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all shadow-inner"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono font-bold text-slate-700 uppercase tracking-widest mb-2">
                      Pass Category Seating
                    </label>
                    <select
                      value={badgeTier}
                      onChange={(e) => setBadgeTier(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all"
                    >
                      <option value="student">Student Pass</option>
                      <option value="standard">Standard Pass</option>
                      <option value="vip">VIP Executive Pass</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono font-bold text-slate-700 uppercase tracking-widest mb-2">
                      Dietary Selection
                    </label>
                    <select
                      value={badgeDiet}
                      onChange={(e) => setBadgeDiet(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all"
                    >
                      <option value="none">Standard Catering (None)</option>
                      <option value="vegetarian">Vegetarian</option>
                      <option value="vegan">Vegan Diet</option>
                      <option value="gluten-free">Gluten-Free</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="badge-access-cb"
                      checked={badgeAccess}
                      onChange={(e) => setBadgeAccess(e.target.checked)}
                      className="w-4 h-4 text-cyan-600 border-slate-200 rounded-sm focus:ring-cyan-500/20"
                    />
                    <label htmlFor="badge-access-cb" className="text-xs font-semibold text-slate-700 select-none cursor-pointer">
                      Require accessibility assistance?
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Simulated physical badge */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center relative py-6">
              
              {/* Lanyard Strap Loop */}
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 flex flex-col items-center z-20 pointer-events-none">
                <div className="w-9 h-20 border-l-8 border-r-8 border-slate-700/90 rounded-t-full opacity-90 bg-slate-800 shadow-lg"></div>
                <div className="w-5 h-7 bg-gradient-to-b from-slate-300 to-slate-400 border border-slate-500 rounded-sm -mt-2 flex items-center justify-center shadow-xs">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-600 border border-slate-400"></div>
                </div>
              </div>

              {/* Holographic Pass Card Holder */}
              <div className="relative" style={{ perspective: 1000 }}>
                <div
                  onMouseMove={handleBadgeMouseMove}
                  onMouseLeave={handleBadgeMouseLeave}
                  style={tiltStyle}
                  className={`w-[300px] h-[450px] rounded-3xl p-6 flex flex-col justify-between border relative overflow-hidden transition-all duration-100 select-none shadow-2xl ${
                    badgeTier === 'vip'
                      ? 'bg-slate-950/95 border-amber-400/70 shadow-amber-500/5 text-white'
                      : badgeTier === 'student'
                      ? 'bg-white border-indigo-200 shadow-indigo-500/5 text-slate-800'
                      : 'bg-white border-cyan-200 shadow-cyan-500/5 text-slate-800'
                  }`}
                >
                  
                  {/* Sheen/Glare Holographic overlay */}
                  <div 
                    className="absolute inset-0 pointer-events-none mix-blend-overlay transition-opacity duration-300 opacity-80"
                    style={{
                      background: tiltStyle.backgroundImage || 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0) 0%, rgba(255,255,255,0) 100%)'
                    }}
                  />

                  {/* Header of Badge */}
                  <div className="flex items-center justify-between border-b border-slate-200/20 pb-4 relative z-10">
                    <div className="flex items-center gap-1.5">
                      <Cpu className={`w-5 h-5 ${badgeTier === 'vip' ? 'text-amber-400' : badgeTier === 'student' ? 'text-indigo-600' : 'text-cyan-600'}`} />
                      <span className="text-[9px] font-mono tracking-widest font-extrabold uppercase">
                        AI SUMMIT 26
                      </span>
                    </div>
                    {/* Simulated smart microchip element */}
                    <div className="w-9 h-7 rounded-md bg-gradient-to-br from-amber-300 to-amber-500 border border-amber-600/30 shadow-xs relative overflow-hidden">
                      <div className="absolute inset-x-0 top-2.5 h-[1px] bg-amber-700/40"></div>
                      <div className="absolute inset-x-0 top-4 h-[1px] bg-amber-700/40"></div>
                      <div className="absolute inset-y-0 left-2.5 w-[1px] bg-amber-700/40"></div>
                      <div className="absolute inset-y-0 left-5 w-[1px] bg-amber-700/40"></div>
                    </div>
                  </div>

                  {/* Dynamic User Details Content */}
                  <div className="my-auto py-4 flex flex-col items-center justify-center space-y-4 relative z-10 text-center">
                    
                    {/* SVG QR Code box */}
                    <div className="bg-white p-2.5 rounded-2xl border border-slate-200/40 flex items-center justify-center shadow-md relative">
                      <div className="absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-slate-900/10"></div>
                      <div className="absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-slate-900/10"></div>
                      <div className="absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-slate-900/10"></div>
                      <div className="absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-slate-900/10"></div>
                      
                      <svg width="84" height="84" viewBox="0 0 72 72" className={badgeTier === 'vip' ? 'text-slate-950' : 'text-slate-900'}>
                        {/* Finder patterns */}
                        <rect x="2" y="2" width="20" height="20" fill="currentColor" />
                        <rect x="6" y="6" width="12" height="12" fill="white" />
                        <rect x="10" y="10" width="4" height="4" fill="currentColor" />
                        
                        <rect x="50" y="2" width="20" height="20" fill="currentColor" />
                        <rect x="54" y="6" width="12" height="12" fill="white" />
                        <rect x="58" y="10" width="4" height="4" fill="currentColor" />
                        
                        <rect x="2" y="50" width="20" height="20" fill="currentColor" />
                        <rect x="6" y="54" width="12" height="12" fill="white" />
                        <rect x="10" y="58" width="4" height="4" fill="currentColor" />

                        {/* QR Grid dots */}
                        <rect x="28" y="4" width="4" height="8" fill="currentColor" />
                        <rect x="36" y="2" width="8" height="4" fill="currentColor" />
                        <rect x="28" y="16" width="12" height="4" fill="currentColor" />
                        <rect x="44" y="12" width="4" height="8" fill="currentColor" />
                        
                        <rect x="2" y="28" width="8" height="4" fill="currentColor" />
                        <rect x="14" y="28" width="4" height="12" fill="currentColor" />
                        <rect x="22" y="24" width="12" height="4" fill="currentColor" />
                        <rect x="38" y="24" width="8" height="8" fill="currentColor" />
                        <rect x="50" y="28" width="16" height="4" fill="currentColor" />

                        <rect x="28" y="36" width="4" height="16" fill="currentColor" />
                        <rect x="36" y="44" width="12" height="4" fill="currentColor" />
                        <rect x="40" y="36" width="8" height="4" fill="currentColor" />
                        <rect x="52" y="36" width="4" height="8" fill="currentColor" />
                        <rect x="60" y="32" width="8" height="16" fill="currentColor" />

                        <rect x="24" y="56" width="16" height="4" fill="currentColor" />
                        <rect x="28" y="64" width="8" height="4" fill="currentColor" />
                        <rect x="44" y="52" width="4" height="12" fill="currentColor" />
                        <rect x="52" y="56" width="16" height="4" fill="currentColor" />
                        <rect x="56" y="64" width="12" height="4" fill="currentColor" />
                      </svg>
                    </div>

                    <div className="space-y-1">
                      <h4 className={`text-xl font-space font-extrabold tracking-tight truncate max-w-[240px] uppercase ${badgeTier === 'vip' ? 'text-slate-100' : 'text-slate-900'}`}>
                        {badgeName.trim() || 'YOUR NAME'}
                      </h4>
                      <p className={`text-[10px] font-mono tracking-widest uppercase ${badgeTier === 'vip' ? 'text-amber-400/80' : 'text-slate-500'}`}>
                        ATTENDEE PARTICIPANT
                      </p>
                    </div>
                  </div>

                  {/* Footer metadata details */}
                  <div className="space-y-3 relative z-10">
                    <div className="flex flex-wrap gap-1.5 justify-center items-center">
                      {badgeDiet !== 'none' && (
                        <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-[9px] font-mono px-2 py-0.5 rounded-full font-semibold uppercase">
                          🌱 {badgeDiet}
                        </span>
                      )}
                      {badgeAccess && (
                        <span className="bg-purple-500/10 border border-purple-500/30 text-purple-600 text-[9px] font-mono px-2 py-0.5 rounded-full font-semibold uppercase">
                          ♿ ACCESS
                        </span>
                      )}
                      <span className={`text-[9px] font-mono border text-slate-500 px-2 py-0.5 rounded-full ${badgeTier === 'vip' ? 'border-slate-800' : 'border-slate-200'}`}>
                        HICC VENUE
                      </span>
                    </div>

                    {/* Ticket tier indicator stripe */}
                    <div className="flex items-center justify-between border-t border-slate-200/25 pt-3">
                      <span className={`text-[10px] font-mono ${badgeTier === 'vip' ? 'text-slate-400' : 'text-slate-500'}`}>
                        {getBadgeSerialNumber(badgeName, badgeTier)}
                      </span>

                      <span className={`text-xs font-mono font-black px-3 py-1 rounded-md uppercase tracking-wider ${
                        badgeTier === 'vip'
                          ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                          : badgeTier === 'student'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-cyan-600 text-white'
                      }`}>
                        {badgeTier} PASS
                      </span>
                    </div>
                  </div>

                </div>
              </div>

              {/* Instant Registration redirect helper */}
              <Link 
                href={`/register?tier=${badgeTier}&name=${encodeURIComponent(badgeName)}&diet=${badgeDiet}&access=${badgeAccess}`} 
                className="mt-6 flex items-center gap-1.5 text-xs font-mono font-semibold text-cyan-600 hover:text-cyan-500 transition-colors bg-cyan-50/60 border border-cyan-200/50 rounded-full px-4 py-2"
              >
                PROCEED WITH THIS BADGE <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

          </div>

          <hr className="border-slate-200/60" />

          {/* B. INTERACTIVE AGENDA TRACK EXPLORER */}
          <div className="space-y-8">
            
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 bg-cyan-50 border border-cyan-100 rounded-full px-3 py-1">
                  <Clock className="w-3.5 h-3.5 text-cyan-600" />
                  <span className="text-[10px] font-mono font-semibold tracking-wider text-cyan-700 uppercase">
                    CHRONICLED SCHEDULE
                  </span>
                </div>
                <h2 className="text-3xl sm:text-5xl font-space font-extrabold text-slate-900 tracking-tight">
                  SUMMIT TIMELINE
                </h2>
                <p className="text-slate-600 max-w-xl">
                  Build your custom roadmap. Select a conference day, filter topics, and toggle session panels to view abstracts. Saved selections sync to your personal calendar.
                </p>
              </div>

              {/* Mini Scheduler Counter widget */}
              {savedSessions.length > 0 && (
                <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-3 rounded-2xl flex items-center gap-3 shadow-lg animate-float border border-indigo-400/30">
                  <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-xs font-extrabold">
                    {savedSessions.length}
                  </div>
                  <div>
                    <div className="text-[10px] font-mono tracking-widest text-indigo-100">MY ROADMAP</div>
                    <div className="text-xs font-bold font-sans">Sessions Reserved</div>
                  </div>
                  <button 
                    onClick={() => setSavedSessions([])}
                    className="text-[10px] font-mono bg-indigo-800/60 hover:bg-indigo-900 px-2 py-1 rounded-md ml-2 transition-colors"
                  >
                    CLEAR
                  </button>
                </div>
              )}
            </div>

            {/* Filter and Search controls */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              
              {/* Day Tabs Selectors */}
              <div className="lg:col-span-4 flex rounded-xl bg-slate-200/60 p-1 border border-slate-200">
                {[1, 2, 3].map((dayNum) => (
                  <button
                    key={dayNum}
                    onClick={() => {
                      setActiveDay(dayNum);
                      setExpandedSessionId(null);
                    }}
                    className={`flex-1 text-center py-2.5 rounded-lg text-xs font-mono font-bold uppercase transition-all ${
                      activeDay === dayNum
                        ? 'bg-white text-slate-900 shadow-sm border border-slate-100'
                        : 'text-slate-500 hover:text-slate-950'
                    }`}
                  >
                    Day 0{dayNum}
                  </button>
                ))}
              </div>

              {/* Search text input */}
              <div className="lg:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search topics, rooms, speakers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/10 focus:border-cyan-500 shadow-xs"
                />
              </div>

              {/* Track filter tags dropdown or tags selector */}
              <div className="lg:col-span-3">
                <select
                  value={selectedTrack}
                  onChange={(e) => setSelectedTrack(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500/10 focus:border-cyan-500"
                >
                  <option value="all">All Tracks</option>
                  <option value="Policy">Policy & Governance</option>
                  <option value="Fintech">Fintech & Banking</option>
                  <option value="AgriTech">AgriTech Systems</option>
                  <option value="Health">Healthcare AI</option>
                  <option value="Security">Cybersecurity</option>
                </select>
              </div>

            </div>

            {/* Timelines list */}
            {(() => {
              const filtered = AGENDA_DATA.filter((s) => {
                const dayMatch = s.day === activeDay;
                const trackMatch = selectedTrack === 'all' || s.track === selectedTrack;
                const searchMatch = !searchQuery || 
                  s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  s.speaker.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  s.room.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  s.summary.toLowerCase().includes(searchQuery.toLowerCase());
                return dayMatch && trackMatch && searchMatch;
              });

              if (filtered.length === 0) {
                return (
                  <div className="text-center py-16 bg-white border border-slate-200/80 rounded-2xl p-6">
                    <Info className="w-10 h-10 text-slate-400 mx-auto mb-3 animate-pulse" />
                    <h4 className="text-sm font-bold text-slate-900 mb-1">No matching sessions found</h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
                      Try adjusting your keywords, day selections, or category filters to find scheduled topics.
                    </p>
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedTrack('all');
                      }}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-mono text-[10px] font-bold px-4 py-2 rounded-lg transition-colors border border-slate-200"
                    >
                      RESET FILTERS
                    </button>
                  </div>
                );
              }

              return (
                <div className="space-y-4">
                  {filtered.map((session) => {
                    const isExpanded = expandedSessionId === session.id;
                    const isSaved = savedSessions.includes(session.id);
                    
                    // Track category color badges mapping
                    const trackColors: Record<string, string> = {
                      Policy: 'bg-emerald-50 border-emerald-200 text-emerald-700',
                      Fintech: 'bg-cyan-50 border-cyan-200 text-cyan-700',
                      AgriTech: 'bg-amber-50 border-amber-200 text-amber-700',
                      Health: 'bg-rose-50 border-rose-200 text-rose-700',
                      Security: 'bg-purple-50 border-purple-200 text-purple-700'
                    };
                    const colorClasses = trackColors[session.track] || 'bg-slate-50 border-slate-200 text-slate-700';

                    return (
                      <div
                        key={session.id}
                        className={`bg-white border rounded-2xl transition-all duration-300 ${
                          isExpanded 
                            ? 'border-cyan-500 shadow-md ring-2 ring-cyan-500/5' 
                            : 'border-slate-200/70 hover:border-slate-300 hover:shadow-xs'
                        }`}
                      >
                        {/* Session Main Row */}
                        <div 
                          onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
                          className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer select-none"
                        >
                          <div className="flex items-start gap-4 flex-1">
                            {/* Timeline Clock block */}
                            <div className="bg-slate-50 flex flex-col items-center justify-center p-2.5 rounded-xl border border-slate-200 text-slate-800 min-w-[100px] text-center font-mono">
                              <Clock className="w-3.5 h-3.5 text-slate-500 mb-1" />
                              <span className="text-[10px] font-black tracking-tight">{session.time.split(' ')[0]}</span>
                              <span className="text-[8px] text-slate-500 tracking-widest uppercase">START CAT</span>
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`text-[9px] font-mono font-bold tracking-wider px-2 py-0.5 rounded border uppercase ${colorClasses}`}>
                                  {session.track}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  📍 {session.room}
                                </span>
                              </div>
                              <h3 className="text-base font-space font-extrabold text-slate-900 group-hover:text-cyan-600 leading-snug">
                                {session.title}
                              </h3>
                              <p className="text-xs text-slate-500">
                                Presented by <span className="text-slate-800 font-semibold">{session.speaker.name}</span> &bull; <span className="italic">{session.speaker.role}</span>
                              </p>
                            </div>
                          </div>

                          {/* Seating metric & Save agenda actions */}
                          <div className="flex items-center gap-4 justify-between border-t border-slate-100 pt-3 md:border-t-0 md:pt-0">
                            {/* Animated progress capacity gauge */}
                            <div className="w-36 text-left">
                              <div className="flex items-center justify-between text-[9px] font-mono font-bold text-slate-600 mb-1">
                                <span>SEAT DEPOT</span>
                                <span className={session.capacity >= 95 ? 'text-red-500' : session.capacity >= 80 ? 'text-amber-500' : 'text-cyan-600'}>
                                  {session.capacity === 100 ? 'SOLD OUT' : `${session.capacity}% Full`}
                                </span>
                              </div>
                              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div 
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    session.capacity >= 95 ? 'bg-red-500' : session.capacity >= 80 ? 'bg-amber-500' : 'bg-cyan-500'
                                  }`} 
                                  style={{ width: `${session.capacity}%` }}
                                ></div>
                              </div>
                            </div>

                            {/* Bookmark Toggle */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSessionSave(session.id);
                              }}
                              className={`p-2.5 rounded-xl border transition-all ${
                                isSaved
                                  ? 'bg-purple-600 border-purple-600 text-white shadow-md shadow-purple-600/10'
                                  : 'bg-white border-slate-200 text-slate-400 hover:text-slate-800 hover:border-slate-300'
                              }`}
                              title={isSaved ? 'Remove from My Agenda' : 'Add to My Agenda'}
                            >
                              {isSaved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        {/* Expandable Session Abstract Summary */}
                        {isExpanded && (
                          <div className="px-5 pb-5 pt-1 border-t border-slate-100 bg-slate-50/30 rounded-b-2xl">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start mt-4">
                              <div className="md:col-span-8 space-y-3">
                                <h4 className="text-xs font-mono font-bold text-slate-600 uppercase tracking-widest">
                                  Session Abstract & Overview
                                </h4>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                  {session.summary}
                                </p>
                                <div className="text-[10px] font-mono text-slate-400">
                                  * Recommended Seating Passes: {session.track === 'Policy' || session.track === 'Security' ? 'VIP Pass, Standard Pass' : 'All Passes Eligible'}
                                </div>
                              </div>

                              {/* Presenter Detail Card */}
                              <div className="md:col-span-4 flex items-center gap-3 bg-white border border-slate-200/80 rounded-xl p-3 shadow-xs">
                                <img
                                  src={session.speaker.image}
                                  alt={session.speaker.name}
                                  className="w-10 h-10 rounded-full object-cover border border-slate-200"
                                />
                                <div>
                                  <div className="text-xs font-bold text-slate-900">{session.speaker.name}</div>
                                  <div className="text-[10px] text-slate-500 line-clamp-1">{session.speaker.role}</div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}

          </div>

        </div>
      </section>
 
      {/* 6. CONSTRUCTIVE FOOTER */}
      <footer className="mt-auto py-12 px-6 md:px-12 border-t border-slate-200/60 bg-slate-50 text-center font-mono">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-cyan-600" />
            <span className="font-semibold text-slate-600">AI SUMMIT &copy; 2026</span>
          </div>
          <div className="flex items-center gap-4 flex-wrap justify-center">
            <Link href="/ticket" className="hover:text-cyan-600 transition-colors">TICKET LOOKUP</Link>
            <span className="text-slate-300">|</span>
            <Link href="/verify" className="hover:text-cyan-600 transition-colors">GATE VALIDATION</Link>
            <span className="text-slate-300">|</span>
            <Link href="/admin" className="hover:text-purple-600 transition-colors">ADMIN PORTAL</Link>
            <span className="text-slate-300">|</span>
            <a href={`mailto:${activeEvent?.contact_email || EVENT_CONFIG.email}`} className="hover:text-slate-600 transition-colors">SUPPORT</a>
          </div>
          <p className="text-[10px] text-slate-400">
            {activeEvent?.venue || 'Harare International Conference Centre'}, {activeEvent ? `${activeEvent.city}, ${activeEvent.country}` : 'Zimbabwe'}. Hybrid Platform Architecture v1.1.0
          </p>
        </div>
      </footer>
      
    </div>
  );
}
