import BrandLogo from '../../components/BrandLogo.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowLeft, Check, ChevronDown, CircleAlert, FileText, Image as ImageIcon,
  LayoutDashboard, LogOut, Mail, MessageSquare, Moon, Plus, Save, Search, Settings,
  ShieldCheck, Sun, Trash2, Users, X, ExternalLink, Eye, Pencil, UploadCloud
} from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { useTheme } from '../../theme/ThemeProvider.jsx';

export function Notice({ notice, clear }) {
  if (!notice) return null;
  return <div className={`admin-notice ${notice.type || 'info'}`} role="status">
    {notice.type === 'error' ? <CircleAlert size={17}/> : <Check size={17}/>}
    <span>{notice.message}</span><button onClick={clear} aria-label="Dismiss"><X size={15}/></button>
  </div>;
}

export function Login({ onLogin }) {
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [otp,setOtp] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { await onLogin(email,password,otp); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <div className="admin-login-wrap"><form className="admin-login" onSubmit={submit}>
    <Link to="/" className="admin-back"><ArrowLeft size={15}/> Back to website</Link>
    <BrandLogo className="admin-login-mark" alt="Kartik Gurve logo"/><span className="eyebrow">PRIVATE WORKSPACE</span>
    <h1>Welcome <em>back.</em></h1><p>Sign in to manage your writing and website.</p>
    <label>Email address<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>
    <label>Authenticator code (if enabled)<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,''))}/></label>
    {error && <div className="admin-inline-error">{error}</div>}
    <button className="button button-dark" disabled={busy}>{busy ? 'Signing in…' : 'Sign in securely'} <ShieldCheck size={16}/></button>
    <small>Administrator access only. Public registration is disabled.</small>
  </form></div>;
}

export function Stat({ label, value, icon: Icon, tone='' }) {
  return <div className="admin-stat"><div className={`admin-stat-icon ${tone}`}><Icon size={18}/></div><span>{label}</span><strong>{value ?? '—'}</strong></div>;
}

export function Empty({ title, detail }) {
  return <div className="admin-empty"><div><FileText size={22}/></div><strong>{title}</strong><p>{detail}</p></div>;
}
