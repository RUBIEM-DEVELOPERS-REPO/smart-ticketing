'use client';

import { ProtectedRoute } from '@/lib/ProtectedRoute';

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}
