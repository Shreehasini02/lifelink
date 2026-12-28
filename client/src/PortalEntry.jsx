import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Hospital, Stethoscope, ClipboardList } from 'lucide-react';

export default function PortalEntry() {
  return <div className="shell inner-page blood-page">
    <div className="kicker">LIFELINK PORTAL</div><h1>Choose your workspace</h1>
    <p>Explore the doctor, transplant centre and administrator workspaces using fictional cases.</p>
    <div className="hub-links">{[['Doctor','doctor',Stethoscope],['Transplant centre','centre',Hospital],['Administrator','admin',ClipboardList]].map(([label,role,Icon]) =>
      <Link className="info-block" to={'/demo?role=' + role} key={role}><span className="portal-role"><Icon size={22}/> {label}</span><ArrowRight size={18}/></Link>)}</div>
    <div className="notice">Demo access only. Account sign-in is unavailable in this prototype.</div>
    <Link className="secondary" to="/hospital-portal">Hospital dashboard demo</Link>
  </div>;
}
