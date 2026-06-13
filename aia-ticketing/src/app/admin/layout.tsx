'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { 
  LayoutDashboard, 
  Users, 
  ShieldCheck, 
  Home, 
  Cpu, 
  ChevronRight,
  Database,
  CalendarDays,
  Ticket,
  LogOut,
  Loader2
} from 'lucide-react';

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, user, isAdmin } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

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

  const navItems = [
    { href: '/admin', label: 'ANALYTICS PANEL', icon: LayoutDashboard },
    { href: '/admin/attendees', label: 'ATTENDEE SHEET', icon: Users },
    { href: '/ticket', label: 'TICKET LOOKUP', icon: Ticket },
    { href: '/admin/events', label: 'EVENTS MANAGER', icon: CalendarDays },
    { href: '/admin/sync', label: 'DATABASE SYNC', icon: Database },
    { href: '/verify', label: 'GATE CAMERA SCAN', icon: ShieldCheck }
  ];

  return (
    <ProtectedRoute requireAdmin>
      <div className="flex-1 flex flex-col md:flex-row min-h-screen bg-slate-50">
        
        {/* Sidebar Navigation */}
        <aside className="w-full md:w-64 bg-white border-r border-slate-200/60 flex flex-col justify-between shrink-0 shadow-xs">
          
          {/* Top Header */}
          <div>
            <div className="p-6 border-b border-slate-200/60 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-50 border border-purple-200 text-purple-600">
                <Database className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <span className="font-space font-extrabold text-sm tracking-wider text-slate-900">ADMIN PORTAL</span>
                <span className="block text-[9px] text-purple-600 font-mono tracking-widest uppercase">CONFERENCE MANAGER</span>
              </div>
            </div>

            <nav className="p-4 space-y-1 font-mono text-[10px] tracking-wider">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link 
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between p-3 rounded-xl transition-all ${
                      isActive 
                        ? 'bg-purple-50 text-purple-700 border border-purple-200 shadow-xs' 
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-purple-600' : 'text-slate-500'}`} />
                      <span className="font-bold">{item.label}</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Footer actions */}
          <div className="p-4 border-t border-slate-200/60 space-y-2">
            {user && (
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                <p className="text-slate-600">Logged in as:</p>
                <p className="text-slate-900 font-semibold truncate">{user.email}</p>
              </div>
            )}
            <button 
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex items-center justify-center gap-2 p-3 w-full rounded-xl bg-red-50 text-red-600 hover:text-red-700 hover:bg-red-100 border border-red-200 hover:border-red-300 transition-all font-mono text-[10px] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoggingOut ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>LOGGING OUT...</span>
                </>
              ) : (
                <>
                  <LogOut className="w-4 h-4" />
                  <span>LOGOUT</span>
                </>
              )}
            </button>
            <Link 
              href="/"
              className="flex items-center justify-center gap-2 p-3 w-full rounded-xl bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 transition-all font-mono text-[10px]"
            >
              <Home className="w-4 h-4 text-cyan-600" />
              <span>RETURN HOME</span>
            </Link>
          </div>

        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-x-hidden p-6 md:p-10 bg-slate-50/55">
          {children}
        </main>

      </div>
    </ProtectedRoute>
  );
}

