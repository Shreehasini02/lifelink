import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Droplet, MapPin, Search } from 'lucide-react';
import { T, useI18n } from './i18n.jsx';

const groups = ['A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG'];
const components = ['WHOLE_BLOOD','RED_CELLS','PLATELETS','PLASMA'];
const groupLabel = g => g.replace('_POS','+').replace('_NEG','−');
const componentLabel = c => c.toLowerCase().replaceAll('_',' ').replace(/^./, x => x.toUpperCase());

function Page({ kicker, title, description, children }) {
  return <div className="shell inner-page blood-page"><div className="kicker">{kicker}</div><h1><T>{title}</T></h1><p><T>{description}</T></p>{children}</div>;
}
function GroupSelect({ value, onChange, optional = false }) {
  const { t } = useI18n();
  return <label><T>Blood group</T><select value={value} onChange={onChange} required={!optional}>
    <option value="">{t(optional ? 'All groups' : 'Select blood group')}</option>
    {groups.map(g => <option value={g} key={g}>{groupLabel(g)}</option>)}
  </select></label>;
}
function ComponentSelect({ value, onChange, optional = false }) {
  const { t } = useI18n();
  return <label><T>Component</T><select value={value} onChange={onChange} required={!optional}>
    {optional && <option value="">{t('All components')}</option>}
    {components.map(c => <option value={c} key={c}>{t(componentLabel(c))}</option>)}
  </select></label>;
}
function useSubmit(endpoint) {
  const [state, setState] = useState({ busy: false });
  async function submit(data) {
    setState({ busy: true });
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Submission failed.');
      setState({ result });
    } catch (error) { setState({ error: error.message || 'Submission failed.' }); }
  }
  return [state, submit];
}
function Result({ state, children }) {
  const { t } = useI18n();
  return state.result ? <div className="form-result" role="status"><CheckCircle2 size={24}/><div><h2>{t('Submission received')}</h2><p>{t(children)}</p><p className="reference">{t('Reference')} {state.result.reference}</p></div></div> : null;
}
export function DonorPage() {
  const [form, setForm] = useState({ name: '', email: '', city: '', bloodGroup: '', available: true, acknowledged: false });
  const [state, submit] = useSubmit('/api/blood/donors');
  const change = e => setForm({ ...form, acknowledged: false, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return <Page kicker="BLOOD DONATION" title="Register as a blood donor" description="Share your interest in donating blood. A healthcare professional must assess your eligibility before any donation.">
    <Result state={state}>Your donor interest has been recorded. This registration does not certify eligibility.</Result>
    {!state.result && <form className="workflow-form" onSubmit={e => { e.preventDefault(); submit(form); }}>
      <div className="form-grid">
        <label><T>Full name</T><input name="name" value={form.name} onChange={change} required minLength={2} maxLength={100} autoComplete="name"/></label>
        <label><T>Email address</T><input name="email" type="email" value={form.email} onChange={change} required maxLength={254} autoComplete="email"/></label>
        <label><T>City</T><input name="city" value={form.city} onChange={change} required minLength={2} maxLength={100} autoComplete="address-level2"/></label>
        <GroupSelect value={form.bloodGroup} onChange={e => setForm({ ...form, acknowledged: false, bloodGroup: e.target.value })}/>
      </div>
      <label className="check-label"><input type="checkbox" name="available" checked={form.available} onChange={change}/> <T>I am currently available to be contacted.</T></label>
      <label className="check-label"><input type="checkbox" name="acknowledged" checked={form.acknowledged} onChange={change} required/> <T>I agree to share these details for blood donation coordination.</T></label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <button className="primary" disabled={state.busy}>{state.busy ? 'Submitting…' : <T>Register donor interest</T>} <ArrowRight size={18}/></button>
    </form>}
    <div className="page-links"><Link to="/blood/request"><T>Create emergency blood request</T></Link><Link to="/blood/inventory"><T>Browse inventory</T></Link><Link to="/donor-card"><T>Organ & tissue donor ID card</T></Link></div>
  </Page>;
}
export function RequestPage() {
  const { t } = useI18n();
  const [form, setForm] = useState({ city: '', contactEmail: '', bloodGroup: '', component: 'WHOLE_BLOOD', priority: 'URGENT', units: 1, acknowledged: false });
  const [state, submit] = useSubmit('/api/blood/requests');
  const [locationMessage, setLocationMessage] = useState('');
  function locate() {
    if (!navigator.geolocation) { setLocationMessage('Location is unavailable. City matching will be used.'); return; }
    navigator.geolocation.getCurrentPosition(pos => {
      setForm(current => ({ ...current, acknowledged: false, latitude: pos.coords.latitude, longitude: pos.coords.longitude, radius: 50 }));
      setLocationMessage('Location added. Matching within 50 km.');
    }, () => setLocationMessage('Location unavailable. City matching will be used.'));
  }
  const change = e => setForm({ ...form, acknowledged: false, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.name === 'units' ? Number(e.target.value) : e.target.value });
  return <Page kicker="BLOOD DONATION" title="Emergency blood request" description="Submit a request for coordination with blood banks. For immediate medical emergencies, contact your treating hospital or emergency services.">
    <Result state={state}>Your request is submitted for review and expires after 24 hours unless updated.</Result>
    {state.result && <div className="info-block"><h2>{t('Matching blood banks')}</h2>
      {state.result.matches === null ? <p>Matching is temporarily unavailable.</p> :
        state.result.matches?.length ? state.result.matches.map(row => <p key={row.id}>{row.hospital.name} · {row.units} units
          {row.distanceKm != null && ' · ' + row.distanceKm.toFixed(1) + ' km'} · {t(row.sufficientUnits ? 'Reported units sufficient' : 'Partial availability')}</p>) :
          <p>{t('No matching inventory was reported in the search area.')}</p>}
      <p className="form-hint">{t('The treating institution must confirm availability and compatibility.')}</p></div>}
    {!state.result && <form className="workflow-form" onSubmit={e => { e.preventDefault(); submit(form); }}>
      <div className="form-grid">
        <GroupSelect value={form.bloodGroup} onChange={e => setForm({ ...form, acknowledged: false, bloodGroup: e.target.value })}/>
        <ComponentSelect value={form.component} onChange={e => setForm({ ...form, acknowledged: false, component: e.target.value })}/>
        <label><T>Units needed</T><input name="units" type="number" min="1" max="100" required value={form.units} onChange={change}/></label>
        <label><T>Priority</T><select name="priority" value={form.priority} onChange={change}><option value="URGENT">{t('Urgent')}</option><option value="CRITICAL">{t('Critical')}</option></select></label>
        <label><T>City</T><input name="city" required minLength={2} maxLength={100} value={form.city} onChange={change}/></label>
        <label><T>Contact email</T><input name="contactEmail" type="email" required maxLength={254} value={form.contactEmail} onChange={change}/></label>
      </div>
      <div className="form-actions"><button className="secondary" type="button" onClick={locate}><MapPin size={17}/> {t('Add location')}</button>
        {form.latitude != null && <button className="secondary" type="button" onClick={() => {
          setForm(({ latitude, longitude, radius, ...rest }) => rest); setLocationMessage('City matching selected.');
        }}>{t('Clear location')}</button>}</div>
      {locationMessage && <p className="form-hint" role="status">{locationMessage}</p>}
      <p className="form-hint">{t('Do not include patient names or medical documents. Blood compatibility and availability must be confirmed by the treating institution.')}</p>
      <label className="check-label"><input type="checkbox" name="acknowledged" required checked={form.acknowledged} onChange={change}/> {t('I agree to share these details for coordination.')}</label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <button className="primary" disabled={state.busy}>{state.busy ? 'Submitting…' : <T>Submit request</T>} <ArrowRight size={18}/></button>
    </form>}
    <div className="page-links"><Link to="/blood/inventory">{t('Browse inventory')}</Link></div>
  </Page>;
}
export function InventoryPage() {
  const { t, language } = useI18n();
  const [filters, setFilters] = useState({ bloodGroup: '', component: '', city: '' });
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [location, setLocation] = useState(null);
  const [radius, setRadius] = useState(50);
  const [loading, setLoading] = useState(false);
  async function search(e, coords = location) {
    e?.preventDefault();
    setLoading(true); setError('');
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value && !(key === 'city' && coords)) params.set(key, value);
    if (coords) { params.set('latitude', coords.latitude); params.set('longitude', coords.longitude); params.set('radius', radius); }
    try {
      const r = await fetch('/api/blood/inventory?' + params);
      if (!r.ok) throw Error('Inventory is unavailable. Please try again.');
      setRows(await r.json());
    } catch (err) { setError(err.message); setRows(null); }
    finally { setLoading(false); }
  }
  useEffect(() => { search(null, null); }, []);
  function locate() {
    if (!navigator.geolocation) { setError('Location is unavailable on this device.'); return; }
    navigator.geolocation.getCurrentPosition(pos => {
      const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      setLocation(coords); search(null, coords);
    }, () => setError('Location unavailable. Enter a city instead.'));
  }
  return <Page kicker="BLOOD BANK DIRECTORY" title="Blood availability" description="Browse reported inventory at verified institutions. Availability can change; confirm directly with the blood bank.">
    <form className="workflow-form" onSubmit={search}><div className="form-grid">
      <GroupSelect optional value={filters.bloodGroup} onChange={e => setFilters({ ...filters, bloodGroup: e.target.value })}/>
      <ComponentSelect optional value={filters.component} onChange={e => setFilters({ ...filters, component: e.target.value })}/>
      <label>{t('City')}<input value={filters.city} disabled={!!location} placeholder="e.g. Bengaluru" onChange={e => setFilters({ ...filters, city: e.target.value })}/></label>
      {location && <label>{t('Radius (km)')}<input type="number" min="1" max="500" value={radius} onChange={e => setRadius(e.target.value)}/></label>}
    </div><div className="form-actions"><button className="primary" disabled={loading}><Search size={17}/> {loading ? 'Searching…' : t('Search inventory')}</button>
      <button className="secondary" type="button" onClick={location ? () => { setLocation(null); search(null, null); } : locate}><MapPin size={17}/> {t(location ? 'Clear location' : 'Use my location')}</button></div></form>
    {error && <p className="form-error" role="alert">{error}</p>}
    {rows && <div className="inventory-list">{rows.length ? rows.map(row => <article className="inventory-row" key={row.id}>
      <span className="blood-chip"><Droplet size={16}/> {groupLabel(row.bloodGroup)}</span>
      <div><h2>{row.hospital.name}</h2><p>{row.hospital.city} · {t(componentLabel(row.component))}{row.distanceKm != null && ' · ' + row.distanceKm.toFixed(1) + ' km'}</p>
      <small>{new Intl.DateTimeFormat(language === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(row.updatedAt))}</small></div><strong>{row.units} {t('Units')}</strong>
    </article>) : <p>{t('No inventory matches these filters.')}</p>}</div>}
    <div className="page-links"><Link to="/blood/request">{t('Create emergency blood request')}</Link></div>
  </Page>;
}
export function BloodHub() {
  const { t } = useI18n();
  return <Page kicker="LIFELINK" title="Blood donation" description="Choose a blood coordination pathway.">
    <div className="hub-links">{[['Register as a donor','/donor'],['Emergency blood request','/blood/request'],['Browse blood bank inventory','/blood/inventory'],['Inventory planning draft','/blood/inventory-draft']].map(([label,path]) => <Link className="info-block" to={path} key={path}>{t(label)} <ArrowRight size={18}/></Link>)}</div>
  </Page>;
}

export function InventoryDraftPage() {
  const { t } = useI18n();
  const [rows, setRows] = useState([]);
  const [hospital, setHospital] = useState('');
  const [draft, setDraft] = useState(() => {
    try { return JSON.parse(localStorage.getItem('lifelink-inventory-draft') || '{}'); }
    catch { return {}; }
  });
  const [message, setMessage] = useState('');
  useEffect(() => {
    fetch('/api/blood/inventory').then(r => {
      if (!r.ok) throw Error();
      return r.json();
    }).then(setRows).catch(() => setMessage('Inventory could not be loaded.'));
  }, []);
  const institutions = [...new Map(rows.map(row => [row.hospital.id, row.hospital])).values()];
  function save() {
    try { localStorage.setItem('lifelink-inventory-draft', JSON.stringify(draft)); setMessage('Draft saved on this device. Published inventory is unchanged.'); }
    catch { setMessage('This device could not save the draft.'); }
  }
  return <Page kicker="INVENTORY PLANNING" title="Inventory draft" description="Prepare a local inventory plan using reported stock. Changes stay on this device and cannot update live hospital inventory.">
    <div className="workflow-form">
      <div className="form-grid"><label>{t('Institution')}<select value={hospital} onChange={e => setHospital(e.target.value)}>
        <option value="">{t('Select institution')}</option>{institutions.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
      </select></label></div>
      {rows.filter(row => row.hospital.id === hospital).map(row => <div className="draft-row" key={row.id}>
        <span>{groupLabel(row.bloodGroup)} · {t(componentLabel(row.component))}</span>
        <label>{t('Units')} <input type="number" min="0" max="100000" value={draft[row.id] ?? row.units} onChange={e => {
          const value = Number(e.target.value);
          if (Number.isInteger(value) && value >= 0 && value <= 100000) setDraft({ ...draft, [row.id]: value });
        }}/></label>
      </div>)}
      <div className="form-actions"><button className="primary" onClick={save}>{t('Save local draft')}</button>
        <button className="secondary" onClick={() => { setDraft({}); localStorage.removeItem('lifelink-inventory-draft'); setMessage('Local draft cleared.'); }}>{t('Clear draft')}</button></div>
      {message && <p className="form-hint" role="status">{message}</p>}
    </div>
  </Page>;
}
