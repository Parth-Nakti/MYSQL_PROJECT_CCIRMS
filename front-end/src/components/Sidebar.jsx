import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

const SidebarLink = ({ to, icon, label }) => (
  <NavLink
    to={to}
    end={to.endsWith('/') || to === '/police' || to === '/court' || to === '/victim' || to === '/admin'}
    className={({ isActive }) => `
      flex items-center gap-md px-6 py-4 transition-all duration-200
      ${isActive 
        ? 'bg-blue-600/10 text-blue-500 border-l-4 border-blue-600' 
        : 'text-slate-400 hover:bg-slate-800/40 hover:text-white hover:translate-x-1'}
    `}
  >
    <span className="material-symbols-outlined">{icon}</span>
    <span className="text-body-md font-medium">{label}</span>
  </NavLink>
);

const Sidebar = () => {
  const { role } = useAuthStore();

  const renderLinks = () => {
    switch (role) {
      case 'officer':
        return (
          <>
            <SidebarLink to="/police" icon="dashboard" label="Dashboard" />
            <SidebarLink to="/police/fir" icon="description" label="FIR List" />
            <SidebarLink to="/police/evidence" icon="inventory_2" label="Evidence Log" />
            <SidebarLink to="/police/calendar" icon="calendar_month" label="Court Calendar" />
          </>
        );
      case 'judge':
        return (
          <>
            <SidebarLink to="/court" icon="dashboard" label="Dashboard" />
            <SidebarLink to="/court/cases" icon="gavel" label="Case Files" />
            <SidebarLink to="/court/judgements" icon="history_edu" label="Judgements" />
            <SidebarLink to="/court/hearings" icon="calendar_month" label="Court Calendar" />
          </>
        );
      case 'victim':
        return (
          <>
            <SidebarLink to="/victim" icon="dashboard" label="Dashboard" />
            <SidebarLink to="/victim/track" icon="track_changes" label="Case Tracker" />
          </>
        );
      case 'admin':
        return (
          <>
            <SidebarLink to="/admin/users" icon="person_add" label="User Management" />
          </>
        );
      default:
        return null;
    }
  };

  return (
    <aside className="w-64 bg-[#1E293B] border-r border-slate-700 h-screen fixed left-0 top-0 z-40 flex flex-col pt-16">
      <div className="flex-1 py-lg overflow-y-auto">
        <div className="px-lg mb-md">
          <h2 className="text-label-caps text-blue-500 font-bold">Justice Portal</h2>
          <p className="text-[10px] text-slate-500 uppercase tracking-tighter">{role} access mode</p>
        </div>
        <nav className="flex flex-col">
          {renderLinks()}
        </nav>
      </div>

      <div className="p-md border-t border-slate-700 flex flex-col gap-xs">
        <SidebarLink to="/settings" icon="settings" label="Settings" />
      </div>
    </aside>
  );
};

export default Sidebar;
