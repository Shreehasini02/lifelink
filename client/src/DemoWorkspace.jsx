import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Hospital, Stethoscope, Users, ClipboardList } from 'lucide-react';

const roles = [['intake','Donation intake',Users],['doctor','Doctor',Stethoscope],
  ['centre','Transplant centre',Hospital],['admin','Administrator',ClipboardList]];
const next = { ROUTED: 'ACKNOWLEDGED', ACKNOWLEDGED: 'IN_PROGRESS', IN_PROGRESS: 'CLOSED', NEEDS_REVIEW: 'CLOSED' };
export default function DemoWorkspace() {
  const [params] = useSearchParams();
  const initialRole = params.get('role');
  const [role, setRole] = useState(roles.some(([id]) => id === initialRole) ? initialRole : 'intake');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ type: 'TISSUE', city: 'Bengaluru', priority: 'URGENT', bloodGroup: 'O+', units: 2 });
  const [hospital, setHospital] = useState('BLR-1');
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const response = await fetch('/api/demo');
        if (!response.ok) throw Error('Demo unavailable.');
        const result = await response.json();
        if (active) { setData(result); setError(''); }
      } catch { if (active) setError('Demo service unavailable. Please retry.'); }
    }
    refresh();
    const timer = setInterval(refresh, 3000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  async function action(path, body) {
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/demo' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Action failed.');
      setData(result); setMessage('Demo updated.');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.name === 'units' ? Number(e.target.value) : e.target.value });
  }
  return <div className="shell dashboard">
    <div className="kicker">LIFELINK DEMONSTRATION</div>
    <div className="dashboard-heading"><div><h1>End-to-end workspace</h1><p>Choose a demo role to explore the coordination flow.</p></div><Link className="secondary" to="/">Home</Link></div>
    <div className="demo-notice">Fictional demonstration only. Role selection does not authenticate a user. Data resets when the server restarts.</div>
    <nav className="dashboard-tabs" aria-label="Demo roles">{roles.map(([id,label,Icon]) => <button key={id} className={role === id ? 'selected' : ''} onClick={() => {setRole(id);setHospital('BLR-1');setMessage('')}}><Icon size={16}/> {label}</button>)}</nav>
    {error && <p className="form-error" role="alert">{error}</p>}
    {message && <p className="dashboard-notice" role="status">{message}</p>}
    {role === 'intake' && <form className="workflow-form blood-page" onSubmit={e => {e.preventDefault();action('/cases',form)}}>
      <h2>Create a fictional case</h2><div className="form-grid">
        <label>Module<select name="type" value={form.type} onChange={change}><option value="BLOOD">Blood</option><option value="ORGAN">Organ</option><option value="TISSUE">Tissue</option></select></label>
        <label>City<select name="city" value={form.city} onChange={change}><option>Bengaluru</option><option>Pune</option></select></label>
        <label>Priority<select name="priority" value={form.priority} onChange={change}><option value="URGENT">Urgent</option><option value="CRITICAL">Critical</option></select></label>
        {form.type === 'BLOOD' && <><label>Blood group<select name="bloodGroup" value={form.bloodGroup} onChange={change}>{['A+','A−','B+','B−','AB+','AB−','O+','O−'].map(g => <option key={g}>{g}</option>)}</select></label>
          <label>Units<input name="units" type="number" min="1" max="100" required value={form.units} onChange={change}/></label></>}
      </div><button className="primary" disabled={busy}>Submit demo case <ArrowRight size={17}/></button>
    </form>}
    {data && (role === 'doctor' || role === 'centre') && <>
      <div className="dashboard-section-title"><h2>{role === 'doctor' ? 'Doctor review' : 'Transplant centre workspace'}</h2>
        <label>Institution <select value={hospital} onChange={e => setHospital(e.target.value)}>{data.institutions.filter(h => h.status === 'VERIFIED' && (role === 'doctor' || h.transplant)).map(h => <option key={h.id} value={h.id}>{h.name}</option>)}</select></label></div>
      <div className="case-list">{data.cases.filter(c => c.hospitalId === hospital && (role === 'doctor' || c.type !== 'BLOOD')).map(c => <article className="case-card" key={c.id}>
        <span className="status-tag">{c.status}</span><h3>{c.type} · {c.id}</h3><p>{c.city} · {c.priority}{c.type === 'BLOOD' && ' · ' + c.bloodGroup + ' · ' + c.units + ' units'}</p>
        {next[c.status] && <button className="secondary" disabled={busy} onClick={() => action('/cases/' + c.id + '/advance',{status:next[c.status]})}>{({ACKNOWLEDGED:'Acknowledge',IN_PROGRESS:'Start coordination',CLOSED:'Close case'})[next[c.status]]}</button>}
      </article>)}</div>
      {!data.cases.some(c => c.hospitalId === hospital && (role === 'doctor' || c.type !== 'BLOOD')) && <div className="notice">No cases for this institution. Submit a demo case from Donation intake.</div>}
    </>}
    {role === 'admin' && data && <>
      <div className="dashboard-stats">{[['Total cases',data.metrics.total],['Unresolved',data.metrics.unresolved],['Acknowledged',data.metrics.acknowledged],['Avg. response (s)',data.metrics.averageResponseSeconds ?? '—']].map(([label,value]) => <div className="dashboard-stat" key={label}><b>{value}</b><small>{label}</small></div>)}</div>
      <div className="dashboard-section-title"><h2>Institution review</h2></div><div className="case-list">{data.institutions.map(h => <article className="case-card" key={h.id}>
        <span className="status-tag">{h.status}</span><h3>{h.name}</h3><p>{h.city}</p>
        {h.status === 'PENDING' && <div className="form-actions">{['VERIFIED','REJECTED'].map(s => <button key={s} className="secondary" disabled={busy} onClick={() => action('/institutions/' + h.id + '/decision',{status:s})}>{s === 'VERIFIED' ? 'Verify' : 'Reject'}</button>)}</div>}
      </article>)}</div>
      <div className="info-block"><h2>Activity log</h2>{data.audit.length ? data.audit.map((a,i) => <p key={i}>{new Date(a.at).toLocaleTimeString()} · {a.action} {a.caseId}</p>) : <p>No activity yet.</p>}</div>
    </>}
    {role === 'intake' && data && <div className="info-block"><h2>Demo case progress</h2>{data.cases.length ? data.cases.map(c => <p key={c.id}>{c.id} · {c.type} · {c.status} · {data.institutions.find(h => h.id === c.hospitalId)?.name || 'Awaiting institution'}</p>) : <p>Submit a fictional case to begin.</p>}</div>}
  </div>;
}
