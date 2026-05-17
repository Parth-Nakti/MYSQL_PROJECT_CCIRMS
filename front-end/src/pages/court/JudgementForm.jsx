import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import CaseTimeline from '../../components/CaseTimeline';
import { useCaseById } from '../../hooks/useCase';
import { useRecordJudgement } from '../../hooks/useHearing';
import { hearingApi } from '../../api/hearingApi';

const JudgementForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: caseData, isLoading } = useCaseById(id);
  const recordJudgement = useRecordJudgement();
  const [verdict, setVerdict] = useState('');
  const [hearings, setHearings] = useState([]);
  const [hearingsLoading, setHearingsLoading] = useState(true);
  const [latestHearingDate, setLatestHearingDate] = useState('');
  const [submitError, setSubmitError] = useState('');

  // Fetch hearings for this case to get the latest hearing date
  useEffect(() => {
    const loadHearings = async () => {
      try {
        const data = await hearingApi.getByCase(id);
        const arr = Array.isArray(data) ? data : [];
        setHearings(arr);

        // Find the latest future hearing date, or the most recent date
        if (arr.length > 0) {
          const sorted = [...arr].sort((a, b) => new Date(b.hearing_date) - new Date(a.hearing_date));
          // Find the latest upcoming hearing (future date)
          const futureHearing = sorted.find(h => new Date(h.hearing_date) >= new Date());
          const dateToUse = futureHearing ? futureHearing.hearing_date : sorted[0].hearing_date;
          setLatestHearingDate(new Date(dateToUse).toISOString().split('T')[0]);
        } else {
          setLatestHearingDate(new Date().toISOString().split('T')[0]);
        }
      } catch {
        setLatestHearingDate(new Date().toISOString().split('T')[0]);
      } finally {
        setHearingsLoading(false);
      }
    };
    if (id) loadHearings();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    
    try {
      await recordJudgement.mutateAsync({ caseId: id, data });
      navigate('/court/cases');
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Failed to record judgement. Please try again.');
      console.error(err);
    }
  };

  if (isLoading || hearingsLoading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-8 h-8 border-2 border-white/10 border-t-[#7C3AED] rounded-full animate-spin" />
    </div>
  );

  // Determine current stage based on hearings
  let currentStage = 'Case Filed';
  if (hearings.length > 0) currentStage = 'Hearings';

  return (
    <div className="p-margin-page space-y-xl animate-fade-in max-w-5xl mx-auto pb-32">
      <header className="flex justify-between items-center">
        <div>
          <Link to="/court/cases" className="text-[#7C3AED] font-label-caps uppercase tracking-widest text-[10px] hover:underline flex items-center gap-1 mb-2">
            <span className="material-symbols-outlined text-[14px]">arrow_back</span>
            Back to Case Files
          </Link>
          <h1 className="text-display-lg text-on-surface font-black">Pronounce Judgement</h1>
          <p className="text-body-md text-on-surface-variant font-mono-data uppercase tracking-widest text-[#7C3AED]">
            CASE REF: {caseData?.cnr || id}
          </p>
        </div>
        <button 
          form="judgement-form"
          type="submit" 
          className="bg-[#7C3AED] text-white px-xl py-md rounded-xl font-black shadow-[0_0_20px_rgba(124,58,237,0.3)] hover:opacity-90 active:scale-95 transition-all flex items-center gap-sm"
        >
          <span className="material-symbols-outlined">gavel</span>
          RECORD JUDGEMENT & CLOSE CASE
        </button>
      </header>

      {submitError && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-md rounded-lg text-[12px] flex items-center gap-sm animate-fade-in">
          <span className="material-symbols-outlined text-[18px]">error</span> {submitError}
        </div>
      )}

      {/* Case Timeline */}
      <div className="bg-surface-container border border-outline-variant rounded-xl p-lg shadow-2xl">
        <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest mb-lg">Case Lifecycle Status</h3>
        <CaseTimeline currentStage="Judgement" />
      </div>

      <div className="grid grid-cols-12 gap-gutter">
        {/* ── Main Form ── */}
        <div className="col-span-8">
          <form id="judgement-form" onSubmit={handleSubmit} className="bg-surface-container border border-outline-variant rounded-xl p-xl shadow-2xl space-y-xl">
            {/* Verdict Selection */}
            <div className="space-y-md">
              <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest">Final Verdict</h3>
              <div className="grid grid-cols-4 gap-md">
                {['CONVICTED', 'ACQUITTED', 'DISMISSED', 'PENDING APPEAL'].map((v) => (
                  <label key={v} className={`
                    flex flex-col items-center justify-center p-lg rounded-xl border-2 transition-all cursor-pointer
                    ${verdict === v ? 'bg-[#7C3AED]/10 border-[#7C3AED] text-white' : 'bg-slate-800/30 border-slate-700 text-slate-500 hover:border-slate-500'}
                  `}>
                    <input 
                      type="radio" 
                      name="verdict" 
                      value={v} 
                      className="hidden" 
                      onChange={(e) => setVerdict(e.target.value)} 
                      required 
                    />
                    <span className="material-symbols-outlined text-3xl mb-2">
                      {v === 'CONVICTED' ? 'gavel' : v === 'ACQUITTED' ? 'verified_user' : v === 'DISMISSED' ? 'cancel' : 'pending'}
                    </span>
                    <span className="font-label-caps text-[10px] uppercase font-bold tracking-widest">{v}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-xl">
              {verdict === 'CONVICTED' && (
                <div className="space-y-xs animate-slide-up">
                  <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">Sentence / Term</label>
                  <input 
                    name="sentence"
                    type="text"
                    placeholder="e.g. 5 Years Rigorous Imprisonment"
                    required
                    className="w-full bg-surface-container-high border border-outline-variant rounded-xl p-md text-on-surface focus:border-[#7C3AED] outline-none transition-all"
                  />
                </div>
              )}
              <div className="space-y-xs">
                <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">Fine Amount (₹)</label>
                <input 
                  name="fine"
                  type="number"
                  placeholder="0.00"
                  className="w-full bg-surface-container-high border border-outline-variant rounded-xl p-md text-on-surface focus:border-[#7C3AED] outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-xs">
              <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">Judgement Remarks</label>
              <textarea 
                name="remarks"
                required
                rows="8"
                placeholder="Type the final judgement and judicial reasoning here..."
                className="w-full bg-surface-container-high border border-outline-variant rounded-xl p-md text-on-surface font-mono-data focus:border-[#7C3AED] outline-none transition-all resize-none"
              ></textarea>
            </div>

            <div className="flex justify-between items-center pt-md border-t border-outline-variant/30">
              <div className="space-y-xs">
                <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">Date of Judgement</label>
                <input 
                  name="judgementDate"
                  type="date"
                  required
                  defaultValue={latestHearingDate}
                  className="bg-slate-800/50 border border-outline-variant rounded-xl px-md py-2 text-on-surface text-body-sm outline-none focus:border-[#7C3AED]"
                />
                {hearings.length > 0 && (
                  <p className="text-[10px] text-slate-500">
                    Auto-set to latest hearing date ({new Date(latestHearingDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })})
                  </p>
                )}
              </div>
              <p className="text-[11px] text-slate-500 uppercase font-black italic">
                Digitally Signed by {caseData?.judge || 'Presiding Judge'}
              </p>
            </div>
          </form>
        </div>

        {/* ── Sidebar: Hearing History ── */}
        <div className="col-span-4 space-y-gutter">
          {/* Case Info */}
          <div className="bg-surface-container border border-outline-variant rounded-xl p-lg shadow-2xl">
            <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest mb-md">Case Information</h3>
            <div className="space-y-3">
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">CNR Number</p>
                <p className="text-[14px] font-mono font-bold text-[#7C3AED] mt-0.5">{caseData?.cnr || '—'}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Case Type</p>
                <p className="text-[13px] text-white font-medium mt-0.5">{caseData?.type || '—'}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Presiding Judge</p>
                <p className="text-[13px] text-white font-medium mt-0.5">{caseData?.judge || '—'}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Court</p>
                <p className="text-[13px] text-white font-medium mt-0.5">{caseData?.courtName || '—'}</p>
              </div>
            </div>
          </div>

          {/* Hearing History */}
          <div className="bg-surface-container border border-outline-variant rounded-xl p-lg shadow-2xl">
            <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest mb-md flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">calendar_month</span>
              Hearing History
              {hearings.length > 0 && (
                <span className="bg-[#7C3AED]/10 text-[#7C3AED] text-[10px] font-black px-sm py-xs rounded border border-[#7C3AED]/20 tracking-tighter">
                  {hearings.length}
                </span>
              )}
            </h3>
            {hearings.length === 0 ? (
              <p className="text-[13px] text-slate-500 text-center py-4">No hearings recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {hearings.map((h, idx) => {
                  const isLatest = idx === 0;
                  return (
                    <div key={h.hearing_id}
                      className={`p-3 rounded-lg border ${isLatest ? 'bg-[#7C3AED]/10 border-[#7C3AED]/30' : 'bg-slate-800/20 border-slate-700/30'}`}
                    >
                      <div className="flex justify-between items-start">
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded ${
                          isLatest ? 'bg-[#7C3AED]/20 text-[#7C3AED]' : 'bg-slate-700 text-slate-400'
                        }`}>
                          {h.hearing_type}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {new Date(h.hearing_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                      {h.remarks && <p className="text-[11px] text-slate-400 italic mt-1.5 line-clamp-2">{h.remarks}</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default JudgementForm;
