import React, { useState, useEffect } from 'react';
import { evidenceApi } from '../../api/evidenceApi';




const CRIME_TYPES = ['All', 'Theft', 'Robbery', 'Burglary', 'Fraud', 'Assault'];

const EvidenceLog = () => {
  const [rows, setRows]               = useState([]);
  const [loading, setLoading]          = useState(true);
  const [searchFIR, setSearchFIR]      = useState('');
  const [crimeType, setCrimeType]      = useState('All');

  /* ── fetch from API ── */
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const data = await evidenceApi.getAll();
        if (!cancelled) setRows(data);
      } catch {
        if (!cancelled) setRows([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  /* ── client-side filtering ── */
  const filtered = rows.filter(r => {
    const matchFIR  = !searchFIR || String(r.fir_id).includes(searchFIR);
    const matchType = crimeType === 'All' || r.crime_type === crimeType;
    return matchFIR && matchType;
  });

  /* ── unique crime types from data for the dropdown ── */
  const uniqueTypes = ['All', ...new Set(rows.map(r => r.crime_type).filter(Boolean))];

  return (
    <div className="p-margin-page space-y-xl animate-fade-in min-h-screen">

      {/* ── Header ── */}
      <header>
        <p className="text-[10px] uppercase tracking-widest font-bold text-blue-500 mb-1">Police › Evidence</p>
        <h1 className="text-display-lg text-on-surface font-black">Evidence Log</h1>
        <p className="text-body-md text-on-surface-variant">
          View-only register of all filed charge-sheets linked to FIR records and investigating officers.
        </p>
      </header>

      {/* ── Filter Bar ── */}
      <div className="bg-surface-container-low border border-slate-800 rounded-2xl p-md flex items-center gap-md">
        {/* FIR search */}
        <div className="relative flex-1 max-w-xs">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-[20px]">search</span>
          <input
            type="text"
            value={searchFIR}
            onChange={e => setSearchFIR(e.target.value)}
            placeholder="Search by FIR ID…"
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-[13px] text-on-surface outline-none focus:border-blue-600 transition-all placeholder:text-slate-600"
          />
        </div>

        {/* Crime-type dropdown */}
        <select
          value={crimeType}
          onChange={e => setCrimeType(e.target.value)}
          className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-[13px] text-on-surface outline-none focus:border-blue-600"
        >
          {(uniqueTypes.length > 1 ? uniqueTypes : CRIME_TYPES).map(t => (
            <option key={t}>{t}</option>
          ))}
        </select>

        <div className="flex-1" />

        <span className="text-[11px] text-slate-500 font-mono">
          {filtered.length} record{filtered.length !== 1 && 's'}
        </span>
      </div>

      {/* ── Data Table ── */}
      <div className="bg-surface-container-low border border-slate-800 rounded-2xl overflow-hidden">

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <svg className="animate-spin h-7 w-7 text-blue-500" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <p className="text-[12px] text-slate-500">Loading evidence records…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-2 text-slate-500">
            <span className="material-symbols-outlined text-4xl text-slate-700">inventory_2</span>
            <p className="text-[13px]">No charge-sheet records match your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 border-b border-slate-800">
                  {['Chargesheet ID', 'FIR ID', 'Crime Type', 'Crime Location', 'Charges Description', 'Filing Date', 'Filed By (Officer)'].map(h => (
                    <th key={h} className="px-5 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(row => (
                  <tr key={row.chargesheet_id} className="border-b border-slate-800/50 hover:bg-white/[0.02] transition-colors group">

                    {/* Chargesheet ID */}
                    <td className="px-5 py-4">
                      <span className="font-mono text-[12px] text-blue-400 font-bold">{row.chargesheet_id}</span>
                    </td>

                    {/* FIR ID */}
                    <td className="px-5 py-4">
                      <span className="font-mono text-[12px] text-slate-200">{row.fir_id}</span>
                    </td>

                    {/* Crime Type */}
                    <td className="px-5 py-4">
                      <span className="inline-block px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        {row.crime_type}
                      </span>
                    </td>

                    {/* Crime Location */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 text-[12px] text-slate-300">
                        <span className="material-symbols-outlined text-[14px] text-slate-500">location_on</span>
                        {row.crime_location}
                      </div>
                    </td>

                    {/* Charges Description */}
                    <td className="px-5 py-4 max-w-sm">
                      <p className="text-[12px] text-slate-300 leading-relaxed line-clamp-2">{row.charges_description}</p>
                    </td>

                    {/* Filing Date */}
                    <td className="px-5 py-4">
                      <span className="font-mono text-[11px] text-slate-400">{row.filing_date}</span>
                    </td>

                    {/* Officer */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                          <span className="text-[10px] font-black text-blue-400">{row.officer_name?.charAt(0)}</span>
                        </div>
                        <div>
                          <p className="text-[12px] text-white font-medium leading-tight">{row.officer_name}</p>
                          {row.officer_rank && (
                            <p className="text-[10px] text-slate-500">{row.officer_rank}</p>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        {!loading && filtered.length > 0 && (
          <div className="px-5 py-3 border-t border-slate-800 flex items-center justify-between">
            <p className="text-[11px] text-slate-500">
              Showing {filtered.length} of {rows.length} charge-sheets
            </p>
          </div>
        )}
      </div>

      {/* ── Info Banner ── */}
      <div className="bg-blue-500/5 border border-blue-500/20 rounded-2xl p-lg flex items-start gap-md">
        <span className="material-symbols-outlined text-blue-400 text-[22px] shrink-0 mt-0.5">info</span>
        <div>
          <p className="text-[11px] font-bold text-blue-300 uppercase tracking-widest mb-1">View-Only Register</p>
          <p className="text-[12px] text-slate-400 leading-relaxed">
            Charge-sheets are filed from the <strong className="text-slate-300">FIR Detail</strong> page. This tab provides a consolidated, read-only view of all filed charge-sheets across every FIR.
          </p>
        </div>
      </div>
    </div>
  );
};

export default EvidenceLog;
