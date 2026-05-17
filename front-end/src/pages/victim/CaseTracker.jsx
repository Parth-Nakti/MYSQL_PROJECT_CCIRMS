import React, { useState, useEffect } from 'react';
import CaseTimeline from '../../components/CaseTimeline';
import axiosClient from '../../api/axiosClient';
import { useAuthStore } from '../../store/authStore';

const StageCard = ({ title, date, status, official, description, documents }) => (
  <div className="bg-surface-container border border-outline-variant rounded-xl p-lg shadow-2xl space-y-md">
    <div className="flex justify-between items-start">
      <div>
        <h4 className="font-label-caps text-label-caps uppercase text-on-surface tracking-widest font-black">{title}</h4>
        <p className="text-[10px] text-slate-500 font-mono-data mt-1">{date || 'SCHEDULED'}</p>
      </div>
      <span className={`px-sm py-1 rounded text-[10px] font-black uppercase tracking-widest ${status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-500' : status === 'IN PROGRESS' ? 'bg-blue-500/10 text-blue-500' : 'bg-slate-800 text-slate-500'}`}>
        {status}
      </span>
    </div>
    
    <div className="grid grid-cols-2 gap-lg border-y border-outline-variant/10 py-md">
      <div className="space-y-1">
        <p className="text-[9px] text-slate-500 uppercase font-bold tracking-tighter">Reporting official</p>
        <p className="text-body-sm text-on-surface font-medium">{official}</p>
      </div>
      <div className="space-y-1 text-right">
        <p className="text-[9px] text-slate-500 uppercase font-bold tracking-tighter">Vetting status</p>
        <p className="text-body-sm text-on-surface font-medium">{status === 'COMPLETED' ? 'Verified by Registry' : '—'}</p>
      </div>
    </div>

    <p className="text-body-sm text-on-surface-variant leading-relaxed italic">"{description}"</p>

    {documents && documents.length > 0 && (
      <div className="pt-md flex flex-wrap gap-md">
        {documents.map((doc, idx) => (
          <button key={idx} className="flex items-center gap-sm bg-slate-800/50 border border-slate-700 px-md py-2 rounded hover:bg-slate-700 transition-all text-blue-500">
            <span className="material-symbols-outlined text-[20px]">description</span>
            <span className="text-[11px] font-bold uppercase tracking-widest">{doc}</span>
          </button>
        ))}
      </div>
    )}
  </div>
);

const CaseTracker = () => {
  const user = useAuthStore((s) => s.user);
  const [caseData, setCaseData] = useState(null);
  const [hearings, setHearings] = useState([]);
  const [judgement, setJudgement] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data: firs } = await axiosClient.get('/fir');
        const victimName = user?.name || '';
        const myFirs = firs.filter(f => f.complainant?.includes(victimName));
        
        if (myFirs.length > 0) {
          const { data: detail } = await axiosClient.get(`/fir/${myFirs[0].id}`);
          setCaseData(detail);

          // If there's a court case, fetch hearings for it
          if (detail.courtCase?.case_id) {
            const { data: h } = await axiosClient.get(`/hearing/case/${detail.courtCase.case_id}`);
            setHearings(Array.isArray(h) ? h : []);
          }
        }

        const { data: jdgs } = await axiosClient.get('/judgement');
        if (Array.isArray(jdgs) && jdgs.length > 0) setJudgement(jdgs[0]);
      } catch { /* empty */ }
      finally { setLoading(false); }
    };
    load();
  }, [user]);

  // Determine current stage from case data
  let currentStage = 'FIR';
  if (caseData) {
    if (caseData.status === 'closed' || judgement?.verdict === 'Guilty' || judgement?.verdict === 'Acquitted') currentStage = 'Judgement';
    else if (hearings.length > 0) currentStage = 'Hearings';
    else if (caseData.courtCase) currentStage = 'Case Filed';
    else if (caseData.evidence?.length > 0) currentStage = 'Chargesheet';
    else currentStage = 'FIR';
  }

  // Build stage cards from real data
  const stages = [];

  // Stage 1: FIR
  if (caseData) {
    stages.push({
      title: 'Stage 1: FIR Registration',
      date: caseData.dateFiled ? caseData.dateFiled.toUpperCase() : '—',
      status: 'COMPLETED',
      official: caseData.investigatingOfficer || '—',
      description: caseData.description || 'FIR registered.',
    });
  }

  // Stage 2: Chargesheet
  if (caseData?.evidence?.length > 0) {
    const cs = caseData.evidence[0];
    stages.push({
      title: 'Stage 2: Chargesheet Filing',
      date: cs.date ? cs.date.toUpperCase() : '—',
      status: 'COMPLETED',
      official: caseData.investigatingOfficer || '—',
      description: cs.description || 'Chargesheet filed.',
    });
  }

  // Stage 3: Case Filed
  if (caseData?.courtCase) {
    const cc = caseData.courtCase;
    stages.push({
      title: 'Stage 3: Case Filed in Court',
      date: cc.filing_date ? new Date(cc.filing_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase() : '—',
      status: hearings.length > 0 ? 'COMPLETED' : 'IN PROGRESS',
      official: cc.judge_name || 'Registry',
      description: `Case filed in ${cc.court_name || 'court'}. Status: ${cc.case_status || 'Pending'}.`,
    });
  }

  // Stage 4: Hearings
  if (hearings.length > 0) {
    const latest = hearings[0];
    stages.push({
      title: 'Stage 4: Judicial Hearings',
      date: latest.hearing_date ? new Date(latest.hearing_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase() : '—',
      status: judgement ? 'COMPLETED' : 'IN PROGRESS',
      official: caseData?.courtCase?.judge_name || '—',
      description: `${hearings.length} hearing(s) conducted. Latest: ${latest.hearing_type || 'Hearing'} — ${latest.remarks || 'No remarks'}.`,
    });
  }

  // Stage 5: Judgement
  if (judgement && judgement.verdict !== 'Pending') {
    stages.push({
      title: 'Stage 5: Judgement & Verdict',
      date: judgement.date ? judgement.date.toUpperCase() : '—',
      status: 'COMPLETED',
      official: caseData?.courtCase?.judge_name || '—',
      description: `Verdict: ${judgement.verdict}. ${judgement.punishment || ''}`.trim(),
    });
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-8 h-8 border-2 border-white/10 border-t-victim-accent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-margin-page space-y-xl animate-fade-in max-w-5xl mx-auto">
      <header className="flex justify-between items-end">
        <div>
          <p className="font-label-caps text-label-caps text-victim-accent font-bold mb-xs tracking-[0.3em]">EXTENDED TRACKING VIEW</p>
          <h1 className="text-display-lg text-on-surface font-black">Full Case Timeline</h1>
          <p className="text-body-md text-on-surface-variant">Detailed audit log of all judicial and administrative actions.</p>
        </div>
        <div className="flex gap-md p-md bg-slate-900 border border-slate-800 rounded-xl">
          <div className="flex items-center gap-md">
            <span className="text-body-sm text-slate-500 uppercase font-bold tracking-widest">Notifications</span>
            <div className="w-12 h-6 bg-victim-accent/20 rounded-full relative cursor-pointer border border-victim-accent/30">
              <div className="absolute right-1 top-1 w-4 h-4 bg-victim-accent rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Timeline Visual */}
      <div className="bg-surface-container border border-outline-variant rounded-xl p-xl shadow-2xl">
        <CaseTimeline currentStage={currentStage} />
      </div>

      <div className="space-y-lg">
        <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest">Stage Details & Documentation</h3>
        
        {stages.length === 0 ? (
          <div className="bg-surface-container border border-outline-variant rounded-xl p-xl text-center">
            <span className="material-symbols-outlined text-4xl text-slate-500 mb-2">info</span>
            <p className="text-[13px] text-slate-500">No case data linked to your profile yet.</p>
          </div>
        ) : (
          <div className="space-y-md">
            {stages.map((stage, idx) => (
              <div key={idx} className={stage.status === 'UPCOMING' ? 'opacity-50' : ''}>
                <StageCard {...stage} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CaseTracker;
