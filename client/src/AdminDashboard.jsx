import React, { useEffect, useState } from 'react';
import { Activity, AlertCircle, Building2, ClipboardList, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from './i18n.jsx';

const storageKey = 'lifelink-admin-demo-v1';
function initial() {
  return { institutions: [
    { id: 1, name: 'Demo Bengaluru Health Centre', city: 'Bengaluru', status: 'VERIFIED' },
    { id: 2, name: 'Demo Pune Medical Centre', city: 'Pune', status: 'PENDING' },
    { id: 3, name: 'Demo City Blood Bank', city: 'Bengaluru', status: 'PENDING' }
  ], complaints: [{ id: 1, text: 'Demo directory contact needs updating', status: 'OPEN' }],
  alerts: [{ id: 1, text: 'Demo critical blood request awaiting acknowledgement', priority: 'Critical' },
    { id: 2, text: 'Demo tissue enquiry awaiting coordinator', priority: 'Urgent' }],
  privacyMode: true, audit: [] };
}
function load() {
  try { return JSON.parse(localStorage.getItem(storageKey) || 'null') || initial(); } catch { return initial(); }
}
export default function AdminDashboard() {
  const { t } = useI18n();
  const [demo, setDemo] = useState(load);
  const [tab, setTab] = useState('Overview');
  const [summary, setSummary] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch('/api/analytics/summary').then(r => { if (!r.ok) throw Error(); return r.json(); }).then(setSummary).catch(() => setFailed(true));
  }, []);
  function change(patch, action) {
    const next = { ...demo, ...patch, audit: [{ action, at: Date.now() }, ...demo.audit] };
    setDemo(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
  }
  function verify(id, status) {
    change({ institutions: demo.institutions.map(h => h.id === id ? { ...h, status } : h) },
      'Institution ' + id + ' marked ' + status.toLowerCase());
  }
  return <div className="shell dashboard">
    <div className="dashboard-heading"><div><div className="kicker">PLATFORM ADMINISTRATION</div><h1>{t('Admin dashboard')}</h1>
      <p><ShieldCheck size={17}/> Coordination oversight</p></div></div>
    <div className="demo-notice">Administrative actions below use fictional local data. Live administration requires authenticated access.</div>
    <nav className="dashboard-tabs" aria-label="Admin sections">{['Overview','Institutions','Alerts','Complaints','Audit log','Privacy'].map(s =>
      <button className={tab === s ? 'selected' : ''} onClick={() => setTab(s)} key={s}>{t(s)}</button>)}</nav>
    {tab === 'Overview' && <>
      <div className="dashboard-section-title"><h2>Coordination analytics</h2><span>Last 30 days</span></div>
      {failed && <div className="notice">Database analytics are currently unavailable.</div>}
      {!failed && !summary && <p>Loading analytics…</p>}
      {summary && <>{summary.demoData && <p className="form-hint">Includes demonstration records.</p>}
        <div className="dashboard-stats">{[[ClipboardList,summary.blood.total,'Blood requests'],[AlertCircle,summary.blood.unresolved,'Unresolved blood requests'],
          [Building2,summary.donation.unresolved,'Unresolved donation enquiries'],[Activity,summary.donation.averageResponseMinutes == null ? '—' : summary.donation.averageResponseMinutes + ' min','Avg. donation response']].map(([Icon,value,label]) =>
          <div className="dashboard-stat" key={label}><span><Icon size={20}/></span><b>{value}</b><small>{label}</small></div>)}</div>
        <div className="info-block"><h2>Response times</h2><p>Blood requests · {summary.blood.averageResponseMinutes == null ? 'No acknowledgements' : summary.blood.averageResponseMinutes + ' min average'}</p>
          <p>Donation enquiries · {summary.donation.averageResponseMinutes == null ? 'No acknowledgements' : summary.donation.averageResponseMinutes + ' min average'}</p></div>
      </>}
    </>}
    {tab === 'Institutions' && <div className="case-list">{demo.institutions.map(h => <article className="case-card" key={h.id}>
      <span className="status-tag">{h.status}</span><h3>{h.name}</h3><p>{h.city}</p>
      {h.status === 'PENDING' && <div className="form-actions"><button className="secondary" onClick={() => verify(h.id,'VERIFIED')}>Verify</button><button className="secondary" onClick={() => verify(h.id,'REJECTED')}>Reject</button></div>}
    </article>)}</div>}
    {tab === 'Alerts' && <div className="case-list">{demo.alerts.map(a => <article className="case-card" key={a.id}>
      <span className={'priority-tag ' + (a.priority === 'Critical' ? 'critical' : '')}>{a.priority}</span><h3>{a.text}</h3>
    </article>)}</div>}
    {tab === 'Complaints' && demo.complaints.map(c => <article className="info-block" key={c.id}><h2>{c.text}</h2><p>{c.status}</p>
      {c.status === 'OPEN' && <button className="secondary" onClick={() => change({ complaints: demo.complaints.map(x => x.id === c.id ? { ...x, status: 'RESOLVED' } : x) }, 'Complaint resolved')}>Resolve demo complaint</button>}</article>)}
    {tab === 'Audit log' && <div className="info-block"><h2>Demo audit log</h2>{demo.audit.length ? demo.audit.map((a,i) => <p key={i}>{new Date(a.at).toLocaleString()} · {a.action}</p>) : <p>No local actions yet.</p>}</div>}
    {tab === 'Privacy' && <div className="info-block"><h2>Demo privacy preference</h2><label className="check-label"><input type="checkbox" checked={demo.privacyMode} onChange={e => change({ privacyMode: e.target.checked }, 'Demo privacy preference updated')}/> Privacy mode enabled</label>
      <p>This local preference does not change server access or expose family information.</p></div>}
    <div className="page-links"><Link to="/">Back to home</Link></div>
  </div>;
}
