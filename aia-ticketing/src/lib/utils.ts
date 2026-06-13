import { TicketCategory, PaymentStatus } from '@/types';

export function cn(...inputs: any[]): string {
  return inputs
    .flatMap((input) => {
      if (!input) return [];
      if (typeof input === 'string') return [input];
      if (Array.isArray(input)) return [cn(...input)];
      if (typeof input === 'object') {
        return Object.keys(input).filter((key) => input[key]);
      }
      return [];
    })
    .filter(Boolean)
    .join(' ');
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getTicketCategoryColor(category: TicketCategory): {
  bg: string;
  text: string;
  border: string;
  gradient: string;
} {
  const colors: Record<string, { bg: string; text: string; border: string; gradient: string }> = {
    vip: {
      bg: 'bg-amber-50',
      text: 'text-amber-750 font-bold',
      border: 'border-amber-250',
      gradient: 'from-amber-600 to-yellow-500',
    },
    standard: {
      bg: 'bg-cyan-50',
      text: 'text-cyan-750 font-bold',
      border: 'border-cyan-250',
      gradient: 'from-cyan-600 to-blue-500',
    },
    student: {
      bg: 'bg-blue-50',
      text: 'text-blue-750 font-bold',
      border: 'border-blue-250',
      gradient: 'from-blue-600 to-indigo-500',
    },
    speaker: {
      bg: 'bg-purple-50',
      text: 'text-purple-750 font-bold',
      border: 'border-purple-250',
      gradient: 'from-purple-600 to-violet-500',
    },
    sponsor: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-750 font-bold',
      border: 'border-emerald-250',
      gradient: 'from-emerald-600 to-teal-500',
    },
    exhibitor: {
      bg: 'bg-orange-50',
      text: 'text-orange-750 font-bold',
      border: 'border-orange-250',
      gradient: 'from-orange-600 to-red-500',
    },
    media: {
      bg: 'bg-slate-50',
      text: 'text-slate-700 font-bold',
      border: 'border-slate-200',
      gradient: 'from-gray-700 to-gray-600',
    },
  };
  const normCat = String(category || '').toLowerCase();
  return colors[normCat] || {
    bg: 'bg-slate-50',
    text: 'text-slate-700 font-bold',
    border: 'border-slate-200',
    gradient: 'from-gray-700 to-gray-600',
  };
}

export function getPaymentStatusColor(status: PaymentStatus): {
  bg: string;
  text: string;
  dot: string;
} {
  const colors: Record<string, { bg: string; text: string; dot: string }> = {
    paid: { bg: 'bg-emerald-50', text: 'text-emerald-700 font-bold', dot: 'bg-emerald-600' },
    pending: { bg: 'bg-amber-50', text: 'text-amber-700 font-bold', dot: 'bg-amber-600' },
    complimentary: { bg: 'bg-purple-50', text: 'text-purple-700 font-bold', dot: 'bg-purple-600' },
  };
  const normStatus = String(status || '').toLowerCase();
  return colors[normStatus] || {
    bg: 'bg-red-50',
    text: 'text-red-750 font-bold',
    dot: 'bg-red-600',
  };
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export function truncate(text: string, length = 50): string {
  return text.length > length ? text.substring(0, length) + '...' : text;
}

export function generateInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
}
