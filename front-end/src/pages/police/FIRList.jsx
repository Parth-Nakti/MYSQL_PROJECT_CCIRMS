import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import { useFIRList } from '../../hooks/useFIR';

const FIRList = () => {
  const { data: firs, isLoading } = useFIRList();
  const navigate = useNavigate();

  /* ── Filter state ── */
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  /* ── Filtered data ── */
  const filteredFirs = useMemo(() => {
    if (!firs) return [];
    return firs.filter(f => {
      const matchSearch = searchTerm.length < 2 || [f.firNumber, f.complainant, f.accused, f.crimeType, f.officer]
        .filter(Boolean).some(v => v.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchStatus = statusFilter === 'All' || f.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [firs, searchTerm, statusFilter]);

  /* ── Stats from real data ── */
  const stats = useMemo(() => {
    const all = firs || [];
    return {
      total: all.length,
      pending: all.filter(f => f.status === 'pending').length,
      active: all.filter(f => f.status === 'active').length,
      closed: all.filter(f => f.status === 'closed').length,
      chargesheeted: all.filter(f => f.status === 'chargesheet-filed').length,
    };
  }, [firs]);

  const columns = [
    { header: 'FIR ID & Date', accessorKey: 'firNumber', cell: ({ row }) => (
        <div className="flex flex-col">
          <Link to={`/police/fir/${row.original.id}`} className="font-mono-data text-blue-500 font-bold hover:underline">
            {row.original.firNumber}
          </Link>
          <span className="text-[10px] text-slate-500 uppercase">{row.original.date}</span>
        </div>
    )},
    { header: 'Complainant / Accused', accessorKey: 'parties', cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="text-on-surface font-medium">{row.original.complainant}</span>
        <span className="text-[10px] text-slate-500 italic">vs. {row.original.accused || 'Unknown'}</span>
      </div>
    )},
    { header: 'Offense', accessorKey: 'crimeType', cell: ({ row }) => (
      <span className="bg-slate-800 text-[10px] font-bold px-sm py-1 rounded-lg uppercase tracking-tighter border border-slate-700">
        {row.original.crimeType}
      </span>
    )},
    { header: 'Location', accessorKey: 'crimeLocation', cell: ({ row }) => (
      <span className="text-[12px] text-slate-400">{row.original.crimeLocation || '—'}</span>
    )},
    { header: 'Status', accessorKey: 'status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { header: 'IO', accessorKey: 'officer', cell: ({ row }) => (
        <div className="flex items-center gap-sm">
          <div className="w-6 h-6 rounded bg-slate-700 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
            {row.original.officer?.charAt(0) || '—'}
          </div>
          <span className="text-body-sm truncate max-w-[100px]">{row.original.officer || 'Unassigned'}</span>
        </div>
    )},
    { header: '', accessorKey: 'actions', cell: ({ row }) => (
        <div className="flex gap-sm">
          <Link to={`/police/fir/${row.original.id}`} className="text-slate-400 hover:text-blue-500 transition-colors" title="View Details">
            <span className="material-symbols-outlined text-[20px]">visibility</span>
          </Link>
        </div>
    )},
  ];

  const STAT_CARDS = [
    { label: 'Total FIRs',     value: stats.total,         icon: 'description',     filter: 'All',              color: 'blue' },
    { label: 'Pending',        value: stats.pending,       icon: 'pending_actions', filter: 'pending',          color: 'amber' },
    { label: 'Active',         value: stats.active,        icon: 'search',          filter: 'active',           color: 'emerald' },
    { label: 'Charge-sheeted', value: stats.chargesheeted, icon: 'task_alt',        filter: 'chargesheet-filed', color: 'purple' },
    { label: 'Closed',         value: stats.closed,        icon: 'verified',        filter: 'closed',           color: 'slate' },
  ];

  return (
    <div className="p-margin-page space-y-xl animate-fade-in relative min-h-screen">
      <header className="flex justify-between items-start">
        <div>
          <p className="text-label-caps text-blue-500 font-bold mb-xs">Cases &gt; First Information Reports</p>
          <h1 className="text-display-lg text-on-surface">FIR Records Registry</h1>
          <p className="text-body-md text-on-surface-variant">Manage and track all criminal case registrations across districts.</p>
        </div>
        <div className="flex gap-md">
          <Link to="/police" className="bg-primary-container text-white px-lg py-sm rounded-xl font-bold flex items-center gap-sm hover:opacity-90 transition-all shadow-lg active:scale-95">
            <span className="material-symbols-outlined">add</span>New FIR Entry
          </Link>
        </div>
      </header>

      {/* ── Stat Cards (clickable filters) ── */}
      <div className="grid grid-cols-5 gap-gutter">
        {STAT_CARDS.map((s) => {
          const isActive = statusFilter === s.filter;
          return (
            <button key={s.filter} onClick={() => setStatusFilter(s.filter)}
              className={`text-left bg-surface-container border p-md rounded-xl flex items-center gap-md transition-all duration-300 ${
                isActive ? 'border-blue-500/50 ring-1 ring-blue-500/20' : 'border-outline-variant hover:border-slate-600'
              }`}>
              <div className={`p-sm rounded-lg bg-${s.color}-500/10 text-${s.color}-500`}>
                <span className="material-symbols-outlined text-[20px]">{s.icon}</span>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{s.label}</p>
                <h4 className="text-title-sm text-on-surface font-black">{isLoading ? '—' : s.value}</h4>
              </div>
            </button>
          );
        })}
      </div>

      {/* ── Search & Filter Bar ── */}
      <div className="bg-surface-container-low border border-slate-800 rounded-2xl p-md flex items-center gap-md">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-sm top-1/2 -translate-y-1/2 text-slate-500">search</span>
          <input type="text" placeholder="Search by FIR ID, Complainant, Accused, or Crime Type..."
            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-md py-sm text-body-sm text-on-surface outline-none focus:border-blue-600 transition-all" />
        </div>
        {statusFilter !== 'All' && (
          <button onClick={() => setStatusFilter('All')}
            className="flex items-center gap-1 bg-blue-500/10 text-blue-400 border border-blue-500/20 px-md py-sm rounded-xl text-[11px] font-bold uppercase tracking-widest hover:bg-blue-500/20 transition-all">
            <span className="material-symbols-outlined text-[14px]">close</span>
            Clear: {statusFilter}
          </button>
        )}
        <div className="text-[11px] text-slate-500 font-mono px-md">
          {filteredFirs.length} record{filteredFirs.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* ── Data Table ── */}
      <div className="bg-surface-container-low border border-slate-800 rounded-2xl overflow-hidden">
        <DataTable columns={columns} data={filteredFirs} loading={isLoading} />
      </div>

      {/* ── FAB → navigates to dashboard with form open ── */}
      <Link to="/police" className="fixed bottom-10 right-10 w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-2xl hover:bg-blue-500 transition-all active:scale-95 group z-50">
        <span className="material-symbols-outlined text-3xl group-hover:rotate-90 transition-transform">post_add</span>
      </Link>
    </div>
  );
};

export default FIRList;
