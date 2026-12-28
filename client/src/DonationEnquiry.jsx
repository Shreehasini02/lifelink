import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, HeartHandshake, MapPin, ShieldCheck } from 'lucide-react';
import { T, useI18n } from './i18n.jsx';

const tissues = [['CORNEA','Cornea'],['SKIN','Skin'],['BONE','Bone'],['OTHER','Other / unsure']];
const notice = 'I request contact from an authorized hospital coordinator and agree to share these details for coordination. This acknowledgement is not medical certification or legal consent to donation.';
export function DonationHub() {
  return <div className="shell inner-page blood-page"><div className="kicker">DONATION COORDINATION</div>
    <h1><T>Organ & tissue assistance</T></h1>
    <p><T>Connect with an authorized hospital transplant coordinator for guidance about donation intentions or family assistance.</T></p>
    <div className="hub-links">
      <Link className="info-block" to="/family-assistance"><span><T>Deceased donor family assistance</T></span><ArrowRight size={18}/></Link>
      <Link className="info-block" to="/donation-enquiry"><span><T>Organ or tissue enquiry</T></span><ArrowRight size={18}/></Link>
      <Link className="info-block" to="/donor-card"><span><T>Record donation intentions & create a donor card</T></span><ArrowRight size={18}/></Link>
    </div>
    <div className="notice"><ShieldCheck size={20}/> LifeLink does not facilitate organ or tissue sales, bidding or direct donor-recipient matching.</div>
  </div>;
}
export default function DonationEnquiry({ family = false }) {
  const { t, language } = useI18n();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ type: 'ORGAN', tissue: 'CORNEA', deceased: family, city: '', contactEmail: '', acknowledged: false });
  const [locationMessage, setLocationMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(null);
  function change(e) {
    setForm({ ...form, acknowledged: false, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  }
  function locate() {
    if (!navigator.geolocation) { setLocationMessage('Location unavailable. City matching will be used.'); return; }
    navigator.geolocation.getCurrentPosition(pos => {
      setForm(current => ({ ...current, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
      setLocationMessage('Location added for nearby coordinator routing.');
    }, () => setLocationMessage('Location unavailable. City matching will be used.'));
  }
  async function submit(e) {
    e.preventDefault();
    if (step < 3) { setStep(step + 1); return; }
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/donations/enquiries', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, tissue: form.type === 'TISSUE' ? form.tissue : null })
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Submission failed.');
      setReceipt(result);
    } catch (err) { setError(err.message || 'Submission failed.'); }
    finally { setBusy(false); }
  }
  return <div className="shell inner-page blood-page">
    <div className="kicker">ORGAN & TISSUE COORDINATION</div>
    <h1>{t(family ? 'Family assistance' : 'Donation enquiry')}</h1>
    <p>{t(family ? 'A guided way to request support from an authorized hospital coordinator.' : 'Request guidance about organ or tissue donation intentions.')}</p>
    {receipt ? <div className="form-result" role="status"><CheckCircle2 size={25}/><div>
      <h2>{t('Enquiry submitted')}</h2><p>{t(receipt.status === 'ROUTED' ? 'Your enquiry was routed to an institution for review.' : 'Your enquiry is awaiting an available institution.')}</p>
      <p className="reference">Reference {receipt.reference}</p><p>{t('Keep this reference for your hospital coordinator. For immediate support, contact your treating hospital directly.')}</p>
      <Link className="secondary" to="/">Back to home</Link>
    </div></div> : <>
      <div className="step-track" aria-label="Enquiry progress">{['Purpose','Contact','Review'].map((s,i) => <div key={s} className={step >= i+1 ? 'current' : ''} aria-current={step === i+1 ? 'step' : undefined}><b>{i+1}</b>{t(s)}</div>)}</div>
      <form className="workflow-form" onSubmit={submit}>
        {step === 1 && <>
          <h2>{t('What support do you need?')}</h2>
          {!family && <label className="form-label">Enquiry type<select name="type" value={form.type} onChange={change}><option value="ORGAN">Organ donation</option><option value="TISSUE">Tissue donation</option></select></label>}
          {family && <label className="form-label">Donation enquiry<select name="type" value={form.type} onChange={change}><option value="ORGAN">Organ donation</option><option value="TISSUE">Tissue donation</option></select></label>}
          {form.type === 'TISSUE' && <label className="form-label">{t('Tissue type')}<select name="tissue" value={form.tissue} onChange={change}>{tissues.map(([v,l]) => <option key={v} value={v}>{t(l)}</option>)}</select></label>}
          {!family && <label className="check-label"><input type="checkbox" checked={form.deceased} name="deceased" onChange={change}/> {t('This enquiry concerns a deceased donor.')}</label>}
          <p className="form-hint">{t('A coordinator can explain the appropriate next steps. No medical assessment or donation consent is completed here.')}</p>
        </>}
        {step === 2 && <>
          <h2>{t('Where can a coordinator reach you?')}</h2>
          <div className="form-grid">
            <label>{t('City')}<input value={form.city} name="city" onChange={change} required minLength={2} maxLength={100} autoComplete="address-level2"/></label>
            <label>{t('Contact email')}<input type="email" name="contactEmail" value={form.contactEmail} onChange={change} required maxLength={254} autoComplete="email"/></label>
          </div>
          <div className="form-actions"><button className="secondary" type="button" onClick={locate}><MapPin size={17}/> Add location</button>
            {form.latitude != null && <button className="secondary" type="button" onClick={() => {
              setForm(({ latitude, longitude, ...rest }) => rest); setLocationMessage('City matching selected.');
            }}>Clear location</button>}</div>
          {locationMessage && <p className="form-hint" role="status">{locationMessage}</p>}
          <p className="form-hint">{t('Please do not include patient names, medical records or identity documents.')}</p>
        </>}
        {step === 3 && <>
          <h2>{t('Review your enquiry')}</h2>
          <dl className="review-list"><div><dt>Type</dt><dd>{form.type === 'ORGAN' ? 'Organ donation' : 'Tissue donation'}</dd></div>
            {form.type === 'TISSUE' && <div><dt>Tissue</dt><dd>{tissues.find(([v]) => v === form.tissue)?.[1]}</dd></div>}
            <div><dt>Enquiry</dt><dd>{form.deceased ? 'Deceased donor family assistance' : 'Donation guidance'}</dd></div>
            <div><dt>City</dt><dd>{form.city}</dd></div><div><dt>Contact</dt><dd>{form.contactEmail}</dd></div></dl>
          <label className="check-label"><input type="checkbox" name="acknowledged" checked={form.acknowledged} onChange={change} required/>
            {language === 'hi' ? 'मैं अधिकृत अस्पताल समन्वयक से संपर्क का अनुरोध करता हूँ और समन्वय के लिए ये विवरण साझा करने पर सहमत हूँ। यह चिकित्सा प्रमाण या दान की कानूनी सहमति नहीं है।' : notice}</label>
        </>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">{step > 1 && <button className="secondary" type="button" onClick={() => setStep(step-1)}><ArrowLeft size={17}/> {t('Back')}</button>}
          <button className="primary" disabled={busy}>{busy ? 'Submitting…' : t(step === 3 ? 'Submit enquiry' : 'Continue')} <ArrowRight size={17}/></button></div>
      </form>
    </>}
    <div className="page-links"><Link to="/organ">Organ & tissue assistance</Link><a href="https://notto.mohfw.gov.in/" target="_blank" rel="noreferrer">NOTTO information</a></div>
  </div>;
}
