import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import StatusBadge from '../../components/StatusBadge';
import CaseTimeline from '../../components/CaseTimeline';
import axiosClient from '../../api/axiosClient';
import { useFileChargesheet } from '../../hooks/useFIR';

const FIRDetail = () => {
  const { id } = useParams();
  const [fir, setFir] = useState(null);
  const [loading, setLoading] = useState(true);

  /* ── Chargesheet modal state ── */
  const [showCSForm, setShowCSForm] = useState(false);
  const [csDescription, setCsDescription] = useState('');
  const [csSuccess, setCsSuccess] = useState(null);
  const [csError, setCsError] = useState('');
  const fileChargesheet = useFileChargesheet();

  const loadFIR = async () => {
    try {
      const { data } = await axiosClient.get(`/fir/${id}`);
      setFir(data);
    } catch { /* empty */ }
    finally { setLoading(false); }
  };

  useEffect(() => { loadFIR(); }, [id]);

  const handleFileChargesheet = async (e) => {
    e.preventDefault();
    setCsError('');
    setCsSuccess(null);

    if (!csDescription.trim()) {
      setCsError('Charges description is required.');
      return;
    }

    try {
      const result = await fileChargesheet.mutateAsync({
        id,
        data: { chargesDescription: csDescription },
      });
      setCsSuccess(result);
      setCsDescription('');
      // Reload FIR data to reflect new status
      setLoading(true);
      await loadFIR();
    } catch (err) {
      setCsError(err.response?.data?.message || 'Failed to file chargesheet.');
    }
  };

  const hasChargesheet = (fir?.evidence || []).length > 0;
  const canFileChargesheet = fir && !hasChargesheet && fir.status !== 'closed';

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-8 h-8 border-2 border-white/10 border-t-blue-500 rounded-full animate-spin" />
    </div>
  );

  if (!fir) return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-3 text-slate-500">
      <span className="material-symbols-outlined text-4xl">description</span>
      <p className="text-[13px]">FIR not found.</p>
      <Link to="/police/fir" className="text-blue-500 text-[12px] hover:underline">Back to FIR List</Link>
    </div>
  );

  return (
    <div className="p-margin-page space-y-xl animate-fade-in bg-surface min-h-screen pb-32">
      <header className="flex justify-between items-start">
        <div>
          <Link to="/police/fir" className="text-blue-500 font-label-caps uppercase tracking-widest text-[10px] hover:underline flex items-center gap-1 mb-2">
            <span className="material-symbols-outlined text-[14px]">arrow_back</span>
            Back to FIR List
          </Link>
          <div className="flex items-center gap-lg">
            <h1 className="text-display-lg text-on-surface font-black">{fir.firNumber}</h1>
            <StatusBadge status={fir.status} />
          </div>
          <p className="text-body-md text-on-surface-variant mt-1">Filed on {fir.dateFiled} • {fir.crimeType}</p>
        </div>
        <div className="flex gap-md">
          <button className="bg-slate-800 text-white px-lg py-sm rounded-xl font-bold flex items-center gap-sm border border-slate-700 hover:bg-slate-700 transition-all">
            <span className="material-symbols-outlined text-[20px]">print</span>Print Report
          </button>
          {canFileChargesheet && (
            <button
              onClick={() => { setShowCSForm(true); setCsError(''); setCsSuccess(null); }}
              className="bg-purple-600 text-white px-lg py-sm rounded-xl font-bold flex items-center gap-sm hover:bg-purple-500 transition-all shadow-lg shadow-purple-500/20 active:scale-95"
            >
              <span className="material-symbols-outlined text-[20px]">task_alt</span>File Chargesheet
            </button>
          )}
          {hasChargesheet && (
            <span className="flex items-center gap-sm px-lg py-sm rounded-xl font-bold text-[13px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="material-symbols-outlined text-[20px]">verified</span>Chargesheet Filed
            </span>
          )}
        </div>
      </header>

      {/* ── Chargesheet Filing Form ── */}
      {showCSForm && (
        <div className="bg-surface-container border border-purple-500/30 rounded-2xl p-xl shadow-2xl animate-fade-in">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-title-md font-black text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-purple-400">task_alt</span>
              File Chargesheet for {fir.firNumber}
            </h3>
            <button
              onClick={() => { setShowCSForm(false); setCsError(''); setCsSuccess(null); }}
              className="text-slate-400 hover:text-white transition-colors"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          {csError && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-md rounded-lg text-[12px] flex items-center gap-sm mb-4 animate-fade-in">
              <span className="material-symbols-outlined text-[18px]">error</span> {csError}
            </div>
          )}

          {csSuccess && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-md rounded-lg text-[12px] flex items-center gap-sm mb-4 animate-fade-in">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              {csSuccess.message || 'Chargesheet filed successfully!'} — ID: <span className="font-mono-data font-bold">CS-{csSuccess.chargesheetId}</span>
            </div>
          )}

          {!csSuccess && (
            <form onSubmit={handleFileChargesheet} className="space-y-4">
              <div className="grid grid-cols-2 gap-lg">
                <div className="space-y-xs">
                  <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">FIR Reference</label>
                  <input
                    type="text"
                    value={fir.firNumber}
                    readOnly
                    className="w-full bg-surface-container-high border border-outline-variant rounded-xl p-md text-on-surface opacity-60 cursor-not-allowed"
                  />
                </div>
                <div className="space-y-xs">
                  <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">Crime Type</label>
                  <input
                    type="text"
                    value={fir.crimeType}
                    readOnly
                    className="w-full bg-surface-container-high border border-outline-variant rounded-xl p-md text-on-surface opacity-60 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="space-y-xs">
                <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">
                  Charges Description <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={csDescription}
                  onChange={(e) => setCsDescription(e.target.value)}
                  required
                  rows="5"
                  placeholder="Describe the charges, IPC sections, evidence collected, and investigation findings..."
                  className="w-full bg-surface-container-high border border-outline-variant rounded-xl p-md text-on-surface focus:border-purple-500 outline-none transition-all resize-none"
                ></textarea>
                <p className="text-[10px] text-slate-500">Include relevant IPC sections, evidence summary, and investigation conclusions.</p>
              </div>

              <div className="flex justify-end gap-md pt-md border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setShowCSForm(false)}
                  className="text-slate-400 px-lg py-sm rounded-xl font-label-caps uppercase tracking-widest text-[12px] hover:bg-slate-800/40 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={fileChargesheet.isLoading}
                  className="bg-purple-600 text-white px-xl py-sm rounded-xl font-bold shadow-lg shadow-purple-500/20 hover:bg-purple-500 active:scale-95 disabled:opacity-50 transition-all flex items-center gap-sm"
                >
                  <span className="material-symbols-outlined text-[18px]">send</span>
                  {fileChargesheet.isLoading ? 'Filing...' : 'Submit Chargesheet'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="grid grid-cols-12 gap-gutter">
        {/* ── Main Column ── */}
        <div className="col-span-8 space-y-gutter">
          {/* Complainant Info */}
          <div className="bg-surface-container border border-outline-variant rounded-2xl p-xl shadow-2xl">
            <h3 className="font-label-caps text-label-caps uppercase text-blue-500 tracking-widest flex items-center gap-2 mb-lg">
              <span className="material-symbols-outlined text-[18px]">person</span>
              Complainant Details
            </h3>
            <div className="grid grid-cols-3 gap-lg">
              <div>
                <p className="font-label-caps text-[10px] text-slate-500 uppercase tracking-widest">Full Name</p>
                <p className="text-body-sm font-bold text-white mt-1">{fir.complainant?.name || '—'}</p>
              </div>
              <div>
                <p className="font-label-caps text-[10px] text-slate-500 uppercase tracking-widest">Contact</p>
                <p className="text-body-sm font-bold text-white mt-1">{fir.complainant?.phone || '—'}</p>
              </div>
              <div>
                <p className="font-label-caps text-[10px] text-slate-500 uppercase tracking-widest">Address</p>
                <p className="text-body-sm font-bold text-white mt-1">{fir.complainant?.address || '—'}</p>
              </div>
            </div>
          </div>

          {/* Incident Details */}
          <div className="bg-surface-container border border-outline-variant rounded-2xl p-xl shadow-2xl">
            <h3 className="font-label-caps text-label-caps uppercase text-blue-500 tracking-widest flex items-center gap-2 mb-lg">
              <span className="material-symbols-outlined text-[18px]">location_on</span>
              Incident Details
            </h3>
            <div className="grid grid-cols-2 gap-lg mb-lg">
              <div>
                <p className="font-label-caps text-[10px] text-slate-500 uppercase tracking-widest">Date & Time</p>
                <p className="text-body-sm font-bold text-white mt-1">{fir.incidentDetails?.date || '—'}</p>
              </div>
              <div>
                <p className="font-label-caps text-[10px] text-slate-500 uppercase tracking-widest">Location</p>
                <p className="text-body-sm font-bold text-white mt-1">{fir.incidentDetails?.location || '—'}</p>
              </div>
            </div>
            <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-lg">
              <p className="font-label-caps text-[10px] text-slate-500 uppercase tracking-widest mb-2">Narrative / Description</p>
              <p className="text-body-sm text-slate-300 leading-relaxed">{fir.incidentDetails?.narrative || fir.description || '—'}</p>
            </div>
          </div>

          {/* Evidence */}
          <div className="bg-surface-container border border-outline-variant rounded-2xl p-xl shadow-2xl">
            <h3 className="font-label-caps text-label-caps uppercase text-blue-500 tracking-widest flex items-center gap-2 mb-lg">
              <span className="material-symbols-outlined text-[18px]">folder_special</span>
              Evidence & Attachments
            </h3>
            {(fir.evidence || []).length === 0 ? (
              <p className="text-[13px] text-slate-500 py-6 text-center">No evidence records found.</p>
            ) : (
              <div className="space-y-md">
                {fir.evidence.map((ev, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-slate-800/30 border border-slate-700/50 rounded-xl p-md hover:bg-slate-800/50 transition-colors">
                    <div className="flex items-center gap-md">
                      <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
                        <span className="material-symbols-outlined">
                          {ev.type === 'Video' ? 'videocam' : ev.type === 'Physical' ? 'science' : 'description'}
                        </span>
                      </div>
                      <div>
                        <p className="text-body-sm font-bold text-white">{ev.type} — {ev.id}</p>
                        <p className="text-[11px] text-slate-500">{ev.description}</p>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">{ev.date}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Sidebar ── */}
        <div className="col-span-4 space-y-gutter">
          {/* IO Info */}
          <div className="bg-surface-container border border-outline-variant rounded-2xl p-lg shadow-2xl">
            <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest mb-lg">Investigating Officer</h3>
            <div className="flex items-center gap-md">
              <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400">
                <span className="material-symbols-outlined text-[24px]">badge</span>
              </div>
              <div>
                <p className="text-body-sm font-bold text-white">{fir.investigatingOfficer || 'Not assigned'}</p>
              </div>
            </div>
          </div>

          {/* Case Timeline */}
          <div className="bg-surface-container border border-outline-variant rounded-2xl p-lg shadow-2xl">
            <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest mb-lg">Case Timeline</h3>
            <CaseTimeline 
              currentStage={fir.status === 'closed' ? 'Verdict' : fir.status === 'chargesheet-filed' ? 'Case Filed' : 'FIR Registered'}
              lastUpdate={fir.description}
            />
          </div>

          {/* Accused List */}
          <div className="bg-surface-container border border-outline-variant rounded-2xl p-lg shadow-2xl">
            <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest mb-lg">Accused Persons</h3>
            {(fir.accused || []).length === 0 ? (
              <p className="text-[13px] text-slate-500 text-center py-4">No accused identified.</p>
            ) : (
              <div className="space-y-md">
                {fir.accused.map((a, idx) => (
                  <Link key={idx} to={`/police/accused/${a.id}`}
                    className="flex items-center gap-md bg-slate-800/30 border border-slate-700/50 rounded-xl p-md hover:bg-slate-800/50 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center text-red-400">
                      <span className="material-symbols-outlined text-[20px]">person</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-body-sm font-bold text-white">{a.name}</p>
                      <p className="text-[11px] text-slate-500">{a.description}</p>
                    </div>
                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest border ${
                      a.status === 'Wanted' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                    }`}>{a.status}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FIRDetail;
