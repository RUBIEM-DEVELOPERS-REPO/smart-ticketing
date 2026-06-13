-- Database DDL Schema for AI for National Transformation Summit 2026
-- Designed for Supabase PostgreSQL

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. EVENTS TABLE
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  theme text not null,
  venue text not null,
  start_date date not null,
  end_date date not null,
  banner_url text,
  is_active boolean default true,
  created_at timestamp with time zone default now()
);

-- 2. ATTENDEES TABLE
create table if not exists public.attendees (
  id uuid primary key default gen_random_uuid(),
  registration_id text unique not null,
  ticket_number text unique not null,
  serial_number integer not null,
  full_name text not null,
  gender text not null,
  date_of_birth date,
  national_id text,
  phone text not null,
  email text not null,
  country text not null,
  city text not null,
  address text,
  organization text,
  position text,
  event_id uuid references public.events(id) on delete set null,
  ticket_category text not null,
  attendance_days text[] not null,
  preferred_sessions text[] not null,
  dietary_preference text,
  special_requirements text,
  qr_token text not null,
  qr_code_url text,
  ticket_pdf_url text,
  created_at timestamp with time zone default now(),
  created_by uuid
);

-- 3. PAYMENTS TABLE
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  attendee_id uuid not null references public.attendees(id) on delete cascade,
  amount numeric(10, 2) not null,
  currency text not null,
  payment_method text not null,
  transaction_reference text,
  status text not null,
  approved_by uuid,
  approved_at timestamp with time zone,
  created_at timestamp with time zone default now()
);

-- 4. CHECKIN_LOGS TABLE
create table if not exists public.checkin_logs (
  id uuid primary key default gen_random_uuid(),
  attendee_id uuid not null references public.attendees(id) on delete cascade,
  checked_in_at timestamp with time zone default now(),
  checked_in_by text,
  method text not null,
  is_valid boolean default true
);

-- 5. EMAIL_LOGS TABLE
create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  attendee_id uuid not null references public.attendees(id) on delete cascade,
  subject text not null,
  status text not null,
  resend_id text,
  sent_at timestamp with time zone default now(),
  attempts integer default 1
);

-- 6. ATTENDEE_EVENTS TABLE (Multi-summit support)
create table if not exists public.attendee_events (
  id uuid primary key default gen_random_uuid(),
  attendee_id uuid not null references public.attendees(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  ticket_category text not null,
  amount numeric(10, 2),
  currency text,
  created_at timestamp with time zone default now(),
  unique(attendee_id, event_id)
);

-- 7. AUTH_USERS TABLE (For user authentication and authorization)
create table if not exists public.auth_users (
  id uuid primary key,
  email text unique not null,
  full_name text,
  user_type text not null default 'attendee',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Enable RLS (Row Level Security) - optional but recommended, here bypassed for simple demo configuration
alter table public.events enable row level security;
alter table public.attendees enable row level security;
alter table public.payments enable row level security;
alter table public.checkin_logs enable row level security;
alter table public.email_logs enable row level security;
alter table public.attendee_events enable row level security;
alter table public.auth_users enable row level security;

-- Simple permissive policies to allow client interaction
create policy "Allow public read-write for demo events" on public.events for all using (true) with check (true);
create policy "Allow public read-write for demo attendees" on public.attendees for all using (true) with check (true);
create policy "Allow public read-write for demo payments" on public.payments for all using (true) with check (true);
create policy "Allow public read-write for demo checkins" on public.checkin_logs for all using (true) with check (true);
create policy "Allow public read-write for demo emails" on public.email_logs for all using (true) with check (true);
create policy "Allow public read-write for demo attendee_events" on public.attendee_events for all using (true) with check (true);
create policy "Allow public read-write for demo auth_users" on public.auth_users for all using (true) with check (true);

-- Indexes for performance
create index if not exists idx_attendees_registration_id on public.attendees(registration_id);
create index if not exists idx_attendees_qr_token on public.attendees(qr_token);
create index if not exists idx_attendees_email on public.attendees(email);
create index if not exists idx_payments_attendee_id on public.payments(attendee_id);
create index if not exists idx_checkins_attendee_id on public.checkin_logs(attendee_id);
create index if not exists idx_attendee_events_attendee_id on public.attendee_events(attendee_id);
create index if not exists idx_attendee_events_event_id on public.attendee_events(event_id);
create index if not exists idx_auth_users_email on public.auth_users(email);
create index if not exists idx_auth_users_user_type on public.auth_users(user_type);

-- Insert Default Event for the AI Summit
insert into public.events (id, name, theme, venue, start_date, end_date, banner_url, is_active)
values (
  '11111111-1111-1111-1111-111111111111',
  'AI FOR NATIONAL TRANSFORMATION SUMMIT',
  'Harnessing AI for Africa''s Future',
  'Harare International Conference Centre, Zimbabwe',
  '2026-08-12',
  '2026-08-14',
  'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&q=80&w=1200',
  true
) on conflict (id) do update set
  name = excluded.name,
  theme = excluded.theme,
  venue = excluded.venue;

-- Insert Demo Users for Testing
-- Note: For actual production use, integrate with Supabase Auth directly
-- These are mock credentials for demonstration purposes
insert into public.auth_users (id, email, full_name, user_type)
values 
  ('00000000-0000-0000-0000-000000000001', 'admin@aia.com', 'Admin User', 'admin'),
  ('00000000-0000-0000-0000-000000000002', 'attendee@aia.com', 'Attendee User', 'attendee')
on conflict (email) do update set
  full_name = excluded.full_name,
  user_type = excluded.user_type;
