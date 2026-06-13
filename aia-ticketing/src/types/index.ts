export type TicketCategory =
  | 'standard'
  | 'vip'
  | 'student'
  | 'speaker'
  | 'sponsor'
  | 'exhibitor'
  | 'media';

export type PaymentMethod =
  | 'ecocash'
  | 'cash'
  | 'swipe'
  | 'bank_transfer'
  | 'usd';

export type PaymentStatus = 'paid' | 'pending' | 'complimentary';

export type AdminRole = 'super_admin' | 'admin' | 'checker';

export type EmailStatus = 'sent' | 'failed' | 'pending';

export type CheckinMethod = 'qr_scan' | 'manual';

export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export interface TicketTier {
  id: string;
  event_id: string;
  category: TicketCategory;
  label: string;
  price: number;
  currency: string;
  description: string;
  requirements?: string;
  features: string[];
  is_active: boolean;
}

export interface Event {
  id: string;
  name: string;
  theme: string;
  description?: string;
  venue: string;
  city: string;
  country: string;
  start_date: string;    // ISO date YYYY-MM-DD
  end_date: string;      // ISO date YYYY-MM-DD
  valid_from: string;    // Ticket validity start (ISO datetime)
  valid_until: string;   // Ticket validity end (ISO datetime)
  registration_open?: string;    // When registration opens
  registration_close?: string;   // When registration closes
  banner_url?: string;
  website?: string;
  contact_email?: string;
  contact_phone?: string;
  is_active: boolean;
  created_at: string;
  ticket_tiers?: TicketTier[];
}

export interface Admin {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  created_at: string;
}

export interface Attendee {
  id: string;
  registration_id: string;
  ticket_number: string;
  serial_number: number;
  full_name: string;
  gender: Gender;
  date_of_birth?: string;
  national_id?: string;
  phone: string;
  email: string;
  country: string;
  city: string;
  address?: string;
  organization?: string;
  position?: string;
  event_id: string;
  ticket_category: TicketCategory;
  ticket_tier_id?: string;
  attendance_days: string[];
  preferred_sessions: string[];
  dietary_preference?: string;
  special_requirements?: string;
  qr_token: string;
  qr_code_url?: string;
  ticket_pdf_url?: string;
  created_at: string;
  created_by?: string;
  payment?: Payment;
  event?: Event;
  events?: AttendeeEvent[]; // Multi-summit support
  checkin?: CheckinLog;
}

export interface AttendeeEvent {
  id: string;
  attendee_id: string;
  event_id: string;
  ticket_category: TicketCategory;
  ticket_tier_id?: string;
  amount?: number;
  currency?: string;
  created_at: string;
  event?: Event;
}

export interface Payment {
  id: string;
  attendee_id: string;
  amount: number;
  currency: string;
  payment_method: PaymentMethod;
  transaction_reference?: string;
  status: PaymentStatus;
  approved_by?: string;
  approved_at?: string;
}

export interface EmailLog {
  id: string;
  attendee_id: string;
  subject: string;
  status: EmailStatus;
  resend_id?: string;
  sent_at?: string;
  attempts: number;
}

export interface CheckinLog {
  id: string;
  attendee_id: string;
  checked_in_at: string;
  checked_in_by?: string;
  method: CheckinMethod;
  is_valid: boolean;
}

export interface RegistrationFormData {
  // Personal Information
  full_name: string;
  gender: Gender;
  date_of_birth?: string;
  national_id?: string;
  phone: string;
  email: string;
  country: string;
  city: string;
  address?: string;
  organization?: string;
  position?: string;
  // Summit Information
  event_id: string;
  ticket_category: TicketCategory;
  ticket_tier_id?: string;
  attendance_days: string[];
  preferred_sessions: string[];
  dietary_preference?: string;
  special_requirements?: string;
  // Payment Information
  amount: number;
  currency: string;
  payment_method: PaymentMethod;
  transaction_reference?: string;
  payment_status: PaymentStatus;
  // Optional: Pre-assigned ticket number (if not provided, will be generated or shared from organization)
  ticket_number?: string;
  // Optional multi-summit registrations: allow selecting multiple events with per-event tier
  events?: Array<{
    event_id: string;
    ticket_category: TicketCategory;
    ticket_tier_id?: string;
    amount?: number;
    currency?: string;
  }>;
}

export interface EventFormData {
  name: string;
  theme: string;
  description: string;
  venue: string;
  city: string;
  country: string;
  start_date: string;
  end_date: string;
  valid_from: string;
  valid_until: string;
  registration_open: string;
  registration_close: string;
  website: string;
  contact_email: string;
  contact_phone: string;
  banner_url: string;
  is_active: boolean;
  ticket_tiers: Omit<TicketTier, 'id' | 'event_id'>[];
}

export interface DashboardStats {
  total_registrations: number;
  paid_count: number;
  pending_count: number;
  complimentary_count: number;
  vip_count: number;
  total_revenue: number;
  checked_in_count: number;
}

export interface DailyRegistration {
  date: string;
  count: number;
}

export interface CategoryBreakdown {
  category: TicketCategory;
  count: number;
}

export interface QRVerificationResult {
  status: 'verified' | 'invalid' | 'already_checked_in' | 'expired';
  attendee?: Attendee;
  message: string;
  checked_in_at?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export const TICKET_CATEGORY_LABELS: Record<TicketCategory, string> = {
  standard: 'Standard',
  vip: 'VIP',
  student: 'Student',
  speaker: 'Speaker',
  sponsor: 'Sponsor',
  exhibitor: 'Exhibitor',
  media: 'Media',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  ecocash: 'EcoCash',
  cash: 'Cash',
  swipe: 'Swipe',
  bank_transfer: 'Bank Transfer',
  usd: 'USD',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  paid: 'Paid',
  pending: 'Pending',
  complimentary: 'Complimentary',
};

export const TICKET_CATEGORY_COLORS: Record<TicketCategory, string> = {
  standard: '#06B6D4',
  vip: '#F59E0B',
  student: '#3B82F6',
  speaker: '#7C3AED',
  sponsor: '#10B981',
  exhibitor: '#F97316',
  media: '#6B7280',
};

export const DEFAULT_TICKET_TIERS: Omit<TicketTier, 'id' | 'event_id'>[] = [
  {
    category: 'student',
    label: 'Student Pass',
    price: 25,
    currency: 'USD',
    description: 'Affordable academic pass for students and future leaders.',
    requirements: 'Valid student ID must be presented at registration.',
    features: [
      'Full entry to all general sessions',
      'Digital attendance certificate',
      'Access to student hackathon area',
      'Networking lounge access',
    ],
    is_active: true,
  },
  {
    category: 'standard',
    label: 'Standard Pass',
    price: 100,
    currency: 'USD',
    description: 'Perfect for professionals, researchers, and builders.',
    requirements: 'Standard pass holders must register with a valid company or academic email.',
    features: [
      'Full entry to all sessions & workshops',
      'Mid-morning tea & premium buffet lunch',
      'Printable smart badge & PDF pass',
      'Event folder & academic abstracts package',
      'Invitation to the networking mixer',
    ],
    is_active: true,
  },
  {
    category: 'vip',
    label: 'VIP Pass',
    price: 250,
    currency: 'USD',
    description: 'Ultra-exclusive premium experience for executives.',
    features: [
      'Front-row seating in main auditorium',
      'Private VIP corporate dining lounge',
      'Private round-table with Speakers',
      'Signed physical VIP badge & premium pack',
      'Exclusive post-summit gala dinner',
      'Complimentary airport shuttle',
    ],
    is_active: true,
  },
  {
    category: 'speaker',
    label: 'Speaker Pass',
    price: 0,
    currency: 'USD',
    description: 'Complimentary pass for confirmed invited speakers.',
    features: ['All VIP access', 'Speaker green room', 'Complimentary accommodation support'],
    is_active: true,
  },
  {
    category: 'sponsor',
    label: 'Sponsor Pass',
    price: 0,
    currency: 'USD',
    description: 'Complimentary pass for event sponsors.',
    features: ['Sponsor table/booth access', 'Branding visibility', 'VIP lounge access'],
    is_active: true,
  },
  {
    category: 'exhibitor',
    label: 'Exhibitor Pass',
    price: 0,
    currency: 'USD',
    description: 'Complimentary pass for exhibitors.',
    features: ['Exhibition hall access', 'Setup time access', 'General session entry'],
    is_active: true,
  },
  {
    category: 'media',
    label: 'Media Pass',
    price: 0,
    currency: 'USD',
    description: 'Complimentary pass for accredited press & media.',
    features: ['Press gallery access', 'Media briefings', 'All session coverage rights'],
    is_active: true,
  },
];

export const COUNTRIES = [
  'Zimbabwe', 'South Africa', 'Kenya', 'Nigeria', 'Ghana', 'Uganda', 'Tanzania',
  'Rwanda', 'Ethiopia', 'Zambia', 'Mozambique', 'Botswana', 'Namibia', 'Malawi',
  'United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France',
  'China', 'India', 'United Arab Emirates', 'Other',
];

export const SUMMIT_SESSIONS = [
  'AI & National Development Keynote',
  'Machine Learning for Agriculture',
  'AI in Healthcare & Medicine',
  'Digital Finance & FinTech',
  'Cybersecurity in the AI Era',
  'Youth in Tech Workshop',
  'AI Ethics & Governance Panel',
  'Smart Cities & Infrastructure',
  'AI for Education',
  'Startup Pitch Competition',
  'Networking Luncheon',
  'Closing Ceremony & Awards',
];

// Legacy fallback (used only if no event is found)
export const EVENT_CONFIG = {
  name: 'AI FOR NATIONAL TRANSFORMATION SUMMIT',
  theme: "Harnessing AI for Africa's Future",
  venue: 'Harare International Conference Centre, Zimbabwe',
  start_date: '2026-08-12',
  end_date: '2026-08-14',
  website: 'www.aiinstituteafrica.com',
  email: 'info@aiinstituteafrica.com',
  phone: '+263 78 000 0000',
};
