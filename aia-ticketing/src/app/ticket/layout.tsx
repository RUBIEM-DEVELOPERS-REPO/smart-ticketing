'use client';

import { ProtectedRoute } from '@/lib/ProtectedRoute';

export default function TicketLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}
