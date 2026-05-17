import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import { useCaseList, useCreateCase } from '../../hooks/useCase';
import axiosClient from '../../api/axiosClient';

const CaseList = () => {
  const { data: cases, isLoading } = useCaseList();
  const createCase = useCreateCase();
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState(null);

  // Form state for case registration
  const [firId, setFirId] = useState('');
  const [caseType, setCaseType] = useState('Criminal');
  const [courtId, setCourtId] = useState('');
  const [judgeId, setJudgeId] = useState('');

  // Lookups
  const [courts, setCourts] = useState([]);
  const [judges, setJudges] = useState([]);

  const loadLookups = async () => {
    try {
      const [courtsRes] = await Promise.all([
        axiosClient.get('/settings/system-config'),
      ]);
      // For courts we need IDs — fetch from officers/stations approach
      const { data: courtList } = await axiosClient.get('/officers/stations');
      // Courts need a separate approach — use raw query
      setCourts(courtsRes.data?.courts || []);
    } catch { /* ignore */ }
  };

  const handleOpenForm = () => {
    setShowForm(true);
    setFormError('');
    setSuccess(null);
    loadLookups();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!firId || !caseType) {
      setFormError('FIR ID and Case Type are required.');
      return;
    }

    try {
      const result = await createCase.mutateAsync({
        firId: parseInt(firId),
        caseType,
        courtId: courtId ? parseInt(courtId) : null,
        judgeId: judgeId ? parseInt(judgeId) : null,
      });
      setSuccess(result);
      setFirId('');
      setCaseType('Criminal');
      setCourtId('');
      setJudgeId('');
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to register case.');
    }
  };

  const columns = [
    { header: 'CNR Number', accessorKey: 'cnr', cell: ({ row }) => (
      <Link to={`/court/cases/${row.original.id}`} className="font-mono-data text-[#7C3AED] font-bold hover:underline">
        {row.original.cnr}
      </Link>
    )},
    { header: 'Case Type', accessorKey: 'type', cell: ({ row }) => (
      <span className="bg-slate-800 text-[10px] font-bold px-sm py-1 rounded-lg uppercase tracking-tighter border border-slate-700">
        {row.original.type}
      </span>
    )},
    { header: 'Petitioner vs Respondent', accessorKey: 'parties', cell: ({ row }) => (
      <span className="text-[12px] text-on-surface">{row.original.parties}</span>
    )},
    { header: 'Judge', accessorKey: 'judge', cell: ({ row }) => (
      <div className="flex items-center gap-sm">
        <div className="w-6 h-6 rounded bg-[#7C3AED]/20 flex items-center justify-center text-[10px] font-bold text-[#7C3AED] shrink-0">
          {row.original.judge?.charAt(0) || '—'}
        </div>
        <span className="text-body-sm">{row.original.judge}</span>
      </div>
    )},
    { 
      header: 'Status', 
      accessorKey: 'status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />
    },
    { header: 'Hearings', accessorKey: 'hearingCount', cell: ({ row }) => {
      const h = row.original;
      if (h.hearingCount === 0) return <span className="text-[11px] text-slate-500">—</span>;
      return (
        <div className="text-center">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-lg text-[10px] font-bold">
            <span className="material-symbols-outlined text-[12px]">event</span>
            {h.hearingCount}
          </span>
          {h.nextHearing && (
            <p className="text-[9px] text-emerald-400 mt-0.5 font-mono">Next: {new Date(h.nextHearing).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</p>
          )}
          {!h.nextHearing && h.latestHearing && (
            <p className="text-[9px] text-slate-500 mt-0.5 font-mono">Last: {new Date(h.latestHearing).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</p>
          )}
        </div>
      );
    }},
    { header: 'Filed', accessorKey: 'createdAt', cell: ({ row }) => {
      const d = row.original.createdAt ? new Date(row.original.createdAt) : null;
      if (!d) return <span className="text-[11px] text-slate-500">—</span>;
      return (
        <div>
          <p className="text-[11px] text-slate-400 font-mono-data">{d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
          <p className="text-[9px] text-slate-600 font-mono">{d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}</p>
        </div>
      );
    }},
  ];

  return (
    <div className="p-margin-page space-y-xl animate-fade-in">
      <header className="flex justify-between items-center">
        <div>
          <p className="text-label-caps text-[#7C3AED] font-bold mb-xs">Judicial Registry</p>
          <h1 className="text-display-lg text-on-surface font-black">Case Records</h1>
          <p className="text-body-md text-on-surface-variant">All court cases registered from chargesheeted FIRs.</p>
        </div>
        <button onClick={handleOpenForm}
          className="bg-[#7C3AED] text-white px-lg py-sm rounded-xl font-bold flex items-center gap-sm hover:opacity-90 transition-all shadow-lg active:scale-95">
          <span className="material-symbols-outlined">add</span>Register New Case
        </button>
      </header>

      {/* Registration Form Modal */}
      {showForm && (
        <div className="bg-surface-container border border-[#7C3AED]/30 rounded-2xl p-lg space-y-md shadow-2xl animate-fade-in">
          <div className="flex justify-between items-center">
            <h3 className="text-title-sm text-on-surface font-black flex items-center gap-2">
              <span className="material-symbols-outlined text-[#7C3AED]">add_circle</span> Register Court Case
            </h3>
            <button onClick={() => { setShowForm(false); setFormError(''); setSuccess(null); }}
              className="text-slate-400 hover:text-white transition-colors">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          {formError && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-md rounded-lg text-[12px] flex items-center gap-sm">
              <span className="material-symbols-outlined text-[18px]">error</span> {formError}
            </div>
          )}

          {success && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-md rounded-lg text-[12px] flex items-center gap-sm">
              <span className="material-symbols-outlined text-[18px]">check_circle</span> {success.message} — CNR: <span className="font-mono-data font-bold">{success.cnr}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-lg">
            <div className="space-y-xs">
              <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">FIR ID *</label>
              <input
                type="number"
                value={firId}
                onChange={(e) => setFirId(e.target.value)}
                placeholder="e.g. 106"
                required
                className="w-full bg-surface-container-high border border-outline-variant rounded p-md text-on-surface focus:border-[#7C3AED] outline-none transition-all"
              />
              <p className="text-[10px] text-slate-500">Only FIRs with filed chargesheets are eligible.</p>
            </div>

            <div className="space-y-xs">
              <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">Case Type *</label>
              <select
                value={caseType}
                onChange={(e) => setCaseType(e.target.value)}
                className="w-full bg-surface-container-high border border-outline-variant rounded p-md text-on-surface focus:border-[#7C3AED] outline-none transition-all"
              >
                <option value="Criminal">Criminal</option>
                <option value="Civil">Civil</option>
                <option value="Cyber Crime">Cyber Crime</option>
                <option value="POCSO">POCSO</option>
                <option value="SC/ST Act">SC/ST Act</option>
                <option value="Domestic Violence">Domestic Violence</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="space-y-xs">
              <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">Court ID</label>
              <input
                type="number"
                value={courtId}
                onChange={(e) => setCourtId(e.target.value)}
                placeholder="Leave blank for auto-assign"
                className="w-full bg-surface-container-high border border-outline-variant rounded p-md text-on-surface focus:border-[#7C3AED] outline-none transition-all"
              />
            </div>

            <div className="space-y-xs">
              <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">Judge ID</label>
              <input
                type="number"
                value={judgeId}
                onChange={(e) => setJudgeId(e.target.value)}
                placeholder="Leave blank for auto-assign"
                className="w-full bg-surface-container-high border border-outline-variant rounded p-md text-on-surface focus:border-[#7C3AED] outline-none transition-all"
              />
            </div>

            <div className="col-span-2 flex justify-end gap-md pt-md border-t border-outline-variant">
              <button type="button" onClick={() => setShowForm(false)}
                className="text-slate-400 px-lg py-sm rounded font-label-caps uppercase tracking-widest text-[12px] hover:bg-slate-800/40 transition-all">
                Cancel
              </button>
              <button type="submit" disabled={createCase.isLoading}
                className="bg-[#7C3AED] text-white px-xl py-sm rounded font-bold shadow-lg hover:opacity-90 active:scale-95 disabled:opacity-50 transition-all">
                {createCase.isLoading ? 'Registering...' : 'Register Case'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-gutter">
        {[
          { label: 'Total Cases', value: cases?.length || 0, icon: 'folder', color: 'purple' },
          { label: 'Ongoing', value: cases?.filter(c => c.status === 'Ongoing').length || 0, icon: 'pending', color: 'blue' },
          { label: 'Pending', value: cases?.filter(c => c.status === 'Pending').length || 0, icon: 'schedule', color: 'amber' },
          { label: 'Closed', value: cases?.filter(c => c.status === 'Closed').length || 0, icon: 'verified', color: 'emerald' },
        ].map((s, i) => (
          <div key={i} className="bg-surface-container border border-outline-variant p-md rounded-xl flex items-center gap-md">
            <div className={`p-sm rounded-lg bg-${s.color}-500/10 text-${s.color}-500`}>
              <span className="material-symbols-outlined text-[20px]">{s.icon}</span>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{s.label}</p>
              <h4 className="text-title-sm text-on-surface font-black">{isLoading ? '—' : s.value}</h4>
            </div>
          </div>
        ))}
      </div>

      {/* Data Table */}
      <div className="bg-surface-container-low border border-slate-800 rounded-2xl overflow-hidden">
        <DataTable columns={columns} data={cases || []} loading={isLoading} />
      </div>
    </div>
  );
};

export default CaseList;
