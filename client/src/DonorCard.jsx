import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Link } from 'react-router-dom';
import { Heart, Printer, ShieldCheck } from 'lucide-react';
import { useI18n } from './i18n.jsx';

export default function DonorCard() {
  const { t, language } = useI18n();
  const [form, setForm] = useState({ name: '', email: '', city: '', organ: false, tissue: false, acknowledged: false });
  const [cardId, setCardId] = useState('');
  const [qr, setQr] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!cardId) return;
    QRCode.toDataURL('lifelink:donor:' + cardId, { width: 240, margin: 2, errorCorrectionLevel: 'M' })
      .then(setQr).catch(() => setError('QR rendering failed. The card reference remains available.'));
  }, [cardId]);
  function change(e) {
    setForm({ ...form, acknowledged: false, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  }
  async function submit(e) {
    e.preventDefault();
    if (!form.organ && !form.tissue) { setError('Select at least one donation intention.'); return; }
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/donor-intents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Registration failed.');
      setCardId(result.cardId);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <div className="shell inner-page blood-page">
    <div className="kicker">DONOR INTENTIONS</div><h1>{t('Donor ID card')}</h1>
    <p>{language === 'hi' ? 'अपनी दान संबंधी इच्छा दर्ज करें और एक QR पहचान कार्ड बनाएँ। यह कानूनी सहमति नहीं है।' : 'Record your donation intentions and create a QR reference card. This card does not establish medical eligibility or legal consent.'}</p>
    {cardId ? <div className="donor-card-result">
      <div className="donor-card-print">
        <div className="card-brand"><Heart size={23}/> LifeLink <ShieldCheck size={19}/></div>
        <div className="donor-card-body"><div><small>{t('Donor ID card')}</small><h2>{form.name}</h2>
          <p>{[form.organ && t('Organ'), form.tissue && t('Tissue')].filter(Boolean).join(' · ')}</p>
          <p className="reference">{cardId}</p></div>{qr && <img src={qr} alt="Donor card reference QR code" width="120" height="120"/>}</div>
        <small>Donation intention reference · Not legal consent</small>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><button className="primary" onClick={() => window.print()} disabled={!qr}><Printer size={17}/> {t('Print card')}</button>
        <Link className="secondary" to="/">{t('Back to home')}</Link></div>
    </div> : <form className="workflow-form" onSubmit={submit}>
      <div className="form-grid">
        <label>{t('Full name')}<input name="name" value={form.name} onChange={change} required minLength={2} maxLength={100}/></label>
        <label>{t('Email address')}<input name="email" type="email" value={form.email} onChange={change} required maxLength={254}/></label>
        <label>{t('City')}<input name="city" value={form.city} onChange={change} required minLength={2} maxLength={100}/></label>
      </div>
      {['organ','tissue'].map(k => <label className="check-label" key={k}><input type="checkbox" name={k} checked={form[k]} onChange={change}/> {t(k === 'organ' ? 'Organ' : 'Tissue')}</label>)}
      <label className="check-label"><input type="checkbox" name="acknowledged" checked={form.acknowledged} onChange={change} required/>
        {language === 'hi' ? 'मैं अपनी दान संबंधी इच्छा समन्वय के लिए दर्ज करना चाहता हूँ। यह चिकित्सा प्रमाण या कानूनी सहमति नहीं है।' : 'I wish to record my donation intentions for coordination. This card is not medical certification or legal consent to donation.'}</label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Creating…' : t('Create donor ID card')}</button>
    </form>}
  </div>;
}
