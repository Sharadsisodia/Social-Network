import React, { useState } from 'react';
import api from '../api/axiosInstance';
import '../styles/forms.css';
import '../styles/main.css';
import { UserPlus, Mail, Lock, Calendar, Image, User, AlertCircle, CheckCircle } from 'lucide-react';


const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/jpg'];
const NAME_REGEX = /^[A-Za-z ]{3,50}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export default function SignupForm({ onSignedUp }) {
  const [form, setForm] = useState({
    full_name: '', city: '', email: '', password: '', confirm_password: '', date_of_birth: ''
  });
  const [profileFile, setProfileFile] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  function handleChange(e) {
    setForm({...form, [e.target.name]: e.target.value});
  }

  function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Only JPG and PNG images are allowed.");
      e.target.value = null;
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Profile picture must be less than 2 MB.");
      e.target.value = null;
      return;
    }

    setError(null);
    setProfileFile(file);
  }


  function validateStep() {
    if (step === 1) {
      if (!form.full_name || !form.email || !form.date_of_birth) {
        return "Enter your name, email and date of birth.";
      }

      if (!NAME_REGEX.test(form.full_name.trim())) {
        return "Full name must contain only letters and spaces (min 3 characters).";
      }

      if (!EMAIL_REGEX.test(form.email)) {
        return "Enter a valid email address.";
      }

      const dob = new Date(form.date_of_birth);
      const today = new Date();

      if (dob >= today) {
        return " Date of birth must be in the past.";
      }
    }

    if (step === 2) {
      if (!form.password || !form.confirm_password) {
        return "Set a secure password.";
      }

      if (form.password !== form.confirm_password) {
        return "Passwords do not match.";
      }

      if (form.password.length < 6) {
        return "Password must be at least 6 characters.";
      }

      if (profileFile) {
        if (!ALLOWED_IMAGE_TYPES.includes(profileFile.type)) {
          return "Only JPG and PNG images are allowed.";
        }

        if (profileFile.size > MAX_IMAGE_SIZE) {
          return "Profile picture must be less than 2 MB.";
        }
      }
    }

    return null;
  }


  async function handleSubmit(e) {
  e.preventDefault();
  setError(null);

  const v = validateStep();
  if (v) {
    setError(v);
    return;
  }

  if (step < 2) {
    setStep(step + 1);
    return;
  }

  setLoading(true);

  const data = new FormData();
  data.append('full_name', form.full_name);
  data.append('email', form.email);
  data.append('city', form.city);
  data.append('password', form.password);
  data.append('confirm_password', form.confirm_password);
  data.append('date_of_birth', form.date_of_birth);
  if (profileFile) data.append('profile_picture', profileFile);

  try {
    await api.post('/signup/', data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });

    // SUCCESS PATH
    setLoading(false);
    alert('Signup successful — please login.');
    onSignedUp && onSignedUp();

    setStep(1);
    setForm({
      full_name: '',
      email: '',
      city: '',
      password: '',
      confirm_password: '',
      date_of_birth: ''
    });
    setProfileFile(null);

  } catch (err) {
    // ERROR PATH
    setLoading(false);

    const data = err?.response?.data;

    if (data?.email) {
      setError(data.email[0]);
    } else if (data?.password) {
      setError(data.password[0]);
    } else {
      setError("Signup failed. Please check your details.");
    }
  }
}


  return (
    <div className="container fade-in-up" style={{ maxWidth: '920px', padding: '28px 16px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 520px', gap: '26px', alignItems: 'stretch' }}>
        <div style={{ padding: '26px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 56, height: 56, borderRadius: 999, background: 'linear-gradient(90deg,#7c3aed,#06b6d4)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <UserPlus color="white" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 20 }}>Join SocialHub</h2>
              <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)' }}>Create an account to join the conversation and share your moments.</p>
            </div>
          </div>

          <div style={{ marginTop: 18 }}>
            <div style={{ width: '220px', height: 8, background: 'rgba(255,255,255,0.04)', borderRadius: 10, overflow: 'hidden', marginTop: 10 }}>
              <div style={{ width: step === 1 ? '50%' : '100%', height: '100%', background: 'linear-gradient(90deg,#7c3aed,#06b6d4)' }} />
            </div>
            <div style={{ marginTop: 12 }} className="small text-muted">Step {step} of 2 — {step === 1 ? 'Account details' : 'Security & profile'}</div>
          </div>
        </div>

        <div style={{ padding: '18px' }}>
          <form className="form" onSubmit={handleSubmit} style={{ padding: 24 }}>
            {step === 1 && (
              <>
                <div>
                  <label>
                    <div style={{ display:'flex', alignItems:'center', gap: 8, paddingRight: '4px' }}>
                      <User size={14} />
                      Full name
                    </div>
                  </label>
                  <br></br>
                  <input className="input" name="full_name" value={form.full_name} onChange={handleChange} placeholder="Jane Doe" required />
                </div>

                <div>
                  <label>
                    <div style={{ display:'flex', alignItems:'center', gap: 8, paddingRight: '4px' }}>
                      <Mail size={14} />
                      Email
                    </div>
                  </label>
                  <br></br>
                  <input className="input" type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com" required />
                </div>

                {/* edding the city field */}
                <div>
                  <label>
                    <div style={{ display:'flex', alignItems:'center', gap: 8, paddingRight: '4px' }}>
                      <User size={14} />
                      City
                    </div>
                  </label>
                  <br></br>
                  <input className="input"  name="city" value={form.city} onChange={handleChange} placeholder="Delhi" required />
                </div>

                <div>
                  <label>
                    <div style={{ display:'flex', alignItems:'center', gap: 8, paddingRight: '4px' }}>
                      <Calendar size={14} />
                      Date of birth
                    </div>
                  </label>
                  <br></br>
                  <input className="input" type="date" name="date_of_birth" value={form.date_of_birth} onChange={handleChange} required />
                </div>

                <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', marginTop: 6 }}>
                  <button className="primary" type="submit">Next</button>
                  <button type="button" onClick={() => { setStep(1); setForm({ ...form, full_name: '', email: '' }); }} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.8)' }}>Clear</button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <label>
                    <div style={{ display:'flex', alignItems:'center', gap: 8, paddingRight: '4px' }}>
                      <Lock size={14} />
                      Password
                    </div>
                  </label>
                  <input className="input" name="password" type="password" value={form.password} onChange={handleChange} placeholder="Create a secure password" required />
                </div>

                <div>
                  <label>
                    <div style={{ display:'flex', alignItems:'center', gap: 8, paddingRight: '4px' }}>
                      <Lock size={14} />
                      Confirm Password
                    </div>
                  </label>
                  <input className="input" name="confirm_password" type="password" value={form.confirm_password} onChange={handleChange} placeholder="Repeat password" required />
                </div>

                <div>
                  <label>
                    <div style={{ display:'flex', alignItems:'center', gap: 8 }}>
                      <Image size={14} />
                      Profile picture
                    </div>
                  </label>
                  <br></br>
                  <input name="profile_picture" type="file" onChange={handleFile} accept="image/*" />
                  {profileFile && (
                    <div style={{
                      marginTop: '8px',
                      padding: '8px 12px',
                      background: '#e6fffa',
                      border: '1px solid #81e6d9',
                      borderRadius: '6px',
                      fontSize: '13px',
                      color: '#234e52',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}>
                      <CheckCircle size={14} />
                      {profileFile.name}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', marginTop: 6 }}>
                  <button className="primary" type="submit" disabled={loading}>
                    {loading ? 'Creating…' : 'Create account'}
                  </button>
                  <button type="button" onClick={() => setStep(1)} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.85)' }}>Back</button>
                </div>

              </>
            )}

            {error && (
              <div className="error">
                <AlertCircle size={16} />
                {error}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
