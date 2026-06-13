# Multi-Summit Ticketing - Complete Workflow Guide

## 📋 Table of Contents
1. [Setup Workflow](#setup-workflow)
2. [Implementation Workflow](#implementation-workflow)
3. [Testing Workflow](#testing-workflow)
4. [Deployment Workflow](#deployment-workflow)
5. [End-User Workflow](#end-user-workflow)

---

## 🔧 Setup Workflow

### Step 1: Prepare Your Environment

**Prerequisites:**
- Node.js 18+ installed
- Supabase project (or using mock database)
- Git for version control
- Text editor or IDE (VS Code recommended)

**Installation:**
```bash
# Clone or navigate to project
cd "c:\Users\USER 2\Downloads\smart ticketing\aia-ticketing"

# Install dependencies
npm install

# Verify installation
npm run build  # Should complete without errors
```

### Step 2: Database Migration (Supabase Only)

**For Supabase Users:**

1. Open Supabase Dashboard
   - Go to https://app.supabase.com
   - Select your project

2. Navigate to SQL Editor
   - Click "SQL Editor" in left sidebar
   - Click "New Query"

3. Copy and paste this SQL:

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

-- Create indexes for performance
CREATE INDEX idx_attendee_events_attendee_id ON attendee_events(attendee_id);
CREATE INDEX idx_attendee_events_event_id ON attendee_events(event_id);

-- Enable Row Level Security
ALTER TABLE attendee_events ENABLE ROW LEVEL SECURITY;

-- Create permissive policy for public access
CREATE POLICY "Allow public read-write for demo attendee_events" 
  ON attendee_events FOR ALL USING (true) WITH CHECK (true);
```

4. Click "Run" button (or Ctrl+Enter)
5. Verify: Should see success message
6. Verify table created:
   ```sql
   SELECT * FROM attendee_events LIMIT 1;
   ```

**For Mock Database Users:**
- No setup needed
- Multi-summit feature works out-of-the-box

---

## 🛠️ Implementation Workflow

### Phase 1: Code Review (15 minutes)

Review what was changed:

```bash
# View modified files
1. schema.sql                           # Database schema additions
2. src/types/index.ts                   # New AttendeeEvent interface
3. src/lib/qr.ts                        # Enhanced QR payload builder
4. src/lib/db.ts                        # Updated database queries
5. src/app/ticket/[id]/page.tsx         # Enhanced ticket page
6. src/app/ticket/[id]/TicketClient.tsx # Ticket display + PDF generation
```

### Phase 2: Understanding the Flow (20 minutes)

**Data Flow Diagram:**
```
┌─────────────────────────────────┐
│  Attendee Registers             │
│  for Multiple Events            │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  Single attendee record created │
│  + multiple attendee_events     │
│  records (one per event)        │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  Ticket page fetches attendee   │
│  + all related events           │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  QR payload built with all      │
│  summit info                    │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  Ticket displayed with:         │
│  - Web UI: summit list section  │
│  - PDF: multi-event badge       │
│  - QR: complete payload         │
└─────────────────────────────────┘
```

### Phase 3: Local Testing (30 minutes)

1. **Start Development Server:**
```bash
npm run dev
```

2. **Test Single-Event (Backward Compatibility):**
   - Go to http://localhost:3000/register
   - Fill registration form with single event
   - Complete registration
   - View ticket - should look normal (no multi-summit section)

3. **Test Multi-Event (Mock Data):**
   - Insert test data into mock database
   - File: `src/lib/mock_db.json`
   - Or create test via API

---

## ✅ Testing Workflow

### Test Checklist

**[ ] Build Tests**
```bash
npm run build
# Should complete without TypeScript errors
```

**[ ] Single-Event Backward Compatibility**
```
1. Register for 1 event
2. Navigate to ticket page
3. Verify:
   ✓ Ticket displays normally
   ✓ QR code generates
   ✓ PDF downloads
   ✓ NO "REGISTERED SUMMITS" section shows
   ✓ Single event displayed
```

**[ ] Multi-Event Test (Requires DB Setup)**

*For Supabase:*
```sql
-- Create test attendee (adjust event_id to match your real event)
INSERT INTO attendees (
  registration_id, ticket_number, serial_number,
  full_name, gender, phone, email, country, city,
  event_id, ticket_category,
  attendance_days, preferred_sessions, qr_token
) VALUES (
  'TEST-MULTI-001',
  'TST-MULTI-001',
  9999,
  'Multi Summit Test User',
  'male',
  '+263770000000',
  'multitest@example.com',
  'Zimbabwe',
  'Harare',
  '11111111-1111-1111-1111-111111111111',
  'standard',
  ARRAY['Day 1', 'Day 2'],
  ARRAY['AI & National Development Keynote'],
  'test-token-multi-001'
);

-- Get attendee ID
SELECT id FROM attendees WHERE registration_id = 'TEST-MULTI-001';

-- Create test multi-event registration (replace ID)
INSERT INTO attendee_events (attendee_id, event_id, ticket_category, amount, currency)
VALUES 
  ('<YOUR_ATTENDEE_ID>', '11111111-1111-1111-1111-111111111111', 'standard', 100, 'USD'),
  ('<YOUR_ATTENDEE_ID>', '22222222-2222-2222-2222-222222222222', 'standard', 150, 'USD');
```

```
4. Navigate to http://localhost:3000/ticket/TEST-MULTI-001
5. Verify:
   ✓ Ticket displays "REGISTERED SUMMITS" section
   ✓ Shows 2 summits with details
   ✓ Each summit shows: dates, venue, ticket category
   ✓ PDF header shows "MULTI-EVENT PASS (2 SUMMITS)"
   ✓ QR code includes summits array
   ✓ PDF downloads successfully
```

**[ ] QR Code Verification**

```
1. Download ticket PDF
2. Use QR code scanner (phone or QR app)
3. Verify payload contains:
   - All summit names
   - All summit dates
   - All venues
   - Verification URL works
```

**[ ] Edge Cases**

```
1. Test with 3+ summits
   - Verify "+X more summits" displays in PDF
   - Verify all summits in QR payload

2. Test with very long summit names
   - Verify formatting doesn't break
   - Verify PDF wraps properly

3. Test payment amount display
   - Verify amounts show per-summit
   - Verify currency displays correctly
```

---

## 🚀 Deployment Workflow

### Pre-Deployment Checklist

- [ ] All tests passing
- [ ] Code builds without errors: `npm run build`
- [ ] Database migration tested on Supabase
- [ ] Environment variables set correctly
- [ ] Backup of current data taken
- [ ] Team notified of deployment

### Deployment Steps

**Step 1: Run Database Migration**
```sql
-- In Supabase SQL Editor, run the migration script provided in Setup Workflow
```

**Step 2: Deploy Code**

*Option A: Using Vercel (Recommended)*
```bash
# Push to GitHub
git add .
git commit -m "feat: multi-summit registration support"
git push origin main

# Vercel automatically deploys from main branch
# Monitor deployment at vercel.com
```

*Option B: Manual Deployment*
```bash
# Build production bundle
npm run build

# Deploy to your hosting
# (Instructions vary by host: Vercel, AWS, Azure, etc.)
```

**Step 3: Verify Deployment**

```bash
# Test in production
1. Go to https://yourdomain.com/register
2. Create single-event registration
3. Verify ticket displays correctly

4. Create multi-event registration (admin)
5. Verify "REGISTERED SUMMITS" section shows
6. Download PDF and verify multi-summit badge
```

**Step 4: Monitor**

```
1. Check error logs for issues
2. Monitor database performance
3. Track user feedback
4. Watch for QR scanning issues at gates
```

---

## 👥 End-User Workflow

### For Delegates (Attendees)

**Workflow 1: Single Summit Registration (Unchanged)**

```
1. Go to registration page
   ↓
2. Fill in personal information
   ↓
3. Select ONE summit from dropdown
   ↓
4. Choose ticket category (Standard, VIP, etc.)
   ↓
5. Enter payment information
   ↓
6. Click "Register"
   ↓
7. Get registration ID
   ↓
8. View ticket with QR code
   ↓
9. Download PDF badge
   ↓
10. Attend summit with QR code or PDF
```

**Workflow 2: Multi-Summit Registration (New - Future Enhancement)**

```
Currently: Manual admin entry into attendee_events table

Future UI (when implemented):
1. Go to registration page
   ↓
2. Fill in personal information
   ↓
3. SELECT MULTIPLE SUMMITS (checkboxes)
   ✓ Summit 1 - Aug 12-14
   ✓ Summit 2 - Aug 19-21
   ✓ Summit 3 - Aug 26-28
   ↓
4. Review per-summit pricing
   - Summit 1: $100
   - Summit 2: $150
   - Summit 3: $100
   Total: $350
   ↓
5. Enter payment information
   ↓
6. Click "Register for All Summits"
   ↓
7. Get single registration ID
   ↓
8. View ticket showing all 3 summits
   - Summit names
   - Summit dates
   - Ticket category per summit
   ↓
9. Download PDF badge (shows all summits)
   ↓
10. Use single QR code for all summits
    - Scan at Summit 1 gate
    - Scan at Summit 2 gate
    - Scan at Summit 3 gate
    ✓ All marked as attended with single code
```

### For Gate/Check-In Staff

**Workflow: Checking In Multi-Summit Attendees**

```
1. Attendee approaches gate with QR code or phone ticket
   ↓
2. Scan QR code
   ↓
3. System shows:
   "JOHN DOE - MULTI-EVENT PASS"
   Registered for:
   - Summit 1: Aug 12-14 ✓
   - Summit 2: Aug 19-21 ✓
   ↓
4. Verify which summit this is
   (System automatically shows which summits they're valid for)
   ↓
5. Mark check-in for current summit
   ↓
6. Confirm check-in
   ↓
7. Attendee enters venue
```

### For Admin/Event Managers

**Workflow: Managing Multi-Summit Registrations**

**Current (Manual Process):**
```
1. Receive registration request for multiple summits
   ↓
2. Create single attendee record
   ↓
3. Manually insert rows into attendee_events table
   INSERT INTO attendee_events (attendee_id, event_id, ...)
   ↓
4. Verify ticket displays all summits
   ↓
5. Monitor registrations via dashboard
```

**Future (Automated UI):**
```
1. Dashboard shows "Multi-Summit Registrations"
   ↓
2. Can add/remove summits from existing registration
   ↓
3. Automatically recalculates total payment
   ↓
4. Can view breakdown by summit:
   - Summit 1: 150 attendees, $15,000 revenue
   - Summit 2: 200 attendees, $20,000 revenue
   ↓
5. Export attendee lists per summit
   ↓
6. Send per-summit reminders/updates
```

---

## 📊 Example: Complete Multi-Summit Journey

### Day 1: John Doe Registers (Future - Multi-Event Form)

```
John visits https://yourdomain.com/register

Registration Form:
┌─ PERSONAL INFO ─────────────────────┐
│ Full Name: John Doe                │
│ Email: john@company.com            │
│ Phone: +263 77 123 4567            │
│ Organization: ABC Corp             │
│ Position: Senior Developer         │
└─────────────────────────────────────┘

┌─ SELECT SUMMITS ────────────────────┐
│ ☑ AI Summit 1 (Aug 12-14) - $100   │
│ ☑ AI Summit 2 (Aug 19-21) - $150   │
│ ☐ AI Summit 3 (Sep 2-4) - $120     │
│                                     │
│ Total Cost: $250 USD               │
└─────────────────────────────────────┘

┌─ PAYMENT INFO ──────────────────────┐
│ Payment Method: Bank Transfer      │
│ Reference: TRF-123456              │
└─────────────────────────────────────┘

[REGISTER] button clicked
↓
Registration ID: STD-2026-005678
```

### Day 2: John Views Ticket

```
John goes to https://yourdomain.com/ticket/STD-2026-005678

Web Display:
┌───────────────────────────────────────────────┐
│  TICKET PASS                                  │
│  ┌─────────────────────────────────────────┐  │
│  │ STANDARD PASS                           │  │
│  │ John Doe                                │  │
│  │ ABC Corp - Senior Developer             │  │
│  │                                         │  │
│  │          [QR CODE IMAGE]                │  │
│  │                                         │  │
│  │ REG ID: STD-2026-005678      PAID $250  │  │
│  └─────────────────────────────────────────┘  │
│                                               │
│  REGISTERED SUMMITS:                          │
│  ┌─────────────────────────────────────────┐  │
│  │ ✓ Summit 1                              │  │
│  │   Aug 12-14, 2026                       │  │
│  │   Harare International Centre           │  │
│  │   Standard Pass | $100                  │  │
│  │                                         │  │
│  │ ✓ Summit 2                              │  │
│  │   Aug 19-21, 2026                       │  │
│  │   Harare International Centre           │  │
│  │   Standard Pass | $150                  │  │
│  └─────────────────────────────────────────┘  │
│                                               │
│  [DOWNLOAD PDF] [TEST CHECK-IN]               │
└───────────────────────────────────────────────┘
```

### Day 3: John Downloads PDF Badge

```
John clicks [DOWNLOAD PDF]
↓
PDF Generated and Downloaded: "AI-Summit-Badge-STD-2026-005678.pdf"

PDF Contents:
┌─────────────────────────────────────┐
│  ╔═════════════════════════════════╗ │
│  ║  MULTI-EVENT PASS (2 SUMMITS)   ║ │
│  ║                                 ║ │
│  ║  STANDARD PASS                  ║ │
│  ║                                 ║ │
│  ║  John Doe                       ║ │
│  ║  ABC Corp                       ║ │
│  ║  Senior Developer               ║ │
│  ║                                 ║ │
│  ║  REGISTERED SUMMITS:            ║ │
│  ║  1. AI Summit 1                 ║ │
│  ║     Aug 12-14, 26               ║ │
│  ║  2. AI Summit 2                 ║ │
│  ║     Aug 19-21, 26               ║ │
│  ║                                 ║ │
│  ║      ┌────────────┐             ║ │
│  ║      │  ██ █ █   │             ║ │
│  ║      │ ██ █ █ ██ │             ║ │
│  ║      │ █  █ █ █  │             ║ │
│  ║      │ ██ ██ ██  │             ║ │
│  ║      └────────────┘             ║ │
│  ║                                 ║ │
│  ║  REG ID: STD-2026-005678 PAID   ║ │
│  ║  Mathematically signed & unique ║ │
│  ║  Scan verification at gate      ║ │
│  ║                                 ║ │
│  ║  SMART TICKETING PLATFORM       ║ │
│  ╚═════════════════════════════════╝ │
└─────────────────────────────────────┘
```

### Aug 12: Summit 1 Check-In

```
John arrives at Summit 1 gate
↓
Shows PDF on phone or printed badge
↓
Gate staff scans QR code
↓
System Display:
┌────────────────────────────────────┐
│ ✓ JOHN DOE                         │
│ Registration: STD-2026-005678      │
│                                    │
│ Valid for:                         │
│ ✓ Summit 1 (Aug 12-14)            │
│ ✓ Summit 2 (Aug 19-21)            │
│                                    │
│ Payment Status: PAID               │
│ Category: STANDARD                 │
│                                    │
│ [MARK CHECK-IN] [APPROVE]          │
└────────────────────────────────────┘
↓
Check-in marked for Summit 1
↓
John enters venue
```

### Aug 19: Summit 2 Check-In

```
John arrives at Summit 2 gate
↓
Same QR code scans
↓
System recognizes multi-summit pass
↓
Shows John is valid for Summit 2
↓
Check-in marked for Summit 2
↓
John enters venue
```

### Aug 28: Final Dashboard View (Admin)

```
Admin Dashboard - Multi-Summit Analytics
┌────────────────────────────────────────┐
│ Summit 1 (Aug 12-14)                   │
│ ✓ Check-ins: 245/250 attendees         │
│ ✓ Multi-summit attendees: 45           │
│ ✓ Revenue: $18,500                     │
│                                        │
│ Summit 2 (Aug 19-21)                   │
│ ✓ Check-ins: 198/200 attendees         │
│ ✓ Multi-summit attendees: 45           │
│ ✓ Revenue: $21,000                     │
│                                        │
│ Multi-Summit Attendees: 45             │
│ Total Multi-Summit Revenue: $11,250    │
│                                        │
│ John Doe:                              │
│ ✓ Attended Summit 1 (Aug 12)           │
│ ✓ Attended Summit 2 (Aug 19)           │
│ ✓ Paid: $250                           │
└────────────────────────────────────────┘
```

---

## 🔗 Quick Reference: Key Files & Their Purpose

| File | Purpose | When Modified |
|------|---------|----------------|
| `schema.sql` | Database structure | During setup (Supabase migration) |
| `src/types/index.ts` | TypeScript types | During implementation |
| `src/lib/qr.ts` | QR code generation | During implementation |
| `src/lib/db.ts` | Database queries | During implementation |
| `src/app/ticket/[id]/page.tsx` | Server-side ticket page | During implementation |
| `src/app/ticket/[id]/TicketClient.tsx` | Client-side UI & PDF | During implementation |

---

## ⚠️ Troubleshooting During Workflow

| Issue | Solution |
|-------|----------|
| Build fails | Run `npm install` to ensure all dependencies installed |
| SQL migration fails | Verify Supabase credentials and table syntax |
| Ticket doesn't show summits | Ensure `attendee_events` records exist in database |
| QR doesn't include summits | Check that `getAttendee()` query includes `attendee_events` join |
| PDF doesn't generate | Try different browser; check browser console for errors |
| Gate scanning fails | Verify QR code is correctly formatted JSON |

---

## 📚 Next Steps After Deployment

1. **Monitor for issues** (1 week)
2. **Collect user feedback** (2 weeks)
3. **Implement registration form UI** (optional enhancement)
4. **Add per-summit payment tracking** (optional enhancement)
5. **Create admin dashboard reports** (optional enhancement)

---

## 🎓 Training Materials for Staff

You can share these workflows with:
- **Gate/Check-in Staff**: Show "For Gate/Check-In Staff" section
- **Event Managers**: Show "For Admin/Event Managers" section
- **Delegates**: Show "For Delegates" section

Print or share the PDF version of this guide with your team.
