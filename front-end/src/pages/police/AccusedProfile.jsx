import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';

const AccusedProfile = () => {
  const { id } = useParams();
  const [suspect, setSuspect] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await axiosClient.get(`/accused/${id}`);
        setSuspect(data);
      } catch { /* empty */ }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-8 h-8 border-2 border-white/10 border-t-blue-500 rounded-full animate-spin" />
    </div>
  );

  if (!suspect) return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-3 text-slate-500">
      <span className="material-symbols-outlined text-4xl">person_off</span>
      <p className="text-[13px]">Accused profile not found.</p>
    </div>
  );

  return (
    <div className="p-margin-page space-y-xl animate-fade-in bg-surface min-h-screen pb-32">
      <header className="flex justify-between items-start">
        <div>
          <button onClick={() => window.history.back()} className="text-blue-500 font-label-caps uppercase tracking-widest text-[10px] hover:underline flex items-center gap-1 mb-2 bg-transparent border-none cursor-pointer">
            <span className="material-symbols-outlined text-[14px]">arrow_back</span>
            Back
          </button>
          <div className="flex items-center gap-4">
            <h1 className="text-display-lg text-on-surface font-black">{suspect.name}</h1>
            <span className={`px-3 py-1 rounded text-[12px] font-bold tracking-widest uppercase border ${
              suspect.status === 'Wanted' ? 'bg-red-500/10 text-red-500 border-red-500/20' : 
              suspect.status === 'Arrested' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 
              'bg-slate-500/10 text-slate-400 border-slate-500/20'
            }`}>
              {suspect.status}
            </span>
          </div>
          <p className="text-body-md text-on-surface-variant mt-1">Suspect Profile ID: SP-{suspect.id.padStart(5, '0')}</p>
        </div>
      </header>

      <div className="grid grid-cols-12 gap-gutter">
        {/* Left Column */}
        <div className="col-span-4 space-y-gutter">
          <div className="bg-surface-container border border-outline-variant rounded-2xl p-lg shadow-2xl flex flex-col items-center text-center">
            <div className="w-48 h-48 rounded-2xl bg-slate-800 border-4 border-slate-700 flex items-center justify-center mb-6 overflow-hidden">
              <span className="material-symbols-outlined text-[80px] text-slate-500">person</span>
            </div>
            <div className="w-full grid grid-cols-2 gap-4 text-left p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
              <div>
                <p className="font-label-caps text-[10px] uppercase text-slate-500 tracking-widest">Age / Gender</p>
                <p className="text-body-sm font-bold text-white">{suspect.details.age} • {suspect.details.gender}</p>
              </div>
              <div>
                <p className="font-label-caps text-[10px] uppercase text-slate-500 tracking-widest">Address</p>
                <p className="text-body-sm font-bold text-white">{suspect.details.address}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="col-span-8 space-y-gutter">
          <div className="bg-surface-container border border-outline-variant rounded-2xl p-xl shadow-2xl">
            <h3 className="font-label-caps text-label-caps uppercase text-blue-500 tracking-widest flex items-center gap-2 mb-lg">
              <span className="material-symbols-outlined text-[18px]">folder_special</span>
              Associated FIRs
            </h3>
            {suspect.associatedFIRs.length === 0 ? (
              <p className="text-[13px] text-slate-500 py-8 text-center">No associated FIRs found.</p>
            ) : (
              <div className="overflow-x-auto border border-outline-variant rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-highest border-b border-outline-variant">
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">FIR Number</th>
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date</th>
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Offense Type</th>
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {suspect.associatedFIRs.map((fir, idx) => (
                      <tr key={idx} className="border-b border-outline-variant/50 hover:bg-white/[0.02]">
                        <td className="p-4 text-[12px] text-blue-400 font-mono font-bold hover:underline cursor-pointer">
                           <Link to={`/police/fir/${fir.firId}`}>{fir.id}</Link>
                        </td>
                        <td className="p-4 text-[12px] text-slate-400 font-mono">{fir.date}</td>
                        <td className="p-4 text-[12px] text-white">{fir.type}</td>
                        <td className="p-4 text-[12px] text-slate-300">
                          <span className="bg-slate-700 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest">{fir.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-surface-container border border-outline-variant rounded-2xl p-xl shadow-2xl h-[400px] flex flex-col">
            <h3 className="font-label-caps text-label-caps uppercase text-blue-500 tracking-widest flex items-center gap-2 mb-lg">
              <span className="material-symbols-outlined text-[18px]">history</span>
              Criminal History Log
            </h3>
            {suspect.criminalHistory.length === 0 ? (
              <p className="text-[13px] text-slate-500 py-8 text-center flex-1 flex items-center justify-center">No criminal history records found.</p>
            ) : (
              <div className="flex-1 overflow-y-auto pr-sm custom-scrollbar relative">
                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-outline-variant z-0"></div>
                <div className="space-y-6 relative z-10">
                  {suspect.criminalHistory.map((item, idx) => (
                    <div key={idx} className="flex gap-4 items-start">
                      <div className="w-8 h-8 rounded-full bg-surface-container-highest border-2 border-outline-variant flex items-center justify-center shrink-0 mt-1">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                      </div>
                      <div className="bg-slate-800/30 border border-slate-700/50 p-md rounded-xl flex-1 hover:bg-slate-800/50 transition-colors">
                        <p className="font-mono text-[10px] text-blue-400 mb-1">{item.date}</p>
                        <p className="text-body-sm text-slate-200">{item.event}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccusedProfile;
