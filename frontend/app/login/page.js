'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState('phone'); // phone | otp | register
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState(params.get('role') || 'BUYER');
  const [language, setLanguage] = useState('en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [devOtp, setDevOtp] = useState('');

  async function sendOtp(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('http://localhost:5000/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setDevOtp(String(data.otp || ''));
      setStep('otp');
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  async function verifyOtp(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('http://localhost:5000/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp, role, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        // New user — needs to enter name
        if (data.message === 'Name required for new registration') {
          setLoading(false);
          setStep('register');
          return;
        }
        throw new Error(data.message);
      }
      // Existing user — logged in
      localStorage.setItem('sf_token', data.token);
      localStorage.setItem('sf_user', JSON.stringify(data.user));
      redirectByRole(data.user.role);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  async function register(e) {
    e.preventDefault();
    if (!name.trim()) { setError('Please enter your name'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('http://localhost:5000/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp, name: name.trim(), role, language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      localStorage.setItem('sf_token', data.token);
      localStorage.setItem('sf_user', JSON.stringify(data.user));
      redirectByRole(data.user.role);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  function redirectByRole(r) {
    const dest = { FARMER: '/farmer', BUYER: '/buyer', ADMIN: '/admin', FIELD_AGENT: '/farmer' };
    router.push(dest[r] || '/buyer');
  }

  const stepIndex = { phone: 0, otp: 1, register: 2 }[step];

  const subtitles = {
    phone: 'Enter your mobile number to get started',
    otp: 'Enter the OTP sent to your phone',
    register: 'Almost there! Tell us your name',
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        {/* Header */}
        <div className="auth-card-header">
          <div className="auth-logo">&#127807;</div>
          <div className="auth-title">SmartFarmer</div>
          <div className="auth-subtitle">{subtitles[step]}</div>
        </div>

        {/* Body */}
        <div className="auth-card-body">
          {/* Step dots */}
          <div className="step-indicator">
            {[0, 1, 2].map(i => (
              <div
                key={i}
                className={`step-dot ${i === stepIndex ? 'active' : i < stepIndex ? 'done' : ''}`}
              />
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="alert alert-error" style={{ marginBottom: 20 }}>
              {error}
            </div>
          )}

          {/* Dev OTP hint */}
          {devOtp && step === 'otp' && (
            <div className="dev-otp-box">
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
                  Dev Mode — Your OTP
                </div>
                <div className="dev-otp-code">{devOtp}</div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={() => setOtp(devOtp)}
              >
                Auto-fill
              </button>
            </div>
          )}

          {/* Step 1: Phone + Role */}
          {step === 'phone' && (
            <form onSubmit={sendOtp}>
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>
                  I am a
                </div>
                <div className="role-selector">
                  <button
                    type="button"
                    className={`role-option ${role === 'BUYER' ? 'selected' : ''}`}
                    onClick={() => setRole('BUYER')}
                  >
                    <div className="role-icon">&#128722;</div>
                    <div className="role-label">Buyer</div>
                    <div className="role-desc">Buy fresh produce</div>
                  </button>
                  <button
                    type="button"
                    className={`role-option ${role === 'FARMER' ? 'selected' : ''}`}
                    onClick={() => setRole('FARMER')}
                  >
                    <div className="role-icon">&#127807;</div>
                    <div className="role-label">Farmer</div>
                    <div className="role-desc">Sell your harvest</div>
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Mobile Number</label>
                <div className="input-icon-wrap">
                  <span className="input-icon">&#128222;</span>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    required
                    style={{ paddingLeft: 42 }}
                  />
                </div>
              </div>

              <button className="btn btn-primary btn-block btn-lg" disabled={loading}>
                {loading ? 'Sending OTP...' : 'Send OTP'}
              </button>

              <p style={{ textAlign: 'center', marginTop: 16, fontSize: '0.8rem', color: 'var(--muted)' }}>
                By continuing, you agree to our terms of service
              </p>
            </form>
          )}

          {/* Step 2: OTP */}
          {step === 'otp' && (
            <form onSubmit={verifyOtp}>
              <p style={{ fontSize: '0.88rem', color: 'var(--muted)', marginBottom: 20 }}>
                Sent to <strong style={{ color: 'var(--text)' }}>{phone}</strong>
              </p>

              <div className="form-group">
                <label>Enter 6-digit OTP</label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="000000"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
                  required
                  style={{
                    letterSpacing: '0.4em',
                    fontSize: '1.6rem',
                    fontWeight: 800,
                    textAlign: 'center',
                    padding: '14px 16px',
                    fontFamily: 'monospace',
                  }}
                  autoFocus
                />
              </div>

              <button className="btn btn-primary btn-block btn-lg" disabled={loading || otp.length !== 6}>
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>

              <div className="divider">or</div>

              <button
                type="button"
                className="btn btn-ghost btn-block"
                onClick={() => { setStep('phone'); setOtp(''); setError(''); setDevOtp(''); }}
              >
                &#8592; Change phone number
              </button>
            </form>
          )}

          {/* Step 3: Register (new user) */}
          {step === 'register' && (
            <form onSubmit={register}>
              <div className="alert alert-info" style={{ marginBottom: 20 }}>
                &#127881; Welcome! You are creating a new account as a <strong>{role === 'FARMER' ? 'Farmer' : 'Buyer'}</strong>.
              </div>

              <div className="form-group">
                <label>Your Full Name *</label>
                <div className="input-icon-wrap">
                  <span className="input-icon">&#128100;</span>
                  <input
                    type="text"
                    placeholder="e.g. Ravi Kumar"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                    autoFocus
                    style={{ paddingLeft: 42 }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Preferred Language</label>
                <select value={language} onChange={e => setLanguage(e.target.value)}>
                  <option value="en">English</option>
                  <option value="ta">Tamil &#2980;&#2990;&#3007;&#2996;&#3021;</option>
                  <option value="hi">Hindi &#2361;&#2367;&#2344;&#2381;&#2342;&#2368;</option>
                  <option value="te">Telugu &#3108;&#3142;&#3122;&#3137;&#3095;&#3137;</option>
                  <option value="kn">Kannada &#3221;&#3240;&#3277;&#3240;&#3233;</option>
                </select>
              </div>

              <button className="btn btn-primary btn-block btn-lg" disabled={loading || !name.trim()}>
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="auth-wrap">
        <div className="loading-center"><div className="spinner" /></div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
