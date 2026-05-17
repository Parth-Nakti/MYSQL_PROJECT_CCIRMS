import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { downloadTextReport, downloadCSV } from '../../utils/exportReport';

const ROLE_COLORS = { ADMIN: 'text-red-400 bg-red-500/10 border-red-500/20', POLICE: 'text-blue-400 bg-blue-500/10 border-blue-500/20', JUDGE: 'text-purple-400 bg-purple-500/10 border-purple-500/20', VICTIM: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' };

const AdminDashboard = () => {
  const [dashData, setDashData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeCard, setActiveCard] = useState(null);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const { data } = await axiosClient.get('/dashboard/admin');
      setDashData(data);
    } catch { /* empty */ }
    finally { setLoading(false); }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const m = dashData?.metrics || {};
  const metrics = [
    { key: 'users',    label: 'Total Registered Users', value: m.totalUsers || '0', icon: 'group',       color: 'blue' },
    { key: 'firs',     label: 'Active FIRs',            value: m.totalFIR || '0',   icon: 'description', color: 'amber' },
    { key: 'hearings', label: 'Pending Court Hearings',  value: m.pendingHearings || '0', icon: 'gavel', color: 'purple' },
    { key: 'uptime',   label: 'System Uptime',          value: m.uptime || '99.9%', icon: 'dns',         color: 'emerald' },
  ];

  return (
    <div className="p-margin-page space-y-xl animate-fade-in bg-surface min-h-screen pb-32">
      <header className="flex justify-between items-end">
        <div>
          <p className="font-label-caps text-label-caps text-admin-accent font-bold mb-xs tracking-[0.3em]">ADMINISTRATION</p>
          <h1 className="text-display-lg text-on-surface font-black">System Overview</h1>
          <p className="text-body-md text-on-surface-variant mt-1">High-level metrics and system activity logs.</p>
        </div>
        <div className="flex gap-md">
          <button onClick={() => {
            if (!dashData) return alert('Data still loading...');
            downloadTextReport('CCIRMS_System_Report', [
              { heading: 'System Metrics', items: [
                `Total Users: ${m.totalUsers || 0}`,
                `Active FIRs: ${m.totalFIR || 0}`,
                `Pending Hearings: ${m.pendingHearings || 0}`,
                `System Uptime: ${m.uptime || '99.9%'}`,
              ]},
              { heading: 'Registered Users', items: (dashData.recentUsers || []).map(u => `${u.name} (${u.email}) — Role: ${u.role}, Status: ${u.status}`) },
              { heading: 'Recent FIRs', items: (dashData.recentFIRs || []).map(f => `${f.firNumber} — ${f.crimeType} at ${f.location} (${f.date}) — Complainant: ${f.complainant}, Status: ${f.status}`) },
              { heading: 'Upcoming Hearings', items: (dashData.upcomingHearings || []).map(h => `${h.caseId} — ${h.type} on ${h.date} at ${h.time} — Judge: ${h.judge}`) },
              { heading: 'Case Status Distribution', items: (dashData.caseDistribution || []).map(c => `${c.name}: ${c.value} cases`) },
            ]);
          }} className="bg-surface-container-highest border border-outline-variant text-white px-lg py-sm rounded-xl font-bold flex items-center gap-sm hover:bg-surface-bright transition-all shadow-lg active:scale-95">
            <span className="material-symbols-outlined text-[20px]">download</span>
            EXPORT REPORT
          </button>
        </div>
      </header>

      {/* Metrics Grid — clickable */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter">
        {metrics.map((metric) => {
          const isActive = activeCard === metric.key;
          return (
            <button key={metric.key} onClick={() => setActiveCard(prev => prev === metric.key ? null : metric.key)}
              className={`text-left bg-surface-container border p-lg rounded-2xl relative overflow-hidden group shadow-lg transition-all duration-300 ${
                isActive ? 'border-admin-accent/50 ring-1 ring-admin-accent/20' : 'border-outline-variant hover:border-slate-600'
              }`}>
              <div className={`absolute -mr-8 -mt-8 top-right-0 right-0 w-24 h-24 rounded-full blur-3xl opacity-20 bg-${metric.color}-500 transition-all duration-500 pointer-events-none`}></div>
              <div className="flex justify-between items-start relative z-10 mb-4">
                <div className="p-md rounded-xl bg-slate-800/50 text-white border border-slate-700">
                  <span className="material-symbols-outlined text-[24px]">{metric.icon}</span>
                </div>
                {isActive && (
                  <span className="text-[9px] uppercase tracking-widest font-bold text-admin-accent bg-admin-accent/10 px-2 py-0.5 rounded-full border border-admin-accent/20">Active</span>
                )}
              </div>
              <div className="relative z-10">
                <p className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">{metric.label}</p>
                <h3 className="text-[32px] text-white font-black leading-tight mt-1">{loading ? '—' : metric.value}</h3>
              </div>
            </button>
          );
        })}
      </div>

      {/* Detail Panel — shows when card is clicked */}
      {activeCard && (
        <div className="animate-fade-in">
          {/* Users detail */}
          {activeCard === 'users' && (
            <div className="bg-blue-500/5 border border-blue-500/20 rounded-2xl p-lg space-y-md">
              <div className="flex justify-between items-center">
                <h3 className="text-title-sm text-on-surface font-black flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-500">group</span> Registered Users ({m.totalUsers || 0})
                </h3>
                <Link to="/admin/users" className="text-[10px] font-bold text-blue-400 uppercase tracking-widest hover:text-blue-300">Manage Users →</Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-sm max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
                {(dashData?.recentUsers || []).map((u, i) => (
                  <div key={i} className="p-3 bg-slate-800/30 border border-slate-700/30 rounded-lg flex items-center gap-3 hover:border-blue-500/30 transition-all">
                    <div className="w-9 h-9 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400 font-bold text-[13px] shrink-0">
                      {u.name?.charAt(0) || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] text-on-surface font-medium truncate">{u.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">{u.email}</p>
                    </div>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${ROLE_COLORS[u.role] || 'text-slate-400 bg-slate-700 border-slate-600'}`}>
                      {u.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FIRs detail */}
          {activeCard === 'firs' && (
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-lg space-y-md">
              <div className="flex justify-between items-center">
                <h3 className="text-title-sm text-on-surface font-black flex items-center gap-2">
                  <span className="material-symbols-outlined text-amber-500">description</span> Recent FIRs ({m.totalFIR || 0} total)
                </h3>
              </div>
              <div className="space-y-sm max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
                {(dashData?.recentFIRs || []).map((f, i) => (
                  <div key={i} className="p-3 bg-slate-800/30 border border-slate-700/30 rounded-lg flex items-center gap-4 hover:border-amber-500/30 transition-all">
                    <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400 shrink-0">
                      <span className="material-symbols-outlined text-[18px]">description</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-data text-[11px] font-bold text-amber-400">{f.firNumber}</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                          f.status === 'chargesheet-filed' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>{f.status}</span>
                      </div>
                      <p className="text-[11px] text-on-surface truncate">{f.complainant} — {f.crimeType}</p>
                      <p className="text-[10px] text-slate-500 truncate">{f.location} · {f.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hearings detail */}
          {activeCard === 'hearings' && (
            <div className="bg-purple-500/5 border border-purple-500/20 rounded-2xl p-lg space-y-md">
              <div className="flex justify-between items-center">
                <h3 className="text-title-sm text-on-surface font-black flex items-center gap-2">
                  <span className="material-symbols-outlined text-purple-500">gavel</span> Upcoming Hearings ({m.pendingHearings || 0})
                </h3>
              </div>
              <div className="space-y-sm max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
                {(dashData?.upcomingHearings || []).length === 0 ? (
                  <p className="text-[12px] text-slate-500 text-center py-6">No hearings scheduled.</p>
                ) : (dashData?.upcomingHearings || []).map((h, i) => (
                  <div key={i} className="p-3 bg-slate-800/30 border border-slate-700/30 rounded-lg flex items-center gap-4 hover:border-purple-500/30 transition-all">
                    <div className="text-center shrink-0 w-14">
                      <p className="text-[16px] font-black text-purple-400">{h.date.split(' ')[0]}</p>
                      <p className="text-[9px] text-slate-500 uppercase font-bold">{h.date.split(' ').slice(1).join(' ')}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-data text-[11px] font-bold text-purple-400">{h.caseId}</span>
                        <span className="bg-slate-700 text-[9px] font-bold text-slate-300 px-1.5 py-0.5 rounded">{h.type}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">Judge: {h.judge} · {h.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Uptime detail */}
          {activeCard === 'uptime' && (
            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-lg space-y-md">
              <h3 className="text-title-sm text-on-surface font-black flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-500">dns</span> System Health
              </h3>
              <div className="grid grid-cols-3 gap-md">
                <div className="p-4 bg-slate-800/30 rounded-xl text-center">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Uptime</p>
                  <p className="text-[24px] font-black text-emerald-400 mt-1">{m.uptime || '99.9%'}</p>
                </div>
                <div className="p-4 bg-slate-800/30 rounded-xl text-center">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">API Status</p>
                  <div className="flex items-center justify-center gap-2 mt-2">
                    <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-[13px] font-bold text-emerald-400">Online</span>
                  </div>
                </div>
                <div className="p-4 bg-slate-800/30 rounded-xl text-center">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Database</p>
                  <div className="flex items-center justify-center gap-2 mt-2">
                    <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-[13px] font-bold text-emerald-400">Connected</span>
                  </div>
                </div>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2">
                <div className="bg-gradient-to-r from-emerald-600 to-emerald-400 h-2 rounded-full" style={{ width: m.uptime || '99.9%' }}></div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-12 gap-gutter">
        {/* Case Distribution */}
        <div className="col-span-12 lg:col-span-8 space-y-gutter">
          <div className="bg-surface-container border border-outline-variant rounded-2xl p-xl shadow-2xl">
            <div className="flex justify-between items-center mb-lg">
              <h3 className="font-label-caps text-label-caps uppercase text-admin-accent tracking-widest flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">pie_chart</span>
                Case Status Distribution
              </h3>
            </div>
            <div className="space-y-4">
              {(dashData?.caseDistribution || []).length === 0 ? (
                <p className="text-[13px] text-slate-500 py-8 text-center">No case data available.</p>
              ) : (dashData?.caseDistribution || []).map((item, idx) => (
                <div key={idx} className="flex items-center gap-4 p-md rounded-xl bg-slate-800/20 border border-slate-700/30">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-admin-accent/10 text-admin-accent">
                    <span className="material-symbols-outlined text-[20px]">gavel</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] text-white font-bold">{item.name}</p>
                    <div className="w-full bg-slate-800 rounded-full h-2 mt-2">
                      <div className="bg-admin-accent h-2 rounded-full transition-all" style={{ width: `${Math.min(100, item.value * 20)}%` }} />
                    </div>
                  </div>
                  <span className="text-[16px] font-black text-white font-mono">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Links / Actions */}
        <div className="col-span-12 lg:col-span-4 space-y-gutter">
          <div className="bg-surface-container border border-outline-variant rounded-2xl p-xl shadow-2xl">
             <h3 className="font-label-caps text-label-caps uppercase text-admin-accent tracking-widest mb-lg flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">apps</span>
                Quick Administration
             </h3>
             <div className="grid grid-cols-2 gap-md">
                <Link to="/admin/users" className="flex flex-col items-center justify-center gap-3 p-lg bg-slate-800/30 rounded-xl hover:bg-slate-800/60 border border-slate-700/50 transition-all text-center group">
                  <div className="w-12 h-12 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <span className="material-symbols-outlined text-[24px]">group</span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-widest">Users</span>
                </Link>
                <button onClick={loadDashboard} className="flex flex-col items-center justify-center gap-3 p-lg bg-slate-800/30 rounded-xl hover:bg-slate-800/60 border border-slate-700/50 transition-all text-center group">
                  <div className="w-12 h-12 rounded-full bg-purple-500/10 text-purple-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <span className="material-symbols-outlined text-[24px]">refresh</span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-widest">Refresh</span>
                </button>
                <Link to="/settings" className="flex flex-col items-center justify-center gap-3 p-lg bg-slate-800/30 rounded-xl hover:bg-slate-800/60 border border-slate-700/50 transition-all text-center group">
                  <div className="w-12 h-12 rounded-full bg-slate-500/10 text-slate-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <span className="material-symbols-outlined text-[24px]">settings</span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-widest">Settings</span>
                </Link>
                <button onClick={() => window.location.reload()} className="flex flex-col items-center justify-center gap-3 p-lg bg-slate-800/30 rounded-xl hover:bg-slate-800/60 border border-slate-700/50 transition-all text-center group">
                  <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <span className="material-symbols-outlined text-[24px]">download</span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-widest">Reports</span>
                </button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
