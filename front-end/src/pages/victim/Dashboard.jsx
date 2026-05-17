import React, { useState, useEffect } from 'react';
import CaseTimeline from '../../components/CaseTimeline';
import StatusBadge from '../../components/StatusBadge';
import DataTable from '../../components/DataTable';
import axiosClient from '../../api/axiosClient';
import { useAuthStore } from '../../store/authStore';

const VictimDashboard = () => {
  const user = useAuthStore((s) => s.user);
  const [caseData, setCaseData] = useState(null);
  const [copied, setCopied] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        // Single JWT-based API call — no name matching, no multiple requests
        const { data } = await axiosClient.get('/victims/my-case');
        setCaseData(data);
      } catch { /* empty state */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const timeline = caseData?.timeline || [];
  const contacts = caseData?.contacts || { officer: null, station: null, court: null };
  const firs = caseData?.firs || [];
  const currentStage = caseData?.currentStage || 'Pending';
  const nextHearing = caseData?.nextHearing;

  const caseRef = firs.length > 0 ? firs[0].firNumber : 'No case linked';

  const columns = [
    { header: 'STAGE', accessorKey: 'stage', cell: ({ row }) => (
      <div className="flex items-center gap-sm">
        <span className={`w-2 h-2 rounded-full ${
          row.original.status === 'COMPLETED' ? 'bg-emerald-500' 
          : row.original.status === 'UPCOMING' ? 'bg-amber-500 animate-pulse'
          : 'bg-blue-500 animate-pulse'
        }`} />
        <span className="font-bold text-[12px] text-on-surface">{row.original.stage}</span>
      </div>
    )},
    { header: 'OFFICIAL', accessorKey: 'official' },
    { header: 'DATE', accessorKey: 'date' },
    { header: 'STATUS', accessorKey: 'status', cell: ({ row }) => (
      <span className={`text-[10px] font-bold uppercase tracking-widest px-sm py-1 rounded ${
        row.original.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
        : row.original.status === 'UPCOMING' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
        : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
      }`}>{row.original.status}</span>
    )},
  ];

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="p-margin-page space-y-xl animate-fade-in bg-surface min-h-screen">
      <header className="flex justify-between items-start">
        <div>
          <p className="font-label-caps text-label-caps text-victim-accent font-bold mb-xs tracking-[0.3em]">CASE REF: {caseRef}</p>
          <h1 className="text-display-lg text-on-surface font-black">Welcome back, {user?.name || 'User'}</h1>
        </div>
      </header>

      <div className="grid grid-cols-12 gap-gutter">
        {/* Left Column - Progress & Details */}
        <div className="col-span-8 space-y-gutter">
          <div className="bg-surface-container border border-outline-variant rounded-xl p-lg shadow-2xl">
            <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest mb-lg">Case Progress Tracker</h3>
            <CaseTimeline 
              currentStage={currentStage} 
              lastUpdate={timeline.length > 0 ? timeline[timeline.length - 1].detail : 'No updates available.'}
            />
            
            <div className="grid grid-cols-2 gap-md mt-xl">
              <div className="bg-slate-800/20 border border-outline-variant/30 p-md rounded flex items-center gap-md">
                <div className="p-sm rounded bg-blue-500/10 text-blue-500">
                  <span className="material-symbols-outlined">pending</span>
                </div>
                <div>
                  <p className="font-label-caps text-[10px] text-slate-500 uppercase tracking-widest">Current Stage</p>
                  <p className="text-body-sm font-bold text-on-surface flex items-center gap-xs mt-1">
                    {currentStage} <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                  </p>
                </div>
              </div>
              <div className="bg-slate-800/20 border border-outline-variant/30 p-md rounded flex items-center gap-md">
                <div className="p-sm rounded bg-victim-accent/10 text-victim-accent">
                  <span className="material-symbols-outlined">calendar_today</span>
                </div>
                <div>
                  <p className="font-label-caps text-[10px] text-slate-500 uppercase tracking-widest">Next Hearing</p>
                  <p className="text-body-sm font-bold text-on-surface mt-1">
                    {nextHearing || 'No hearing scheduled'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-surface-container border border-outline-variant rounded-xl p-lg shadow-2xl">
            <div className="flex justify-between items-center mb-lg">
              <div className="flex items-center gap-md">
                <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest">Case Timeline</h3>
                {timeline.length > 0 && <span className="bg-victim-accent/10 text-victim-accent text-[10px] font-black px-sm py-xs rounded border border-victim-accent/20 tracking-tighter">{timeline.length} STAGES</span>}
              </div>
            </div>
            <DataTable columns={columns} data={timeline} loading={loading} />
          </div>
        </div>

        {/* Right Column */}
        <div className="col-span-4 space-y-gutter">
          {/* FIR Details Card */}
          {firs.length > 0 && (
            <div className="bg-surface-container border border-outline-variant rounded-xl p-lg shadow-2xl">
              <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest mb-md">Linked FIRs</h3>
              <div className="space-y-sm">
                {firs.map((f, i) => (
                  <div key={i} className="p-md bg-slate-800/20 border border-outline-variant/10 rounded space-y-xs">
                    <div className="flex justify-between items-start">
                      <span className="bg-blue-500/10 text-blue-400 text-[9px] font-bold px-xs py-1 rounded tracking-tighter border border-blue-500/20">{f.firNumber}</span>
                      <span className="font-mono-data text-[10px] text-slate-500">{f.date}</span>
                    </div>
                    <p className="text-body-sm font-bold text-on-surface">{f.crimeType}</p>
                    <p className="text-[11px] text-slate-500 line-clamp-2">{f.location}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Update Feed */}
          <div className="bg-surface-container border border-outline-variant rounded-xl p-lg flex flex-col shadow-2xl" style={{ maxHeight: 380 }}>
            <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest mb-md">Recent Updates</h3>
            <div className="flex-1 overflow-y-auto space-y-md pr-sm custom-scrollbar">
              {timeline.length === 0 && !loading ? (
                <p className="text-[13px] text-slate-500 text-center py-8">No updates available.</p>
              ) : timeline.slice(-4).reverse().map((t, idx) => (
                <div key={idx} className="p-md bg-slate-800/20 border border-outline-variant/10 rounded space-y-xs">
                  <div className="flex justify-between items-start">
                    <span className={`text-[9px] font-bold px-xs py-1 rounded tracking-tighter ${
                      t.status === 'UPCOMING' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-slate-700 text-slate-400'
                    }`}>{t.stage}</span>
                    <span className="font-mono-data text-[10px] text-slate-500">{t.date}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2">{t.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Case Contacts */}
          <div className="bg-surface-container border border-outline-variant rounded-xl p-lg shadow-2xl">
            <h3 className="font-label-caps text-label-caps uppercase text-victim-accent tracking-widest mb-md flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">contacts</span> Case Contacts
            </h3>
            <div className="space-y-sm">
              {/* Investigating Officer */}
              <div className="p-3 bg-slate-800/20 border border-outline-variant/10 rounded-lg flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">badge</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Investigating Officer</p>
                  {contacts.officer ? (
                    <>
                      <p className="text-[12px] text-on-surface font-medium">{contacts.officer.rank} {contacts.officer.name}</p>
                      {contacts.officer.phone && <p className="text-[11px] text-slate-400 font-mono-data">{contacts.officer.phone}</p>}
                    </>
                  ) : <p className="text-[11px] text-slate-500 italic">Not assigned yet</p>}
                </div>
                {contacts.officer?.phone && (
                  <button onClick={() => copyToClipboard(contacts.officer.phone, 'officer')}
                    className={`text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded border transition-all ${
                      copied === 'officer' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-slate-700/50 text-slate-400 border-slate-600 hover:text-white'
                    }`}>
                    {copied === 'officer' ? '✓ Copied' : 'Copy'}
                  </button>
                )}
              </div>

              {/* Police Station */}
              <div className="p-3 bg-slate-800/20 border border-outline-variant/10 rounded-lg flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-400 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">local_police</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Police Station</p>
                  {contacts.station ? (
                    <>
                      <p className="text-[12px] text-on-surface font-medium">{contacts.station.name}</p>
                      {contacts.station.phone && <p className="text-[11px] text-slate-400 font-mono-data">{contacts.station.phone}</p>}
                      {contacts.station.location && <p className="text-[10px] text-slate-500">{contacts.station.location}</p>}
                    </>
                  ) : <p className="text-[11px] text-slate-500 italic">Not linked</p>}
                </div>
                {contacts.station?.phone && (
                  <button onClick={() => copyToClipboard(contacts.station.phone, 'station')}
                    className={`text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded border transition-all ${
                      copied === 'station' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-slate-700/50 text-slate-400 border-slate-600 hover:text-white'
                    }`}>
                    {copied === 'station' ? '✓ Copied' : 'Copy'}
                  </button>
                )}
              </div>

              {/* Court */}
              <div className="p-3 bg-slate-800/20 border border-outline-variant/10 rounded-lg flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-400 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">gavel</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Court</p>
                  {contacts.court ? (
                    <>
                      <p className="text-[12px] text-on-surface font-medium">{contacts.court.name}</p>
                      {contacts.court.location && <p className="text-[10px] text-slate-500">{contacts.court.location}</p>}
                    </>
                  ) : <p className="text-[11px] text-slate-500 italic">Case not yet filed in court</p>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VictimDashboard;
