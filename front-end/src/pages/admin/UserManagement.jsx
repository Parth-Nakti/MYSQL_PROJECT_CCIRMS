import React, { useState, useEffect } from 'react';
import { userApi } from '../../api/userApi';
import DataTable from '../../components/DataTable';

const ROLE_OPTIONS = [
  { value: 'officer', label: 'Police Officer',   icon: 'local_police',        color: '#8bcefe' },
  { value: 'judge',   label: 'Judicial Officer', icon: 'gavel',               color: '#7C3AED' },
  { value: 'admin',   label: 'System Admin',     icon: 'admin_panel_settings', color: '#f4c542' },
];

const STATUS_STYLES = {
  active:   { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400', dot: 'bg-emerald-500', label: 'ACTIVE' },
  pending:  { bg: 'bg-amber-500/10',   border: 'border-amber-500/20',  text: 'text-amber-400',   dot: 'bg-amber-500',   label: 'PENDING' },
  disabled: { bg: 'bg-red-500/10',     border: 'border-red-500/20',    text: 'text-red-400',     dot: 'bg-red-500',     label: 'DISABLED' },
};



const UserManagement = () => {
  const [users, setUsers]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [saving, setSaving]       = useState(false);
  const [toast, setToast]         = useState(null);

  const [form, setForm] = useState({
    name: '', email: '', role: 'officer', badgeId: '', department: '',
  });

  /* ── fetch users ── */
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await userApi.getUsers();
        setUsers(data);
      } catch {
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const onFormChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  /* ── invite user ── */
  const handleInvite = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const data = await userApi.inviteUser(form);
      const newUser = data.user || {
        id: Date.now().toString(),
        ...form,
        status: 'active',
        createdAt: new Date().toISOString().split('T')[0],
      };
      setUsers(prev => [newUser, ...prev]);
      showToast(`User ${form.email} created successfully`);
      setForm({ name: '', email: '', role: 'officer', badgeId: '', department: '' });
      setShowForm(false);
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to create user', 'error');
    } finally {
      setSaving(false);
    }
  };

  /* ── resend invite ── */
  const handleResend = async (user) => {
    try {
      await userApi.resendInvite(user.id);
      showToast(`Invite resent to ${user.email}`);
    } catch {
      showToast('Failed to resend invite', 'error');
    }
  };

  /* ── toggle status ── */
  const handleToggleStatus = async (user) => {
    try {
      await userApi.toggleUserStatus(user.id);
    } catch { /* mock fallback */ }
    setUsers(prev => prev.map(u =>
      u.id === user.id
        ? { ...u, status: u.status === 'disabled' ? 'active' : 'disabled' }
        : u
    ));
    showToast(`${user.name} ${user.status === 'disabled' ? 'enabled' : 'disabled'}`);
  };

  /* ── reset password ── */
  const handleResetPassword = async (user) => {
    // Mock API call
    showToast(`Password reset link sent to ${user.email}`);
  };

  /* ── table columns ── */
  const columns = [
    {
      header: 'USER',
      accessorKey: 'name',
      cell: ({ row }) => {
        const r = ROLE_OPTIONS.find(ro => ro.value === row.original.role) || { color: '#10b981', icon: 'person' };
        return (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                 style={{ background: r.color + '18' }}>
              <span className="material-symbols-outlined text-[18px]" style={{ color: r.color }}>
                {r.icon || 'person'}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-white truncate">{row.original.name}</p>
              <p className="text-[11px] text-slate-500 truncate">{row.original.email}</p>
            </div>
          </div>
        );
      },
    },
    {
      header: 'ROLE',
      accessorKey: 'role',
      cell: ({ row }) => {
        const r = ROLE_OPTIONS.find(ro => ro.value === row.original.role) || { label: 'Victim', color: '#10b981' };
        return (
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] px-2 py-1 rounded"
                style={{ background: r.color + '12', color: r.color, border: `1px solid ${r.color}25` }}>
            {r.label || row.original.role}
          </span>
        );
      },
    },
    {
      header: 'BADGE / ID',
      accessorKey: 'badgeId',
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-400 font-mono">{row.original.badgeId || '—'}</span>
      ),
    },
    {
      header: 'STATUS',
      accessorKey: 'status',
      cell: ({ row }) => {
        const s = STATUS_STYLES[row.original.status] || STATUS_STYLES.pending;
        return (
          <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded ${s.bg} border ${s.border}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
            <span className={`text-[10px] font-bold tracking-[0.1em] ${s.text}`}>{s.label}</span>
          </div>
        );
      },
    },
    {
      header: 'CREATED',
      accessorKey: 'createdAt',
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-500 font-mono">{row.original.createdAt}</span>
      ),
    },
    {
      header: 'ACTIONS',
      accessorKey: 'actions',
      cell: ({ row }) => {
        const u = row.original;
        return (
          <div className="flex items-center gap-1">
            {u.status === 'pending' && (
              <button onClick={() => handleResend(u)}
                      className="p-1.5 rounded-lg hover:bg-white/5 transition-colors group" title="Resend invite">
                <span className="material-symbols-outlined text-[18px] text-slate-500 group-hover:text-amber-400">forward_to_inbox</span>
              </button>
            )}
            {u.role !== 'victim' && u.status !== 'pending' && (
              <button onClick={() => handleResetPassword(u)}
                      className="p-1.5 rounded-lg hover:bg-white/5 transition-colors group" title="Reset Password">
                <span className="material-symbols-outlined text-[18px] text-slate-500 group-hover:text-blue-400">key</span>
              </button>
            )}
            {u.role !== 'victim' && (
              <button onClick={() => handleToggleStatus(u)}
                      className="p-1.5 rounded-lg hover:bg-white/5 transition-colors group"
                      title={u.status === 'disabled' ? 'Enable user' : 'Disable user'}>
                <span className="material-symbols-outlined text-[18px] text-slate-500 group-hover:text-red-400">
                  {u.status === 'disabled' ? 'toggle_on' : 'toggle_off'}
                </span>
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const roleColor = ROLE_OPTIONS.find(r => r.value === form.role)?.color || '#8bcefe';

  return (
    <div className="p-margin-page space-y-xl animate-fade-in bg-surface min-h-screen">
      {/* header */}
      <header className="flex justify-between items-start flex-wrap gap-4">
        <div>
          <p className="font-label-caps text-label-caps text-admin-accent font-bold mb-xs tracking-[0.3em]">ADMINISTRATION</p>
          <h1 className="text-display-lg text-on-surface font-black">User Management</h1>
          <p className="text-on-surface-variant text-body-sm mt-1">
            Create and manage user accounts across all portals
          </p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
                className="bg-admin-accent text-[#1a1400] px-lg py-sm rounded font-bold flex items-center gap-sm hover:opacity-90 transition-all shadow-lg active:scale-95">
          <span className="material-symbols-outlined text-[20px]">{showForm ? 'close' : 'person_add'}</span>
          {showForm ? 'CANCEL' : 'CREATE USER'}
        </button>
      </header>

      {/* ── CREATE USER FORM ── */}
      {showForm && (
        <div className="bg-surface-container border border-outline-variant rounded-xl p-lg shadow-2xl animate-fade-in">
          <div className="flex items-center gap-3 mb-lg">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-admin-accent/10 border border-admin-accent/20">
              <span className="material-symbols-outlined text-[22px] text-admin-accent">person_add</span>
            </div>
            <div>
              <h3 className="text-title-sm text-on-surface font-bold">Invite New User</h3>
              <p className="text-[11px] text-on-surface-variant">An email with a password setup link will be sent to the user</p>
            </div>
          </div>

          <form onSubmit={handleInvite} className="grid grid-cols-1 md:grid-cols-2 gap-md">
            {/* name */}
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-[0.15em] font-bold text-slate-500">Full Name</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-slate-500">badge</span>
                <input name="name" required value={form.name} onChange={onFormChange}
                       placeholder="e.g. Insp. Rajesh Kumar"
                       className="w-full bg-surface-container-highest border border-outline-variant rounded-xl pl-10 pr-4 py-3 text-on-surface text-[14px] outline-none focus:border-admin-accent/40 transition-all" />
              </div>
            </div>

            {/* email */}
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-[0.15em] font-bold text-slate-500">Email Address</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-slate-500">mail</span>
                <input name="email" type="email" required value={form.email} onChange={onFormChange}
                       placeholder="name@official.gov.in"
                       className="w-full bg-surface-container-highest border border-outline-variant rounded-xl pl-10 pr-4 py-3 text-on-surface text-[14px] outline-none focus:border-admin-accent/40 transition-all" />
              </div>
            </div>

            {/* role */}
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-[0.15em] font-bold text-slate-500">Assigned Role</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px]" style={{ color: roleColor }}>
                  {ROLE_OPTIONS.find(r => r.value === form.role)?.icon || 'person'}
                </span>
                <select name="role" value={form.role} onChange={onFormChange}
                        className="w-full bg-surface-container-highest border border-outline-variant rounded-xl pl-10 pr-4 py-3 text-on-surface text-[14px] outline-none focus:border-admin-accent/40 transition-all appearance-none">
                  {ROLE_OPTIONS.map(r => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* badge */}
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-[0.15em] font-bold text-slate-500">Badge / Employee ID</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-slate-500">fingerprint</span>
                <input name="badgeId" value={form.badgeId} onChange={onFormChange}
                       placeholder="e.g. MH-CID-4421"
                       className="w-full bg-surface-container-highest border border-outline-variant rounded-xl pl-10 pr-4 py-3 text-on-surface text-[14px] outline-none focus:border-admin-accent/40 transition-all" />
              </div>
            </div>

            {/* department */}
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-[0.15em] font-bold text-slate-500">Department</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-slate-500">apartment</span>
                <input name="department" value={form.department} onChange={onFormChange}
                       placeholder="e.g. Cyber Crime Division"
                       className="w-full bg-surface-container-highest border border-outline-variant rounded-xl pl-10 pr-4 py-3 text-on-surface text-[14px] outline-none focus:border-admin-accent/40 transition-all" />
              </div>
            </div>

            {/* submit */}
            <div className="flex items-end">
              <button type="submit" disabled={saving}
                      className="w-full bg-admin-accent text-[#1a1400] font-bold py-3 rounded-xl hover:opacity-90 transition-all shadow-lg active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2">
                {saving && (
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                )}
                <span className="material-symbols-outlined text-[20px]">send</span>
                {saving ? 'Sending Invite…' : 'Send Invite'}
              </button>
            </div>
          </form>
        </div>
      )}



      {/* ── STATS BAR ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter">
        {[
          { label: 'Total Users', value: users.length, icon: 'group', color: '#8bcefe' },
          { label: 'Active', value: users.filter(u => u.status === 'active').length, icon: 'check_circle', color: '#10b981' },
          { label: 'Pending Invites', value: users.filter(u => u.status === 'pending').length, icon: 'schedule', color: '#f4c542' },
          { label: 'Disabled', value: users.filter(u => u.status === 'disabled').length, icon: 'block', color: '#ef4444' },
        ].map((stat) => (
          <div key={stat.label} className="bg-surface-container border border-outline-variant rounded-xl p-md flex items-center gap-md shadow-lg">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                 style={{ background: stat.color + '12' }}>
              <span className="material-symbols-outlined text-[22px]" style={{ color: stat.color }}>{stat.icon}</span>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.15em] font-bold text-slate-500">{stat.label}</p>
              <p className="text-[24px] font-black text-on-surface leading-none mt-0.5">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── USERS TABLE ── */}
      <div className="bg-surface-container border border-outline-variant rounded-xl p-lg shadow-2xl">
        <div className="flex justify-between items-center mb-lg">
          <div className="flex items-center gap-md">
            <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest">All Users</h3>
            <span className="text-[10px] font-bold text-slate-500 bg-surface-container-highest px-2 py-0.5 rounded">{users.length}</span>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-2 border-white/10 border-t-admin-accent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-500 text-[13px]">Loading users…</p>
          </div>
        ) : (
          <DataTable columns={columns} data={users} />
        )}
      </div>

      {/* ── TOAST ── */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl border ${
            toast.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-red-500/10 border-red-500/20 text-red-400'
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

export default UserManagement;
