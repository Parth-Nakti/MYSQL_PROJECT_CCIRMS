import React from 'react';

const StatusBadge = ({ status }) => {
  const getStyles = (s) => {
    const statusLower = s?.toLowerCase();
    switch (statusLower) {
      case 'active':
      case 'investigation':
        return {
          wrapper: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
          dot: 'bg-blue-500 animate-pulse'
        };
      case 'pending':
      case 'charge-sheeted':
        return {
          wrapper: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
          dot: 'bg-amber-500'
        };
      case 'trial':
      case 'in-trial':
        return {
          wrapper: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
          dot: 'bg-purple-500'
        };
      case 'chargesheet-filed':
      case 'verified':
        return {
          wrapper: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
          dot: 'bg-emerald-500'
        };
      case 'closed':
        return {
          wrapper: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
          dot: 'bg-slate-500'
        };
      case 'dismissed':
        return {
          wrapper: 'bg-red-500/10 text-red-400 border-red-500/20',
          dot: 'bg-red-500'
        };
      default:
        return {
          wrapper: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
          dot: 'bg-slate-500'
        };
    }
  };

  const styles = getStyles(status);

  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold border ${styles.wrapper}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`}></span>
      <span className="uppercase tracking-widest leading-none mt-[1px]">{status}</span>
    </span>
  );
};

export default StatusBadge;
