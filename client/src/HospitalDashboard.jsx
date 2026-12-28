import React, { useEffect, useState } from 'react';
import { Activity, Bell, CheckCircle2, ClipboardList, Clock, Droplet, Hospital, Plus, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from './i18n.jsx';

const groups = ['A+','A−','B+','B−','AB+','AB−','O+','O−'];
const components = ['Whole blood','Red cells','Platelets','Plasma'];
const key = 'lifelink-hospital-demo-v1';
const statusLabel = s => s.toLowerCase().replace(/^./, x => x.toUpperCase()).replace('_', ' ');
function initialData() {
  const now = Date.now();
  return {
    inventory: groups.flatMap((group, i) => components.map((component, j) => ({
      group, component, units: 4 + ((i * 3 + j * 2) % 13)
    }))),
    cases: [
      { id: 'DEMO-1001', group: 'O−', component: 'Whole blood', units: 3, priority: 'Critical', status: 'ROUTED', createdAt: now - 120000 },
      { id: 'DEMO-1002', group: 'B+', component: 'Platelets', units: 4, priority: 'Urgent', status: 'ROUTED', createdAt: now - 300000 },
      { id: 'DEMO-1003', group: 'A+', component: 'Plasma', units: 2, priority: 'Urgent', status: 'IN_PROGRESS', createdAt: now - 900000, acknowledgedAt: now - 780000 },
      { id: 'DEMO-1004', group: 'O+', component: 'Red cells', units: 2, priority: 'Urgent', status: 'FULFILLED', createdAt: now - 1800000, acknowledgedAt: now - 1620000 },
      { id: 'DEMO-1005', kind: 'DONATION', component: 'Cornea', priority: 'Urgent', status: 'ROUTED', createdAt: now - 60000 }
    ],
    history: []
  };
}
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    return saved?.inventory && saved?.cases && saved?.history ? saved : initialData();
  } catch { return initialData(); }
}
function timeLabel(time) { return new Date(time).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }); }

export default function HospitalDashboard() {
  const { t: translateTab } = useI18n();
  const [data, setData] = useState(load);
  const [tab, setTab] = useState('Overview');
  const [filter, setFilter] = useState('All');
  const [draft, setDraft] = useState(null);
  const [notice, setNotice] = useState('');
  const [componentFilter, setComponentFilter] = useState('Whole blood');
  const [now, setNow] = useState(Date.now);
  const [demoDelay, setDemoDelay] = useState(300);
  function commit(next) {
    setData(next);
    try { localStorage.setItem(key, JSON.stringify(next)); }
    catch { setNotice('Local storage is unavailable. Changes will last for this session.'); }
  }
  useEffect(() => {
    function sync(e) {
      if (e.key !== key || !e.newValue) return;
      try { setData(JSON.parse(e.newValue)); setNotice('Hospital demo updated in another tab.'); } catch {}
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const due = data.cases.filter(c => c.status === 'ROUTED' && now - c.createdAt >= demoDelay * 1000);
    if (!due.length) return;
    const ids = new Set(due.map(c => c.id));
    commit({ ...data, cases: data.cases.map(c => ids.has(c.id) ? { ...c, status: 'ESCALATED' } : c),
      history: [...due.map(c => ({ text: c.id + ' · Escalated to next demo institution', at: now })), ...data.history] });
    setNotice('Unacknowledged demo alerts escalated to the next institution.');
  }, [now, data, demoDelay]);
  function simulate() {
    const now = Date.now();
    const item = { id: 'DEMO-' + now, group: groups[Math.floor(Math.random() * groups.length)],
      component: 'Whole blood', units: 2, priority: 'Urgent', status: 'ROUTED', createdAt: now };
    commit({ ...data, cases: [item, ...data.cases], history: [{ text: 'Incoming alert ' + item.id, at: now }, ...data.history] });
    setNotice('New simulated blood alert received.');
  }
  function simulateDonation() {
    const now = Date.now();
    const item = { id: 'DEMO-' + now, kind: 'DONATION', component: 'Organ enquiry', priority: 'Urgent', status: 'ROUTED', createdAt: now };
    commit({ ...data, cases: [item, ...data.cases], history: [{ text: 'Donation enquiry ' + item.id, at: now }, ...data.history] });
    setNotice('New simulated donation enquiry received.');
  }
  function advance(id, status) {
    const now = Date.now();
    commit({ ...data, cases: data.cases.map(c => c.id === id ? {
      ...c, status, ...(status === 'ACKNOWLEDGED' && { acknowledgedAt: now })
    } : c), history: [{ text: id + ' · ' + statusLabel(status), at: now }, ...data.history] });
    setNotice('Case updated to ' + statusLabel(status) + '.');
  }
  const incoming = data.cases.filter(c => c.status === 'ROUTED');
  const active = data.cases.filter(c => ['ROUTED','ACKNOWLEDGED','IN_PROGRESS'].includes(c.status));
  const answered = data.cases.filter(c => c.acknowledgedAt);
  const average = answered.length ? Math.round(answered.reduce((sum, c) => sum + (c.acknowledgedAt - c.createdAt) / 60000, 0) / answered.length) : null;
  function renderCases(cases) {
    return cases.length ? <div className="case-list">{cases.map(c => <article className="case-card" key={c.id}>
      <div className="case-heading"><span className={'priority-tag ' + (c.priority === 'Critical' ? 'critical' : '')}>{c.priority}</span>
        <span className="status-tag">{statusLabel(c.status)}</span></div>
      <h3>{c.kind === 'DONATION' ? c.component : c.group + ' · ' + c.component}</h3>
      <p>{c.kind === 'DONATION' ? 'Coordinator assistance' : c.units + ' units'} · {c.id}</p><small><Clock size={13}/> {timeLabel(c.createdAt)}</small>
      {c.status === 'ROUTED' && <small>Escalation in {Math.max(0, Math.ceil((c.createdAt + demoDelay * 1000 - now) / 1000))}s</small>}
      {c.status === 'ROUTED' && <button className="secondary" onClick={() => advance(c.id, 'ACKNOWLEDGED')}><CheckCircle2 size={16}/> Acknowledge</button>}
      {c.status === 'ACKNOWLEDGED' && <button className="secondary" onClick={() => advance(c.id, 'IN_PROGRESS')}>Start coordination</button>}
      {c.status === 'IN_PROGRESS' && <button className="secondary" onClick={() => advance(c.id, c.kind === 'DONATION' ? 'CLOSED' : 'FULFILLED')}>{c.kind === 'DONATION' ? 'Close enquiry' : 'Mark fulfilled'}</button>}
    </article>)}</div> : <div className="notice">No cases in this view.</div>;
  }
  return <div className="shell dashboard">
    <div className="dashboard-heading"><div><div className="kicker">HOSPITAL WORKSPACE</div><h1>{translateTab('Hospital dashboard')}</h1>
      <p><Hospital size={17}/> Demo Bengaluru Health Centre</p></div>
      <div className="form-actions"><button className="secondary" onClick={simulate}><Plus size={17}/> Simulate blood alert</button>
        <button className="secondary" onClick={simulateDonation}><Plus size={17}/> Simulate donation enquiry</button></div></div>
    <div className="demo-notice">Demonstration workspace · All cases and inventory here are fictional and saved on this device. Live hospital access is unavailable.</div>
    <label className="demo-timer">Demo escalation delay <select value={demoDelay} onChange={e => setDemoDelay(Number(e.target.value))}>
      <option value={30}>30 seconds</option><option value={60}>1 minute</option><option value={300}>5 minutes</option></select></label>
    {notice && <div className="dashboard-notice" role="status"><Bell size={17}/> {notice}
      <button onClick={() => setNotice('')} aria-label="Dismiss notification">×</button></div>}
    <nav className="dashboard-tabs" aria-label="Dashboard sections">{['Overview','Incoming alerts','Inventory','Cases'].map(t =>
      <button key={t} className={tab === t ? 'selected' : ''} onClick={() => setTab(t)}>{translateTab(t)}{t === 'Incoming alerts' && incoming.length > 0 && <b>{incoming.length}</b>}</button>)}</nav>
    {tab === 'Overview' && <>
      <div className="dashboard-stats">
        {[[Bell, incoming.length, 'Awaiting acknowledgement'],[ClipboardList, active.length, 'Active cases'],[Droplet, data.inventory.reduce((sum, i) => sum + i.units, 0), 'Reported units'],[Activity, average == null ? '—' : average + ' min', 'Avg. response time']].map(([Icon, value, label]) =>
          <div className="dashboard-stat" key={label}><span><Icon size={20}/></span><b>{value}</b><small>{label}</small></div>)}
      </div>
      <div className="dashboard-section-title"><h2>Incoming alerts</h2><button onClick={() => setTab('Incoming alerts')}>View alerts</button></div>
      {renderCases([...incoming].sort((a,b) => Number(b.priority === 'Critical') - Number(a.priority === 'Critical') || a.createdAt-b.createdAt))}
    </>}
    {tab === 'Incoming alerts' && <><div className="dashboard-section-title"><h2>Incoming alerts</h2></div>
      {renderCases([...incoming].sort((a,b) => Number(b.priority === 'Critical') - Number(a.priority === 'Critical') || a.createdAt-b.createdAt))}</>}
    {tab === 'Cases' && <><div className="dashboard-section-title"><h2>Case tracking</h2>
      <label>Status <select value={filter} onChange={e => setFilter(e.target.value)}>{['All','ROUTED','ACKNOWLEDGED','IN_PROGRESS','FULFILLED','CLOSED','ESCALATED'].map(s => <option key={s} value={s}>{s === 'All' ? s : statusLabel(s)}</option>)}</select></label></div>
      {renderCases(data.cases.filter(c => filter === 'All' || c.status === filter))}
      {data.history.length > 0 && <div className="info-block"><h2>Recent activity</h2>{data.history.map((h,i) => <p key={i}>{timeLabel(h.at)} · {h.text}</p>)}</div>}</>}
    {tab === 'Inventory' && <><div className="dashboard-section-title"><h2>Blood inventory</h2>
      <label>Component <select value={componentFilter} onChange={e => setComponentFilter(e.target.value)}>{components.map(c => <option key={c}>{c}</option>)}</select></label></div>
      <div className="inventory-table">{(draft || data.inventory).filter(i => i.component === componentFilter).map(i => <label key={i.group + i.component}>
        <span className="blood-chip"><Droplet size={15}/> {i.group}</span><span>{i.component}</span>
        <input type="number" min="0" max="100000" aria-label={i.group + ' ' + i.component + ' units'} value={i.units} onChange={e => {
          const units = Number(e.target.value);
          if (Number.isInteger(units) && units >= 0 && units <= 100000) setDraft((draft || data.inventory).map(r => r.group === i.group && r.component === i.component ? { ...r, units } : r));
        }}/></label>)}</div>
      <div className="form-actions"><button className="primary" disabled={!draft} onClick={() => {
        commit({ ...data, inventory: draft, history: [{ text: 'Demo inventory updated', at: Date.now() }, ...data.history] });
        setDraft(null); setNotice('Demo inventory saved locally.');
      }}><Save size={16}/> Save demo inventory</button><button className="secondary" disabled={!draft} onClick={() => setDraft(null)}>Discard edits</button></div>
    </>}
    <div className="page-links"><Link to="/">Back to home</Link></div>
  </div>;
}
