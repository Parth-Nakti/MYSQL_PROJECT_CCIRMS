import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { settingsApi } from '../../api/settingsApi';
import { userApi } from '../../api/userApi';
import { useNavigate } from 'react-router-dom';

const Settings = () => {
  const { role, user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  /* ── Fetch profile on mount ── */
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await userApi.getProfile();
        setProfile(data);
      } catch (err) {
        console.error('Failed to load profile:', err);
      } finally {
        setProfileLoading(false);
      }
    };
    fetchProfile();
  }, []);

  /* ── PASSWORD STATE ── */
  const [pwForm, setPwForm] = useState({ old: '', new: '', confirm: '' });

  /* ── ADMIN STATE ── */
  const [sysConfig, setSysConfig] = useState({ policeStations: [], courts: [], offenseTypes: [] });

  useEffect(() => {
    if (role === 'admin') {
      settingsApi.getSystemConfig().then(setSysConfig).catch(() => {});
    }
  }, [role]);

  /* ── HANDLERS ── */
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (pwForm.new !== pwForm.confirm) return showToast('Passwords do not match', 'error');
    if (pwForm.new.length < 6) return showToast('Password must be at least 6 characters', 'error');
    setLoading(true);
    try {
      await settingsApi.updatePassword({ oldPassword: pwForm.old, newPassword: pwForm.new });
      showToast('Password updated successfully');
      setPwForm({ old: '', new: '', confirm: '' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update password', 'error');
    } finally {
      setLoading(false);
    }
  };

  /* ── ROLE CONFIG ── */
  const roleConfig = {
    officer: { label: 'Police Officer', color: '#8bcefe', icon: 'local_police' },
    judge:   { label: 'Judicial Officer', color: '#7C3AED', icon: 'gavel' },
    victim:  { label: 'Victim / Complainant', color: '#10b981', icon: 'person' },
    admin:   { label: 'System Administrator', color: '#f4c542', icon: 'admin_panel_settings' },
  };
  const rc = roleConfig[role] || roleConfig.admin;

  /* ── TABS ── */
  const TABS = [
    { id: 'profile', label: 'My Profile', icon: 'person' },
    { id: 'password', label: 'Change Password', icon: 'key' },
    ...(role === 'admin' ? [{ id: 'systemConfig', label: 'System Configuration', icon: 'account_tree' }] : []),
  ];

  return (
    <div className="p-margin-page space-y-xl animate-fade-in bg-surface min-h-screen pb-32">
      <header className="mb-lg">
        <p className="font-label-caps text-label-caps text-blue-500 font-bold mb-xs tracking-[0.3em]">PORTAL SETTINGS</p>
        <h1 className="text-display-lg text-on-surface font-black">Settings</h1>
      </header>

      <div className="flex flex-col md:flex-row gap-xl">
        {/* SIDEBAR TABS */}
        <div className="w-full md:w-64 shrink-0 flex flex-col gap-1">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-[13px] font-bold transition-all text-left ${
                  isActive ? 'bg-blue-600/10 text-blue-500 border border-blue-500/20' : 'text-slate-400 hover:bg-surface-container-highest hover:text-white border border-transparent'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
                {tab.label}
              </button>
            );
          })}

          <div className="mt-6 pt-4 border-t border-outline-variant">
            <button
              onClick={() => { logout(); navigate('/login'); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13px] font-bold text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all text-left"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              Sign Out
            </button>
          </div>
        </div>

        {/* CONTENT AREA */}
        <div className="flex-1 max-w-3xl">

          {/* ── PROFILE TAB ── */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Profile Card */}
              <div className="bg-surface-container border border-outline-variant rounded-2xl p-xl shadow-lg">
                {profileLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                  </div>
                ) : (
                  <>
                    {/* Header with avatar */}
                    <div className="flex items-center gap-6 mb-8">
                      <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-3xl font-black shrink-0"
                           style={{ background: rc.color + '20', border: `2px solid ${rc.color}40`, color: rc.color }}>
                        {profile?.name?.charAt(0) || 'U'}
                      </div>
                      <div>
                        <h2 className="text-xl font-black text-white">{profile?.name || 'Unknown'}</h2>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="material-symbols-outlined text-[16px]" style={{ color: rc.color }}>{rc.icon}</span>
                          <span className="text-[12px] font-bold uppercase tracking-wider" style={{ color: rc.color }}>{rc.label}</span>
                        </div>
                        <p className="text-[13px] text-slate-400 mt-1">{profile?.email}</p>
                      </div>
                    </div>

                    {/* Profile Details Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <ProfileField label="Full Name" value={profile?.name} icon="badge" />
                      <ProfileField label="Email Address" value={profile?.email} icon="mail" />
                      <ProfileField label="Role" value={rc.label} icon={rc.icon} color={rc.color} />
                      <ProfileField label="User ID" value={`#${profile?.id}`} icon="tag" />

                      {/* Role-specific fields */}
                      {role === 'officer' && profile?.rank && (
                        <ProfileField label="Officer Rank" value={profile.rank} icon="military_tech" color="#8bcefe" />
                      )}
                      {role === 'officer' && profile?.stationName && (
                        <ProfileField label="Police Station" value={profile.stationName} icon="location_city" color="#8bcefe" />
                      )}
                      {role === 'judge' && profile?.designation && (
                        <ProfileField label="Designation" value={profile.designation} icon="workspace_premium" color="#7C3AED" />
                      )}
                      {role === 'judge' && profile?.courtName && (
                        <ProfileField label="Court" value={profile.courtName} icon="account_balance" color="#7C3AED" />
                      )}
                      {role === 'victim' && profile?.linkedId && (
                        <ProfileField label="Victim ID" value={`VIC-${profile.linkedId}`} icon="fingerprint" color="#10b981" />
                      )}
                      {role === 'admin' && (
                        <ProfileField label="Access Level" value="Full System Access" icon="shield" color="#f4c542" />
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ── PASSWORD TAB ── */}
          {activeTab === 'password' && (
            <div className="bg-surface-container border border-outline-variant rounded-2xl p-xl shadow-lg">
              <h2 className="text-title-md font-bold text-white mb-6">Change Password</h2>
              <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md">
                <div>
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block mb-2">Current Password</label>
                  <input type="password" required value={pwForm.old} onChange={e => setPwForm({...pwForm, old: e.target.value})}
                         className="w-full bg-surface-container-highest border border-outline-variant rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block mb-2">New Password</label>
                  <input type="password" required value={pwForm.new} onChange={e => setPwForm({...pwForm, new: e.target.value})}
                         className="w-full bg-surface-container-highest border border-outline-variant rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block mb-2">Confirm New Password</label>
                  <input type="password" required value={pwForm.confirm} onChange={e => setPwForm({...pwForm, confirm: e.target.value})}
                         className="w-full bg-surface-container-highest border border-outline-variant rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-blue-500" />
                </div>
                <button type="submit" disabled={loading} className="mt-4 bg-blue-600 text-white font-bold py-3 px-6 rounded-xl hover:bg-blue-500 transition-all disabled:opacity-50">
                  {loading ? 'Saving...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}

          {/* ── ADMIN: SYSTEM CONFIG (Read-Only) ── */}
          {activeTab === 'systemConfig' && (
            <div className="bg-surface-container border border-outline-variant rounded-2xl p-xl shadow-lg">
              <h2 className="text-title-md font-bold text-white mb-2">System Configuration</h2>
              <p className="text-slate-400 text-[13px] mb-6">Current system configuration (read-only, managed via database).</p>

              <div className="space-y-6">
                <ConfigList label="Registered Police Stations" items={sysConfig.policeStations} icon="local_police" color="#8bcefe" />
                <ConfigList label="Registered Courts" items={sysConfig.courts} icon="account_balance" color="#7C3AED" />
                <ConfigList label="Offense Type Categories" items={sysConfig.offenseTypes} icon="warning" color="#f59e0b" />
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ── TOAST ── */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl border ${
            toast.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'
          }`}>
            <span className="material-symbols-outlined text-[20px]">
              {toast.type === 'success' ? 'check_circle' : 'error'}
            </span>
            <p className="text-[13px] font-bold">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

/* ── Profile Field Component ── */
const ProfileField = ({ label, value, icon, color = '#94a3b8' }) => (
  <div className="flex items-center gap-3 p-4 bg-surface-container-highest border border-outline-variant rounded-xl">
    <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
         style={{ background: color + '15', border: `1px solid ${color}30` }}>
      <span className="material-symbols-outlined text-[20px]" style={{ color }}>{icon}</span>
    </div>
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-widest font-bold text-slate-500">{label}</p>
      <p className="text-[14px] font-bold text-white truncate">{value || '—'}</p>
    </div>
  </div>
);

/* ── Config List Component ── */
const ConfigList = ({ label, items, icon, color }) => (
  <div>
    <div className="flex items-center gap-2 mb-3">
      <span className="material-symbols-outlined text-[18px]" style={{ color }}>{icon}</span>
      <label className="text-[11px] uppercase tracking-widest font-bold text-slate-400">{label}</label>
    </div>
    <div className="flex flex-wrap gap-2">
      {items && items.length > 0 ? items.map((item, i) => (
        <span key={i} className="px-3 py-1.5 rounded-lg text-[12px] font-bold border"
              style={{ background: color + '10', borderColor: color + '25', color }}>
          {item}
        </span>
      )) : (
        <span className="text-[13px] text-slate-500">No items configured</span>
      )}
    </div>
  </div>
);

export default Settings;
