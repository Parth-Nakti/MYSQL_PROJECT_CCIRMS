import React, { useState, useEffect, useCallback } from 'react';
import StatusBadge from '../../components/StatusBadge';
import DataTable from '../../components/DataTable';
import axiosClient from '../../api/axiosClient';
import { Link } from 'react-router-dom';

const PoliceDashboard = () => {
  const [dashData, setDashData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeCard, setActiveCard] = useState(null);

  /* ── FIR Form State ── */
  const [showFIRForm, setShowFIRForm] = useState(false);
  const [firSubmitting, setFirSubmitting] = useState(false);
  const [firSuccess, setFirSuccess] = useState(null);
  const [firError, setFirError] = useState('');
  const [firForm, setFirForm] = useState({
    crimeType: '', crimeDate: '', crimeLocation: '', description: '',
    complainantFirst: '', complainantLast: '', complainantPhone: '', complainantAddress: '', complainantGender: 'Male',
    accusedFirst: '', accusedLast: '', accusedAge: '', accusedGender: 'Male', accusedAddress: '',
  });

  /* ── Accused Lookup State ── */
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  /* ── Load dashboard data ── */
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axiosClient.get('/dashboard/police');
      setDashData(data);
    } catch { /* empty */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  /* ── Accused search with debounce ── */
  useEffect(() => {
    if (searchQuery.length < 2) { setSearchResults([]); return; }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const { data } = await axiosClient.get(`/accused/search?name=${encodeURIComponent(searchQuery)}`);
        setSearchResults(data);
      } catch { setSearchResults([]); }
      finally { setSearching(false); }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  /* ── Submit FIR ── */
  const handleFIRSubmit = async (e) => {
    e.preventDefault();
    setFirSubmitting(true);
    setFirError('');
    setFirSuccess(null);
    try {
      const { data } = await axiosClient.post('/fir', firForm);
      setFirSuccess(data);
      setFirForm({
        crimeType: '', crimeDate: '', crimeLocation: '', description: '',
        complainantFirst: '', complainantLast: '', complainantPhone: '', complainantAddress: '', complainantGender: 'Male',
        accusedFirst: '', accusedLast: '', accusedAge: '', accusedGender: 'Male', accusedAddress: '',
      });
      loadDashboard(); // refresh metrics
    } catch (err) {
      setFirError(err.response?.data?.message || 'Failed to register FIR');
    } finally {
      setFirSubmitting(false);
    }
  };

  const onFirChange = (e) => setFirForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const m = dashData?.metrics || {};
  const metrics = [
    { key: 'total',      label: 'Total FIRs Filed',       value: m.totalFIR   || '0', icon: 'description',     color: 'blue'   },
    { key: 'pending',    label: 'Pending Investigations',  value: m.pendingFIR || '0', icon: 'pending_actions', color: 'amber'  },
    { key: 'chargesheet',label: 'Charge-sheeted',          value: m.chargeSheeted || '0', icon: 'task_alt',    color: 'purple' },
  ];

  const columns = [
    { header: 'FIR Number', accessorKey: 'firNumber', cell: ({ row }) => <span className="font-mono-data text-blue-500 font-bold">{row.original.firNumber}</span> },
    { header: 'Incident Type', accessorKey: 'crimeType' },
    { header: 'Complainant', accessorKey: 'complainant' },
    { header: 'Date Filed', accessorKey: 'date' },
    { header: 'Status', accessorKey: 'status', cell: ({ row }) => <StatusBadge status={row.original.status} /> }
  ];

  const crimeBreakdown = dashData?.crimeBreakdown || [];
  const totalFIRNum = parseInt(m.totalFIR) || 1;

  const CRIME_TYPES = ['Theft', 'Robbery', 'Assault', 'Fraud', 'Burglary', 'Murder', 'Cyber Crime', 'Domestic Violence', 'Other'];
  const inputClass = "w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-blue-500 transition-all placeholder:text-slate-600";

  return (
    <div className="p-margin-page space-y-xl animate-fade-in bg-surface min-h-screen">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-display-lg text-on-surface font-black">Precinct Dashboard</h1>
          <p className="text-body-md text-on-surface-variant">Real-time oversight of ongoing investigations</p>
        </div>
        <button
          onClick={() => { setShowFIRForm(!showFIRForm); setFirSuccess(null); setFirError(''); }}
          className={`px-lg py-md rounded font-bold flex items-center gap-sm transition-all shadow-lg active:scale-95 border-none ${
            showFIRForm ? 'bg-red-600 text-white hover:bg-red-500' : 'bg-primary-container text-white hover:opacity-90'
          }`}
        >
          <span className="material-symbols-outlined">{showFIRForm ? 'close' : 'post_add'}</span>
          {showFIRForm ? 'CANCEL' : 'REGISTER NEW FIR'}
        </button>
      </header>

      {/* ═══════════════════ FIR REGISTRATION FORM ═══════════════════ */}
      {showFIRForm && (
        <div className="bg-surface-container border border-blue-500/30 rounded-2xl p-xl shadow-2xl animate-fade-in">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-blue-500/10 rounded-xl text-blue-500">
              <span className="material-symbols-outlined text-[28px]">post_add</span>
            </div>
            <div>
              <h3 className="text-title-md text-on-surface font-black">Register New First Information Report</h3>
              <p className="text-[12px] text-slate-500">All fields marked * are mandatory</p>
            </div>
          </div>

          {firSuccess && (
            <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-3 animate-fade-in">
              <span className="material-symbols-outlined text-emerald-500 text-[24px]">check_circle</span>
              <div>
                <p className="text-[13px] text-emerald-400 font-bold">{firSuccess.firNumber} — Registered Successfully</p>
                <p className="text-[11px] text-slate-400">FIR ID: {firSuccess.firId}</p>
              </div>
              <button onClick={() => setShowFIRForm(false)} className="ml-auto text-[11px] text-blue-500 font-bold uppercase tracking-widest hover:underline bg-transparent border-none cursor-pointer">CLOSE</button>
            </div>
          )}

          {firError && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3 animate-fade-in">
              <span className="material-symbols-outlined text-red-500 text-[20px]">error</span>
              <p className="text-[13px] text-red-400">{firError}</p>
            </div>
          )}

          <form onSubmit={handleFIRSubmit} className="space-y-6">
            {/* Section: Incident */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-blue-500 mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-[14px]">location_on</span>
                INCIDENT INFORMATION
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Crime Type <span className="text-red-400">*</span></label>
                  <select name="crimeType" value={firForm.crimeType} onChange={onFirChange} required
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-blue-500 appearance-none">
                    <option value="">Select Offense...</option>
                    {CRIME_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Date & Time of Incident <span className="text-red-400">*</span></label>
                  <input type="datetime-local" name="crimeDate" value={firForm.crimeDate} onChange={onFirChange} required className={inputClass} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Location of Incident <span className="text-red-400">*</span></label>
                  <input type="text" name="crimeLocation" value={firForm.crimeLocation} onChange={onFirChange} required placeholder="e.g. Shivajinagar, Pune" className={inputClass} />
                </div>
              </div>
              <div className="mt-md">
                <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Description / Narrative <span className="text-red-400">*</span></label>
                <textarea name="description" value={firForm.description} onChange={onFirChange} required rows="3"
                  placeholder="Detailed account of the incident..."
                  className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-blue-500 transition-all placeholder:text-slate-600 resize-none" />
              </div>
            </div>

            {/* Section: Complainant */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-blue-500 mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-[14px]">person</span>
                COMPLAINANT DETAILS
              </p>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-md">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">First Name <span className="text-red-400">*</span></label>
                  <input type="text" name="complainantFirst" value={firForm.complainantFirst} onChange={onFirChange} required placeholder="First name" className={inputClass} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Last Name</label>
                  <input type="text" name="complainantLast" value={firForm.complainantLast} onChange={onFirChange} placeholder="Last name" className={inputClass} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Phone</label>
                  <input type="tel" name="complainantPhone" value={firForm.complainantPhone} onChange={onFirChange} placeholder="9876543210" className={inputClass} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Gender</label>
                  <select name="complainantGender" value={firForm.complainantGender} onChange={onFirChange}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-blue-500 appearance-none">
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
              </div>
              <div className="mt-md">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Address</label>
                  <input type="text" name="complainantAddress" value={firForm.complainantAddress} onChange={onFirChange} placeholder="Full residential address" className={inputClass} />
                </div>
              </div>
            </div>

            {/* Section: Accused */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-amber-500 mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-[14px]">person_alert</span>
                ACCUSED DETAILS (OPTIONAL)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-md">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">First Name</label>
                  <input type="text" name="accusedFirst" value={firForm.accusedFirst} onChange={onFirChange} placeholder="First name" className={inputClass} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Last Name</label>
                  <input type="text" name="accusedLast" value={firForm.accusedLast} onChange={onFirChange} placeholder="Last name" className={inputClass} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Age</label>
                  <input type="number" name="accusedAge" value={firForm.accusedAge} onChange={onFirChange} placeholder="Age" className={inputClass} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Gender</label>
                  <select name="accusedGender" value={firForm.accusedGender} onChange={onFirChange}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-blue-500 appearance-none">
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Address</label>
                  <input type="text" name="accusedAddress" value={firForm.accusedAddress} onChange={onFirChange} placeholder="Last known address" className={inputClass} />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-md pt-2">
              <button type="button" onClick={() => setShowFIRForm(false)}
                className="px-8 py-3 rounded-xl font-bold text-slate-400 border border-slate-700 hover:bg-slate-800 transition-all">
                Cancel
              </button>
              <button type="submit" disabled={firSubmitting}
                className="px-8 py-3 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-500 transition-all shadow-lg active:scale-95 disabled:opacity-50 flex items-center gap-2">
                {firSubmitting ? (
                  <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> REGISTERING...</>
                ) : (
                  <><span className="material-symbols-outlined text-[20px]">save</span> REGISTER FIR</>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ═══════════════════ METRIC CARDS ═══════════════════ */}
      <div className="grid grid-cols-12 gap-gutter">
        {metrics.map((metric) => {
          const isActive = activeCard === metric.key;
          return (
            <button key={metric.key} onClick={() => setActiveCard(prev => prev === metric.key ? null : metric.key)}
              className={`col-span-4 text-left bg-surface-container border p-lg rounded-xl relative overflow-hidden group transition-all duration-300 ${
                isActive ? 'border-blue-500/50 ring-1 ring-blue-500/20' : 'border-outline-variant hover:border-slate-600'
              }`}>
              <div className="absolute -mr-16 -mt-16 top-right-0 right-0 w-32 h-32 rounded-full blur-3xl bg-blue-500/10 group-hover:bg-blue-500/20 transition-all duration-500 pointer-events-none"></div>
              <div className="flex justify-between items-start relative z-10">
                <div className="p-md rounded bg-slate-800/50 text-blue-500 border border-slate-700">
                  <span className="material-symbols-outlined text-3xl">{metric.icon}</span>
                </div>
              </div>
              <div className="mt-lg relative z-10">
                <p className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest">{metric.label}</p>
                <h3 className="text-display-lg text-on-surface font-black leading-tight">{metric.value}</h3>
              </div>
            </button>
          );
        })}
      </div>

      {/* ── Crime Breakdown Panel ── */}
      {activeCard === 'total' && crimeBreakdown.length > 0 && (
        <div className="bg-surface-container border border-outline-variant rounded-xl p-xl shadow-2xl animate-fade-in">
          <div className="flex items-center justify-between mb-lg">
            <h3 className="text-title-md text-on-surface font-black flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-500">description</span>
              FIR Breakdown by Crime Type
            </h3>
            <button onClick={() => setActiveCard(null)} className="text-slate-400 hover:text-white transition-colors p-1 bg-transparent border-none cursor-pointer">
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
          <div className="overflow-x-auto border border-outline-variant rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 border-b border-slate-800">
                  {['Crime Type', 'Count', '% of Total', 'Distribution'].map(h => (
                    <th key={h} className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {crimeBreakdown.map((r, i) => {
                  const pct = ((r.count / totalFIRNum) * 100).toFixed(1);
                  return (
                    <tr key={i} className="border-b border-slate-800/50 hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-3 text-[12px] text-white font-medium">{r.crime_type}</td>
                      <td className="px-5 py-3 text-[12px] text-slate-200 font-mono font-bold">{r.count}</td>
                      <td className="px-5 py-3 text-[12px] text-slate-400 font-mono">{pct}%</td>
                      <td className="px-5 py-3 w-48">
                        <div className="w-full bg-slate-800 rounded-full h-2">
                          <div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════════════════ MAIN CONTENT GRID ═══════════════════ */}
      <div className="grid grid-cols-12 gap-gutter">
        {/* Recent FIRs Table */}
        <div className="col-span-8 bg-surface-container border border-outline-variant rounded-xl p-lg flex flex-col shadow-2xl">
          <div className="flex justify-between items-center mb-lg">
            <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest">Recent FIR Filings</h3>
            <Link to="/police/fir" className="text-blue-500 text-label-caps font-bold hover:underline tracking-widest">VIEW ALL RECORDS</Link>
          </div>
          <DataTable columns={columns} data={dashData?.recentFirs || []} loading={loading} />
        </div>

        {/* ═══════════ ACCUSED LOOKUP ═══════════ */}
        <div className="col-span-4 space-y-gutter">
          <div className="bg-surface-container border border-outline-variant rounded-xl p-lg shadow-2xl">
            <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest mb-md flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px] text-blue-500">person_search</span>
              Accused Lookup
            </h3>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-[20px]">search</span>
              <input
                type="text"
                placeholder="Search by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-[13px] text-on-surface outline-none focus:border-blue-500 transition-all placeholder:text-slate-600"
              />
              {searching && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <div className="w-4 h-4 border-2 border-white/10 border-t-blue-500 rounded-full animate-spin" />
                </div>
              )}
            </div>

            {/* Results */}
            <div className="mt-md space-y-sm max-h-[380px] overflow-y-auto custom-scrollbar">
              {searchQuery.length >= 2 && searchResults.length === 0 && !searching && (
                <div className="text-center py-6">
                  <span className="material-symbols-outlined text-3xl text-slate-600">person_off</span>
                  <p className="text-[11px] text-slate-500 mt-2">No accused found matching "{searchQuery}"</p>
                </div>
              )}
              {searchResults.map((r) => (
                <Link
                  key={r.id}
                  to={`/police/accused/${r.id}`}
                  className="block bg-slate-800/30 border border-slate-700/50 rounded-xl p-3 hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-9 h-9 rounded-full bg-red-500/10 flex items-center justify-center text-red-400 shrink-0">
                      <span className="material-symbols-outlined text-[18px]">person</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold text-white truncate group-hover:text-blue-400 transition-colors">{r.name}</p>
                      <p className="text-[10px] text-slate-500">{r.age} yrs • {r.gender} • {r.address}</p>
                    </div>
                    {r.pastOffenses > 0 && (
                      <span className="px-2 py-0.5 bg-red-500/10 text-red-400 text-[10px] font-bold rounded border border-red-500/20 shrink-0">
                        {r.pastOffenses} PRIOR
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 leading-relaxed line-clamp-2 pl-12">
                    {r.offenseDetails}
                  </p>
                </Link>
              ))}

              {searchQuery.length < 2 && (
                <div className="text-center py-6">
                  <span className="material-symbols-outlined text-3xl text-slate-700">fingerprint</span>
                  <p className="text-[10px] text-slate-600 mt-2 uppercase tracking-widest">Type 2+ characters to search</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PoliceDashboard;
