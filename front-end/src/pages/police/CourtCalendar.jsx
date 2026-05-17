import React, { useState, useEffect } from 'react';
import { hearingApi } from '../../api/hearingApi';

const STAT_CARDS = [
  { key: 'total',   label: 'Total Hearings', icon: 'calendar_month', color: 'blue',   filter: null },
  { key: 'ongoing', label: 'Ongoing Cases',  icon: 'autorenew',      color: 'amber',  filter: 'Ongoing' },
  { key: 'pending', label: 'Pending Cases',  icon: 'pending_actions', color: 'purple', filter: 'Pending' },
];

const StatusBadge = ({ status }) => {
  const map = {
    Ongoing: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    Pending: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    Closed:  'bg-slate-500/10 text-slate-400 border-slate-500/20',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest border ${map[status] || map.Pending}`}>
      <span className="material-symbols-outlined text-[12px]">circle</span>
      {status}
    </span>
  );
};

const CourtCalendar = () => {
  const [rows, setRows]           = useState([]);
  const [loading, setLoading]     = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [courtFilter, setCourtFilter]   = useState('All');
  const [activeCard, setActiveCard]     = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const data = await hearingApi.getAll();
        if (!cancelled) setRows(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) setRows([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  /* ── derived stats ── */
  const uniqueStatuses = [...new Set(rows.map(r => r.case_status).filter(Boolean))];
  const ongoingCount = rows.filter(r => r.case_status === 'Ongoing').length;
  const pendingCount = rows.filter(r => r.case_status === 'Pending').length;
  const statValues = { total: rows.length, ongoing: ongoingCount, pending: pendingCount };

  const uniqueCourts = ['All', ...new Set(rows.map(r => r.court_name).filter(Boolean))];

  /* ── filtering ── */
  const effectiveStatus = activeCard
    ? (activeCard === 'total' ? 'All' : STAT_CARDS.find(s => s.key === activeCard)?.filter || 'All')
    : statusFilter;

  const filtered = rows.filter(r => {
    const matchStatus = effectiveStatus === 'All' || r.case_status === effectiveStatus;
    const matchCourt  = courtFilter === 'All' || r.court_name === courtFilter;
    return matchStatus && matchCourt;
  });

  const handleCardClick = (key) => {
    if (activeCard === key) {
      setActiveCard(null);
      setStatusFilter('All');
    } else {
      setActiveCard(key);
      setStatusFilter('All');
    }
  };

  return (
    <div className="p-margin-page space-y-xl animate-fade-in min-h-screen">

      {/* ── Header ── */}
      <header>
        <p className="text-[10px] uppercase tracking-widest font-bold text-blue-500 mb-1">Police &gt; Court Calendar</p>
        <h1 className="text-display-lg text-on-surface font-black">Court Calendar</h1>
        <p className="text-body-md text-on-surface-variant">
          Read-only view of all upcoming hearings linked to court cases and presiding judges.
        </p>
      </header>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-3 gap-gutter">
        {STAT_CARDS.map(card => {
          const isActive = activeCard === card.key;
          return (
            <button
              key={card.key}
              onClick={() => handleCardClick(card.key)}
              className={`text-left bg-${card.color}-600/5 border rounded-2xl p-lg relative overflow-hidden transition-all duration-300 group ${isActive ? `border-${card.color}-500/60 ring-1 ring-${card.color}-500/30` : `border-${card.color}-900/30 hover:border-${card.color}-500/40`}`}
            >
              <div className={`absolute top-0 right-0 w-20 h-20 blur-2xl opacity-20 -mr-4 -mt-4 bg-${card.color}-500 transition-opacity ${isActive ? 'opacity-40' : ''}`} />
              <div className="flex items-center justify-between mb-sm">
                <div className={`w-10 h-10 rounded-xl bg-${card.color}-500/10 text-${card.color}-400 flex items-center justify-center`}>
                  <span className="material-symbols-outlined text-[22px]">{card.icon}</span>
                </div>
                {isActive && (
                  <span className={`text-[9px] uppercase tracking-widest font-bold text-${card.color}-400 bg-${card.color}-500/10 px-2 py-0.5 rounded-full border border-${card.color}-500/20`}>
                    Filtered
                  </span>
                )}
              </div>
              <p className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-1">{card.label}</p>
              <h3 className="text-headline-md text-on-surface font-black">{statValues[card.key]}</h3>
            </button>
          );
        })}
      </div>

      {/* ── Filter Bar ── */}
      <div className="bg-surface-container-low border border-slate-800 rounded-2xl p-md flex items-center gap-md">
        <select
          value={activeCard ? (activeCard === 'total' ? 'All' : STAT_CARDS.find(s => s.key === activeCard)?.filter) : statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setActiveCard(null); }}
          className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-[13px] text-on-surface outline-none focus:border-blue-600"
        >
          <option>All</option>
          {uniqueStatuses.map(s => <option key={s}>{s}</option>)}
        </select>

        <select
          value={courtFilter}
          onChange={e => setCourtFilter(e.target.value)}
          className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-[13px] text-on-surface outline-none focus:border-blue-600"
        >
          {uniqueCourts.map(c => <option key={c}>{c}</option>)}
        </select>

        <div className="flex-1" />

        {activeCard && (
          <button
            onClick={() => { setActiveCard(null); setStatusFilter('All'); }}
            className="text-[11px] text-blue-400 hover:text-blue-300 font-bold flex items-center gap-1 transition-colors"
          >
            <span className="material-symbols-outlined text-[14px]">close</span>
            Clear filter
          </button>
        )}

        <span className="text-[11px] text-slate-500 font-mono">
          {filtered.length} record{filtered.length !== 1 && 's'}
        </span>
      </div>

      {/* ── Hearings Table ── */}
      <div className="bg-surface-container-low border border-slate-800 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <svg className="animate-spin h-7 w-7 text-blue-500" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <p className="text-[12px] text-slate-500">Loading hearings...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-2 text-slate-500">
            <span className="material-symbols-outlined text-4xl text-slate-700">event_busy</span>
            <p className="text-[13px]">No hearings match your current filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 border-b border-slate-800">
                  {['Hearing ID', 'Hearing Date', 'Hearing Type', 'Case ID', 'Case Type', 'Court Name', 'Judge Name', 'Remarks', 'Case Status'].map(h => (
                    <th key={h} className="px-5 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(row => (
                  <tr key={row.hearing_id} className="border-b border-slate-800/50 hover:bg-white/[0.02] transition-colors">

                    <td className="px-5 py-4">
                      <span className="font-mono text-[12px] text-blue-400 font-bold">{row.hearing_id}</span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[14px] text-slate-500">event</span>
                        <span className="font-mono text-[12px] text-white font-medium">{row.hearing_date}</span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-block px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        {row.hearing_type}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="font-mono text-[12px] text-slate-200">{row.case_id}</span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-[12px] text-slate-300">{row.case_type}</span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[14px] text-slate-500">account_balance</span>
                        <span className="text-[12px] text-slate-200">{row.court_name}</span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center shrink-0">
                          <span className="text-[10px] font-black text-purple-400">{row.judge_name?.charAt(0)}</span>
                        </div>
                        <span className="text-[12px] text-white font-medium">{row.judge_name}</span>
                      </div>
                    </td>

                    <td className="px-5 py-4 max-w-[220px]">
                      <p className="text-[12px] text-slate-400 leading-relaxed line-clamp-2 italic">{row.remarks || '-'}</p>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={row.case_status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <div className="px-5 py-3 border-t border-slate-800 flex items-center justify-between">
            <p className="text-[11px] text-slate-500">Showing {filtered.length} of {rows.length} hearings</p>
          </div>
        )}
      </div>

      {/* ── Info Banner ── */}
      <div className="bg-blue-500/5 border border-blue-500/20 rounded-2xl p-lg flex items-start gap-md">
        <span className="material-symbols-outlined text-blue-400 text-[22px] shrink-0 mt-0.5">info</span>
        <div>
          <p className="text-[11px] font-bold text-blue-300 uppercase tracking-widest mb-1">View-Only Calendar</p>
          <p className="text-[12px] text-slate-400 leading-relaxed">
            Hearings are scheduled by judicial officers from the <strong className="text-slate-300">Court Portal</strong>. This tab provides police officers a consolidated, read-only view of all hearing dates.
          </p>
        </div>
      </div>
    </div>
  );
};

export default CourtCalendar;
