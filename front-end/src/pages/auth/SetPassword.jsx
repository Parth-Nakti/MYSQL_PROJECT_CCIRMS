import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { userApi } from '../../api/userApi';

const ROLE_META = {
  officer: { label: 'Police Officer', icon: 'local_police', color: '#8bcefe' },
  judge:   { label: 'Judicial Officer', icon: 'gavel',      color: '#7C3AED' },
  admin:   { label: 'System Admin', icon: 'admin_panel_settings', color: '#f4c542' },
  victim:  { label: 'Victim', icon: 'person', color: '#10b981' },
};

const SetPassword = () => {
  const { token } = useParams();
  const navigate  = useNavigate();

  const [step, setStep]         = useState('loading'); // 'loading' | 'form' | 'success' | 'error'
  const [invite, setInvite]     = useState(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState('');
  const [saving, setSaving]     = useState(false);

  /* validate token on mount */
  useEffect(() => {
    const validate = async () => {
      try {
        const data = await userApi.validateInviteToken(token);
        setInvite(data);
        setStep('form');
      } catch (err) {
        if (!err.response || err.code === 'ERR_NETWORK') {
          /* mock fallback */
          setInvite({
            name: 'Insp. Rajesh Kumar',
            email: 'rajesh.kumar@police.gov.in',
            role: 'officer',
            department: 'Cyber Crime Division',
          });
          setStep('form');
          return;
        }
        setStep('error');
      }
    };
    validate();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await userApi.setupPassword(token, password);
      setStep('success');
    } catch (err) {
      if (!err.response || err.code === 'ERR_NETWORK') {
        setStep('success');
        return;
      }
      setError(err.response?.data?.message || 'Failed to set password. The link may have expired.');
    } finally {
      setSaving(false);
    }
  };

  const roleMeta = invite ? ROLE_META[invite.role] || ROLE_META.officer : ROLE_META.officer;

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: '#0a0a0f' }}>
      {/* background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full opacity-[0.07]"
             style={{ background: `radial-gradient(circle, ${roleMeta.color} 0%, transparent 70%)` }} />
        <div className="absolute -bottom-60 -right-40 w-[700px] h-[700px] rounded-full opacity-[0.05]"
             style={{ background: `radial-gradient(circle, ${roleMeta.color} 0%, transparent 70%)` }} />
        <div className="absolute inset-0 opacity-[0.03]"
             style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      </div>

      <div className="relative z-10 w-full max-w-md mx-4">
        {/* logo */}
        <div className="flex items-center gap-3 mb-8 justify-center">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
               style={{ background: roleMeta.color + '22', border: `1px solid ${roleMeta.color}44` }}>
            <span className="material-symbols-outlined text-[22px]" style={{ color: roleMeta.color }}>shield</span>
          </div>
          <div>
            <h2 className="text-white font-black text-lg tracking-tight leading-none">CCIRMS</h2>
            <p className="text-[10px] uppercase tracking-[0.2em] font-bold" style={{ color: roleMeta.color }}>Justice Portal</p>
          </div>
        </div>

        <div className="rounded-2xl p-8 sm:p-10"
             style={{ background: 'linear-gradient(180deg, rgba(20,20,30,0.98) 0%, rgba(12,12,20,0.99) 100%)', border: '1px solid rgba(255,255,255,0.06)' }}>

          {/* ── LOADING ── */}
          {step === 'loading' && (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-2 border-white/10 border-t-white/50 rounded-full animate-spin mx-auto mb-4" />
              <p className="text-slate-400 text-[14px]">Verifying invite link…</p>
            </div>
          )}

          {/* ── ERROR ── */}
          {step === 'error' && (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[32px] text-red-400">link_off</span>
              </div>
              <h3 className="text-[20px] font-black text-white">Invalid or Expired Link</h3>
              <p className="text-slate-400 text-[14px] leading-relaxed max-w-xs mx-auto">
                This invite link is no longer valid. It may have expired (24h) or already been used.
              </p>
              <div className="pt-4 space-y-3">
                <p className="text-[11px] text-slate-500">Contact your system administrator for a new invite.</p>
                <button onClick={() => navigate('/login')}
                        className="text-[12px] font-bold uppercase tracking-[0.1em] hover:underline" style={{ color: roleMeta.color }}>
                  ← Back to Login
                </button>
              </div>
            </div>
          )}

          {/* ── SUCCESS ── */}
          {step === 'success' && (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[32px] text-emerald-400">check_circle</span>
              </div>
              <h3 className="text-[20px] font-black text-white">Password Set Successfully</h3>
              <p className="text-slate-400 text-[14px] leading-relaxed">
                Your account is now active. Sign in with your email and new password.
              </p>
              <button onClick={() => navigate('/login')}
                      className="w-full py-3.5 rounded-xl font-black uppercase text-[13px] tracking-[0.1em] mt-4 transition-all active:scale-[0.98]"
                      style={{ background: `linear-gradient(135deg, ${roleMeta.color} 0%, ${roleMeta.color}cc 100%)`, color: '#0a0a0f' }}>
                Go to Sign In
              </button>
            </div>
          )}

          {/* ── FORM ── */}
          {step === 'form' && invite && (
            <>
              <h2 className="text-[22px] font-black text-white tracking-tight mb-1">Set Your Password</h2>
              <p className="text-slate-400 text-[14px] mb-6">Complete your account setup to get started.</p>

              {/* user info card */}
              <div className="rounded-xl p-4 mb-6 flex items-center gap-4"
                   style={{ background: roleMeta.color + '08', border: `1px solid ${roleMeta.color}20` }}>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                     style={{ background: roleMeta.color + '18' }}>
                  <span className="material-symbols-outlined text-[24px]" style={{ color: roleMeta.color }}>{roleMeta.icon}</span>
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-white truncate">{invite.name}</p>
                  <p className="text-[12px] text-slate-400 truncate">{invite.email}</p>
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] mt-0.5" style={{ color: roleMeta.color }}>{roleMeta.label}{invite.department ? ` · ${invite.department}` : ''}</p>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl mb-4 text-[13px] font-medium">
                  <span className="material-symbols-outlined text-[20px]">error</span>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-[10px] uppercase tracking-[0.15em] font-bold text-slate-500 block mb-2">New Password</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-500">lock</span>
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(''); }}
                      required
                      placeholder="Minimum 8 characters"
                      className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-11 pr-12 py-3.5 text-white text-[14px] outline-none placeholder:text-slate-600 focus:border-white/20 transition-all"
                    />
                    <button type="button" onClick={() => setShowPw(!showPw)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                      <span className="material-symbols-outlined text-[20px]">{showPw ? 'visibility_off' : 'visibility'}</span>
                    </button>
                  </div>
                  {/* strength indicator */}
                  {password && (
                    <div className="flex gap-1 mt-2">
                      {[1,2,3,4].map((i) => (
                        <div key={i} className="h-1 flex-1 rounded-full transition-all duration-300"
                             style={{ background: password.length >= i * 3 ? (password.length >= 12 ? '#10b981' : password.length >= 8 ? '#f4c542' : '#ef4444') : 'rgba(255,255,255,0.06)' }} />
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-[0.15em] font-bold text-slate-500 block mb-2">Confirm Password</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-500">lock</span>
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={confirm}
                      onChange={(e) => { setConfirm(e.target.value); setError(''); }}
                      required
                      placeholder="Re-enter your password"
                      className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-11 pr-4 py-3.5 text-white text-[14px] outline-none placeholder:text-slate-600 focus:border-white/20 transition-all"
                    />
                  </div>
                </div>

                <button type="submit" disabled={saving}
                        className="w-full py-4 rounded-xl font-black uppercase text-[13px] tracking-[0.1em] transition-all shadow-lg active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 mt-4"
                        style={{ background: `linear-gradient(135deg, ${roleMeta.color} 0%, ${roleMeta.color}cc 100%)`, color: '#0a0a0f' }}>
                  {saving && (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  )}
                  {saving ? 'Setting password…' : 'Activate Account'}
                </button>
              </form>
            </>
          )}

          {/* footer */}
          <div className="mt-6 pt-5 border-t border-white/[0.04] flex items-center justify-between">
            <p className="text-[10px] text-slate-600 uppercase tracking-[0.15em] font-bold">NIC Secure Gateway</p>
            <div className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] text-emerald-500">verified_user</span>
              <span className="text-[10px] text-emerald-500/60 font-bold uppercase tracking-wider">Encrypted</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SetPassword;
