This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## ✨ Multi-Summit Registration Feature

Attendees can now register for and pay for multiple summits (different dates, same venue). Complete summit information appears on QR codes and ticket passes.

**What's New:**
- Single QR code valid for all registered summits
- QR payload includes all summit dates and venues
- Ticket pass displays all registered summits with details
- PDF badge shows multi-summit information
- Fully backward compatible: single-summit registrations unchanged

**Implementation Documents:**
- See `../smart ticketing/docs/MULTI_SUMMIT_GUIDE.md` for complete guide
- Or review implementation notes in session folder

### Setup for Supabase

Run this SQL in your Supabase editor to enable multi-summit support:

```sql
-- Create attendee_events junction table
CREATE TABLE attendee_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attendee_id UUID NOT NULL REFERENCES attendees(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  ticket_category TEXT NOT NULL,
  amount NUMERIC(10, 2),
  currency TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(attendee_id, event_id)
);

-- Create indexes
CREATE INDEX idx_attendee_events_attendee_id ON attendee_events(attendee_id);
CREATE INDEX idx_attendee_events_event_id ON attendee_events(event_id);

-- Enable RLS
ALTER TABLE attendee_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read-write for demo attendee_events" 
  ON attendee_events FOR ALL USING (true) WITH CHECK (true);
```

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
