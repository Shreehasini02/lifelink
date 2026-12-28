import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Activity, ArrowRight, Building2, CheckCircle2, ChevronRight, CircleHelp, Droplet, Heart, HeartHandshake, Hospital, Menu, PhoneCall, ShieldCheck, Users, X } from 'lucide-react';
import './styles.css';
import { BloodHub, DonorPage, RequestPage, InventoryPage, InventoryDraftPage } from './BloodPages.jsx';
import HospitalDashboard from './HospitalDashboard.jsx';
import DonationEnquiry, { DonationHub } from './DonationEnquiry.jsx';
import { I18nProvider, useI18n, T } from './i18n.jsx';
import DonorCard from './DonorCard.jsx';
import AdminDashboard from './AdminDashboard.jsx';
import DemoWorkspace from './DemoWorkspace.jsx';
import PortalEntry from './PortalEntry.jsx';

function Brand() {
  return <Link to="/" className="brand" aria-label="LifeLink home">
    <span className="brand-mark"><Heart size={27} strokeWidth={2.3}/><Activity className="pulse" size={17} strokeWidth={2.5}/></span>
    <span>Life<span className="brand-accent">Link</span><small>DONATION COORDINATION</small></span>
  </Link>;
}

function Layout() {
  const [menu, setMenu] = useState(false);
  const { language, setLanguage, t } = useI18n();
  const { pathname } = useLocation();
  useEffect(() => { setMenu(false); window.scrollTo(0, 0); }, [pathname]);
  const links = [['/', 'Home'], ['/find-care', 'Find care'], ['/awareness', 'Awareness'], ['/about', 'About']];
  return <>
    <div className="utility"><div className="shell utility-inner"><span><ShieldCheck size={14}/> {t('A donation coordination platform for India')}</span><div className="utility-actions">
      <label><span className="sr-only">Language</span><select value={language} onChange={e => setLanguage(e.target.value)} aria-label="Language"><option value="en">English</option><option value="hi">हिन्दी</option></select></label>
      <a href="tel:112"><PhoneCall size={14}/> {t('Emergency helpline')} <b>112</b></a></div></div></div>
    <header><div className="shell header-inner"><Brand/>
      <nav className={menu ? 'nav open' : 'nav'} aria-label="Main navigation">
        {links.map(([path, label]) => <NavLink key={path} to={path} end={path === '/'}>{t(label)}</NavLink>)}
        <Link className="mobile-portal" to="/portal">{t('Hospital portal')}</Link>
      </nav>
      <Link className="portal" to="/portal"><Hospital size={18}/> {t('Hospital portal')} <ChevronRight size={16}/></Link>
      <button className="menu-toggle" onClick={() => setMenu(!menu)} aria-label={menu ? 'Close navigation' : 'Open navigation'} aria-expanded={menu}>{menu ? <X/> : <Menu/>}</button>
    </div></header>
    <main><Routes>
      <Route path="/" element={<Home/>}/>
      <Route path="/donor" element={<DonorPage/>}/>
      <Route path="/donor-card" element={<DonorCard/>}/>
      <Route path="/admin" element={<AdminDashboard/>}/>
      <Route path="/demo" element={<DemoWorkspace/>}/>
      <Route path="/portal" element={<PortalEntry/>}/>
      <Route path="/blood" element={<BloodHub/>}/>
      <Route path="/blood/request" element={<RequestPage/>}/>
      <Route path="/blood/inventory" element={<InventoryPage/>}/>
      <Route path="/blood/inventory-draft" element={<InventoryDraftPage/>}/>
      <Route path="/organ" element={<DonationHub/>}/>
      <Route path="/family-assistance" element={<DonationEnquiry key="family" family/>}/>
      <Route path="/donation-enquiry" element={<DonationEnquiry key="general"/>}/>
      <Route path="/hospital-portal" element={<HospitalDashboard/>}/>
      <Route path="/find-care" element={<Directory/>}/>
      <Route path="/awareness" element={<Info title="Donation awareness" sections={[
        ['Blood donation', 'A qualified healthcare professional determines donor eligibility. Contact a verified blood bank for guidance.'],
        ['Organ and tissue donation', 'Donation intentions can be discussed with authorized transplant coordinators. Family enquiries do not constitute medical certification or legal consent.'],
        ['Learn more', 'Consult official NOTTO and e-RaktKosh resources for donation information and blood availability.']
      ]}/>}/>
      <Route path="/about" element={<Info title="About LifeLink" sections={[
        ['Our mission', 'LifeLink supports communication between donors, families and verified healthcare institutions in India.'],
        ['Our boundaries', 'LifeLink does not facilitate organ or tissue sales, bidding or direct public donor-recipient matching.'],
        ['Privacy', 'Family identities and sensitive medical documents must remain private. Public directory information is limited to institutions.']
      ]}/>}/>
      <Route path="*" element={<Info title="Page not found" sections={[]}/>}/>
    </Routes></main>
    <footer><div className="shell footer-inner"><Brand/><span>Every Donation Can Save a Life</span><Link to="/about">{t('Privacy & mission')}</Link><Link to="/admin">{t('Admin dashboard')}</Link><Link to="/demo">Demo workspace</Link></div></footer>
    <a className="emergency-float" href="tel:112"><PhoneCall size={17}/> {t('Emergency 112')}</a>
  </>;
}

const services = [
  { icon: Droplet, title: 'Blood donation', text: 'Connect urgent blood needs with verified blood banks and available inventory.', path: '/blood', className: 'blood', label: 'Explore blood donation' },
  { icon: HeartHandshake, title: 'Organ donation', text: 'Get guided support from authorized hospital transplant coordinators.', path: '/organ', className: 'organ', label: 'Explore organ donation' },
  { icon: Building2, title: 'Find verified care', text: 'Discover hospitals and blood banks in your area through our directory.', path: '/find-care', className: 'care', label: 'Find hospitals & banks' }
];

function Home() {
  const { t, language } = useI18n();
  const [impact, setImpact] = useState(null);
  useEffect(() => { fetch('/api/impact').then(r => r.ok ? r.json() : null).then(setImpact).catch(() => {}); }, []);
  return <>
    <section className="hero"><div className="shell hero-inner">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot"/> {t('HEALTHCARE COORDINATION')}</div>
        <h1>{language === 'hi' ? <>हर दान<br/><em>एक जीवन बचा सकता है।</em></> : <>Every donation<br/>can save a <em>life.</em></>}</h1>
        <p>{t('Connecting donors, families and verified healthcare institutions across India for timely, trusted donation coordination.')}</p>
        <div className="hero-actions">
          <Link className="primary" to="/donor">{t('Become a donor')} <ArrowRight size={19}/></Link>
          <Link className="secondary" to="/find-care"><Hospital size={19}/> {t('Find care')}</Link>
        </div>
        <div className="trust-line"><ShieldCheck size={18}/> {t('Privacy-conscious')} <span/> {t('Verified institutions')}</div>
      </div>
      <div className="hero-art" aria-label="Illustration of a healthcare professional in a clinic" role="img">
        <div className="art-dots"/><img src="/care-illustration.svg" alt=""/>
        <div className="art-badge"><span><ShieldCheck size={21}/></span><div><b>{t('Trusted coordination')}</b><small>{t('Care through verified partners')}</small></div></div>
      </div>
    </div></section>
    <section className="shell services">
      <div className="section-heading"><div><div className="kicker">{t('EXPLORE LIFELINK')}</div><h2>{t('How can we help?')}</h2></div><p>{t('Choose a pathway to get started.')}</p></div>
      <div className="service-grid">{services.map(({icon: Icon, ...item}) => <Link className={'service-card ' + item.className} to={item.path} key={item.title}>
        <div className="card-top"><span className="service-icon"><Icon size={24} strokeWidth={1.8}/></span><ArrowRight size={19} className="card-arrow"/></div>
        <h3>{t(item.title)}</h3><p>{t(item.text)}</p><span className="card-link">{t(item.label)} <ChevronRight size={15}/></span>
      </Link>)}</div>
    </section>
    <section className="shell impact"><div className="impact-inner"><div className="impact-title"><span className="impact-icon"><Activity size={23}/></span><div className="kicker">{t('OUR IMPACT')}</div><h2>{t('Coordination at a glance')}</h2>{impact?.demoData && <small>{t('Demonstration data')}</small>}</div>
      <div className="metrics">{[['donors','Registered donors'],['hospitals','Verified institutions'],['fulfilled','Blood requests fulfilled'],['coordinated','Coordinated enquiries']].map(([key,label]) => <div key={key}><b>{impact?.[key] ?? '—'}</b><span>{t(label)}</span></div>)}</div>
    </div></section>
  </>;
}

function Preview({ title, description, icon: Icon, phase }) {
  return <div className="shell inner-page"><span className="service-icon"><Icon size={25}/></span><div className="kicker">LIFELINK</div><h1>{title}</h1><p>{description}</p><div className="notice"><CircleHelp size={19}/> This workflow is planned for {phase}.</div><Link className="secondary" to="/">Back to home</Link></div>;
}
function Info({ title, sections }) {
  const { t } = useI18n();
  return <div className="shell inner-page"><div className="kicker">LIFELINK</div><h1>{t(title)}</h1>{sections.map(([heading, text]) => <article className="info-block" key={heading}><h2>{t(heading)}</h2><p>{t(text)}</p></article>)}
    {title === 'Donation awareness' && <div className="resource-links"><a href="https://notto.mohfw.gov.in/" target="_blank" rel="noreferrer">NOTTO</a><a href="https://eraktkosh.mohfw.gov.in/" target="_blank" rel="noreferrer">e-RaktKosh</a></div>}
    <Link className="secondary" to="/">{t('Back to home')}</Link></div>;
}
function Directory() {
  const { t } = useI18n();
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState('');
  useEffect(() => { fetch('/api/institutions').then(r => { if (!r.ok) throw Error(); return r.json(); }).then(setItems).catch(() => setFailed(true)); }, []);
  return <div className="shell inner-page"><div className="kicker">VERIFIED DIRECTORY</div><h1>{t('Find care')}</h1><p>{t('Browse verified hospitals, transplant centres and blood banks.')}</p>
    <label className="filter">{t('Institution type')}<select value={filter} onChange={e => setFilter(e.target.value)}><option value="">{t('All institutions')}</option><option value="HOSPITAL">{t('Hospitals')}</option><option value="TRANSPLANT_CENTRE">{t('Transplant centres')}</option><option value="BLOOD_BANK">{t('Blood banks')}</option></select></label>
    {failed && <div className="notice">Directory unavailable. Check the database connection.</div>}
    {!items && !failed && <p>Loading directory…</p>}
    {items?.filter(i => !filter || i.type === filter).map(i => <article className="info-block" key={i.id}><h2>{i.name}</h2><p>{i.city}, {i.state} · {i.address}</p><p>{i.phone}</p></article>)}
    {items && !items.some(i => !filter || i.type === filter) && <p>{t('No institutions found.')}</p>}
    <Link className="secondary" to="/">{t('Back to home')}</Link></div>;
}

createRoot(document.getElementById('root')).render(<I18nProvider><BrowserRouter><Layout/></BrowserRouter></I18nProvider>);
