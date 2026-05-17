import React, { useState, useEffect, useMemo } from 'react';
import DataTable from '../../components/DataTable';
import axiosClient from '../../api/axiosClient';

const VERDICT_OPTIONS = ['All', 'Guilty', 'Acquitted', 'Pending'];

const JudgementsList = () => {
  const [judgements, setJudgements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterVerdict, setFilterVerdict] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await axiosClient.get('/judgement');
        setJudgements(Array.isArray(data) ? data : []);
      } catch { setJudgements([]); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const filteredData = useMemo(() => {
    return judgements.filter(j => {
      const matchVerdict = filterVerdict === 'All' || j.verdict === filterVerdict;
      const matchSearch = (j.case_id || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (j.id || '').toLowerCase().includes(searchTerm.toLowerCase());
      return matchVerdict && matchSearch;
    });
  }, [judgements, filterVerdict, searchTerm]);

  const columns = [
    { 
      header: 'Judgement ID', 
      accessorKey: 'id',
      cell: ({ row }) => <span className="font-mono text-[13px] text-blue-400 font-bold">{row.original.id}</span>
    },
    { 
      header: 'Date', 
      accessorKey: 'date',
      cell: ({ row }) => <span className="text-slate-300 text-[13px] font-mono">{row.original.date}</span>
    },
    { 
      header: 'Case ID', 
      accessorKey: 'case_id',
      cell: ({ row }) => <span className="font-mono text-[13px] text-purple-400 font-bold">{row.original.case_id}</span>
    },
    { 
      header: 'Case Type', 
      accessorKey: 'case_type',
      cell: ({ row }) => (
        <span className="bg-slate-800 text-[10px] font-bold px-sm py-1 rounded-lg uppercase tracking-tighter border border-slate-700">
          {row.original.case_type}
        </span>
      )
    },
    { 
      header: 'Verdict', 
      accessorKey: 'verdict',
      cell: ({ row }) => {
        const v = row.original.verdict;
        let colorClass = 'bg-slate-500/10 text-slate-400 border-slate-500/20';
        if (v === 'Guilty') colorClass = 'bg-red-500/10 text-red-400 border-red-500/20';
        if (v === 'Acquitted') colorClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
        if (v === 'Pending') colorClass = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
        
        return (
          <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest border ${colorClass}`}>
            {v}
          </span>
        );
      }
    },
    { 
      header: 'Punishment / Details', 
      accessorKey: 'punishment',
      cell: ({ row }) => <span className="text-white text-[13px]">{row.original.punishment}</span>
    }
  ];

  return (
    <div className="p-margin-page space-y-xl animate-fade-in bg-surface min-h-screen">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-display-lg text-on-surface font-black">Judgements Registry</h1>
          <p className="text-body-md text-on-surface-variant">View and filter official court verdicts and sentencing</p>
        </div>
      </header>

      {/* ── Filter Bar ── */}
      <div className="flex flex-col md:flex-row gap-md p-md bg-surface-container rounded-xl border border-outline-variant items-center justify-between shadow-sm">
        <div className="flex items-center w-full md:w-96 bg-background rounded-lg border border-outline-variant px-md focus-within:border-[#7C3AED] transition-colors">
          <span className="material-symbols-outlined text-on-surface-variant mr-sm">search</span>
          <input 
            type="text" 
            placeholder="Search by Judgement ID or Case ID..." 
            className="w-full bg-transparent text-body-md text-on-surface outline-none py-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-md w-full md:w-auto">
          <select 
            className="w-full md:w-48 bg-background text-body-md text-on-surface border border-outline-variant rounded-lg px-md py-sm outline-none focus:border-[#7C3AED]"
            value={filterVerdict}
            onChange={(e) => setFilterVerdict(e.target.value)}
          >
            {VERDICT_OPTIONS.map(opt => (
              <option key={opt} value={opt}>{opt === 'All' ? 'All Verdicts' : opt}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable columns={columns} data={filteredData} loading={loading} />
    </div>
  );
};

export default JudgementsList;
