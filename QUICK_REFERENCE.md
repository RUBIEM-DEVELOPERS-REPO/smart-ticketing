# Multi-Summit Implementation - Quick Reference Flowcharts

## 1. Setup & Deployment Flowchart

```
START
  │
  ├─→ Have Supabase? ──NO──→ Use Mock Database (no setup needed)
  │         │                        │
  │        YES                       │
  │         │                        │
  ├─→ Run SQL Migration ────────────┘
  │    (Copy-paste SQL)
  │         │
  │    ┌─VERIFY─┐
  │    │SELECT * │
  │    │FROM    │
  │    │attendee│
  │    │_events │
  │    └────┬───┘
  │         │
  │    Success?
  │    YES│ NO(troubleshoot)
  │     │
  ├─→ Start Dev Server
  │    npm run dev
  │         │
  ├─→ Test Single-Event (backward compat)
  │         │
  ├─→ Run npm run build
  │         │
  ├─→ Push to GitHub / Deploy
  │         │
  ├─→ Test in Production
  │         │
  └─→ DONE ✓
```

## 2. Multi-Summit Registration Workflow (End-User)

```
DELEGATE REGISTERS
       │
       ├─→ Visit: https://yourdomain.com/register
       │         │
       ├─→ Fill Personal Information
       │    - Full Name
       │    - Email
       │    - Phone
       │    - Organization
       │         │
       ├─→ Select Event(s)
       │    ☑ Summit 1 - $100
       │    ☑ Summit 2 - $150
       │    ☐ Summit 3 - $120
       │         │
       ├─→ Choose Ticket Category
       │    [Standard / VIP / Student]
       │         │
       ├─→ Enter Payment Info
       │    - Method
       │    - Reference #
       │         │
       ├─→ Submit Registration
       │         │
       ├─→ Get Registration ID: STD-2026-005678
       │         │
       ├─→ View Ticket
       │    - QR Code ✓
       │    - All Summits Listed ✓
       │    - PDF Download ✓
       │         │
       └─→ READY FOR ATTENDANCE ✓
```

## 3. Ticket Viewing Workflow

```
ATTENDEE VIEWS TICKET
       │
       ├─→ Navigate to ticket URL
       │    /ticket/STD-2026-005678
       │         │
       ├─→ System Fetches Data
       │    ├─ Attendee Info
       │    ├─ Payment Info
       │    └─ All Events
       │         │
       ├─→ Page Renders
       │    ┌──────────────────────┐
       │    │ SINGLE EVENT?        │
       │    │ YES ──→ Normal View  │
       │    │        (unchanged)   │
       │    │                      │
       │    │ MULTI-EVENT?         │
       │    │ YES ──→ Show Section:│
       │    │    "REGISTERED      │
       │    │     SUMMITS"         │
       │    └──────────────────────┘
       │         │
       ├─→ Options Available
       │    ├─ Download PDF Badge
       │    ├─ Test Check-in
       │    └─ Inspect Mock Email
       │         │
       └─→ TICKET READY ✓
```

## 4. PDF Generation Workflow

```
DOWNLOAD PDF BADGE
       │
       ├─→ Click "Download PDF Badge"
       │         │
       ├─→ jsPDF Initializes (A6 size)
       │         │
       ├─→ Check: Multi-Summit?
       │    │
       │    ├─ YES
       │    │  ├─ Header: "MULTI-EVENT PASS (X)"
       │    │  ├─ Add Summit List (first 2)
       │    │  └─ Show "+X more" if needed
       │    │
       │    └─ NO
       │       ├─ Header: Event Name
       │       └─ Single summit display
       │         │
       ├─→ Add QR Code Image
       │         │
       ├─→ Add Footer Info
       │    - Registration ID
       │    - Payment Status
       │    - Signature Line
       │         │
       ├─→ Generate PDF
       │         │
       └─→ DOWNLOAD ✓
        (AI-Summit-Badge-STD-2026-005678.pdf)
```

## 5. QR Code Payload Generation

```
BUILD QR PAYLOAD
       │
       ├─→ Get Attendee Data
       │    - ID, Name, Type
       │    - Event Info
       │         │
       ├─→ Check Events Array
       │    │
       │    ├─ Empty/Undefined?
       │    │  └─→ Single Event QR
       │    │      {
       │    │        "id": "...",
       │    │        "name": "...",
       │    │        "event": "...",
       │    │        "token": "..."
       │    │      }
       │    │
       │    └─ Has Events?
       │       └─→ Multi-Event QR
       │           {
       │             "id": "...",
       │             "name": "...",
       │             "summits": [
       │               {
       │                 "event": "Summit 1",
       │                 "dates": "Aug 12-14",
       │                 "venue": "..."
       │               },
       │               {
       │                 "event": "Summit 2",
       │                 "dates": "Aug 19-21",
       │                 "venue": "..."
       │               }
       │             ],
       │             "token": "..."
       │           }
       │         │
       └─→ PAYLOAD READY ✓
```

## 6. Gate Check-In Workflow

```
ATTENDEE AT GATE
       │
       ├─→ Present QR Code or PDF
       │         │
       ├─→ Staff Scans QR
       │         │
       ├─→ System Decodes Payload
       │    ├─ Checks Signature
       │    ├─ Validates Token
       │    └─ Checks Validity Window
       │         │
       ├─→ Verify Results
       │    │
       │    ├─ Valid?
       │    │  ├─ YES
       │    │  │  ├─ Show Attendee Name
       │    │  │  ├─ Show Valid Summits
       │    │  │  ├─ Show Payment Status
       │    │  │  └─ Option: [MARK CHECK-IN]
       │    │  │
       │    │  └─ NO
       │    │     ├─ EXPIRED? Show error
       │    │     ├─ UNPAID? Show error
       │    │     └─ INVALID? Show error
       │    │
       ├─→ Staff Approves Check-In
       │         │
       ├─→ Record Check-In
       │    - Attendee ID
       │    - Timestamp
       │    - Gate/Method
       │         │
       └─→ ADMIT TO VENUE ✓
```

## 7. Database Data Flow

```
┌─ Single Event Registration ──┐
│                               │
│  attendees (1 record)         │
│  └─ event_id: evt-1          │
│  └─ ticket_category: std      │
│                               │
│  payments (1 record)          │
│  └─ attendee_id: att-1        │
│  └─ amount: 100               │
│                               │
│  (NO attendee_events)         │
│                               │
│  RESULT: Single ticket ✓      │
└─────────────────────────────┬─┘
                              │
┌─ Multi Event Registration ──┤
│                               │
│  attendees (1 record)         │
│  └─ event_id: evt-1          │
│  └─ ticket_category: std      │
│                               │
│  payments (1 record)          │
│  └─ attendee_id: att-1        │
│  └─ amount: 250               │
│                               │
│  attendee_events (2+ records) │
│  ├─ record 1:                │
│  │  └─ event_id: evt-1       │
│  │  └─ ticket_category: std  │
│  │  └─ amount: 100           │
│  │                           │
│  └─ record 2:                │
│     └─ event_id: evt-2       │
│     └─ ticket_category: std  │
│     └─ amount: 150           │
│                               │
│  RESULT: Multi-ticket ✓       │
└─────────────────────────────┘
```

## 8. Decision Tree: What Gets Displayed?

```
                        PAGE LOADS
                            │
                    Fetch attendee
                            │
              Check: events array populated?
                     │              │
                    NO             YES
                     │              │
              SINGLE EVENT   MULTI-EVENT
              DISPLAY        DISPLAY
                     │              │
             ┌───────┘              └──────────┐
             │                                 │
      ┌──────┴──────┐              ┌──────────┴──────┐
      │ Web Display │              │ Web Display     │
      │             │              │                 │
      │ Normal View │              │ + REGISTERED   │
      │ - QR Code   │              │   SUMMITS      │
      │ - Info      │              │   section      │
      │ - Download  │              │ - Show all     │
      │   PDF       │              │   summits      │
      │             │              │ - Dates        │
      └─────┬───────┘              │ - Venues       │
            │                      │ - Categories   │
            │                      │ - Amounts      │
      ┌─────┴───────┐              └────────┬──────┘
      │ PDF Display │              ┌────────┴──────────┐
      │             │              │ PDF Display      │
      │ Single      │              │                  │
      │ Event Badge │              │ MULTI-EVENT PASS │
      │ - Normal    │              │ (X SUMMITS)      │
      │   header    │              │ - Summit List    │
      │ - Standard  │              │ - Compact Format │
      │   info      │              │ - +X more note   │
      │             │              │ - All info       │
      └─────────────┘              └──────────────────┘
```

## 9. Troubleshooting Decision Tree

```
                    PROBLEM OCCURS
                          │
            What's not working?
                 │      │      │
              QR │      PDF   │  Web
             Code│      │     Display
                 │      │     │
         Is QR   │ Does │ Does section
         showing │ PDF  │ show?
         summits?│ show │ │
                 │ multi?  NO
                 │ │
              NO │ NO
                 ▼ ▼
         Check:  Check:
         ✓ Build ✓ PDF
         ✓ DB    ✓ Browser
         ✓Query  console
         ✓Events

         Check:
         ✓ DB data
           exists
         ✓ Query
           works
         ✓ Events
           array
           populated
```

## 10. Deployment Checklist (Visual)

```
BEFORE DEPLOYMENT
┌─────────────────────────────────┐
│ □ Build succeeds                │
│   npm run build                 │
│                                 │
│ □ SQL migration tested          │
│   SELECT * FROM attendee_events │
│                                 │
│ □ Single-event test             │
│   Register + view ticket        │
│                                 │
│ □ Multi-event test              │
│   Verify summits display        │
│                                 │
│ □ PDF generation test           │
│   Download and verify           │
│                                 │
│ □ QR code test                  │
│   Scan and verify payload       │
│                                 │
│ □ Git pushed                    │
│   git push origin main          │
│                                 │
│ □ Team notified                 │
│   Slack message sent            │
│                                 │
│ □ Backup taken                  │
│   Data saved securely           │
└─────────────────────────────────┘
              │
              ▼
        DEPLOYMENT
              │
              ▼
┌─────────────────────────────────┐
│ □ SQL migration run in Supabase │
│                                 │
│ □ Code deployed                 │
│   Vercel/Host updated           │
│                                 │
│ □ Prod test passed              │
│   Single-event works            │
│   Multi-event works             │
│                                 │
│ □ QR scanning tested            │
│   At actual gate                │
│                                 │
│ □ Monitoring enabled            │
│   Error logs watched            │
│                                 │
│ □ Team trained                  │
│   Gate staff aware              │
│                                 │
│ □ LAUNCH COMPLETE ✓             │
└─────────────────────────────────┘
```

---

## Quick Command Reference

```bash
# Setup & Development
npm install                    # Install dependencies
npm run dev                    # Start dev server
npm run build                  # Build for production

# Testing
curl http://localhost:3000     # Test if server running
npm run lint                   # Check code quality

# Git Operations
git add .                      # Stage changes
git commit -m "message"        # Commit changes
git push origin main           # Push to GitHub

# Database (Supabase)
# Open: https://app.supabase.com
# SQL Editor → New Query → Paste migration SQL → Run
```

---

## File Structure After Implementation

```
aia-ticketing/
├── schema.sql (UPDATED)
├── README.md (UPDATED)
├── src/
│   ├── types/
│   │   └── index.ts (UPDATED - AttendeeEvent added)
│   ├── lib/
│   │   ├── qr.ts (UPDATED - Multi-summit support)
│   │   └── db.ts (UPDATED - New queries)
│   └── app/
│       └── ticket/
│           └── [id]/
│               ├── page.tsx (UPDATED)
│               └── TicketClient.tsx (UPDATED)
└── WORKFLOW_GUIDE.md (NEW - This file)
```

---

## Timeline Estimate

| Task | Time | Dependencies |
|------|------|--------------|
| Setup Environment | 15 min | None |
| Database Migration | 10 min | Supabase access |
| Code Review | 20 min | None |
| Local Testing | 30 min | Dev server |
| Prepare for Deploy | 15 min | All tests pass |
| Deploy to Prod | 15 min | Git access |
| Verify Production | 20 min | Deployed |
| **TOTAL** | **~2 hours** | - |

---

## Success Criteria Checklist

✅ All files deployed correctly  
✅ Database migration applied  
✅ Build completes without errors  
✅ Single-event registrations work unchanged  
✅ Multi-event registrations display all summits  
✅ QR codes include summit information  
✅ PDF badges generate successfully  
✅ Gate check-in system recognizes multi-summit passes  
✅ Team trained and ready  
✅ Monitoring/logging active  

**When all checkmarks complete → LAUNCH SUCCESSFUL ✓**
