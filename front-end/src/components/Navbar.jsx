import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

const Navbar = () => {
  const { user, role } = useAuthStore();
  const navigate = useNavigate();

  return (
    <nav className="h-16 bg-[#121212] border-b border-slate-800 flex items-center justify-between px-lg fixed top-0 right-0 left-0 z-50">
      <div className="flex items-center gap-xl flex-1">
        <h1 className="text-blue-600 font-black uppercase text-title-sm tracking-widest"> JusticeSystem </h1>
        
        <div className="relative max-w-md w-full hidden md:block">
          <span className="material-symbols-outlined absolute left-sm top-1/2 -translate-y-1/2 text-slate-500">search</span>
          <input 
            type="text" 
            placeholder="Search records, cases, or personnel..."
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-md py-sm text-body-sm text-on-surface outline-none focus:border-blue-600 transition-all"
          />
        </div>
      </div>

      <div className="flex items-center gap-lg">
        <button className="text-slate-400 hover:text-white transition-colors">
          <span className="material-symbols-outlined">notifications</span>
        </button>
        <button className="text-slate-400 hover:text-white transition-colors">
          <span className="material-symbols-outlined">apps</span>
        </button>
        
        <div className="h-8 w-[1px] bg-slate-800 mx-sm"></div>

        <div className="flex items-center gap-md cursor-pointer group" onClick={() => navigate('/settings')}>
          <div className="text-right hidden sm:block">
            <p className="text-body-sm font-bold text-on-surface leading-none group-hover:text-blue-400 transition-colors">{user?.name || 'Anonymous User'}</p>
            <p className="text-[10px] text-blue-500 uppercase font-bold tracking-wider mt-1">{role}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-600/40 flex items-center justify-center text-blue-500 font-bold group-hover:bg-blue-600/30 group-hover:border-blue-500 transition-all">
            {user?.name?.charAt(0) || 'U'}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
