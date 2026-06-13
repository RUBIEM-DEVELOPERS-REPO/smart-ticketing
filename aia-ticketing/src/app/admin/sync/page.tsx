'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Database,
  RefreshCw,
  Sliders,
  Play,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  Terminal,
  Save,
  Server,
  Eye,
  EyeOff,
  UserCheck,
  Mail,
  Coins,
  FileSpreadsheet,
  Upload,
  FileUp,
  Unplug,
  Plug
} from 'lucide-react';
import * as XLSX from 'xlsx';

const INTERNAL_FIELDS = [
  { key: 'full_name', label: 'Full Legal Name', required: true, description: 'Attendee full name' },
  { key: 'email', label: 'Email Address', required: true, description: 'Unique identifier, prevents duplicate passes' },
  { key: 'phone', label: 'Phone Number', required: true, description: 'Mobile phone reference' },
  { key: 'date_of_birth', label: 'Date of Birth', required: false, description: 'Attendee birthdate' },
  { key: 'national_id', label: 'National ID / Passport', required: false, description: 'Attendee national identifier' },
  { key: 'organization', label: 'Organization/Company', required: false, description: 'Delegate organization' },
  { key: 'position', label: 'Job Title / Position', required: false, description: 'Attendee job title' },
  { key: 'event_id', label: 'Primary Event Token', required: false, description: 'Event ID or event name fragment for the main ticket' },
  { key: 'ticket_category', label: 'Ticket Class/Category', required: false, description: 'Category column or default fallback' },
  { key: 'ticket_tier_id', label: 'Ticket Tier ID', required: false, description: 'Optional ticket tier identifier for the selected category' },
  { key: 'attendance_days', label: 'Attendance Days', required: false, description: 'Comma-separated list of attended days' },
  { key: 'preferred_sessions', label: 'Preferred Sessions', required: false, description: 'Comma-separated list of session preferences' },
  { key: 'dietary_preference', label: 'Dietary Preference', required: false, description: 'Dietary requirements or preferences' },
  { key: 'special_requirements', label: 'Special Requirements', required: false, description: 'Accessibility or special requirements' },
  { key: 'amount', label: 'Amount Charged', required: false, description: 'Paid ticket price' },
  { key: 'currency', label: 'Currency', required: false, description: 'Payment currency, e.g. USD' },
  { key: 'payment_method', label: 'Payment Mode', required: false, description: 'Mode: usd, ecocash, card, etc.' },
  { key: 'payment_status', label: 'Payment Status', required: false, description: 'Paid / pending / complimentary' },
  { key: 'transaction_reference', label: 'Txn Reference', required: false, description: 'External reference number' },
  { key: 'address', label: 'Address', required: false, description: 'Attendee postal address' },
  { key: 'country', label: 'Country of Origin', required: false, description: 'Delegate country' },
  { key: 'city', label: 'City of Residence', required: false, description: 'Delegate city' },
  { key: 'events', label: 'Attached Events', required: false, description: 'Comma-separated extra event IDs or names for multi-event passes' }
];

export default function DatabaseSyncPage() {
  const [activeTab, setActiveTab] = useState<'connection' | 'mapping' | 'sync'>('connection');
  const [loading, setLoading] = useState(false);
  const [testSuccess, setTestSuccess] = useState<boolean | null>(null);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  
  // Data source mode
  const [sourceMode, setSourceMode] = useState<'postgres' | 'excel'>('postgres');
  const [excelRows, setExcelRows] = useState<any[]>([]);
  const [excelFileName, setExcelFileName] = useState('');
  
  // Connection state
  const [host, setHost] = useState('');
  const [port, setPort] = useState(5432);
  const [database, setDatabase] = useState('');
  const [databaseUrl, setDatabaseUrl] = useState('');
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [ssl, setSsl] = useState(false);
  const [query, setQuery] = useState("SELECT * FROM registrations WHERE payment_status = 'paid'");

  // Mappings state
  const [mappings, setMappings] = useState<Record<string, string>>({
    full_name: 'full_name',
    email: 'email',
    phone: 'phone',
    date_of_birth: 'date_of_birth',
    national_id: 'national_id',
    organization: 'organization',
    position: 'position',
    event_id: 'event_id',
    ticket_category: 'ticket_category',
    ticket_tier_id: 'ticket_tier_id',
    attendance_days: 'attendance_days',
    preferred_sessions: 'preferred_sessions',
    dietary_preference: 'dietary_preference',
    special_requirements: 'special_requirements',
    amount: 'amount',
    currency: 'currency',
    payment_method: 'payment_method',
    payment_status: 'payment_status',
    transaction_reference: 'transaction_reference',
    address: 'address',
    country: 'country',
    city: 'city',
    events: 'events'
  });
  const [defaultCategory, setDefaultCategory] = useState('standard');
  const [defaultGender, setDefaultGender] = useState('other');
  const [sendEmail, setSendEmail] = useState(true);
  const [discoveredColumns, setDiscoveredColumns] = useState<string[]>([]);

  // Execution state
  const [logs, setLogs] = useState<string[]>([]);
  const [summary, setSummary] = useState<{ total: number; imported: number; skipped: number; failed: number } | null>(null);
  
  const consoleEndRef = useRef<HTMLDivElement>(null);

  // Fetch saved settings on load
  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch('/api/admin/sync');
        const data = await res.json();
        if (data.success && data.settings) {
          const s = data.settings;
          setHost(s.host || '');
          setPort(s.port || 5432);
          setDatabase(s.database || '');
          setDatabaseUrl(s.database_url || '');
          setUser(s.user || '');
          setPassword(s.password || '');
          setSsl(!!s.ssl);
          setQuery(s.query || "SELECT * FROM registrations WHERE payment_status = 'paid'");
          setDefaultCategory(s.default_category || 'standard');
          setDefaultGender(s.default_gender || 'other');
          setSendEmail(s.send_email !== false);
          if (s.mappings) {
            setMappings(s.mappings);
          }
        }
      } catch (err) {
        console.error('Failed to load sync settings', err);
      }
    }
    loadSettings();
  }, []);

  // Auto-scroll logs terminal
  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Action: Save configurations
  const handleSaveSettings = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    setMessage('');
    setErrorMessage('');
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          settings: {
            host, port, database, database_url: databaseUrl, user, password, ssl, query,
            mappings, default_category: defaultCategory, default_gender: defaultGender, send_email: sendEmail
          }
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Database configurations and column mappings saved successfully.');
      } else {
        setErrorMessage(data.error || 'Failed to save settings.');
      }
    } catch {
      setErrorMessage('Network error — failed to save configurations.');
    } finally {
      setLoading(false);
    }
  };

  // Action: Test DB Connection
  const handleTestConnection = async () => {
    setLoading(true);
    setTestSuccess(null);
    setMessage('');
    setErrorMessage('');
    setDiscoveredColumns([]);
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'test',
          settings: { host, port, database, database_url: databaseUrl, user, password, ssl, query }
        })
      });
      const data = await res.json();
      if (data.success) {
        setTestSuccess(true);
        setMessage('Connection established successfully! Valid SQL query verified.');
        if (data.columns && data.columns.length > 0) {
          setDiscoveredColumns(data.columns);
          // Auto-adjust mappings if columns match key names
          const newMappings = { ...mappings };
          data.columns.forEach((col: string) => {
            const cleanCol = col.toLowerCase().replace(/_/g, '');
            INTERNAL_FIELDS.forEach(f => {
              const cleanField = f.key.toLowerCase().replace(/_/g, '');
              if (cleanCol === cleanField) {
                newMappings[f.key] = col;
              }
            });
          });
          setMappings(newMappings);
        }
      } else {
        setTestSuccess(false);
        setErrorMessage(data.error || 'Connection failed. Please inspect your configurations.');
      }
    } catch {
      setTestSuccess(false);
      setErrorMessage('Connection failed. Network error reaching the testing gateway.');
    } finally {
      setLoading(false);
    }
  };

  // Action: Disconnect PostgreSQL
  const handleDisconnectDatabase = async () => {
    setLoading(true);
    setMessage('');
    setErrorMessage('');
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'disconnect' })
      });
      const data = await res.json();
      if (data.success) {
        // Clear connection form
        setHost('');
        setPort(5432);
        setDatabase('');
        setDatabaseUrl('');
        setUser('');
        setPassword('');
        setTestSuccess(null);
        setDiscoveredColumns([]);
        setMessage('PostgreSQL connection disconnected and cleared successfully.');
      } else {
        setErrorMessage(data.error || 'Failed to disconnect database.');
      }
    } catch {
      setErrorMessage('Network error — failed to disconnect database.');
    } finally {
      setLoading(false);
    }
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setExcelFileName(file.name);
    setLoading(true);
    setMessage('');
    setErrorMessage('');

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        if (!data) throw new Error('Could not read file data.');

        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        
        const rows = XLSX.utils.sheet_to_json<any>(sheet);
        if (rows.length === 0) {
          throw new Error('Spreadsheet has no rows.');
        }

        const headers = Array.from(
          new Set(
            rows.reduce((acc: string[], curr: any) => {
              return [...acc, ...Object.keys(curr)];
            }, [])
          )
        );

        setExcelRows(rows);
        setDiscoveredColumns(headers);

        // Auto-map if column names match
        const newMappings = { ...mappings };
        headers.forEach((col: string) => {
          const cleanCol = col.toLowerCase().replace(/_/g, '');
          INTERNAL_FIELDS.forEach(f => {
            const cleanField = f.key.toLowerCase().replace(/_/g, '');
            if (cleanCol === cleanField) {
              newMappings[f.key] = col;
            }
          });
        });
        setMappings(newMappings);

        setMessage(`Excel sheet parsed successfully: ${rows.length} rows and ${headers.length} columns detected. Please map columns on Tab 2.`);
        setActiveTab('mapping');

        // Persist original uploaded file to server for durability
        (async () => {
          try {
            const form = new FormData();
            form.append('file', file);
            // Optionally include event id or uploader info
            const resp = await fetch('/api/admin/upload', { method: 'POST', body: form });
            const saved = await resp.json();
            if (saved && saved.success) {
              setMessage(prev => prev + ` Original file saved: ${saved.meta.filename}`);
            } else {
              console.warn('Upload save failed', saved);
            }
          } catch (uploadErr) {
            console.error('Failed to upload original file:', uploadErr);
          }
        })();
      } catch (err: any) {
        setErrorMessage(err.message || 'Failed to parse Excel file.');
        setExcelFileName('');
        setExcelRows([]);
      } finally {
        setLoading(false);
      }
    };
    reader.onerror = () => {
      setErrorMessage('FileReader read operation failed.');
      setLoading(false);
    };
    reader.readAsArrayBuffer(file);
  };

  // Action: Run Sync task
  const handleRunSync = async () => {
    setLoading(true);
    setLogs([`[INFO] Initialising ${sourceMode === 'excel' ? 'Excel Import' : 'DB Sync'} process...`]);
    setSummary(null);
    setMessage('');
    setErrorMessage('');
    
    try {
      // First save configuration to ensure changes are written
      await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          settings: {
            host, port, database, database_url: databaseUrl, user, password, ssl, query,
            mappings, default_category: defaultCategory, default_gender: defaultGender, send_email: sendEmail
          }
        })
      });

      let res;
      if (sourceMode === 'excel') {
        res = await fetch('/api/admin/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'excel_sync',
            rows: excelRows,
            settings: { mappings, default_category: defaultCategory, default_gender: defaultGender, send_email: sendEmail }
          })
        });
      } else {
        res = await fetch('/api/admin/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'sync',
            settings: { host, port, database, database_url: databaseUrl, user, password, ssl, query, mappings, default_category: defaultCategory, default_gender: defaultGender, send_email: sendEmail }
          })
        });
      }

      const data = await res.json();
      if (data.logs) {
        setLogs(data.logs);
      }
      if (data.success) {
        setSummary(data.summary);
        setMessage(`${sourceMode === 'excel' ? 'Excel Import' : 'Database synchronisation'} finished successfully!`);
      } else {
        setErrorMessage(data.error || 'Synchronisation interrupted by errors.');
      }
    } catch {
      setLogs(prev => [...prev, `[FATAL] Network error. ${sourceMode === 'excel' ? 'Import' : 'Synchronization'} request dropped.`]);
      setErrorMessage(`Network connection lost during sync execution.`);
    } finally {
      setLoading(false);
    }
  };

  const updateMapping = (key: string, value: string) => {
    setMappings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  return (
    <div className="space-y-6 font-sans text-left max-w-5xl mx-auto">
      
      {/* ─── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200/60 pb-6">
        <div>
          <h1 className="text-3xl font-space font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Database className="w-8 h-8 text-cyan-600 animate-pulse" />
            IMPORT &amp; SYNC DELEGATES
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Connect to an external PostgreSQL database <span className="text-slate-400">or</span> upload an Excel/CSV spreadsheet to import paid delegates, auto-generate tickets, and dispatch QR pass emails.
          </p>
        </div>
      </div>

      {/* ─── Status banners ──────────────────────────────────────────────── */}
      {message && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 shadow-xs">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="text-xs font-mono font-bold text-emerald-800 uppercase tracking-wide">{message}</span>
        </div>
      )}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3 shadow-xs">
          <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-mono font-bold text-red-800 uppercase tracking-wide">CONFIGURATION ERROR</p>
            <p className="text-xs text-red-650 mt-1 leading-relaxed">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* ─── Tab Navigation ──────────────────────────────────────────────── */}
      <div className="flex border-b border-slate-200 font-mono text-xs tracking-wider">
        <button
          onClick={() => setActiveTab('connection')}
          className={`flex items-center gap-2 py-4 px-6 border-b-2 font-bold cursor-pointer transition-all ${
            activeTab === 'connection'
              ? 'border-cyan-600 text-cyan-700 bg-cyan-50/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Server className="w-4 h-4" />
          1. DATA SOURCE
        </button>
        <button
          onClick={() => setActiveTab('mapping')}
          className={`flex items-center gap-2 py-4 px-6 border-b-2 font-bold cursor-pointer transition-all ${
            activeTab === 'mapping'
              ? 'border-cyan-600 text-cyan-700 bg-cyan-50/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Sliders className="w-4 h-4" />
          2. COLUMN MAPPING
        </button>
        <button
          onClick={() => setActiveTab('sync')}
          className={`flex items-center gap-2 py-4 px-6 border-b-2 font-bold cursor-pointer transition-all ${
            activeTab === 'sync'
              ? 'border-cyan-600 text-cyan-700 bg-cyan-50/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <RefreshCw className="w-4 h-4" />
          3. EXECUTE &amp; MONITOR
        </button>
      </div>

      {/* ─── Tab Contents ────────────────────────────────────────────────── */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs">
        
        {/* TAB 1: DATA SOURCE */}
        {activeTab === 'connection' && (
          <div className="space-y-6">

            {/* ── Source Mode Switcher ─────────────────────────────────── */}
            <div>
              <h3 className="text-sm font-space font-extrabold text-slate-900 tracking-wider uppercase border-b border-slate-100 pb-2 mb-4">
                SELECT DATA SOURCE
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => { setSourceMode('postgres'); setTestSuccess(null); }}
                  className={`flex items-start gap-4 p-5 rounded-2xl border-2 transition-all cursor-pointer text-left ${
                    sourceMode === 'postgres'
                      ? 'border-cyan-500 bg-cyan-50/40 shadow-md shadow-cyan-500/10'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className={`p-3 rounded-xl shrink-0 ${sourceMode === 'postgres' ? 'bg-cyan-100 text-cyan-700' : 'bg-slate-100 text-slate-500'}`}>
                    <Database className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <span className={`text-xs font-mono font-extrabold uppercase tracking-wider block ${sourceMode === 'postgres' ? 'text-cyan-700' : 'text-slate-700'}`}>
                      PostgreSQL Database
                    </span>
                    <span className="text-[10px] text-slate-400 mt-1 block leading-relaxed">
                      Connect directly to an external PostgreSQL server and run a custom SQL query to pull paid delegates.
                    </span>
                  </div>
                  {sourceMode === 'postgres' && (
                    <CheckCircle className="w-4 h-4 text-cyan-600 shrink-0 mt-1" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSourceMode('excel')}
                  className={`flex items-start gap-4 p-5 rounded-2xl border-2 transition-all cursor-pointer text-left ${
                    sourceMode === 'excel'
                      ? 'border-emerald-500 bg-emerald-50/40 shadow-md shadow-emerald-500/10'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className={`p-3 rounded-xl shrink-0 ${sourceMode === 'excel' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <span className={`text-xs font-mono font-extrabold uppercase tracking-wider block ${sourceMode === 'excel' ? 'text-emerald-700' : 'text-slate-700'}`}>
                      Excel / CSV Spreadsheet
                    </span>
                    <span className="text-[10px] text-slate-400 mt-1 block leading-relaxed">
                      Upload an .xlsx, .xls, or .csv file exported from your registration system. Columns are auto-detected.
                    </span>
                  </div>
                  {sourceMode === 'excel' && (
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                  )}
                </button>
              </div>
            </div>

            {/* ── PostgreSQL Connection Form ────────────────────────────── */}
            {sourceMode === 'postgres' && (
              <form onSubmit={handleSaveSettings} className="space-y-6">
                <h3 className="text-sm font-space font-extrabold text-slate-900 tracking-wider uppercase border-b border-slate-100 pb-2">
                  POSTGRESQL CONNECTION PARAMETERS
                </h3>
                
                <div className="grid grid-cols-1 gap-6">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">Database URL</label>
                    <input
                      type="text"
                      placeholder="postgres://user:pass@host:5432/dbname"
                      value={databaseUrl}
                      onChange={(e) => setDatabaseUrl(e.target.value)}
                      className="w-full bg-white border-2 border-slate-200 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-slate-800 text-sm font-mono outline-none transition-all shadow-xs"
                    />
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      Use a single PostgreSQL connection string if available. Leave blank to enter host/port/database/user/password separately.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">Database Host</label>
                    <input
                      type="text"
                      required={!databaseUrl}
                      placeholder="db.example.com or localhost"
                      value={host}
                      onChange={(e) => setHost(e.target.value)}
                      className="w-full bg-white border-2 border-slate-200 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-slate-800 text-sm font-mono outline-none transition-all shadow-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">Port</label>
                    <input
                      type="number"
                      required={!databaseUrl}
                      placeholder="5432"
                      value={port}
                      onChange={(e) => setPort(parseInt(e.target.value) || 5432)}
                      className="w-full bg-white border-2 border-slate-200 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-slate-800 text-sm font-mono outline-none transition-all shadow-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">Database Name</label>
                    <input
                      type="text"
                      required={!databaseUrl}
                      placeholder="e.g. registrations_db"
                      value={database}
                      onChange={(e) => setDatabase(e.target.value)}
                      className="w-full bg-white border-2 border-slate-200 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-slate-800 text-sm font-mono outline-none transition-all shadow-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">Username</label>
                    <input
                      type="text"
                      required={!databaseUrl}
                      placeholder="postgres"
                      value={user}
                      onChange={(e) => setUser(e.target.value)}
                      className="w-full bg-white border-2 border-slate-200 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-slate-800 text-sm font-mono outline-none transition-all shadow-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">Password</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-white border-2 border-slate-200 focus:border-cyan-500 rounded-xl pl-4 pr-10 py-2.5 text-slate-800 text-sm font-mono outline-none transition-all shadow-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-450 hover:text-slate-700 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col justify-end pb-1.5">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-slate-750 text-xs font-mono font-bold uppercase tracking-wider">
                      <input
                        type="checkbox"
                        checked={ssl}
                        onChange={(e) => setSsl(e.target.checked)}
                        className="rounded text-cyan-600 focus:ring-cyan-500/20 w-4 h-4 cursor-pointer"
                      />
                      Require SSL Connection
                    </label>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 pt-4">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">SQL Retrieval Query</label>
                    <span className="text-[9px] text-slate-400 font-mono italic">Retrieve paid delegates only</span>
                  </div>
                  <textarea
                    required
                    rows={4}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full bg-white border-2 border-slate-200 focus:border-cyan-500 rounded-xl px-4 py-3 text-slate-800 text-sm font-mono outline-none transition-all shadow-xs leading-relaxed"
                  />
                  <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                    Ensure this SQL returns the unique email, name, phone, and payment details of the delegates. Use the exact column names from your external schema (for example <code>registration_status</code> or <code>payment_status</code>). It runs directly on your remote server during sync.
                  </p>
                </div>

                <div className="flex gap-4 pt-6 border-t border-slate-100 justify-between items-center">
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handleTestConnection}
                      disabled={loading || (!databaseUrl && (!host || !database || !user))}
                      className="bg-slate-100 border border-slate-200 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-mono text-xs font-bold py-3.5 px-6 rounded-xl flex items-center gap-2 hover:scale-[1.01] transition-all cursor-pointer"
                    >
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                      TEST CONNECTION
                    </button>
                    
                    {(host || databaseUrl || user) && (
                      <button
                        type="button"
                        onClick={handleDisconnectDatabase}
                        disabled={loading}
                        className="bg-red-50 border border-red-200 hover:bg-red-100 disabled:opacity-50 text-red-700 font-mono text-xs font-bold py-3.5 px-6 rounded-xl flex items-center gap-2 hover:scale-[1.01] transition-all cursor-pointer"
                      >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unplug className="w-4 h-4" />}
                        DISCONNECT
                      </button>
                    )}
                  </div>
                  
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      disabled={loading}
                      className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-mono text-xs font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-cyan-600/10 flex items-center gap-2 hover:scale-[1.01] transition-all cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      SAVE CONFIG
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleSaveSettings();
                        setActiveTab('mapping');
                      }}
                      disabled={loading}
                      className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-mono text-xs font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-purple-600/10 flex items-center gap-2 hover:scale-[1.01] transition-all cursor-pointer"
                    >
                      NEXT: MAP COLUMNS
                    </button>
                  </div>
                </div>
                
                {/* Show Test Status */}
                {testSuccess !== null && (
                  <div className={`p-4 rounded-2xl flex items-start gap-3 border ${
                    testSuccess 
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}>
                    {testSuccess ? <CheckCircle className="w-5 h-5 shrink-0" /> : <XCircle className="w-5 h-5 shrink-0" />}
                    <div>
                      <h4 className="text-xs font-mono font-bold uppercase tracking-wider">{testSuccess ? 'TEST PASSED' : 'TEST FAILED'}</h4>
                      <p className="text-xs mt-1 leading-relaxed">
                        {testSuccess 
                          ? `Successfully connected to database. Discovered ${discoveredColumns.length} columns: [${discoveredColumns.join(', ')}]. You can now map these on Tab 2.`
                          : errorMessage || 'Database verification failed. Verify credentials, port settings, firewall access, or SSL rules.'}
                      </p>
                    </div>
                  </div>
                )}
              </form>
            )}

            {/* ── Excel / CSV Upload Panel ──────────────────────────────── */}
            {sourceMode === 'excel' && (
              <div className="space-y-6">
                <h3 className="text-sm font-space font-extrabold text-slate-900 tracking-wider uppercase border-b border-slate-100 pb-2">
                  UPLOAD SPREADSHEET FILE
                </h3>

                <label
                  htmlFor="excel-upload"
                  className={`group flex flex-col items-center justify-center w-full min-h-[220px] border-2 border-dashed rounded-2xl cursor-pointer transition-all p-8 text-center ${
                    excelFileName
                      ? 'border-emerald-400 bg-emerald-50/30'
                      : 'border-slate-300 bg-slate-50/30 hover:border-emerald-400 hover:bg-emerald-50/20'
                  }`}
                >
                  {loading ? (
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="w-10 h-10 text-emerald-500 animate-spin" />
                      <span className="text-xs font-mono font-bold text-slate-600 uppercase tracking-widest">PARSING SPREADSHEET...</span>
                    </div>
                  ) : excelFileName ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="p-4 bg-emerald-100 rounded-2xl border border-emerald-200">
                        <FileSpreadsheet className="w-10 h-10 text-emerald-600" />
                      </div>
                      <div>
                        <span className="text-sm font-mono font-extrabold text-emerald-700 block">{excelFileName}</span>
                        <span className="text-[10px] text-emerald-600 font-mono block mt-1">
                          {excelRows.length} rows detected · {discoveredColumns.length} columns found
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono uppercase tracking-widest mt-1">
                        Click to replace file
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-4">
                      <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200 group-hover:bg-emerald-100 group-hover:border-emerald-200 transition-all">
                        <FileUp className="w-10 h-10 text-slate-400 group-hover:text-emerald-600 transition-colors" />
                      </div>
                      <div>
                        <span className="text-sm font-mono font-bold text-slate-700 block">
                          Drop your spreadsheet here or click to browse
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono mt-1 block uppercase tracking-widest">
                          Supports .xlsx · .xls · .csv
                        </span>
                      </div>
                      <div className="flex gap-2 mt-1">
                        {['.xlsx', '.xls', '.csv'].map(ext => (
                          <span key={ext} className="bg-white border border-slate-200 text-[10px] text-slate-500 font-mono px-2.5 py-1 rounded-lg">
                            {ext}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <input
                    id="excel-upload"
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleExcelUpload}
                    className="hidden"
                  />
                </label>

                {/* Column preview after upload */}
                {excelFileName && discoveredColumns.length > 0 && (
                  <div className="space-y-3">
                    <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4">
                      <span className="text-[9px] font-mono font-bold text-emerald-800 tracking-widest block uppercase mb-2">
                        Detected Columns in Spreadsheet:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {discoveredColumns.map((col, idx) => (
                          <span key={idx} className="bg-white border border-emerald-200 text-[10px] text-emerald-700 font-mono px-2 py-0.5 rounded">
                            {col}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 overflow-x-auto">
                      <span className="text-[9px] font-mono font-bold text-slate-500 tracking-widest block uppercase mb-2">
                        Preview — first {Math.min(excelRows.length, 3)} of {excelRows.length} rows:
                      </span>
                      <table className="w-full text-[10px] font-mono">
                        <thead>
                          <tr className="border-b border-slate-200">
                            {discoveredColumns.slice(0, 7).map((col, i) => (
                              <th key={i} className="text-left text-slate-500 pb-2 pr-4 font-bold uppercase tracking-wider whitespace-nowrap">{col}</th>
                            ))}
                            {discoveredColumns.length > 7 && <th className="text-slate-400 pb-2 pr-4">+{discoveredColumns.length - 7} more</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {excelRows.slice(0, 3).map((row, ri) => (
                            <tr key={ri} className="border-b border-slate-100">
                              {discoveredColumns.slice(0, 7).map((col, ci) => (
                                <td key={ci} className="text-slate-700 py-1.5 pr-4 whitespace-nowrap max-w-[120px] truncate">
                                  {row[col]?.toString() || '—'}
                                </td>
                              ))}
                              {discoveredColumns.length > 7 && <td className="text-slate-400 py-1.5">…</td>}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="flex gap-4 pt-4 border-t border-slate-100 justify-between items-center">
                  <p className="text-[10px] text-slate-400 font-sans leading-relaxed max-w-sm">
                    The first row of your spreadsheet must be the <span className="font-mono font-bold text-slate-600">column header row</span>. Columns will be auto-mapped based on name similarity.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('mapping')}
                    disabled={!excelFileName || excelRows.length === 0}
                    className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-mono text-xs font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-emerald-600/10 flex items-center gap-2 hover:scale-[1.01] transition-all cursor-pointer"
                  >
                    <Sliders className="w-4 h-4" />
                    REVIEW COLUMN MAPPING
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: COLUMN MAPPING */}
        {activeTab === 'mapping' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-space font-extrabold text-slate-900 tracking-wider uppercase border-b border-slate-100 pb-2">
                DATABASE COLUMN TO FIELD MAPPINGS
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                Map the column headers of your external table to the internal ticket database fields. If columns are absent, the default value will be utilized.
              </p>
            </div>

            {discoveredColumns.length > 0 && (
              <div className="bg-cyan-50/50 border border-cyan-150 rounded-2xl p-4">
                <span className="text-[9px] font-mono font-bold text-cyan-800 tracking-widest block uppercase mb-1.5">Discovered Columns in External Table:</span>
                <div className="flex flex-wrap gap-1.5">
                  {discoveredColumns.map((col, idx) => (
                    <span key={idx} className="bg-white border border-cyan-200 text-[10px] text-cyan-700 font-mono px-2 py-0.5 rounded">
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
              {INTERNAL_FIELDS.map((field) => (
                <div key={field.key} className="flex flex-col gap-1 border-b border-slate-50 pb-3">
                  <div className="flex justify-between items-baseline mb-1">
                    <label className="text-xs font-mono font-bold text-slate-750 flex items-center gap-1.5">
                      {field.label}
                      {field.required && <span className="text-red-500 font-sans">*</span>}
                    </label>
                    <span className="text-[9px] text-slate-400 font-sans italic">{field.description}</span>
                  </div>
                  
                  <div className="flex gap-2">
                    {discoveredColumns.length > 0 ? (
                      <select
                        value={mappings[field.key] || ''}
                        onChange={(e) => updateMapping(field.key, e.target.value)}
                        className="w-full bg-white border-2 border-slate-200 focus:border-cyan-500 rounded-xl px-3 py-2 text-slate-800 text-xs font-mono outline-none transition-all cursor-pointer shadow-xs"
                      >
                        <option value="">-- Do Not Import / Skip --</option>
                        {discoveredColumns.map((col, idx) => (
                          <option key={idx} value={col}>{col}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder={`External Column: ${field.key}`}
                        value={mappings[field.key] || ''}
                        onChange={(e) => updateMapping(field.key, e.target.value)}
                        className="w-full bg-white border-2 border-slate-200 focus:border-cyan-500 rounded-xl px-3 py-2 text-slate-800 text-xs font-mono outline-none transition-all shadow-xs"
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-6 space-y-5">
              <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest">FALLBACKS &amp; AUTOMATION</h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-mono font-bold text-slate-450 uppercase tracking-widest">Default Ticket Category</label>
                  <select
                    value={defaultCategory}
                    onChange={(e) => setDefaultCategory(e.target.value)}
                    className="w-full bg-white border-2 border-slate-200 focus:border-cyan-500 rounded-xl px-3 py-2 text-slate-800 text-xs font-mono outline-none transition-all cursor-pointer shadow-xs"
                  >
                    <option value="standard">Standard Pass</option>
                    <option value="vip">VIP Pass</option>
                    <option value="student">Student Pass</option>
                    <option value="speaker">Speaker Pass</option>
                    <option value="sponsor">Sponsor Pass</option>
                    <option value="exhibitor">Exhibitor Pass</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-mono font-bold text-slate-450 uppercase tracking-widest">Default Gender (for DB integrity)</label>
                  <select
                    value={defaultGender}
                    onChange={(e) => setDefaultGender(e.target.value)}
                    className="w-full bg-white border-2 border-slate-200 focus:border-cyan-500 rounded-xl px-3 py-2 text-slate-800 text-xs font-mono outline-none transition-all cursor-pointer shadow-xs"
                  >
                    <option value="other">Other / Specify Later</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>

                <div className="flex flex-col justify-end pb-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none text-slate-750 text-xs font-mono font-bold uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={sendEmail}
                      onChange={(e) => setSendEmail(e.target.checked)}
                      className="rounded text-cyan-600 focus:ring-cyan-500/20 w-4 h-4 cursor-pointer"
                    />
                    Send Ticket Emails to Synced Users
                  </label>
                </div>
              </div>
            </div>

            <div className="flex gap-4 pt-6 border-t border-slate-100 justify-between">
              <button
                type="button"
                onClick={() => setActiveTab('connection')}
                className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-mono text-xs font-bold py-3.5 px-6 rounded-xl flex items-center gap-2 hover:scale-[1.01] transition-all cursor-pointer"
              >
                RETURN TO CONFIG
              </button>
              
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={loading}
                  className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-mono text-xs font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-cyan-600/10 flex items-center gap-2 hover:scale-[1.01] transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  SAVE MAPPINGS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleSaveSettings();
                    setActiveTab('sync');
                  }}
                  disabled={loading}
                  className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-mono text-xs font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-purple-600/10 flex items-center gap-2 hover:scale-[1.01] transition-all cursor-pointer"
                >
                  PROCEED TO SYNC
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: EXECUTE & MONITOR */}
        {activeTab === 'sync' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-space font-extrabold text-slate-900 tracking-wider uppercase border-b border-slate-100 pb-2">
                {sourceMode === 'excel' ? 'EXCEL IMPORT EXECUTION' : 'DATABASE SYNCHRONIZATION EXECUTION'}
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                {sourceMode === 'excel'
                  ? `Ready to import from spreadsheet. The system will read the ${excelRows.length} loaded rows, check for duplicate emails, and register new paid attendees.`
                  : 'Ready to execute synchronization. The system will connect to the remote database, retrieve delegates, check for duplicate emails, and register missing paid attendees.'}
              </p>
            </div>

            {/* Sync trigger card */}
            <div className={`border rounded-2xl p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${
              sourceMode === 'excel'
                ? 'bg-emerald-50/40 border-emerald-200/80'
                : 'bg-slate-50 border-slate-200/80'
            }`}>
              <div className="space-y-1">
                <h4 className="text-xs font-mono font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                  {sourceMode === 'excel'
                    ? <><FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Excel Import Source</>
                    : <><Database className="w-4 h-4 text-cyan-600" /> Sync Target Parameters</>
                  }
                </h4>
                {sourceMode === 'excel' ? (
                  <>
                    <p className="text-xs text-slate-500">
                      File: <span className="font-mono text-emerald-700 font-bold">{excelFileName || 'No file loaded'}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Rows to process: <span className="font-mono text-slate-700 font-bold">{excelRows.length}</span> &nbsp;·&nbsp; Columns mapped: <span className="font-mono text-slate-700 font-bold">{discoveredColumns.length}</span>
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-slate-500">
                      {databaseUrl ? (
                        <>Database: <span className="font-mono text-cyan-700 font-bold">PostgreSQL (via URL)</span></>
                      ) : (
                        <>Host: <span className="font-mono text-slate-700">{host || 'Not set'}</span> | Database: <span className="font-mono text-slate-700">{database || 'Not set'}</span></>
                      )}
                    </p>
                  </>
                )}
                <p className="text-xs text-slate-500">
                  Unique constraint: <span className="font-mono text-cyan-600 font-bold uppercase">EMAIL</span> — prevents duplicate passes
                </p>
              </div>

              <button
                onClick={handleRunSync}
                disabled={loading || (sourceMode === 'excel' ? excelRows.length === 0 : ((!host || !database || !user) && !databaseUrl))}
                className={`font-mono text-xs font-bold py-4 px-8 rounded-xl shadow-lg flex items-center gap-2 hover:scale-[1.02] transition-all cursor-pointer disabled:opacity-50 text-white ${
                  sourceMode === 'excel'
                    ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                    : 'bg-cyan-600 hover:bg-cyan-500 shadow-cyan-600/20'
                }`}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
                {loading
                  ? (sourceMode === 'excel' ? 'IMPORTING...' : 'SYNCHRONISING...')
                  : (sourceMode === 'excel' ? 'START EXCEL IMPORT' : 'START SYNCHRONISATION')}
              </button>
            </div>

            {/* Stats Metrics Cards */}
            {summary && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block mb-1">TOTAL ROWS</span>
                  <span className="text-2xl font-space font-extrabold text-slate-800">{summary.total}</span>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
                  <span className="text-[10px] font-mono text-emerald-600 uppercase tracking-widest block mb-1 flex items-center justify-center gap-1">
                    <UserCheck className="w-3.5 h-3.5" /> IMPORTED
                  </span>
                  <span className="text-2xl font-space font-extrabold text-emerald-800">{summary.imported}</span>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center">
                  <span className="text-[10px] font-mono text-amber-700 uppercase tracking-widest block mb-1 flex items-center justify-center gap-1">
                    <Mail className="w-3.5 h-3.5" /> SKIPPED / DUP
                  </span>
                  <span className="text-2xl font-space font-extrabold text-amber-800">{summary.skipped}</span>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
                  <span className="text-[10px] font-mono text-red-700 uppercase tracking-widest block mb-1 flex items-center justify-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> FAILURES
                  </span>
                  <span className="text-2xl font-space font-extrabold text-red-800">{summary.failed}</span>
                </div>
              </div>
            )}

            {/* Terminal Logs monitor */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-slate-500 font-mono text-xs">
                <span className="flex items-center gap-1.5"><Terminal className="w-4 h-4 text-cyan-600" /> EXECUTION CONSOLE LOG</span>
                <span>Active logs: {logs.length}</span>
              </div>
              <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 font-mono text-xs h-72 overflow-y-auto border border-slate-800 leading-relaxed shadow-inner">
                {logs.length === 0 ? (
                  <p className="text-slate-500 italic">No task execution logs. Click &quot;{sourceMode === 'excel' ? 'Start Excel Import' : 'Start Synchronisation'}&quot; above to view live operations feed.</p>
                ) : (
                  logs.map((log, idx) => {
                    let colorClass = 'text-slate-200';
                    if (log.startsWith('[INFO]')) colorClass = 'text-slate-400';
                    else if (log.startsWith('[SUCCESS]')) colorClass = 'text-emerald-400 font-bold';
                    else if (log.startsWith('[IMPORT]')) colorClass = 'text-cyan-400';
                    else if (log.startsWith('[DUPLICATE]')) colorClass = 'text-amber-400';
                    else if (log.startsWith('[WARNING]')) colorClass = 'text-amber-500 italic';
                    else if (log.startsWith('[ERROR]') || log.startsWith('[FATAL]')) colorClass = 'text-red-400 font-bold';
                    else if (log.startsWith('[EMAIL]')) colorClass = 'text-purple-400';
                    else if (log.startsWith('[EMAIL-ERR]')) colorClass = 'text-orange-400';
                    
                    return (
                      <div key={idx} className={colorClass}>
                        {log}
                      </div>
                    );
                  })
                )}
                <div ref={consoleEndRef} />
              </div>
            </div>

            <div className="flex pt-6 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab('mapping')}
                className="bg-slate-100 hover:bg-slate-200 text-slate-650 font-mono text-xs font-bold py-3.5 px-6 rounded-xl flex items-center gap-2 hover:scale-[1.01] transition-all cursor-pointer"
              >
                RETURN TO COLUMN MAPPING
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
