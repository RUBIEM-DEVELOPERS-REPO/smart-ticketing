# Database Disconnect Feature Implementation

## Overview
Added a database disconnect/reconnect feature that allows users to toggle between Supabase and local mock database through the admin dashboard UI.

## Changes Made

### 1. **src/lib/db.ts** - Database Connection Management
- Added `forceUseMockDb` state variable to track forced disconnection
- Added `setForceUseMockDb()` function to control database mode
- Added `isUsingMockDb()` function to check current mode
- Updated `getDbStatus()` to return connection status including forced state
- Added `disconnectDatabase()` function to switch from Supabase to local DB
- Added `reconnectDatabase()` function to switch back to Supabase

### 2. **src/app/api/stats/route.ts** - API Endpoint
- Extended POST handler to support database management actions:
  - `disconnect` - Forces switch to local database
  - `reconnect` - Reconnects to Supabase (if configured)
  - `status` - Returns current database status

### 3. **src/app/admin/page.tsx** - Admin Dashboard UI
- Added new icons from lucide-react: `Plug`, `PlugX`, `AlertCircle`, `Loader2`
- Added state management for database toggle:
  - `disconnecting` - Tracks toggle operation
  - `showDbAlert` - Controls alert visibility
  - `dbMessage` - Stores operation feedback
- Added `handleDatabaseToggle()` function to call API endpoint
- Enhanced DB Engine info pill with:
  - Visual indicator for forced mode (amber styling)
  - Toggle button that switches based on current state
  - Loading spinner during toggle
  - Success/error alert banner
- Button shows:
  - "DISCONNECT" when connected to Supabase
  - "RECONNECT" when forced to local DB
  - Loading state during operation

## Feature Behavior

### When Supabase is Configured
- Users see a "DISCONNECT" button to switch to local database
- After disconnect, button changes to "RECONNECT" with amber styling
- DB status displays "Local persistent JSON simulated DB (Forced)"
- All data operations use local mock database

### When Supabase is Not Configured
- No toggle button is shown
- System automatically uses local database

### User Feedback
- Alert banner confirms disconnect/reconnect success
- Alert auto-dismisses after 3 seconds
- Error messages display if operation fails
- UI shows loading state during toggle

## Use Cases
1. **Testing**: Developers can disconnect from cloud DB to test with local data
2. **Offline Mode**: Fall back to local database if Supabase is unavailable
3. **Development**: Quick toggle between different data sources
4. **Troubleshooting**: Isolate issues to database layer

## Technical Notes
- The disconnect is session-based (resets on server restart)
- All existing database functions check `forceUseMockDb` flag
- No credentials are exposed or modified
- The feature is read-only for configuration (no env var changes)
