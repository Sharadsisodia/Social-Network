import React, { useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import api, { setAuthToken } from '../api/axiosInstance';
import '../styles/forms.css';
import '../styles/main.css';
import { Mail, Lock, LogIn, AlertCircle, Zap } from 'lucide-react';

function isTokenValid(token) {
  if (!token) return false;
  try {
    const decoded = jwtDecode(token);
    if (!decoded.exp) return true;
    return decoded.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export default function LoginForm({ onLoggedIn }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('access');
    if (token && !isTokenValid(token)) {
      localStorage.removeItem('access');
      localStorage.removeItem('refresh');
      setAuthToken(null);
    }
  }, []);

  function handleChange(e) {
    setForm({...form, [e.target.name]: e.target.value});
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post('/login/', form);
      const tokens = res.data.data || res.data;
      localStorage.setItem('access', tokens.access);
      localStorage.setItem('refresh', tokens.refresh);
      setAuthToken(tokens.access);
      onLoggedIn && onLoggedIn();
    } catch (err) {
      const msg = err.response && err.response.data ? JSON.stringify(err.response.data) : err.message;
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container fade-in-up" style={{ maxWidth: '920px', padding: '36px 20px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 420px', gap: '24px', alignItems: 'stretch' }}>
        <div style={{ padding: '30px 26px', display:'flex', flexDirection:'column', gap: '14px', justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 56, height: 56, borderRadius: '50%', display:'flex', alignItems:'center', justifyContent:'center',
              background: 'linear-gradient(90deg,#7c3aed,#06b6d4)', boxShadow: '0 8px 30px rgba(7,10,20,0.6)'
            }}>
              <Zap size={28} color="white" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 20 }}>SocialHub</h2>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.9)' }}>A modern, friendly social experience</div>
            </div>
          </div>

          <div style={{ marginTop: 12, color: 'rgba(255,255,255,0.95)', fontSize: 28, fontWeight: 700, lineHeight: 1.05 }}>
            Welcome back — sign in to continue
          </div>
          <div style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>
            Quick, fluid, and delightful conversations. Your feed awaits.
          </div>
        </div>

        <div style={{ padding: '18px' }}>
          <div className="form" style={{ padding: 24 }}>
            <form onSubmit={handleSubmit}>
              <div style={{ display:'flex', justifyContent:'center', marginBottom: 14 }}>
                <div style={{ width: 68, height: 68, borderRadius: 999, background: 'linear-gradient(90deg,#8b5cf6,#06b6d4)', display:'flex', alignItems:'center', justifyContent:'center', boxShadow: '0 12px 30px rgba(99,102,241,0.14)' }}>
                  <LogIn color="white" />
                </div>
              </div>

              <div>
                <label>
                  <div style={{ display:'flex', alignItems:'center', gap: 8 }}>
                    <Mail size={14} />
                    Email address
                  </div>
                </label>
                <input name="email" type="email" className="input" placeholder="you@example.com" value={form.email} onChange={handleChange} required />
              </div>

              <div style={{paddingTop:'10px'}}>
                <label>
                  <div style={{ display:'flex', alignItems:'center', gap: 8 }}>
                    <Lock size={14} />
                    Password
                  </div>
                </label>
                <input name="password" type="password" className="input" placeholder="Your password" value={form.password} onChange={handleChange} required />
              </div>

              {error && (
                <div className="error" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertCircle size={18} />
                  <span>{error ? 'Invalid email or password' : ''}</span>
                </div>
              )}

              <div style={{ display: 'flex', gap: 12, marginTop: 8, paddingTop:'10px'}}>
                <button type="submit" className="primary" disabled={loading} style={{ flex: 1 }}>
                  {loading ? 'Signing in…' : 'Sign In'}
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: 12 }}>
                <a className="small text-muted" href="/signup">Create account</a>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
