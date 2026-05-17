import React from 'react';

const stages = ['FIR', 'Chargesheet', 'Case Filed', 'Hearings', 'Judgement'];

const CaseTimeline = ({ currentStage, lastUpdate }) => {
  const currentIndex = stages.indexOf(currentStage);

  return (
    <div className="w-full py-xl space-y-lg">
      <div className="relative flex justify-between items-center px-xl">
        {/* Background Line */}
        <div className="absolute left-xl right-xl h-1 bg-slate-800 top-1/2 -translate-y-1/2 -z-10">
          <div 
            className="h-full bg-victim-accent shadow-[0_0_12px_rgba(16,185,129,0.5)] transition-all duration-700"
            style={{ width: `${(currentIndex / (stages.length - 1)) * 100}%` }}
          ></div>
        </div>

        {stages.map((stage, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;
          const isUpcoming = index > currentIndex;

          return (
            <div key={stage} className="flex flex-col items-center gap-sm relative group">
              <div className={`
                w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 border-2
                ${isCompleted ? 'bg-victim-accent border-victim-accent text-white shadow-[0_0_10px_rgba(16,185,129,0.3)]' : 
                  isCurrent ? 'w-12 h-12 bg-surface-container border-victim-accent text-victim-accent shadow-[0_0_20px_rgba(16,185,129,0.5)] scale-110' : 
                  'bg-slate-800 border-slate-700 text-slate-500'}
              `}>
                <span className="material-symbols-outlined text-[20px]">
                  {isCompleted ? 'check' : isCurrent ? 'gavel' : 'pending'}
                </span>
              </div>
              <span className={`font-label-caps text-[10px] uppercase tracking-[0.2em] transition-colors duration-500
                ${isCurrent ? 'text-victim-accent font-black' : 'text-slate-500'}
              `}>
                {stage}
              </span>
            </div>
          );
        })}
      </div>

      {lastUpdate && (
        <div className="mx-xl p-md border-l-4 border-victim-accent bg-victim-accent/5 rounded-r italic text-body-sm text-on-surface-variant animate-fade-in">
          "{lastUpdate}"
        </div>
      )}
    </div>
  );
};

export default CaseTimeline;
