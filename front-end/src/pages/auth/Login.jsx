import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { userApi } from '../../api/userApi';

/* ── role meta ── */
const ROLES = [
  { value: 'officer', label: 'Police Officer',       icon: 'local_police',        color: '#8bcefe', desc: 'FIR management & evidence logging' },
  { value: 'judge',   label: 'Judicial Officer',     icon: 'gavel',               color: '#7C3AED', desc: 'Case hearings & judgements' },
  { value: 'victim',  label: 'Victim / Complainant', icon: 'person',              color: '#10b981', desc: 'Track your case progress' },
  { value: 'admin',   label: 'System Admin',         icon: 'admin_panel_settings', color: '#f4c542', desc: 'Analytics & system management' },
];

/* ── reusable input ── */
const Field = ({ label, icon, id, ...props }) => (
  <div>
    <label htmlFor={id} className="text-[10px] uppercase tracking-[0.15em] font-bold text-slate-500 block mb-2">{label}</label>
    <div className="relative">
      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-500">{icon}</span>
      <input
        id={id}
        className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-11 pr-4 py-3.5 text-white text-[14px] outline-none placeholder:text-slate-600 focus:border-white/20 transition-all duration-300"
        {...props}
      />
    </div>
  </div>
);

const Login = () => {
  const loginStore = useAuthStore((s) => s.login);
  const token      = useAuthStore((s) => s.token);
  const role       = useAuthStore((s) => s.role);
  const navigate   = useNavigate();

  const [mode, setMode]               = useState('signin');   // 'signin' | 'signup'
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState('');
  const [success, setSuccess]         = useState('');
  const [selectedRole, setSelectedRole] = useState('officer');
  const [showPassword, setShowPassword] = useState(false);

  /* ── form fields ── */
  const [form, setForm] = useState({
    email: '',
    password: '',
    // sign-up only (victim)
    firNumber: '',
    mobile: '',
    confirmPassword: '',
  });

  /* redirect if already logged in */
  useEffect(() => {
    if (token && role) {
      const path = role === 'officer' ? '/police' : role === 'judge' ? '/court' : `/${role}`;
      navigate(path, { replace: true });
    }
  }, [token, role, navigate]);

  const onChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
    setSuccess('');
  };

  const switchMode = (m) => {
    setMode(m);
    setError('');
    setSuccess('');
    if (m === 'signup') setSelectedRole('victim');
  };

  /* ── SIGN IN ── */
  const handleSignIn = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await userApi.login({
        email: form.email,
        password: form.password,
        role: selectedRole,
      });

      loginStore({
        token: response.token,
        user: response.user,
        role: response.role || selectedRole,
      });
      const currentRole = response.role || selectedRole;
      navigate(currentRole === 'officer' ? '/police' : currentRole === 'judge' ? '/court' : `/${currentRole}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  /* ── SIGN UP (Victim only) ── */
  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      setLoading(false);
      return;
    }
    if (!form.firNumber.trim()) {
      setError('FIR Number is required.');
      setLoading(false);
      return;
    }
    if (!/^\d{10}$/.test(form.mobile)) {
      setError('Enter a valid 10-digit mobile number.');
      setLoading(false);
      return;
    }

    try {
      await userApi.registerVictim({
        firNumber: form.firNumber,
        mobile: form.mobile,
        email: form.email,
        password: form.password,
      });

      setSuccess('Account created! Your FIR has been verified. You can now sign in.');
      setMode('signin');
      setSelectedRole('victim');
      setForm({ email: form.email, password: '', firNumber: '', mobile: '', confirmPassword: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. FIR number or mobile may not match our records.');
    } finally {
      setLoading(false);
    }
  };

  const activeRole = ROLES.find((r) => r.value === selectedRole);

  /* ───────────────────────── RENDER ───────────────────────── */
  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: '#0a0a0f' }}>

      {/* ── animated background ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full opacity-[0.07]"
             style={{ background: `radial-gradient(circle, ${activeRole?.color} 0%, transparent 70%)`, transition: 'background 0.8s ease' }} />
        <div className="absolute -bottom-60 -right-40 w-[700px] h-[700px] rounded-full opacity-[0.05]"
             style={{ background: `radial-gradient(circle, ${activeRole?.color} 0%, transparent 70%)`, transition: 'background 0.8s ease' }} />
        <div className="absolute inset-0 opacity-[0.03]"
             style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      </div>

      <div className="relative z-10 flex w-full max-w-[1040px] mx-md" style={{ minHeight: '620px' }}>

        {/* ═══════════ LEFT PANEL ═══════════ */}
        <div className="hidden lg:flex flex-col justify-between w-[420px] rounded-l-2xl p-10 border border-r-0"
             style={{ background: 'linear-gradient(160deg, rgba(15,15,25,0.95) 0%, rgba(10,10,18,0.98) 100%)', borderColor: 'rgba(255,255,255,0.06)' }}>

          <div>
            {/* logo */}
            <div className="flex items-center gap-3 mb-14">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                   style={{ background: activeRole?.color + '22', border: `1px solid ${activeRole?.color}44`, transition: 'all 0.5s ease' }}>
                <span className="material-symbols-outlined text-[22px]" style={{ color: activeRole?.color, transition: 'color 0.5s ease' }}>shield</span>
              </div>
              <div>
                <h2 className="text-white font-black text-lg tracking-tight leading-none">CCIRMS</h2>
                <p className="text-[10px] uppercase tracking-[0.2em] font-bold" style={{ color: activeRole?.color, transition: 'color 0.5s ease' }}>Justice Portal</p>
              </div>
            </div>

            <h1 className="text-[32px] font-black text-white leading-tight mb-4 tracking-tight">
              Criminal Case<br />
              <span style={{ color: activeRole?.color, transition: 'color 0.5s ease' }}>Information &amp; Records</span><br />
              Management
            </h1>
            <p className="text-[15px] text-slate-400 leading-relaxed max-w-[300px]">
              Unified platform for law enforcement, judiciary, victims, and administrators to manage criminal case records securely.
            </p>
          </div>

          {/* ── conditional bottom section ── */}
          {mode === 'signin' ? (
            /* role cards — sign-in mode */
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-500 mb-3">Select your portal</p>
              {ROLES.map((r) => (
                <button
                  key={r.value}
                  onClick={() => { setSelectedRole(r.value); setError(''); }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group text-left"
                  style={{
                    background: selectedRole === r.value ? r.color + '12' : 'transparent',
                    border: `1px solid ${selectedRole === r.value ? r.color + '40' : 'rgba(255,255,255,0.04)'}`,
                  }}
                >
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300"
                       style={{ background: selectedRole === r.value ? r.color + '20' : 'rgba(255,255,255,0.03)' }}>
                    <span className="material-symbols-outlined text-[20px] transition-colors duration-300"
                          style={{ color: selectedRole === r.value ? r.color : '#64748b' }}>
                      {r.icon}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-bold transition-colors duration-300"
                       style={{ color: selectedRole === r.value ? '#fff' : '#94a3b8' }}>
                      {r.label}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{r.desc}</p>
                  </div>
                  {selectedRole === r.value && (
                    <span className="material-symbols-outlined text-[18px]" style={{ color: r.color }}>check_circle</span>
                  )}
                </button>
              ))}
            </div>
          ) : (
            /* victim signup info — sign-up mode */
            <div className="space-y-5 rounded-xl p-6 border"
                 style={{ background: '#10b98108', borderColor: '#10b98120' }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-500/10 border border-emerald-500/20">
                  <span className="material-symbols-outlined text-[22px] text-emerald-400">verified_user</span>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-white">Victim Registration</p>
                  <p className="text-[11px] text-slate-400">FIR-verified self-signup</p>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  { icon: 'description', text: 'Enter your registered FIR number' },
                  { icon: 'phone_android', text: 'Verify with the mobile on your FIR' },
                  { icon: 'lock', text: 'Create a secure login password' },
                  { icon: 'track_changes', text: 'Track your case progress anytime' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[18px] text-emerald-500/60">{item.icon}</span>
                    <p className="text-[12px] text-slate-400">{item.text}</p>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-emerald-500/10">
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  <span className="text-amber-400 font-bold">Note:</span> Officers, Judges, and Admins are created by system administrators. Only victims can self-register.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ═══════════ RIGHT PANEL — Form ═══════════ */}
        <div className="flex-1 flex flex-col rounded-2xl lg:rounded-l-none lg:rounded-r-2xl p-8 sm:p-10"
             style={{
               background: 'linear-gradient(180deg, rgba(20,20,30,0.98) 0%, rgba(12,12,20,0.99) 100%)',
               border: '1px solid rgba(255,255,255,0.06)',
             }}>

          {/* mobile logo */}
          <div className="flex lg:hidden items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center"
                 style={{ background: activeRole?.color + '22', border: `1px solid ${activeRole?.color}44` }}>
              <span className="material-symbols-outlined text-[20px]" style={{ color: activeRole?.color }}>shield</span>
            </div>
            <div>
              <h2 className="text-white font-black text-base tracking-tight leading-none">CCIRMS</h2>
              <p className="text-[9px] uppercase tracking-[0.2em] font-bold" style={{ color: activeRole?.color }}>Justice Portal</p>
            </div>
          </div>

          {/* mobile role selector — sign-in only */}
          {mode === 'signin' && (
            <div className="lg:hidden mb-5">
              <label className="text-[10px] uppercase tracking-[0.15em] font-bold text-slate-500 block mb-2">Portal</label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-[14px] outline-none focus:border-blue-500 appearance-none"
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value} className="bg-[#1a1a2e]">{r.label}</option>
                ))}
              </select>
            </div>
          )}

          {/* tab switcher */}
          <div className="flex mb-6">
            {[
              { key: 'signin', label: 'Sign In' },
              { key: 'signup', label: 'Victim Sign Up' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => switchMode(tab.key)}
                className="flex-1 pb-3 text-[13px] font-bold uppercase tracking-[0.15em] transition-all duration-300 border-b-2"
                style={{
                  color: mode === tab.key ? (tab.key === 'signup' ? '#10b981' : activeRole?.color) : '#475569',
                  borderColor: mode === tab.key ? (tab.key === 'signup' ? '#10b981' : activeRole?.color) : 'rgba(255,255,255,0.04)',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* heading */}
          <div className="mb-5">
            <h2 className="text-[24px] font-black text-white tracking-tight leading-tight">
              {mode === 'signin' ? 'Welcome back' : 'Register as Victim'}
            </h2>
            <p className="text-slate-400 text-[14px] mt-1">
              {mode === 'signin'
                ? `Sign in to the ${activeRole?.label} portal`
                : 'Verify your identity with your FIR details'}
            </p>
          </div>

          {/* messages */}
          {error && (
            <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl mb-4 text-[13px] font-medium">
              <span className="material-symbols-outlined text-[20px]">error</span>
              {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-4 py-3 rounded-xl mb-4 text-[13px] font-medium">
              <span className="material-symbols-outlined text-[20px]">check_circle</span>
              {success}
            </div>
          )}

          {/* ── FORM ── */}
          <form onSubmit={mode === 'signin' ? handleSignIn : handleSignUp} className="flex-1 flex flex-col">
            <div className="space-y-4 flex-1">

              {/* ───── SIGN-UP FIELDS (Victim only) ───── */}
              {mode === 'signup' && (
                <>
                  <Field
                    id="auth-fir"
                    name="firNumber"
                    label="FIR Number"
                    icon="description"
                    type="text"
                    required
                    value={form.firNumber}
                    onChange={onChange}
                    placeholder="e.g. FIR-2024-00891"
                  />
                  <Field
                    id="auth-mobile"
                    name="mobile"
                    label="Registered Mobile Number"
                    icon="phone_android"
                    type="tel"
                    required
                    maxLength={10}
                    value={form.mobile}
                    onChange={onChange}
                    placeholder="10-digit mobile on your FIR"
                  />
                </>
              )}

              {/* ───── COMMON FIELDS ───── */}
              <Field
                id="auth-email"
                name="email"
                label="Email Address"
                icon="mail"
                type="email"
                required
                value={form.email}
                onChange={onChange}
                placeholder="name@official.gov.in"
              />

              {/* password */}
              <div>
                <label htmlFor="auth-password" className="text-[10px] uppercase tracking-[0.15em] font-bold text-slate-500 block mb-2">Password</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-500">lock</span>
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={form.password}
                    onChange={onChange}
                    placeholder="••••••••"
                    className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-11 pr-12 py-3.5 text-white text-[14px] outline-none placeholder:text-slate-600 focus:border-white/20 transition-all duration-300"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                    <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
                  </button>
                </div>
              </div>

              {/* confirm password — sign up only */}
              {mode === 'signup' && (
                <Field
                  id="auth-confirm-password"
                  name="confirmPassword"
                  label="Confirm Password"
                  icon="lock"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={form.confirmPassword}
                  onChange={onChange}
                  placeholder="••••••••"
                />
              )}

              {/* remember / forgot — sign in only */}
              {mode === 'signin' && (
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <input type="checkbox" className="w-4 h-4 rounded border-slate-600 bg-transparent accent-blue-500" />
                    <span className="text-[12px] text-slate-400 group-hover:text-slate-300 transition-colors">Remember me</span>
                  </label>
                  <button type="button" className="text-[12px] font-semibold transition-colors hover:underline"
                          style={{ color: activeRole?.color }}>
                    Forgot password?
                  </button>
                </div>
              )}
            </div>

            {/* submit */}
            <button
              id="auth-submit"
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl font-black uppercase text-[13px] tracking-[0.1em] transition-all duration-300 shadow-lg active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none mt-6 flex items-center justify-center gap-2"
              style={{
                background: mode === 'signup'
                  ? 'linear-gradient(135deg, #10b981 0%, #10b981cc 100%)'
                  : `linear-gradient(135deg, ${activeRole?.color} 0%, ${activeRole?.color}cc 100%)`,
                color: '#0a0a0f',
              }}
            >
              {loading && (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
              {loading
                ? (mode === 'signin' ? 'Authenticating…' : 'Verifying FIR & Creating Account…')
                : (mode === 'signin' ? 'Sign In to Portal' : 'Register & Verify FIR')}
            </button>
          </form>

          {/* footer */}
          <div className="mt-6 pt-5 border-t border-white/[0.04] flex items-center justify-between">
            <p className="text-[10px] text-slate-600 uppercase tracking-[0.15em] font-bold">
              Protected by NIC Secure Gateway
            </p>
            <div className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] text-emerald-500">verified_user</span>
              <span className="text-[10px] text-emerald-500/60 font-bold uppercase tracking-wider">SSL Encrypted</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
