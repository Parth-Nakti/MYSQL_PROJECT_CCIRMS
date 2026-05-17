import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../../components/StatusBadge';
import DataTable from '../../components/DataTable';
import axiosClient from '../../api/axiosClient';

const CourtDashboard = () => {
  const [dashData, setDashData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeCard, setActiveCard] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await axiosClient.get('/dashboard/court');
        setDashData(data);
      } catch { /* empty */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const m = dashData?.metrics || {};
  const METRICS = [
    { key: 'caseload',   label: 'Active Case Load',     value: m.activeCases || '0',        icon: 'gavel',         color: 'purple' },
    { key: 'judgements', label: 'Pending Judgements',    value: m.pendingJudgements || '0',  icon: 'priority_high', color: 'red' },
    { key: 'clearance',  label: 'Daily Clearance Rate', value: m.clearanceRate || '0%',     icon: 'task_alt',      color: 'emerald' },
  ];

  const columns = [
    { header: 'Time', accessorKey: 'time', cell: ({ row }) => <span className="font-mono-data text-blue-500 font-bold">{row.original.time}</span> },
    { header: 'Case Number + Parties', accessorKey: 'parties', cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="text-on-surface font-medium">{row.original.caseNumber}</span>
        <span className="text-[10px] text-slate-500 italic uppercase">{row.original.parties}</span>
      </div>
    )},
    { header: 'Type', accessorKey: 'type', cell: ({ row }) => (
      <span className="bg-slate-800 text-[10px] font-bold px-sm py-1 rounded-lg uppercase tracking-tighter border border-slate-700">{row.original.type}</span>
    )},
    { 
      header: 'Status', 
      accessorKey: 'status',
      cell: ({ row }) => (
        <div className="flex items-center gap-sm">
          <div className={`w-2 h-2 rounded-full ${row.original.status === 'In Progress' ? 'bg-[#7C3AED] animate-pulse' : 'bg-slate-500'}`}></div>
          <span className="text-[10px] font-bold uppercase text-slate-400">{row.original.status}</span>
        </div>
      )
    },
  ];

  const clearanceNum = parseInt(m.clearanceRate) || 0;

  return (
    <div className="p-margin-page space-y-xl animate-fade-in">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-display-lg text-on-surface">Court Dashboard</h1>
          <p className="text-body-md text-on-surface-variant">Session Date: {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl px-lg py-sm flex items-center gap-md">
          <span className="material-symbols-outlined text-[#7C3AED]">calendar_month</span>
          <span className="text-body-sm font-bold text-on-surface">{m.courtName || 'District Court'}</span>
        </div>
      </header>

      {/* Stats Bento Grid */}
      <div className="grid grid-cols-12 gap-gutter">
        {METRICS.map((metric) => {
          const isActive = activeCard === metric.key;
          return (
            <button key={metric.key} onClick={() => setActiveCard(prev => prev === metric.key ? null : metric.key)}
              className={`col-span-4 text-left bg-slate-900 border p-lg rounded-2xl relative overflow-hidden group transition-all duration-300 ${isActive ? 'border-[#7C3AED]/50 ring-1 ring-[#7C3AED]/20' : 'border-slate-800 hover:border-slate-600'}`}>
              <div className={`absolute top-0 right-0 w-24 h-24 blur-3xl opacity-10 -mr-8 -mt-8 bg-${metric.color}-500`}></div>
              <div className="flex justify-between items-start relative z-10">
                <div className="p-md rounded-xl bg-slate-800 text-on-surface">
                  <span className="material-symbols-outlined text-3xl">{metric.icon}</span>
                </div>
                {isActive && (
                  <span className="text-[9px] uppercase tracking-widest font-bold text-[#7C3AED] bg-[#7C3AED]/10 px-2 py-0.5 rounded-full border border-[#7C3AED]/20">Active</span>
                )}
              </div>
              <div className="mt-lg relative z-10">
                <p className="text-label-caps text-slate-500 font-bold">{metric.label}</p>
                <div className="flex items-center gap-xl mt-1">
                  <h3 className="text-display-lg text-on-surface font-black">{metric.value}</h3>
                  {metric.key === 'clearance' && (
                    <div className="w-12 h-12 relative flex items-center justify-center">
                      <svg className="w-full h-full rotate-[-90deg]">
                        <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4" className="text-slate-800" />
                        <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="125.6" strokeDashoffset={125.6 - (125.6 * clearanceNum / 100)} className="text-blue-500" />
                      </svg>
                      <span className="absolute text-[10px] font-bold text-on-surface">{m.clearanceRate || '0%'}</span>
                    </div>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-12 gap-gutter">
        {/* Today's Schedule Table */}
        <div className="col-span-8 bg-slate-900/50 border border-slate-800 rounded-2xl p-lg flex flex-col">
          <div className="flex justify-between items-center mb-lg">
            <div className="flex items-center gap-md">
              <span className="material-symbols-outlined text-slate-500">calendar_today</span>
              <h3 className="text-title-sm text-on-surface">Hearing Schedule</h3>
            </div>
          </div>
          <DataTable columns={columns} data={dashData?.hearings || []} loading={loading} />
        </div>

        {/* Side Panel — dynamic based on activeCard */}
        <div className="col-span-4 space-y-gutter">

          {/* Default — Overview */}
          {!activeCard && (
            <div className="bg-[#7C3AED]/10 border border-[#7C3AED]/30 rounded-2xl p-lg flex flex-col gap-md">
              <div className="flex items-center gap-md">
                <div className="p-md bg-[#7C3AED]/20 text-[#7C3AED] rounded-xl">
                  <span className="material-symbols-outlined text-4xl">gavel</span>
                </div>
                <div>
                  <p className="text-label-caps text-slate-500 font-bold text-[10px]">Cases Overview</p>
                  <h4 className="text-title-sm text-on-surface font-black">{m.activeCases || 0} Active</h4>
                  <p className="text-[11px] text-slate-500 mt-1 uppercase font-bold">{m.pendingJudgements || 0} Pending Judgements</p>
                </div>
              </div>
              <p className="text-[12px] text-slate-400 leading-relaxed mt-2">
                Click a metric card above to view detailed case records and quick actions.
              </p>
            </div>
          )}

          {/* Active Case Load — real case list */}
          {activeCard === 'caseload' && (
            <div className="bg-[#7C3AED]/10 border border-[#7C3AED]/30 rounded-2xl p-lg animate-fade-in space-y-md">
              <h3 className="text-title-sm text-on-surface font-black flex items-center gap-2">
                <span className="material-symbols-outlined text-[#7C3AED]">gavel</span> Active Cases ({m.activeCases || 0})
              </h3>
              <div className="space-y-sm max-h-[320px] overflow-y-auto custom-scrollbar pr-1">
                {(dashData?.activeCasesList || []).length === 0 ? (
                  <p className="text-[12px] text-slate-500 text-center py-4">No active cases found.</p>
                ) : (dashData?.activeCasesList || []).map((c, i) => (
                  <div key={i} className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-lg space-y-1 hover:border-[#7C3AED]/30 transition-all">
                    <div className="flex justify-between items-start">
                      <span className="font-mono-data text-[11px] font-bold text-[#7C3AED]">{c.cnr}</span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                        c.status === 'Ongoing' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>{c.status}</span>
                    </div>
                    <p className="text-[11px] text-on-surface font-medium">{c.parties}</p>
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>{c.type}</span>
                      <span>Filed: {c.filingDate}</span>
                    </div>
                  </div>
                ))}
              </div>
              <Link to="/court/cases" className="block w-full py-2 bg-[#7C3AED]/20 text-[#7C3AED] font-bold text-[10px] uppercase tracking-widest rounded-lg border border-[#7C3AED]/30 hover:bg-[#7C3AED]/30 transition-all text-center mt-2">
                View All Cases →
              </Link>
            </div>
          )}

          {/* Pending Judgements — real list */}
          {activeCard === 'judgements' && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-lg animate-fade-in space-y-md">
              <h3 className="text-title-sm text-on-surface font-black flex items-center gap-2">
                <span className="material-symbols-outlined text-red-500">priority_high</span> Pending Verdicts ({m.pendingJudgements || 0})
              </h3>
              <div className="space-y-sm max-h-[280px] overflow-y-auto custom-scrollbar pr-1">
                {(dashData?.pendingJudgementsList || []).length === 0 ? (
                  <p className="text-[12px] text-slate-500 text-center py-4">No pending judgements.</p>
                ) : (dashData?.pendingJudgementsList || []).map((p, i) => (
                  <div key={i} className="p-3 bg-slate-800/40 border border-red-500/10 rounded-lg space-y-1 hover:border-red-500/30 transition-all">
                    <div className="flex justify-between items-start">
                      <span className="font-mono-data text-[11px] font-bold text-red-400">{p.cnr}</span>
                      <span className="bg-red-500/10 text-red-400 text-[9px] font-bold px-1.5 py-0.5 rounded border border-red-500/20">AWAITING</span>
                    </div>
                    <p className="text-[11px] text-on-surface font-medium">{p.parties}</p>
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>{p.type}</span>
                      <span>{p.judge}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-3 bg-red-500/5 border border-red-500/20 rounded-lg mt-2">
                <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest">⚠ Action Required</p>
                <p className="text-[10px] text-slate-400 mt-1">Record verdicts for these cases to close them and update their status.</p>
              </div>
              <Link to="/court/judgements" className="block w-full py-2 bg-red-500/20 text-red-400 font-bold text-[10px] uppercase tracking-widest rounded-lg border border-red-500/30 hover:bg-red-500/30 transition-all text-center">
                Record Judgements →
              </Link>
            </div>
          )}

          {/* Clearance Rate — breakdown */}
          {activeCard === 'clearance' && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-lg animate-fade-in space-y-md">
              <h3 className="text-title-sm text-on-surface font-black flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-500">task_alt</span> Clearance Rate
              </h3>

              <div className="grid grid-cols-2 gap-sm">
                <div className="p-3 bg-slate-800/40 rounded-lg text-center">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Total Filed</p>
                  <p className="text-title-sm text-on-surface font-black mt-1">{m.totalCases || 0}</p>
                </div>
                <div className="p-3 bg-slate-800/40 rounded-lg text-center">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Disposed</p>
                  <p className="text-title-sm text-emerald-400 font-black mt-1">{m.disposed || 0}</p>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Current</span>
                  <span className="font-bold text-emerald-400">{m.clearanceRate || '0%'}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-3">
                  <div className="bg-gradient-to-r from-emerald-600 to-emerald-400 h-3 rounded-full transition-all duration-1000" style={{ width: m.clearanceRate || '0%' }}></div>
                </div>
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>0%</span>
                  <span className="text-amber-400 font-bold">Target: 80%</span>
                  <span>100%</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed mt-2">
                {clearanceNum >= 80
                  ? '✅ Excellent! Your bench is clearing cases at or above the national target.'
                  : clearanceNum >= 50
                    ? '⚠ Moderate performance. Consider prioritizing older pending cases to improve the rate.'
                    : '❌ Below target. A high pending backlog requires immediate attention.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CourtDashboard;
