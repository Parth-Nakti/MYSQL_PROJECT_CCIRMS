import React, { useState, useEffect } from 'react';
import DataTable from '../../components/DataTable';
import { hearingApi } from '../../api/hearingApi';
import axiosClient from '../../api/axiosClient';

const HearingScheduler = () => {
  const [showForm, setShowForm] = useState(false);
  const [hearings, setHearings] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState('');

  /* ── Case detail panel ── */
  const [selectedCase, setSelectedCase] = useState(null);
  const [caseHearings, setCaseHearings] = useState([]);
  const [caseLoading, setCaseLoading] = useState(false);

  /* ── Hearing detail panel ── */
  const [selectedHearing, setSelectedHearing] = useState(null);

  /* ── form fields ── */
  const [formCaseId, setFormCaseId] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formType, setFormType] = useState('Regular Hearing');
  const [formRemarks, setFormRemarks] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await hearingApi.getAll();
      const arr = Array.isArray(data) ? data : [];
      setHearings(arr.map((h) => ({
        id: String(h.hearing_id),
        date: h.hearing_date,
        hearingType: h.hearing_type,
        remarks: h.remarks,
        caseNumber: h.case_id,
        rawCaseId: h.raw_case_id || String(h.case_id).replace(/\D/g, ''),
        caseType: h.case_type || 'Case',
        parties: h.parties || 'State vs. Unknown',
        accused: h.accused || 'Unknown',
        complainant: h.complainant || 'State',
        room: h.court_name || '—',
        judge: h.judge_name || '—',
        caseStatus: h.case_status,
        status: h.case_status === 'Closed' ? 'Disposed' : h.case_status === 'Ongoing' ? 'Scheduled' : h.case_status === 'Pending' ? 'Pending' : 'Scheduled',
      })));
    } catch { setHearings([]); }
    finally { setLoading(false); }
  };

  const loadCases = async () => {
    try {
      const { data } = await axiosClient.get('/case');
      setCases(Array.isArray(data) ? data : []);
    } catch { setCases([]); }
  };

  useEffect(() => { loadData(); }, []);

  /* ── Click on case number → show hearing history ── */
  const handleCaseClick = async (caseId) => {
    const numericId = String(caseId).replace(/\D/g, '');
    setSelectedHearing(null);
    
    if (selectedCase === numericId) {
      setSelectedCase(null);
      setCaseHearings([]);
      return;
    }

    setSelectedCase(numericId);
    setCaseLoading(true);
    try {
      const data = await hearingApi.getByCase(numericId);
      setCaseHearings(Array.isArray(data) ? data : []);
    } catch { setCaseHearings([]); }
    finally { setCaseLoading(false); }
  };

  /* ── Click on hearing row → show detail ── */
  const handleHearingClick = (hearing) => {
    setSelectedCase(null);
    if (selectedHearing?.id === hearing.id) {
      setSelectedHearing(null);
    } else {
      setSelectedHearing(hearing);
    }
  };

  const handleOpenForm = () => {
    setShowForm(true);
    setError('');
    setSuccess(null);
    setSelectedCase(null);
    setSelectedHearing(null);
    loadCases();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(null);

    if (!formCaseId || !formDate || !formType) {
      setError('Case, Date, and Hearing Type are required.');
      return;
    }

    setSubmitting(true);
    try {
      const numericCaseId = formCaseId.replace(/\D/g, '');
      const result = await hearingApi.schedule({
        case_id: parseInt(numericCaseId),
        hearing_date: formDate,
        hearing_type: formType,
        remarks: formRemarks || null,
      });
      setSuccess(result);
      setFormCaseId('');
      setFormDate('');
      setFormType('Regular Hearing');
      setFormRemarks('');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to schedule hearing.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { header: 'Date', accessorKey: 'date', cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-[14px] text-slate-500">event</span>
        <p className="font-mono text-[12px] text-white font-bold">{row.original.date}</p>
      </div>
    )},
    { header: 'Case', accessorKey: 'caseNumber', cell: ({ row }) => (
      <button
        onClick={(e) => { e.stopPropagation(); handleCaseClick(row.original.caseNumber); }}
        className={`font-bold text-[#7C3AED] hover:underline cursor-pointer transition-all ${
          selectedCase === row.original.rawCaseId ? 'underline text-white' : ''
        }`}
      >
        {row.original.caseNumber}
      </button>
    )},
    { header: 'Parties (Accused)', accessorKey: 'parties', cell: ({ row }) => (
      <div className="max-w-[220px]">
        <p className="text-[12px] text-white font-medium truncate">{row.original.complainant} <span className="text-slate-500">vs.</span> <span className="text-red-400 font-bold">{row.original.accused}</span></p>
      </div>
    )},
    { header: 'Hearing Type', accessorKey: 'hearingType', cell: ({ row }) => (
      <span className="inline-block px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest bg-blue-500/10 text-blue-400 border border-blue-500/20">
        {row.original.hearingType || row.original.caseType}
      </span>
    )},
    { header: 'Court', accessorKey: 'room', cell: ({ row }) => <span className="px-2 py-1 bg-slate-800 rounded border border-slate-700 text-[11px] font-bold">{row.original.room}</span> },
    { header: 'Judge', accessorKey: 'judge', cell: ({ row }) => (
      <span className="text-[12px] text-slate-200">{row.original.judge}</span>
    )},
    { header: '', accessorKey: 'status', cell: ({ row }) => (
      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest border ${
        row.original.status === 'Disposed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
        : row.original.status === 'Pending' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
        : 'bg-[#7C3AED]/10 text-[#7C3AED] border-[#7C3AED]/20'
      }`}>
        {row.original.status}
      </span>
    )},
  ];

  return (
    <div className="p-margin-page space-y-xl animate-fade-in bg-surface min-h-screen pb-32">
      <header className="flex justify-between items-start">
        <div>
          <p className="font-label-caps text-label-caps text-[#7C3AED] font-bold mb-xs tracking-[0.3em]">CALENDAR MANAGEMENT</p>
          <h1 className="text-display-lg text-on-surface font-black">Hearing Scheduler</h1>
          <p className="text-body-md text-on-surface-variant mt-1">Manage court sessions, issue summons, and assign rooms.</p>
        </div>
        <button onClick={() => showForm ? setShowForm(false) : handleOpenForm()} className="bg-[#7C3AED] text-white px-lg py-sm rounded-xl font-bold flex items-center gap-sm hover:bg-[#6D28D9] transition-all shadow-lg active:scale-95 border-none">
          <span className="material-symbols-outlined text-[20px]">{showForm ? 'close' : 'add'}</span>
          {showForm ? 'CANCEL' : 'SCHEDULE NEW HEARING'}
        </button>
      </header>

      {/* ── Schedule Form ── */}
      {showForm && (
        <div className="bg-surface-container border border-outline-variant rounded-2xl p-xl shadow-2xl animate-fade-in">
          <h3 className="text-title-md font-bold text-white mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined text-[#7C3AED]">event_available</span>
            Schedule New Hearing
          </h3>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-md rounded-lg text-[12px] flex items-center gap-sm mb-4 animate-fade-in">
              <span className="material-symbols-outlined text-[18px]">error</span> {error}
            </div>
          )}

          {success && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-md rounded-lg text-[12px] flex items-center gap-sm mb-4 animate-fade-in">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              {success.message || 'Hearing scheduled successfully!'} — ID: <span className="font-mono-data font-bold">H-{success.hearingId}</span>
            </div>
          )}

          {!success && (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-md">
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Case Select <span className="text-red-400">*</span></label>
                <select value={formCaseId} onChange={(e) => setFormCaseId(e.target.value)} required
                  className="w-full bg-surface-container-highest border border-outline-variant rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-[#7C3AED] appearance-none">
                  <option value="">Select Case...</option>
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>{c.cnr} — {c.type} ({c.status})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Hearing Date <span className="text-red-400">*</span></label>
                <input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} required
                  className="w-full bg-surface-container-highest border border-outline-variant rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-[#7C3AED]" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Hearing Type <span className="text-red-400">*</span></label>
                <select value={formType} onChange={(e) => setFormType(e.target.value)} required
                  className="w-full bg-surface-container-highest border border-outline-variant rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-[#7C3AED] appearance-none">
                  <option value="Regular Hearing">Regular Hearing</option>
                  <option value="Bail Hearing">Bail Hearing</option>
                  <option value="Evidence Examination">Evidence Examination</option>
                  <option value="Cross Examination">Cross Examination</option>
                  <option value="Final Arguments">Final Arguments</option>
                  <option value="Sentencing">Sentencing</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Remarks</label>
                <input type="text" value={formRemarks} onChange={(e) => setFormRemarks(e.target.value)} placeholder="Optional notes..."
                  className="w-full bg-surface-container-highest border border-outline-variant rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-[#7C3AED]" />
              </div>
              <div className="col-span-full pt-4 flex justify-end gap-md">
                <button type="button" onClick={() => setShowForm(false)}
                  className="text-slate-400 px-lg py-sm rounded-xl font-label-caps uppercase tracking-widest text-[12px] hover:bg-slate-800/40 transition-all">Cancel</button>
                <button type="submit" disabled={submitting}
                  className="bg-[#7C3AED] text-white px-8 py-3 rounded-xl font-bold hover:bg-[#6D28D9] transition-all shadow-lg shadow-purple-500/20 active:scale-95 disabled:opacity-50 flex items-center gap-sm">
                  <span className="material-symbols-outlined text-[18px]">event_available</span>
                  {submitting ? 'Scheduling...' : 'Confirm Schedule'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ── Hearing Detail Panel ── */}
      {selectedHearing && (
        <div className="bg-blue-500/5 border border-blue-500/20 rounded-2xl p-xl shadow-2xl animate-fade-in">
          <div className="flex justify-between items-center mb-lg">
            <h3 className="text-title-sm text-on-surface font-black flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-400">event_note</span>
              Hearing Details — H-{selectedHearing.id}
            </h3>
            <button onClick={() => setSelectedHearing(null)} className="text-slate-400 hover:text-white transition-colors">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-md">
            <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-md">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Date</p>
              <p className="text-[14px] text-white font-bold mt-1 font-mono">{selectedHearing.date}</p>
            </div>
            <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-md">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Case Number</p>
              <p className="text-[14px] text-[#7C3AED] font-bold mt-1 font-mono">{selectedHearing.caseNumber}</p>
            </div>
            <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-md">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Hearing Type</p>
              <p className="text-[14px] text-blue-400 font-bold mt-1">{selectedHearing.hearingType}</p>
            </div>
            <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-md">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Court</p>
              <p className="text-[14px] text-white font-bold mt-1">{selectedHearing.room}</p>
            </div>
            <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-md">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Complainant</p>
              <p className="text-[14px] text-white font-medium mt-1">{selectedHearing.complainant}</p>
            </div>
            <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-md">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Accused</p>
              <p className="text-[14px] text-red-400 font-bold mt-1">{selectedHearing.accused}</p>
            </div>
            <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-md">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Presiding Judge</p>
              <p className="text-[14px] text-white font-medium mt-1">{selectedHearing.judge}</p>
            </div>
            <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-md">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Case Status</p>
              <span className={`inline-block mt-1 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest border ${
                selectedHearing.caseStatus === 'Pending' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                : selectedHearing.caseStatus === 'Closed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                : 'bg-[#7C3AED]/10 text-[#7C3AED] border-[#7C3AED]/20'
              }`}>{selectedHearing.caseStatus || 'Active'}</span>
            </div>
          </div>
          {selectedHearing.remarks && (
            <div className="mt-md bg-slate-800/20 border border-slate-700/30 rounded-xl p-md">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Remarks</p>
              <p className="text-[13px] text-slate-300 italic">{selectedHearing.remarks}</p>
            </div>
          )}
        </div>
      )}

      {/* ── Case Hearing History Panel ── */}
      {selectedCase && (
        <div className="bg-[#7C3AED]/5 border border-[#7C3AED]/20 rounded-2xl p-xl shadow-2xl animate-fade-in">
          <div className="flex justify-between items-center mb-lg">
            <h3 className="text-title-sm text-on-surface font-black flex items-center gap-2">
              <span className="material-symbols-outlined text-[#7C3AED]">gavel</span>
              Hearing History — Case CC-{selectedCase}
            </h3>
            <button onClick={() => { setSelectedCase(null); setCaseHearings([]); }}
              className="text-slate-400 hover:text-white transition-colors">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          {caseLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-white/10 border-t-[#7C3AED] rounded-full animate-spin" />
            </div>
          ) : caseHearings.length === 0 ? (
            <p className="text-[13px] text-slate-500 text-center py-6">No hearings recorded for this case.</p>
          ) : (
            <div className="space-y-sm">
              <div className="grid grid-cols-3 gap-md mb-md">
                <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-md text-center">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Total Hearings</p>
                  <p className="text-[24px] font-black text-white mt-1">{caseHearings.length}</p>
                </div>
                <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-md text-center">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">First Hearing</p>
                  <p className="text-[14px] font-bold text-slate-300 mt-1 font-mono">
                    {caseHearings.length > 0 ? new Date(caseHearings[caseHearings.length - 1].hearing_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </p>
                </div>
                <div className="bg-slate-800/30 border border-slate-700/30 rounded-xl p-md text-center">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Latest Hearing</p>
                  <p className="text-[14px] font-bold text-[#7C3AED] mt-1 font-mono">
                    {caseHearings.length > 0 ? new Date(caseHearings[0].hearing_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {caseHearings.map((h, idx) => {
                  const isLatest = idx === 0;
                  const isPast = new Date(h.hearing_date) < new Date();
                  return (
                    <div key={h.hearing_id}
                      className={`flex items-center gap-4 p-md rounded-xl border transition-all ${
                        isLatest ? 'bg-[#7C3AED]/10 border-[#7C3AED]/30' : 'bg-slate-800/20 border-slate-700/30'
                      }`}>
                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <div className={`w-3 h-3 rounded-full ${isLatest ? 'bg-[#7C3AED] shadow-[0_0_8px_rgba(124,58,237,0.5)]' : isPast ? 'bg-slate-500' : 'bg-emerald-500 animate-pulse'}`} />
                        {idx < caseHearings.length - 1 && <div className="w-0.5 h-6 bg-slate-700" />}
                      </div>
                      <div className="w-24 shrink-0">
                        <p className="font-mono text-[12px] text-white font-bold">
                          {new Date(h.hearing_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </p>
                        <p className="text-[10px] text-slate-500">{isPast ? 'Completed' : 'Upcoming'}</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest border ${
                        isLatest ? 'bg-[#7C3AED]/20 text-[#7C3AED] border-[#7C3AED]/30' : 'bg-slate-700/50 text-slate-300 border-slate-600'
                      }`}>{h.hearing_type}</span>
                      <p className="flex-1 text-[12px] text-slate-400 italic">{h.remarks || '—'}</p>
                      {isLatest && (
                        <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-[#7C3AED]/20 text-[#7C3AED] border border-[#7C3AED]/30">Latest</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Hearings Table ── */}
      <div className="bg-surface-container border border-outline-variant rounded-2xl p-lg shadow-2xl">
        <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest mb-lg flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">list</span>
          All Hearings
        </h3>
        <DataTable columns={columns} data={hearings} loading={loading} />
      </div>
    </div>
  );
};

export default HearingScheduler;
