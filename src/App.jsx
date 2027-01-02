import React, { useEffect, useRef, useState } from 'react';
import { supabase } from './supabaseClient.js';
import { heroBannerImage } from './heroBannerImage.js';
import {
  GraduationCap, Eye, EyeOff, Lock, Mail, LogOut, School, CalendarDays, BookOpen,
  ShieldCheck, LoaderCircle, CreditCard, Plus, Pencil, RefreshCw,
  CheckCircle2, XCircle, LayoutGrid, ArrowLeft, Building2, Users, Wallet, Gift, ClipboardList,
  Calculator, Clock, TrendingUp, Bell, Menu, X, BarChart3, Activity, ZoomIn, ZoomOut, RotateCcw, ChevronRight
} from 'lucide-react';

const emptyPlan = {
  name: '',
  description: '',
  duration_months: 1,
  price_cdf: '',
  price_usd: '',
  is_active: true
};

const durationLabels = {
  1: 'Mensuel',
  3: 'Trimestriel',
  6: 'Semestriel',
  12: 'Annuel'
};

function normalizeLoginPhone(value) {
  let digits = String(value || '').replace(/[^0-9]/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = '243' + digits.slice(1);
  if (!digits.startsWith('243') && digits.length === 9) digits = '243' + digits;
  if (!/^\+[1-9]\d{7,14}$/.test('+' + digits)) throw new Error('Saisissez un numéro valide, par exemple +243833336000.');
  return '+' + digits;
}
function phoneLoginAlias(value) {
  return 'phone-' + normalizeLoginPhone(value).replace(/\D/g, '') + '@login.mr-pen.invalid';
}
function normalizeAcademicGrade(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\\u0300-\\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\\s+/g, ' ');
}

function formatPaymentDate(value) {
  if (!value) return 'Date non renseignée';
  const raw = String(value).trim();
  // PostgreSQL peut renvoyer un timestamp avec espace et microsecondes ;
  // normaliser avant parsing pour les navigateurs mobiles.
  const normalized = raw
    .replace(' ', 'T')
    .replace(/\.(\d{3})\d+(?=([+-]\d{2}(?::?\d{2})?|Z)$)/, '.$1')
    .replace(/([+-]\d{2})$/, '$1:00');
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? 'Date non renseignée' : date.toLocaleDateString('fr-FR');
}

function accountRoleLabel(role) {
  return ({chef_etablissement:'Directeur d’établissement / Chef d’établissement',prefet_etudes:'Préfet des études',directeur_etudes:'Directeur des études',
    comptable:'Comptable',percepteur:'Percepteur',enseignant:'Enseignant',secretaire:'Secrétaire',
    eleve:'Élève',charge_discipline:'Chargé de discipline',parent:'Parent / responsable',
    promoteur:'Promoteur / propriétaire',super_admin:'Super administrateur',institution_account:'Compte institutionnel'})[role] || role || 'Fonction non précisée';
}

function teacherStaffQuery(profile, columns = 'id') {
  // Le compte personnel de l’enseignant est relié à sa fiche du personnel
  // par staff.profile_id ; ne pas faire de rapprochement par e-mail/téléphone.
  return supabase.from('staff').select(columns)
    .eq('school_uuid', profile.school_id)
    .eq('profile_id', profile.id)
    .ilike('fonction', 'enseignant')
    .eq('statut', 'actif');
}

// Emblème original inspiré des couleurs nationales et du livre scolaire.
// Il ne reproduit pas le logo officiel du ministère.
function EducationEmblem({ compact = false }) {
  return (
    <div style={{display:'inline-flex',alignItems:'center',gap:compact?7:10}}>
      <div style={{width:compact?38:48,height:compact?38:48,borderRadius:compact?11:14,
        background:'linear-gradient(145deg,#123b70,#1e5a96)',display:'grid',placeItems:'center',
        border:'2px solid rgba(255,255,255,.75)',boxShadow:'0 3px 10px rgba(10,35,70,.18)',position:'relative'}}>
        <BookOpen size={compact?20:26} color="#fff" strokeWidth={2.1}/>
        <span style={{position:'absolute',bottom:3,left:7,right:7,height:3,borderRadius:3,
          background:'linear-gradient(90deg,#00a3e0 0 33%,#f6d21a 33% 66%,#d9272e 66%)'}} />
      </div>
      {!compact && <div style={{display:'flex',flexDirection:'column',gap:2}}>
        <strong style={{fontSize:12,letterSpacing:'.4px',color:'inherit'}}>ÉDUCATION RDC</strong>
        <span style={{fontSize:10,opacity:.78}}>Identité éducative congolaise</span>
      </div>}
    </div>
  );
}


function WorkspaceSidebar({ profile, sections, active, onSelect, label = 'ESPACE DE TRAVAIL', homeId = 'menu', homeTitle = 'Tableau de bord' }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const home = { id: homeId, title: homeTitle, icon: LayoutGrid };
  const groupFor = title => {
    const t = String(title || '').toLowerCase();
    if (/incident|discipline|mesure|convocation/.test(t)) return 'Discipline';
    if (/paiement|finance|salaire|recette|dépense|comptab|percept/.test(t)) return 'Finances';
    if (/message|communication|conversation|notification/.test(t)) return 'Communication';
    if (/paramètre|utilisateur|rapport|abonnement|offre|tarif/.test(t)) return 'Administration';
    return 'Scolarité';
  };
  const groups = sections.reduce((acc, item) => {
    const name = groupFor(item.title);
    (acc[name] ||= []).push(item);
    return acc;
  }, {});
  const orderedGroups = ['Scolarité','Discipline','Finances','Communication','Administration'].filter(name => groups[name]?.length);
  const renderLink = item => {
    const Icon = item.icon || School;
    return <button type="button" key={item.id} aria-current={active === item.id ? 'page' : undefined}
      className={active === item.id ? 'mrpen-sidebar-link is-active' : 'mrpen-sidebar-link'}
      onClick={() => { onSelect(item.id); setMobileMenuOpen(false); }}><Icon size={19} strokeWidth={2.1}/><span>{item.title}</span></button>;
  };
  return <aside className={mobileMenuOpen ? "mrpen-workspace-sidebar is-mobile-menu-open" : "mrpen-workspace-sidebar"}>
    <div className="mrpen-sidebar-brand">
      <div className="mrpen-sidebar-emblem"><EducationEmblem compact /></div>
      <strong>Gestion Scolaire RDC</strong><span>Mr-pen</span>
      <button type="button" className="mrpen-mobile-menu-toggle" aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(value => !value)}>
        {mobileMenuOpen ? <X size={23}/> : <Menu size={23}/>}<span>Menu</span>
      </button>
    </div>
    <div className="mrpen-sidebar-label">{label}</div>
    <nav aria-label="Navigation principale" className="mrpen-sidebar-nav">
      {renderLink(home)}
      {orderedGroups.map(name => <div className="mrpen-sidebar-group" key={name}>
        <div className="mrpen-sidebar-group-title">{name}</div>
        {groups[name].map(renderLink)}
      </div>)}
    </nav>
    <div className="mrpen-sidebar-footer">Ensemble pour une éducation de qualité en RDC</div>
  </aside>;
}

function MenuPhoto({ title = '' }) {
  const t = String(title).toLowerCase();
  const item = /paiement|versement|transaction/.test(t)
    ? { Icon: Wallet, label: 'PAIEMENT', background: 'linear-gradient(135deg,#d9f7ed,#a8e6cf)', color: '#087653' }
    : /forfait|tarif|abonnement/.test(t)
    ? { Icon: CreditCard, label: 'TARIFS', background: 'linear-gradient(135deg,#e0eaff,#b9d0ff)', color: '#2456a6' }
    : /essai|gratuit|offert/.test(t)
    ? { Icon: Gift, label: 'OFFRE', background: 'linear-gradient(135deg,#fff0d5,#ffd18a)', color: '#a85a08' }
    : /établissement|etablissement|école|ecole|compte/.test(t)
    ? { Icon: Building2, label: 'ÉCOLE', background: 'linear-gradient(135deg,#e8e2ff,#c9baff)', color: '#6541a5' }
    : /vue générale|tableau de bord|indicateur/.test(t)
    ? { Icon: LayoutGrid, label: 'APERÇU', background: 'linear-gradient(135deg,#dff1ff,#b5dcf7)', color: '#17618e' }
    : /année|annee|calendrier/.test(t)
    ? { Icon: CalendarDays, label: 'ANNÉE', background: 'linear-gradient(135deg,#e3f4ff,#b7dff5)', color: '#17618e' }
    : /enseign|personnel|recrut|affectation/.test(t)
    ? { Icon: GraduationCap, label: 'ÉQUIPE', background: 'linear-gradient(135deg,#e5edff,#c1d0f5)', color: '#31549a' }
    : /élève|eleve|inscri|responsable|parent/.test(t)
    ? { Icon: Users, label: 'ÉLÈVES', background: 'linear-gradient(135deg,#e2f7eb,#b8e7ca)', color: '#247448' }
    : /classe|cours|pédagog|pedagog/.test(t)
    ? { Icon: BookOpen, label: 'CLASSE', background: 'linear-gradient(135deg,#fff1df,#f6d4a6)', color: '#965b18' }
    : { Icon: School, label: 'SCOLAIRE', background: 'linear-gradient(135deg,#e7effb,#c7d9f2)', color: '#245080' };
  const Icon = item.Icon;
  return (
    <div role="img" aria-label={`Illustration : ${title}`} style={{
      width:76,height:64,flexShrink:0,borderRadius:9,margin:0,overflow:'hidden',
      background:item.background,display:'flex',alignItems:'center',justifyContent:'center',
      flexDirection:'column',gap:2,color:item.color,position:'relative',
      border:'1px solid rgba(30,64,110,.08)'
    }}>
      <Icon size={31} strokeWidth={2.2} />
      <span style={{fontSize:8,fontWeight:900,letterSpacing:'.8px'}}>{item.label}</span>
    </div>
  );
}
function ParentAppointmentCenter({profile}) {
 const parent=profile?.role==='parent', direction=['chef_etablissement','directeur_etudes','prefet_etudes'].includes(profile?.role);
 const [open,setOpen]=useState(false),[rows,setRows]=useState([]),[children,setChildren]=useState([]),[student,setStudent]=useState(''),[wish,setWish]=useState(''),[message,setMessage]=useState(''),[offers,setOffers]=useState({}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [appointmentSearch,setAppointmentSearch]=useState(''),[appointmentPage,setAppointmentPage]=useState(1);
 const labels={requested:'En attente',offered:'Créneau proposé',accepted:'Confirmé',declined:'Refusé',completed:'Terminé'};
 async function load(){
  if(!profile?.id||!profile?.school_id)return;
  try{
   if(parent){const {data:l,error:e}=await supabase.from('student_guardians').select('student_id').eq('profile_id',profile.id).eq('school_uuid',profile.school_id);if(e)throw e;const ids=[...new Set((l||[]).map(x=>x.student_id))];if(ids.length){const {data:d,error:se}=await supabase.from('students').select('id,nom,post_nom,prenom').eq('school_uuid',profile.school_id).in('id',ids);if(se)throw se;setChildren(d||[]);if(!student&&d?.length)setStudent(String(d[0].id));}else setChildren([]);}
   const {data,error:e}=await supabase.from('parent_appointment_requests').select('*').order('created_at',{ascending:false});if(e)throw e;setRows(data||[]);
   if(direction&&data?.length){const ids=[...new Set(data.map(x=>x.student_id))];const {data:directory,error:directoryError}=await supabase.from('students').select('id,nom,post_nom,prenom').eq('school_uuid',profile.school_id).in('id',ids);if(directoryError)throw directoryError;setChildren(directory||[]);}
   setError('');
  }catch(e){setError(e.message||'Chargement impossible.');}
 }
 useEffect(()=>{if(parent||direction)load();},[profile?.id,profile?.school_id]);
 useEffect(()=>{const fn=()=>{setOpen(true);load();};window.addEventListener('mrpen-open-appointments',fn);return()=>window.removeEventListener('mrpen-open-appointments',fn);},[profile?.id]);
 async function update(row,patch,msg){setBusy(true);setError('');try{const {error:e}=await supabase.from('parent_appointment_requests').update({...patch,updated_at:new Date().toISOString()}).eq('id',row.id);if(e)throw e;setNotice(msg);await load();}catch(e){setError(e.message||'Mise à jour impossible.');}finally{setBusy(false);}}
 async function create(e){e.preventDefault();setBusy(true);setError('');try{const {error:e}=await supabase.from('parent_appointment_requests').insert({school_uuid:profile.school_id,student_id:Number(student),parent_profile_id:profile.id,requested_at:wish?new Date(wish).toISOString():null,parent_message:message,status:'requested'});if(e)throw e;setMessage('');setWish('');setNotice('Demande envoyée à la direction.');await load();}catch(e){setError(e.message||'Envoi impossible.');}finally{setBusy(false);}}
 if(!parent&&!direction)return null;
 const name=id=>{const x=children.find(c=>String(c.id)===String(id));return x?[x.nom,x.post_nom,x.prenom].filter(Boolean).join(' '):'Élève';};
 return <div style={{position:'fixed',right:14,bottom:70,zIndex:9997}}>
  <button onClick={()=>{setOpen(v=>!v);if(!open)load();}} style={{border:0,borderRadius:25,padding:'11px 15px',background:'#17618e',color:'#fff',fontWeight:750,boxShadow:'0 5px 20px #0003'}}>📅 {open?'Fermer':'Rendez-vous'}{rows.filter(x=>parent?x.status==='offered':x.status==='requested').length?' · '+rows.filter(x=>parent?x.status==='offered':x.status==='requested').length:''}</button>
  {open&&<section style={{position:'absolute',right:0,bottom:52,width:'min(94vw,460px)',height:'min(78vh,680px)',background:'#fff',color:'#172033',border:'1px solid #dbe3ed',borderRadius:16,boxShadow:'0 10px 35px #0004',display:'flex',flexDirection:'column',overflow:'hidden'}}>
   <header style={{padding:14,background:'#123b68',color:'#fff'}}><strong>{parent?'Mes rendez-vous':'Demandes de rendez-vous des parents'}</strong><div style={{fontSize:12,marginTop:4}}>{parent?'La direction vous proposera un créneau.':'Proposez un créneau puis suivez la réponse du parent.'}</div></header>
   {error&&<p role="alert" style={{padding:8,color:'#b42318',fontSize:12}}>{error}</p>}{notice&&<p role="status" style={{padding:8,color:'#087a4a',fontSize:12}}>{notice}</p>}
   <div style={{padding:12,overflowY:'auto',flex:1}}>
    {parent&&<form onSubmit={create} style={{display:'grid',gap:8,padding:10,background:'#f3f8fd',borderRadius:10,marginBottom:12}}>
     <strong>Nouvelle demande</strong><select required value={student} onChange={e=>setStudent(e.target.value)} style={{padding:10,border:'1px solid #cbd5e1',borderRadius:8}}><option value="">Choisir l’enfant</option>{children.map(x=><option key={x.id} value={x.id}>{[x.nom,x.post_nom,x.prenom].filter(Boolean).join(' ')}</option>)}</select>
     <label style={{fontSize:12}}>Disponibilité souhaitée (facultatif)</label><input type="datetime-local" value={wish} onChange={e=>setWish(e.target.value)} style={{padding:9,border:'1px solid #cbd5e1',borderRadius:8}}/>
     <textarea rows={3} maxLength={3000} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Motif ou précision..." style={{padding:9,border:'1px solid #cbd5e1',borderRadius:8}}/>
     <button disabled={busy||!children.length} style={{padding:10,border:0,borderRadius:8,background:'#123b68',color:'#fff',fontWeight:700}}>Envoyer la demande</button>
    </form>}
    {!rows.length?<p style={{fontSize:13,color:'#667085'}}>Aucune demande pour le moment.</p>:(()=>{
     const matchingRows=rows.filter(row=>[name(row.student_id),labels[row.status]||row.status,row.parent_message,row.direction_note,row.requested_at?new Date(row.requested_at).toLocaleString('fr-FR'):'',row.offered_at?new Date(row.offered_at).toLocaleString('fr-FR'):''].filter(Boolean).join(' ').toLocaleLowerCase('fr').includes(appointmentSearch.trim().toLocaleLowerCase('fr')));
     const pageSize=10,pageCount=Math.max(1,Math.ceil(matchingRows.length/pageSize)),safePage=Math.min(appointmentPage,pageCount);
     const visibleRows=matchingRows.slice((safePage-1)*pageSize,safePage*pageSize);
     return <div style={{display:'grid',gap:8}}>
      <div style={{display:'flex',gap:8,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'}}>
       <input type="search" aria-label="Rechercher une demande de rendez-vous" value={appointmentSearch} onChange={e=>{setAppointmentSearch(e.target.value);setAppointmentPage(1);}} placeholder="Rechercher enfant, statut, message ou date…" style={{flex:'1 1 220px',minWidth:160,padding:9,border:'1px solid #cbd5e1',borderRadius:8}}/>
       <small style={{fontSize:11,color:'#64748b'}}>{matchingRows.length} demande(s)</small>
      </div>
      {!matchingRows.length?<p style={{fontSize:13,color:'#667085'}}>Aucune demande ne correspond à cette recherche.</p>:<>
       <div style={{overflowX:'auto',border:'1px solid #dce5ef',borderRadius:9}}>
        <table style={{width:'100%',minWidth:850,borderCollapse:'collapse',fontSize:11}}>
         <thead><tr style={{background:'#f3f7fb',textAlign:'left'}}>{['Élève','Statut','Message du parent','Souhait','Proposition / note','Action'].map(h=><th key={h} style={{padding:8,borderBottom:'1px solid #dce5ef',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
         <tbody>{visibleRows.map(row=><tr key={row.id}>
          <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700,whiteSpace:'nowrap'}}>{name(row.student_id)}</td>
          <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{labels[row.status]||row.status}</td>
          <td style={{padding:8,borderBottom:'1px solid #edf1f6',minWidth:150,maxWidth:220}}>{row.parent_message||'—'}</td>
          <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{row.requested_at?new Date(row.requested_at).toLocaleString('fr-FR'):'—'}</td>
          <td style={{padding:8,borderBottom:'1px solid #edf1f6',minWidth:170}}>{row.offered_at&&<div style={{fontWeight:700,color:'#123b70'}}>{new Date(row.offered_at).toLocaleString('fr-FR')}</div>}{row.direction_note||'—'}</td>
          <td style={{padding:8,borderBottom:'1px solid #edf1f6',minWidth:230}}>
           {direction&&row.status==='requested'&&<div style={{display:'grid',gap:6}}><input aria-label="Date proposée" type="datetime-local" value={offers[row.id]?.date||''} onChange={e=>setOffers(v=>({...v,[row.id]:{...v[row.id],date:e.target.value}}))} style={{padding:7,border:'1px solid #cbd5e1',borderRadius:7}}/><textarea aria-label="Message de la direction" placeholder="Message de la direction (facultatif)" value={offers[row.id]?.note||''} onChange={e=>setOffers(v=>({...v,[row.id]:{...v[row.id],note:e.target.value}}))} style={{padding:7,border:'1px solid #cbd5e1',borderRadius:7}}/><button disabled={busy||!offers[row.id]?.date} onClick={()=>update(row,{status:'offered',offered_at:new Date(offers[row.id].date).toISOString(),direction_note:offers[row.id].note||null,direction_profile_id:profile.id},'Créneau proposé au parent.')} style={{padding:8,border:0,borderRadius:7,background:'#17618e',color:'#fff'}}>Proposer le créneau</button></div>}
           {parent&&row.status==='offered'&&<div style={{display:'flex',gap:6,flexWrap:'wrap'}}><button disabled={busy} onClick={()=>update(row,{status:'accepted'},'Rendez-vous confirmé.')} style={{padding:8,border:0,borderRadius:7,background:'#087a4a',color:'#fff'}}>Accepter</button><button disabled={busy} onClick={()=>update(row,{status:'declined'},'Créneau refusé.')} style={{padding:8,border:'1px solid #cbd5e1',borderRadius:7,background:'#fff'}}>Refuser</button></div>}
           {direction&&row.status==='accepted'&&<button disabled={busy} onClick={()=>update(row,{status:'completed'},'Rendez-vous terminé.')} style={{padding:8,border:0,borderRadius:7,background:'#087a4a',color:'#fff'}}>Terminer</button>}
           {!((direction&&row.status==='requested')||(parent&&row.status==='offered')||(direction&&row.status==='accepted'))&&<span style={{color:'#64748b'}}>—</span>}
          </td>
         </tr>)}</tbody>
        </table>
       </div>
       <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}><small style={{fontSize:11,color:'#64748b'}}>Page {safePage} / {pageCount}</small><div style={{display:'flex',gap:6}}><button type="button" disabled={safePage<=1} onClick={()=>setAppointmentPage(p=>Math.max(1,p-1))} style={{padding:7,border:'1px solid #cbd5e1',borderRadius:7,background:'#fff'}}>Précédent</button><button type="button" disabled={safePage>=pageCount} onClick={()=>setAppointmentPage(p=>Math.min(pageCount,p+1))} style={{padding:7,border:'1px solid #cbd5e1',borderRadius:7,background:'#fff'}}>Suivant</button></div></div>
      </>}
     </div>;
    })()}
   </div>
  </section>}
 </div>;
}

function ConversationCenter({ profile }) {
  const [opened, setOpened] = useState(false);
  const [threads, setThreads] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [people, setPeople] = useState([]);
  const [students, setStudents] = useState([]);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [recipientId, setRecipientId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const role = profile?.role;
  const isParent = role === 'parent';
  const isStudent = role === 'eleve';
  const isTeacher = role === 'enseignant';
  const isDirection = ['chef_etablissement','directeur_etudes','prefet_etudes'].includes(role);
  const eligible = isParent || isStudent || isTeacher || isDirection;

  async function loadThreads() {
    if (!supabase || !profile?.id) return;
    const [a, b] = await Promise.all([
      supabase.from('conversation_threads').select('*').eq('participant_a', profile.id).order('last_message_at', {ascending:false}),
      supabase.from('conversation_threads').select('*').eq('participant_b', profile.id).order('last_message_at', {ascending:false})
    ]);
    if (a.error || b.error) throw (a.error || b.error);
    const combined = [...(a.data || []), ...(b.data || [])];
    const unique = Array.from(new Map(combined.map(x => [x.id, x])).values())
      .sort((x,y) => new Date(y.last_message_at || y.created_at) - new Date(x.last_message_at || x.created_at));
    setThreads(unique);
  }

  async function loadDirectory() {
    if (!supabase || !profile?.school_id || !profile?.id) return;
    setDirectoryLoading(true);
    setError('');
    try {
      if (isParent) {
        const {data: links, error: linkError} = await supabase.from('student_guardians')
          .select('student_id').eq('profile_id', profile.id).eq('school_uuid', profile.school_id);
        if (linkError) throw linkError;
        const ids = [...new Set((links || []).map(x => x.student_id))];
        let linkedStudents = [];
        if (ids.length) {
          const {data: rows, error: studentError} = await supabase.from('students')
            .select('id,nom,post_nom,prenom').eq('school_uuid', profile.school_id).in('id', ids);
          if (studentError) throw studentError;
          linkedStudents = rows || [];
        }
        const {data: dirs, error: dirError} = await supabase.from('Profiles')
          .select('id,full_name,role').eq('school_id', profile.school_id).eq('is_active', true)
          .in('role', ['chef_etablissement','directeur_etudes','prefet_etudes']);
        if (dirError) throw dirError;
        const directionPeople = (dirs || []).map(x => ({id:x.id, name:x.full_name || accountRoleLabel(x.role), role:x.role}));
        setStudents(linkedStudents);
        setPeople(directionPeople);
        if (directionPeople.length === 1) setRecipientId(directionPeople[0].id);
      } else if (isStudent) {
        const {data: account, error: accountError} = await supabase.from('student_accounts')
          .select('student_id').eq('profile_id', profile.id).eq('school_uuid', profile.school_id).maybeSingle();
        if (accountError) throw accountError;
        if (!account) { setPeople([]); return; }
        setStudentId(String(account.student_id));
        const {data: enrollments, error: enrollError} = await supabase.from('enrollments')
          .select('class_id').eq('student_id', account.student_id).eq('school_uuid', profile.school_id)
          .in('status', ['inscrit','active']);
        if (enrollError) throw enrollError;
        const classIds = [...new Set((enrollments || []).map(x => x.class_id))];
        if (!classIds.length) { setPeople([]); return; }
        const {data: assignments, error: assignError} = await supabase.from('teacher_assignments')
          .select('staff_id').eq('school_uuid', profile.school_id).eq('is_active', true).in('class_id', classIds);
        if (assignError) throw assignError;
        const staffIds = [...new Set((assignments || []).map(x => x.staff_id))];
        if (!staffIds.length) { setPeople([]); return; }
        const {data: staffRows, error: staffError} = await supabase.from('staff')
          .select('id,profile_id,nom,post_nom,prenom').eq('school_uuid', profile.school_id)
          .eq('statut','actif').in('id', staffIds);
        if (staffError) throw staffError;
        const profileIds = [...new Set((staffRows || []).map(x => x.profile_id).filter(Boolean))];
        if (!profileIds.length) { setPeople([]); return; }
        const {data: teacherProfiles, error: teacherError} = await supabase.from('Profiles')
          .select('id,full_name,role').in('id', profileIds).eq('role','enseignant').eq('is_active',true);
        if (teacherError) throw teacherError;
        setPeople((teacherProfiles || []).map(x => ({id:x.id,name:x.full_name || 'Enseignant',role:x.role})));
      }
    } catch (e) {
      setError(e.message || 'Impossible de charger les destinataires.');
      setStudents([]);
      setPeople([]);
    } finally {
      setDirectoryLoading(false);
    }
  }

  async function loadMessages(thread) {
    setSelected(thread);
    setCreating(false);
    const {data, error: msgError} = await supabase.from('conversation_messages')
      .select('id,sender_id,body,created_at').eq('thread_id', thread.id).order('created_at',{ascending:true});
    if (msgError) { setError(msgError.message); return; }
    setMessages(data || []);
  }

  useEffect(() => {
    if (!eligible || !profile?.id) return;
    loadThreads().catch(e => setError(e.message));
  }, [eligible, profile?.id]);

  useEffect(() => {
    const openFromParentMenu = event => {
      const detail = event?.detail || {};
      setOpened(true);
      if (detail.newRequest) {
        setSelected(null); setMessages([]); setCreating(true);
        setSubject(detail.subject || 'Demande de rendez-vous');
        setBody(detail.body || 'Bonjour, je souhaite solliciter un rendez-vous avec la direction au sujet de mon enfant. Merci de me communiquer vos disponibilités.');
        if (detail.studentId) setStudentId(String(detail.studentId));
      }
    };
    window.addEventListener('mrpen-open-conversations', openFromParentMenu);
    return () => window.removeEventListener('mrpen-open-conversations', openFromParentMenu);
  }, []);

  useEffect(() => {
    if (!opened || !eligible) return;
    setError('');
    loadDirectory().catch(e => setError(e.message));
    loadThreads().catch(e => setError(e.message));
  }, [opened, eligible, profile?.id]);

  async function startConversation(e) {
    e.preventDefault();
    if (!recipientId || !body.trim() || (isParent && !studentId)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const {data: thread, error: threadError} = await supabase.from('conversation_threads').insert({
        school_uuid: profile.school_id,
        conversation_type: isParent ? 'parent_direction' : 'student_teacher',
        student_id: Number(isParent ? studentId : studentId),
        participant_a: profile.id,
        participant_b: recipientId,
        subject: subject.trim() || (isParent ? 'Message à la direction' : 'Échange avec un enseignant')
      }).select('*').single();
      if (threadError) throw threadError;
      const {error: sendError} = await supabase.from('conversation_messages').insert({
        thread_id: thread.id, sender_id: profile.id, body: body.trim()
      });
      if (sendError) throw sendError;
      setBody(''); setSubject(''); setRecipientId(''); setStudentId('');
      setNotice('Message envoyé.');
      await loadThreads();
      await loadMessages(thread);
    } catch(e) { setError(e.message || 'Envoi impossible.'); }
    finally { setBusy(false); }
  }

  async function sendReply(e) {
    e.preventDefault();
    if (!selected || !body.trim()) return;
    setBusy(true); setError('');
    try {
      const {error: sendError} = await supabase.from('conversation_messages').insert({
        thread_id:selected.id, sender_id:profile.id, body:body.trim()
      });
      if (sendError) throw sendError;
      setBody('');
      await loadMessages(selected);
      await loadThreads();
    } catch(e) { setError(e.message || 'Envoi impossible.'); }
    finally { setBusy(false); }
  }

  if (!eligible) return null;
  const heading = isParent ? 'Messagerie avec la direction' : isStudent ? 'Échanges avec les enseignants' : isTeacher ? 'Messages des élèves' : 'Messagerie des parents';
  const help = isParent ? 'Votre compte communique uniquement avec la direction.' : isStudent ? 'Choisissez un enseignant affecté à votre classe.' : isTeacher ? 'Répondez aux élèves qui vous écrivent.' : 'Répondez aux parents de votre établissement.';
  const studentName = id => { const st = students.find(x => String(x.id) === String(id)); return st ? [st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ') : 'Élève'; };
  const otherName = t => people.find(x => x.id === (t.participant_a === profile.id ? t.participant_b : t.participant_a))?.name || (t.participant_a === profile.id ? 'Destinataire' : 'Expéditeur');

  return (
    <div style={{position:'fixed',right:14,bottom:14,zIndex:9998,fontFamily:'inherit'}}>
      <button onClick={() => setOpened(v=>!v)} style={{border:0,borderRadius:28,padding:'12px 17px',background:'#123b68',color:'#fff',fontWeight:700,boxShadow:'0 5px 22px #0003',cursor:'pointer'}}>
        {opened ? 'Fermer' : '✉ Conversations'}{threads.length ? ' · '+threads.length : ''}
      </button>
      {opened && <section style={{position:'absolute',right:0,bottom:56,width:'min(92vw,410px)',height:'min(72vh,590px)',background:'#fff',color:'#172033',borderRadius:16,boxShadow:'0 10px 35px #0004',border:'1px solid #dbe3ed',display:'flex',flexDirection:'column',overflow:'hidden'}}>
        <header style={{padding:14,background:'#123b68',color:'#fff'}}>
          <strong>{heading}</strong><div style={{fontSize:12,opacity:.9,marginTop:4}}>{help}</div>
        </header>
        {error && <div style={{padding:9,color:'#b42318',fontSize:12,background:'#fff1f0'}}>{error}</div>}
        {notice && <div style={{padding:8,color:'#067647',fontSize:12}}>{notice}</div>}
        <div style={{display:'flex',flex:1,minHeight:0}}>
          {!creating && <aside style={{width:selected?'38%':'100%',overflowY:'auto',borderRight:'1px solid #e5eaf0'}}>
            {(isParent || isStudent) && <button onClick={()=>{setCreating(true);setSelected(null);setMessages([]);setBody('');}} style={{width:'100%',padding:11,border:0,background:'#eaf2fb',color:'#123b68',fontWeight:700}}>+ Nouveau message</button>}
            {threads.map(t=><button key={t.id} onClick={()=>loadMessages(t)} style={{display:'block',width:'100%',textAlign:'left',padding:10,border:0,borderBottom:'1px solid #edf0f4',background:selected?.id===t.id?'#eef5ff':'#fff',cursor:'pointer'}}>
              <div style={{fontWeight:700,fontSize:12}}>{t.subject || 'Conversation'}</div>
              <div style={{fontSize:11,color:'#667085',marginTop:4}}>{isParent ? studentName(t.student_id) : isStudent ? 'Enseignant' : t.conversation_type==='parent_direction' ? 'Parent' : 'Élève'}</div>
              <div style={{fontSize:10,color:'#98a2b3',marginTop:3}}>{new Date(t.last_message_at || t.created_at).toLocaleDateString('fr-FR')}</div>
            </button>)}
            {!threads.length && <p style={{padding:12,fontSize:12,color:'#667085'}}>Aucune conversation pour le moment.</p>}
          </aside>}
          {(selected || creating) && <div style={{flex:1,minWidth:0,display:'flex',flexDirection:'column'}}>
            <div style={{padding:8,borderBottom:'1px solid #e5eaf0',display:'flex',justifyContent:'space-between',fontSize:12}}>
              <strong>{creating?'Nouveau message':selected?.subject}</strong>
              <button onClick={()=>{setSelected(null);setCreating(false);}} style={{border:0,background:'transparent',color:'#475467'}}>Retour</button>
            </div>
            {creating ? <form onSubmit={startConversation} style={{flex:1,minWidth:0,width:'100%',boxSizing:'border-box',padding:12,display:'flex',flexDirection:'column',gap:10,overflowY:'auto'}}>
              {directoryLoading && <small style={{color:'#475467'}}>Chargement des enfants et de la direction…</small>}
              {isParent && <select value={studentId} onChange={e=>setStudentId(e.target.value)} required disabled={directoryLoading || !students.length} style={{width:'100%',boxSizing:'border-box',padding:11,border:'1px solid #cbd5e1',borderRadius:8,background:'#fff',color:'#172033'}}><option value="">Choisir l’enfant</option>{students.map(x=><option key={x.id} value={x.id}>{[x.nom,x.post_nom,x.prenom].filter(Boolean).join(' ')}</option>)}</select>}
              <select value={recipientId} onChange={e=>setRecipientId(e.target.value)} required disabled={directoryLoading || !people.length} style={{width:'100%',boxSizing:'border-box',padding:11,border:'1px solid #cbd5e1',borderRadius:8,background:'#fff',color:'#172033'}}><option value="">Choisir le destinataire</option>{people.map(x=><option key={x.id} value={x.id}>{x.name} — {accountRoleLabel(x.role)}</option>)}</select>
              <input value={subject} onChange={e=>setSubject(e.target.value)} placeholder="Objet (facultatif)" style={{padding:8,border:'1px solid #cbd5e1',borderRadius:8}}/>
              <textarea value={body} onChange={e=>setBody(e.target.value)} placeholder="Écrire votre message..." required rows={5} style={{padding:8,border:'1px solid #cbd5e1',borderRadius:8,resize:'vertical'}}/>
              <button disabled={busy || directoryLoading || !people.length || (isParent && !students.length)} type="submit" style={{padding:12,border:0,borderRadius:8,background:'#123b68',color:'#fff',fontWeight:700,cursor:'pointer'}}>{busy?'Envoi…':'Envoyer'}</button>
              {!directoryLoading && isParent && !students.length && <small style={{color:'#b42318'}}>Aucun enfant rattaché à ce compte n’a été chargé.</small>}
              {!directoryLoading && !people.length && <small style={{color:'#b42318'}}>Aucun membre de la direction disponible. Vérifiez le compte de direction de l’établissement.</small>}
            </form> : <>
              <div style={{flex:1,overflowY:'auto',padding:9,display:'flex',flexDirection:'column',gap:8}}>
                {messages.map(m=><div key={m.id} style={{alignSelf:m.sender_id===profile.id?'flex-end':'flex-start',maxWidth:'92%',background:m.sender_id===profile.id?'#e7f1ff':'#f2f4f7',borderRadius:10,padding:9,fontSize:12,whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>
                  {m.body}<div style={{fontSize:9,color:'#667085',marginTop:5}}>{new Date(m.created_at).toLocaleString('fr-FR')}</div>
                </div>)}
              </div>
              <form onSubmit={sendReply} style={{padding:8,borderTop:'1px solid #e5eaf0',display:'flex',gap:6}}>
                <textarea value={body} onChange={e=>setBody(e.target.value)} placeholder="Votre réponse..." rows={2} required style={{flex:1,minWidth:0,padding:8,border:'1px solid #cbd5e1',borderRadius:8,resize:'none'}}/>
                <button disabled={busy} type="submit" style={{border:0,borderRadius:8,padding:'0 11px',background:'#123b68',color:'#fff'}}>➤</button>
              </form>
            </>}
          </div>}
        </div>
      </section>}
    </div>
  );
}

function ModernTheme() {
  const css = [
    ':root { color-scheme: light; --mrpen-ink:#18324f; --mrpen-blue:#245b91; --mrpen-blue-soft:#eaf3fb; --mrpen-line:#e2eaf2; --mrpen-bg:#f4f8fc; }',
    'body { margin:0; background:var(--mrpen-bg); color:var(--mrpen-ink); font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif; }',
    '* { box-sizing:border-box; }',
    '.mrpen-modern-surface { min-height:100vh; background:linear-gradient(145deg,#f7faff 0%,#eef4fa 52%,#f8fafc 100%); }',
    '.mrpen-modern-surface h1 { letter-spacing:-.035em; }',
    '.mrpen-modern-surface h2 { color:#183f68; font-weight:800; letter-spacing:-.02em; }',
    '.mrpen-modern-surface h3 { color:#244d76; }',
    '.mrpen-modern-surface section, .mrpen-modern-surface article { border-color:var(--mrpen-line); }',
    '.mrpen-modern-surface input:not([type=checkbox]):not([type=radio]), .mrpen-modern-surface select, .mrpen-modern-surface textarea { max-width:100%; border-color:#cfdae7; border-radius:11px; background:#fff; color:#18324f; }',
    '.mrpen-modern-surface input:focus, .mrpen-modern-surface select:focus, .mrpen-modern-surface textarea:focus { outline:3px solid rgba(53,119,177,.15); border-color:#4b86b7; }',
    '.mrpen-modern-surface button { transition:filter .16s ease,transform .16s ease,box-shadow .16s ease; }',
    '.mrpen-modern-surface button:focus-visible { outline:3px solid rgba(53,119,177,.28); outline-offset:2px; }',
    '.mrpen-modern-surface button:disabled { opacity:.58; cursor:not-allowed; }',
    '.mrpen-modern-surface table { width:100%; border-collapse:separate; border-spacing:0; }',
    '.mrpen-modern-surface th { background:#edf4fa; color:#244d76; font-weight:800; }',
    '.mrpen-modern-surface td, .mrpen-modern-surface th { border-color:#e4ebf2; }',
    '.mrpen-modern-surface [style*=min-height\\: 78px], .mrpen-modern-surface [style*=min-height\\: 82px] { min-height:70px !important; border-radius:14px !important; border-color:#dce7f1 !important; box-shadow:0 4px 14px rgba(25,58,91,.055) !important; }',
    '.mrpen-overview-charts,.mrpen-overview-bottom { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:0 0 20px; }',
    '.mrpen-overview-chart-card,.mrpen-overview-quick-card,.mrpen-overview-alert-card { min-width:0;padding:18px;border:1px solid #dce7f2;border-radius:16px;background:#fff;box-shadow:0 5px 18px rgba(27,62,96,.055); }',
    '.mrpen-overview-chart-heading { display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px;color:#0870bd; } .mrpen-overview-chart-heading h3 { margin:0;color:#123b70;font-size:16px;font-weight:850; } .mrpen-overview-chart-heading p { margin:4px 0 0;color:#71849a;font-size:11px; }',
    '.mrpen-overview-bar-row,.mrpen-overview-finance-line { display:flex;justify-content:space-between;align-items:center;gap:10px;margin:13px 0 7px;color:#36516e;font-size:12px; } .mrpen-overview-bar-row strong,.mrpen-overview-finance-line strong { color:#102d59;font-variant-numeric:tabular-nums; }',
    '.mrpen-overview-bar-track { height:11px;overflow:hidden;border-radius:999px;background:#eaf0f6; } .mrpen-overview-bar-track span { display:block;height:100%;border-radius:999px;transition:width .25s ease; } .mrpen-overview-chart-foot { margin-top:8px;color:#75869a;font-size:10px; }',
    '.mrpen-overview-mini-stats { display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:18px; } .mrpen-overview-mini-stats div { display:grid;gap:4px;padding:11px;border-radius:11px;background:#f3f8fd; } .mrpen-overview-mini-stats strong { color:#123b70;font-size:21px; } .mrpen-overview-mini-stats span { color:#6b7f93;font-size:11px; }',
    '.mrpen-overview-finance-line span { display:flex;align-items:center;gap:7px; } .mrpen-overview-finance-line i { width:9px;height:9px;border-radius:50%; } .mrpen-finance-track { height:9px;margin-bottom:13px; }',
    '.mrpen-overview-quick-grid { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px; } .mrpen-overview-quick-grid button { display:flex;align-items:center;justify-content:flex-start;gap:8px;min-width:0;padding:12px 10px;border:1px solid #e0eaf3;border-radius:11px;background:#f7fbff;color:#1766a8;text-align:left;font-weight:750;font-size:11px;cursor:pointer; } .mrpen-overview-quick-grid button span { flex:1; } .mrpen-overview-quick-grid button:hover { background:#eaf5ff;border-color:#b6d7f2; }',
    '.mrpen-overview-alert-row { display:flex;align-items:flex-start;gap:10px;padding:12px 0;border-top:1px solid #edf2f7; } .mrpen-overview-alert-row div { display:grid;gap:4px;min-width:0; } .mrpen-overview-alert-row strong { color:#233f60;font-size:12px; } .mrpen-overview-alert-row small { color:#77889a;font-size:10px;line-height:1.45; } .mrpen-alert-dot { flex:0 0 9px;height:9px;margin-top:4px;border-radius:50%; } .mrpen-alert-dot.amber { background:#ef9412; } .mrpen-alert-dot.blue { background:#1687df; } .mrpen-alert-dot.green { background:#12a76a; }',
    '@media (max-width:900px) { .mrpen-overview-quick-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }',
    '@media (max-width:760px) { .mrpen-overview-charts,.mrpen-overview-bottom { grid-template-columns:1fr;gap:12px; } .mrpen-overview-chart-card,.mrpen-overview-quick-card,.mrpen-overview-alert-card { padding:14px; } .mrpen-overview-quick-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .mrpen-overview-quick-grid button { padding:10px 8px;font-size:10px; } }',
    '.mrpen-role-hero { margin-bottom:20px; }',
    '@media (max-width:760px) { .mrpen-role-hero { grid-template-columns:72px minmax(0,1fr);min-height:118px;gap:10px; } .mrpen-role-hero .mrpen-hero-school-mark { min-height:118px; } .mrpen-role-hero .mrpen-hero-copy { padding:11px 9px 11px 0; } .mrpen-role-hero .mrpen-hero-copy h1 { font-size:18px; } .mrpen-role-hero .mrpen-hero-copy p { font-size:11px; } }',
    '.mrpen-overview-hero { margin-bottom:22px; }',
    '@media (max-width:760px) { .mrpen-overview-hero .mrpen-hero-school-mark { min-height:120px; } .mrpen-overview-hero .mrpen-hero-copy h1 { font-size:18px; } .mrpen-overview-hero .mrpen-hero-user { display:none; } }',
    `.mrpen-hero-banner { position:relative;display:block;overflow:hidden;margin:0 0 22px;border:1px solid #c6dff5;border-radius:18px;background-color:#dceeff;background-image:linear-gradient(90deg,rgba(230,243,255,.06),rgba(230,243,255,.14)),url("${heroBannerImage}");background-size:cover;background-position:center;box-shadow:0 8px 24px rgba(22,77,132,.09);min-height:176px; }`,
    '.mrpen-hero-school-mark { position:absolute;left:31%;top:12px;width:46px;height:46px;min-height:0;display:grid;place-items:center;padding:4px;border:1px solid rgba(255,255,255,.8);border-radius:12px;background:rgba(255,255,255,.88);box-shadow:0 3px 10px rgba(10,49,91,.12); }',
    '.mrpen-hero-school-mark img { display:block;width:100%;height:100%;max-height:38px;object-fit:contain;border-radius:8px; }',
    '.mrpen-hero-logo-placeholder { width:100%;height:100%;min-height:130px;display:grid;place-items:center;color:#fff;background:linear-gradient(145deg,#0c4b91,#087acb);border-radius:12px; }',
    '.mrpen-hero-copy { position:relative;width:39%;min-width:0;margin-left:30%;padding:66px 10px 18px;text-align:center; }',
    '.mrpen-hero-eyebrow { display:block;margin-bottom:8px;color:#15518c;font-size:11px;font-weight:850;letter-spacing:.09em; }',
    '.mrpen-hero-copy h1 { margin:0;color:#073b83;font-size:clamp(21px,2.4vw,32px);line-height:1.15;font-weight:850; }',
    '.mrpen-hero-school-name { display:inline-flex;margin-top:12px;padding:8px 17px;border-radius:999px;background:#0755a5;color:#fff;font-size:clamp(14px,1.4vw,18px); }',
    '.mrpen-hero-copy p { margin:10px 0 0;color:#143f70;font-size:14px;font-weight:650;font-style:italic; }',
    '.mrpen-hero-user { display:block;margin-top:9px;color:#486b8e;font-size:11px; }',
    '.mrpen-hero-switch { display:block;margin-top:10px;color:#173f6d;font-size:12px;font-weight:750; } .mrpen-hero-switch select { display:block;margin-top:4px;max-width:100%;padding:8px 10px;border:1px solid #b8d1e8;border-radius:8px;background:#fff; }',
    '.mrpen-hero-flag { display:none; } .mrpen-hero-flag span { display:none; }',
    '@media (max-width:760px) { .mrpen-hero-banner { min-height:132px;border-radius:13px;background-position:center;background-size:cover; } .mrpen-hero-school-mark { left:29%;top:7px;width:32px;height:32px;padding:3px;border-radius:8px; } .mrpen-hero-school-mark img { max-height:26px; } .mrpen-hero-logo-placeholder { min-height:0; } .mrpen-hero-copy { width:44%;margin-left:28%;padding:44px 5px 10px; } .mrpen-hero-copy h1 { font-size:15px;line-height:1.1; } .mrpen-hero-copy p { font-size:10px;margin-top:5px; } .mrpen-hero-school-name { margin-top:5px;padding:4px 7px;font-size:11px; } .mrpen-hero-user { display:none; } .mrpen-hero-eyebrow { font-size:8px;margin-bottom:4px; } .mrpen-hero-flag { display:none; } }',
    '@media (max-width:760px) { .mrpen-role-hero .mrpen-hero-school-mark,.mrpen-overview-hero .mrpen-hero-school-mark { min-height:0; } .mrpen-role-hero .mrpen-hero-copy,.mrpen-overview-hero .mrpen-hero-copy { width:44%;margin-left:28%;padding:44px 5px 10px; } .mrpen-role-hero .mrpen-hero-copy h1,.mrpen-overview-hero .mrpen-hero-copy h1 { font-size:15px;line-height:1.1; } .mrpen-overview-hero .mrpen-hero-user { display:none; } }',
    '.mrpen-workspace-layout { display:grid !important; grid-template-columns:246px minmax(0,1fr); grid-template-rows:auto minmax(0,1fr); align-items:start; min-height:100vh; }',
    '.mrpen-workspace-sidebar { grid-column:1;grid-row:1 / span 2;position:sticky;top:0;height:100vh;min-height:100vh;overflow-y:auto;display:flex;flex-direction:column;padding:18px 12px 16px;color:#fff;background:linear-gradient(180deg,#073b83 0%,#052f70 100%);box-shadow:4px 0 18px rgba(3,35,82,.13);z-index:5; }',
    '.mrpen-sidebar-brand { display:flex;flex-direction:column;align-items:center;gap:5px;padding:4px 6px 22px;text-align:center;border-bottom:1px solid rgba(255,255,255,.18); }',
    '.mrpen-sidebar-emblem { width:72px;height:72px;display:grid;place-items:center;color:#fff;border:2px solid rgba(255,255,255,.65);border-radius:50%;background:rgba(255,255,255,.09);margin-bottom:5px; }',
    '.mrpen-sidebar-brand strong { font-size:15px;line-height:1.25;color:#fff; }',
    '.mrpen-sidebar-brand span { color:#ffe15b;font-size:16px;font-weight:800;font-style:italic; }',
    '.mrpen-sidebar-group { display:flex;flex-direction:column;gap:4px;margin-top:8px; }',
    '.mrpen-sidebar-group-title { padding:5px 9px 2px;color:#d8e8ff;font-size:12px;font-weight:800; }',
    '.mrpen-sidebar-emblem { overflow:hidden; } .mrpen-sidebar-emblem > * { max-width:100%;max-height:100%; }',
    '@media (max-width:760px) { .mrpen-sidebar-group { display:contents; } .mrpen-sidebar-group-title { display:none; } }',
    '.mrpen-sidebar-label { padding:17px 9px 8px;color:#d8e8ff;font-size:11px;font-weight:800;letter-spacing:.08em; }',
    '.mrpen-sidebar-nav { display:flex;flex-direction:column;gap:4px; }',
    '.mrpen-sidebar-link { display:flex;align-items:center;gap:12px;width:100%;min-height:44px;padding:9px 11px;border:0;border-radius:9px;background:transparent;color:#f4f8ff;text-align:left;font-size:14px;font-weight:650;cursor:pointer; }',
    '.mrpen-sidebar-link:hover { background:rgba(255,255,255,.12); }',
    '.mrpen-sidebar-link:focus-visible { outline:3px solid #ffe15b;outline-offset:2px; } .mrpen-sidebar-link svg { flex:0 0 19px; }',
    '.mrpen-sidebar-link.is-active { background:linear-gradient(100deg,#087be8,#168cf5);color:#fff;box-shadow:0 4px 12px rgba(0,0,0,.15); }',
    '.mrpen-sidebar-link span { min-width:0; }',
    '.mrpen-sidebar-footer { margin-top:auto;padding:22px 8px 5px;color:#d6e7ff;font-size:11px;font-style:italic;line-height:1.5;text-align:center; }',
    '.mrpen-workspace-layout > header { grid-column:2;grid-row:1;min-width:0; }',
    '.mrpen-workspace-layout > .adminContent { grid-column:2;grid-row:2;min-width:0;width:100%; }',
    '@media (max-width:760px) { .mrpen-workspace-layout { grid-template-columns:1fr !important;grid-template-rows:auto auto 1fr !important; } .mrpen-workspace-sidebar { grid-column:1;grid-row:1;position:sticky;top:0;height:auto;min-height:0;padding:8px 9px;background:linear-gradient(100deg,#073b83 0%,#06458f 100%);box-shadow:0 4px 14px rgba(3,35,82,.18);z-index:20; } .mrpen-sidebar-brand { flex-direction:row;justify-content:flex-start;text-align:left;padding:2px 5px 9px;gap:8px; } .mrpen-sidebar-emblem { width:35px;height:35px;margin:0; } .mrpen-sidebar-emblem svg { width:23px;height:23px; } .mrpen-sidebar-brand strong { font-size:13px; } .mrpen-sidebar-brand span { font-size:13px; } .mrpen-sidebar-label,.mrpen-sidebar-footer { display:none; } .mrpen-sidebar-nav { flex-direction:row;overflow-x:auto;padding:7px 0 3px;scrollbar-width:none;-webkit-overflow-scrolling:touch;gap:6px;scroll-snap-type:x proximity; } .mrpen-sidebar-nav::-webkit-scrollbar { display:none; } .mrpen-sidebar-link { width:auto;min-width:max-content;min-height:40px;padding:8px 11px;font-size:12px;gap:7px;scroll-snap-align:start; } .mrpen-sidebar-link.is-active { background:#168cf5;box-shadow:inset 0 -3px 0 #ffe15b,0 3px 9px rgba(0,0,0,.15); } .mrpen-workspace-layout > header { grid-column:1;grid-row:2; } .mrpen-workspace-layout > .adminContent { grid-column:1;grid-row:3; } }',
    '@media (min-width:761px) { .mrpen-modern-surface .adminContent { width:100%;max-width:none;margin:0;padding:18px 22px 40px !important; } .mrpen-modern-surface .welcome { padding:24px 28px; } .mrpen-modern-surface .panel { padding:21px 23px; } .mrpen-modern-surface .schoolMenuGrid, .mrpen-modern-surface .adminMenuGrid { grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px; } .mrpen-modern-surface .headerInner { padding-left:22px;padding-right:22px; } .mrpen-modern-surface .mrpen-workspace-sidebar { width:246px; } }',
    '@media (min-width:1280px) { .mrpen-modern-surface .adminContent { padding-left:28px !important;padding-right:28px !important; } .mrpen-modern-surface .welcome { min-height:172px; } .mrpen-modern-surface .panelTitle { gap:18px; } .mrpen-modern-surface .mrpen-workspace-layout { grid-template-columns:258px minmax(0,1fr); } }',
    '@media (min-width:761px) and (max-width:1024px) { .mrpen-modern-surface .mrpen-workspace-layout { grid-template-columns:210px minmax(0,1fr); } .mrpen-modern-surface .mrpen-workspace-sidebar { padding-left:9px;padding-right:9px; } .mrpen-modern-surface .mrpen-sidebar-link { font-size:13px;gap:9px; } .mrpen-modern-surface .adminContent { padding:14px 12px 30px !important; } }',
    '.mrpen-modern-surface .adminContent > * { min-width:0; } .mrpen-modern-surface .panel, .mrpen-modern-surface .welcome { max-width:100%; } .mrpen-modern-surface img { max-width:100%; }',
    '.mrpen-mobile-menu-toggle { display:none; }',
    '@media (max-width:760px) { .mrpen-workspace-sidebar { position:sticky;top:0; } .mrpen-sidebar-brand { position:relative;min-height:43px;padding-right:88px; } .mrpen-mobile-menu-toggle { display:inline-flex;align-items:center;justify-content:center;gap:6px;position:absolute;right:4px;top:2px;min-height:38px;padding:7px 10px;border:1px solid rgba(255,255,255,.35);border-radius:8px;background:rgba(255,255,255,.10);color:#fff;font-size:13px;font-weight:750; } .mrpen-sidebar-nav { display:none;position:fixed;top:68px;left:10px;right:10px;z-index:1000;max-height:calc(100dvh - 88px);overflow-y:auto;flex-direction:column;align-items:stretch;gap:2px;padding:10px;border:1px solid rgba(255,255,255,.18);border-radius:12px;background:#073b83;box-shadow:0 14px 34px rgba(3,24,55,.32); } .mrpen-workspace-sidebar.is-mobile-menu-open .mrpen-sidebar-nav { display:flex; } .mrpen-sidebar-group { display:flex !important;flex-direction:column;gap:2px;margin:0; } .mrpen-sidebar-group-title { display:block !important;padding:10px 10px 4px;color:#bcdcff;font-size:11px;letter-spacing:.07em;text-transform:uppercase; } .mrpen-sidebar-link { width:100%;min-width:0;min-height:42px;justify-content:flex-start;padding:8px 10px;font-size:14px;border-radius:7px; } .mrpen-sidebar-link.is-active { background:#168cf5;box-shadow:inset 3px 0 0 #ffe15b; } }',
    '.mrpen-modern-surface { --mrpen-navy:#073b83; --mrpen-blue:#087be8; --mrpen-green:#08a85b; --mrpen-purple:#7045e8; --mrpen-orange:#f28a00; }',
    '.mrpen-modern-surface header[style], .mrpen-modern-surface header { background:linear-gradient(100deg,#ffffff 0%,#f2f7ff 100%) !important; color:#082c67 !important; border-bottom:1px solid #d9e6f5; box-shadow:0 3px 14px rgba(8,44,103,.09) !important; }',
    '.mrpen-modern-surface .headerInner { max-width:none !important; min-height:68px; }',
    '.mrpen-modern-surface .headerBrand { color:#092b66 !important; gap:12px !important; }',
    '.mrpen-modern-surface .headerBrand strong { color:#092b66 !important; font-size:clamp(17px,2.3vw,25px); letter-spacing:-.03em; }',
    '.mrpen-modern-surface .headerBrand span { color:#31547e !important; }',
    '.mrpen-modern-surface .headerBrand:before { content:"🇨🇩"; display:grid; place-items:center; width:48px; height:36px; border-radius:6px; font-size:31px; line-height:1; background:#e9f2ff; }',
    '.mrpen-modern-surface .adminPage { background:linear-gradient(180deg,#eaf3ff 0%,#f5f8fd 260px,#f4f7fb 100%) !important; }',
    '.mrpen-modern-surface .adminContent { max-width:none !important; padding:14px 16px 34px !important; }',
    '.mrpen-modern-surface .welcome { position:relative; overflow:hidden; min-height:150px; border:1px solid #b9d8fa !important; border-radius:15px !important; background:linear-gradient(105deg,#d9edff 0%,#edf7ff 58%,#d5ebff 100%) !important; box-shadow:0 5px 16px rgba(13,63,130,.09) !important; }',
    '.mrpen-modern-surface .welcome:after { content:""; position:absolute; right:18px; top:12px; width:110px; height:110px; border-radius:50%; background:radial-gradient(circle at 35% 35%,rgba(8,123,232,.16),rgba(8,123,232,0) 72%); pointer-events:none; }',
    '.mrpen-modern-surface .pageHeading { color:#082f73 !important; }',
    '.mrpen-modern-surface .panel { border:1px solid #cbdced !important; border-radius:15px !important; box-shadow:0 4px 15px rgba(12,48,92,.07) !important; }',
    '.mrpen-modern-surface .schoolMenuCard, .mrpen-modern-surface .adminMenuCard { border:1px solid #c8d9ed !important; border-radius:13px !important; box-shadow:0 3px 10px rgba(12,48,92,.07) !important; transition:transform .16s ease,box-shadow .16s ease; }',
    '.mrpen-modern-surface .schoolMenuCard, .mrpen-modern-surface .adminMenuCard { position:relative;display:flex;align-items:center;gap:14px;min-height:104px;padding:15px !important;overflow:hidden;background:linear-gradient(145deg,#fff 0%,#f6faff 100%) !important;text-align:left; }',
    '.mrpen-modern-surface .schoolMenuCard:after, .mrpen-modern-surface .adminMenuCard:after { content:"";position:absolute;right:-24px;bottom:-34px;width:88px;height:88px;border-radius:50%;background:rgba(22,135,223,.055);pointer-events:none; }',
    '.mrpen-modern-surface .schoolMenuCard > div:first-child, .mrpen-modern-surface .adminMenuCard > div:first-child { flex:0 0 auto; }',
    '.mrpen-modern-surface .schoolMenuCard strong, .mrpen-modern-surface .adminMenuCard strong { display:block;color:#123b70;font-size:14px;line-height:1.35;font-weight:850; }',
    '.mrpen-modern-surface .schoolMenuCard small, .mrpen-modern-surface .adminMenuCard small { display:block;margin-top:5px;color:#71849a;font-size:11px;line-height:1.4; }',
    '.mrpen-modern-surface .schoolMenuCard:focus-visible, .mrpen-modern-surface .adminMenuCard:focus-visible { outline:3px solid #64b5f6;outline-offset:2px; }',
    '.mrpen-modern-surface .schoolMenuCard .menuPhoto, .mrpen-modern-surface .adminMenuCard .menuPhoto { width:82px;height:72px;border-radius:12px; }',
    '@media (max-width:760px) { .mrpen-modern-surface .schoolMenuCard, .mrpen-modern-surface .adminMenuCard { min-height:92px;padding:10px !important;gap:9px; } .mrpen-modern-surface .schoolMenuCard .menuPhoto, .mrpen-modern-surface .adminMenuCard .menuPhoto { width:58px;height:54px; } .mrpen-modern-surface .schoolMenuCard strong, .mrpen-modern-surface .adminMenuCard strong { font-size:12px; } }',

    '.mrpen-modern-surface .schoolMenuCard:hover, .mrpen-modern-surface .adminMenuCard:hover { transform:translateY(-2px); box-shadow:0 8px 18px rgba(12,48,92,.12) !important; }',
    '.mrpen-modern-surface .schoolMenuIcon, .mrpen-modern-surface .adminMenuIcon { background:linear-gradient(145deg,#e3f1ff,#c9e3ff) !important; color:#087be8 !important; }',
    '.mrpen-modern-surface .sectionToolbar { border:1px solid #d6e3f1; box-shadow:0 3px 12px rgba(12,48,92,.06); }',
    '.mrpen-modern-surface .primaryButton { background:linear-gradient(100deg,#087be8,#0758b7) !important; border-radius:10px !important; }',
    '@media (max-width:760px) { .mrpen-modern-surface .headerInner { align-items:center; flex-wrap:wrap; } .mrpen-modern-surface .adminContent { padding:10px 10px 26px !important; } .mrpen-modern-surface .welcome { min-height:120px; padding:17px !important; } .mrpen-modern-surface .welcomeIcon { display:none !important; } .mrpen-modern-surface .schoolMenuGrid, .mrpen-modern-surface .adminMenuGrid { grid-template-columns:repeat(2,minmax(0,1fr)) !important; } .mrpen-modern-surface .panel { padding:15px !important; } }',
    '@media (max-width:390px) { .mrpen-modern-surface .schoolMenuGrid, .mrpen-modern-surface .adminMenuGrid { grid-template-columns:1fr !important; } .mrpen-modern-surface .headerBrand:before { width:38px;height:30px;font-size:25px; } }',
    '.mrpen-modern-surface .panelTitle { align-items:flex-start;gap:12px; }',
    '.mrpen-modern-surface .panelTitle h2,.mrpen-modern-surface .panelHeader h2 { margin:0;color:#123b70;font-size:clamp(17px,2vw,21px);font-weight:850; }',
    '.mrpen-modern-surface .panelTitle p,.mrpen-modern-surface .panelHeader p { margin:5px 0 0;color:#71849a;font-size:12px;line-height:1.5; }',
    '.mrpen-modern-surface .field { min-width:0;margin-bottom:10px; }',
    '.mrpen-modern-surface .field label { display:block;margin:0 0 7px;color:#36516e;font-size:12px;font-weight:800; }',
    '.mrpen-modern-surface .field input:not([type=checkbox]):not([type=radio]),.mrpen-modern-surface .field select,.mrpen-modern-surface .field textarea { width:100%;min-height:44px;padding:10px 12px;border:1px solid #cbd9e8;border-radius:10px;background:#fff;color:#18324f;font:inherit;font-size:14px; }',
    '.mrpen-modern-surface .field textarea { min-height:104px;resize:vertical;line-height:1.5; }',
    '.mrpen-modern-surface .field input:disabled,.mrpen-modern-surface .field select:disabled,.mrpen-modern-surface .field textarea:disabled { background:#f1f5f9;color:#64748b;cursor:not-allowed; } .mrpen-modern-surface .field input[aria-invalid=true],.mrpen-modern-surface .field select[aria-invalid=true],.mrpen-modern-surface .field textarea[aria-invalid=true] { border-color:#dc5555;box-shadow:0 0 0 2px rgba(220,85,85,.10); } .mrpen-modern-surface .field input::placeholder,.mrpen-modern-surface .field textarea::placeholder { color:#91a1b3;opacity:1; }',
    '.mrpen-modern-surface .panel table { min-width:620px;border:1px solid #e1e9f2;border-radius:11px;overflow:hidden;background:#fff;font-size:13px; }',
    '.mrpen-modern-surface .panel th { padding:12px 13px;background:#edf4fb;color:#234d75;text-align:left;font-size:11px;font-weight:850;letter-spacing:.025em; }',
    '.mrpen-modern-surface .panel thead th { position:sticky;top:0;z-index:2; } .mrpen-modern-surface .panel table caption { padding:10px 12px;text-align:left;color:#526b85;font-weight:750; } .mrpen-modern-surface .panel td input,.mrpen-modern-surface .panel td select { max-width:100%;min-width:0; }',
    '.mrpen-modern-surface .panel td { padding:11px 13px;border-top:1px solid #edf1f6;color:#344e68;vertical-align:middle; }',
    '.mrpen-modern-surface .panel tbody tr:nth-child(even) { background:#fbfdff; }',
    '.mrpen-modern-surface .panel tbody tr:hover { background:#f0f7ff; }',
    '.mrpen-modern-surface .panel form { display:block; }',
    '.mrpen-modern-surface .primaryButton,.mrpen-modern-surface .secondaryButton { min-height:42px; }',
    '.mrpen-modern-surface button:focus-visible,.mrpen-modern-surface input:focus-visible,.mrpen-modern-surface select:focus-visible,.mrpen-modern-surface textarea:focus-visible { outline:3px solid #60a5fa;outline-offset:2px; } .mrpen-modern-surface button:disabled { opacity:.58;cursor:not-allowed;filter:saturate(.65); }',
    '@media (prefers-reduced-motion:reduce) { .mrpen-modern-surface *, .mrpen-modern-surface *:before, .mrpen-modern-surface *:after { scroll-behavior:auto !important;animation-duration:.01ms !important;animation-iteration-count:1 !important;transition-duration:.01ms !important; } }',
    '.mrpen-modern-surface .empty { border:1px dashed #cfdeed;border-radius:12px;background:#f8fbff;color:#71849a;line-height:1.55; }',
    '.mrpen-modern-surface .planCard { border-color:#e0e9f3;box-shadow:0 4px 14px rgba(20,55,90,.045); }',
    '.mrpen-modern-surface .plan-mobile-list { display:none; } @media (max-width:640px) { .mrpen-modern-surface { overflow-x:hidden; } .mrpen-modern-surface section { padding-left:14px !important; padding-right:14px !important; } .mrpen-modern-surface h1 { font-size:clamp(22px,6vw,29px) !important; } .mrpen-modern-surface h2 { font-size:clamp(18px,5vw,23px) !important; } .mrpen-modern-surface table { display:block;overflow-x:auto;white-space:nowrap;-webkit-overflow-scrolling:touch; } .mrpen-modern-surface .adminContent,.mrpen-modern-surface .panel { min-width:0 !important;max-width:100% !important; } .mrpen-modern-surface .plan-table-scroll { display:none !important; } .mrpen-modern-surface .plan-mobile-list { display:grid !important;grid-template-columns:minmax(0,1fr);gap:10px; } .mrpen-modern-surface .plan-mobile-card { min-width:0;border:1px solid #dbe5f0;border-radius:11px;padding:12px;background:#fff; } .mrpen-modern-surface .plan-mobile-heading { display:flex;align-items:flex-start;justify-content:space-between;gap:8px; } .mrpen-modern-surface .plan-mobile-heading strong { overflow-wrap:anywhere;color:#173b63; } .mrpen-modern-surface .plan-mobile-heading p { margin:4px 0 0;color:#64748b;font-size:12px; } .mrpen-modern-surface .plan-mobile-active,.mrpen-modern-surface .plan-mobile-inactive { flex-shrink:0;border-radius:20px;padding:4px 8px;font-size:11px;font-weight:700;background:#dcfce7;color:#15803d; } .mrpen-modern-surface .plan-mobile-inactive { background:#e2e8f0;color:#64748b; } .mrpen-modern-surface .plan-mobile-details { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:12px 0; } .mrpen-modern-surface .plan-mobile-details span { min-width:0;display:flex;flex-direction:column;gap:4px;background:#f8fafc;border-radius:7px;padding:7px; } .mrpen-modern-surface .plan-mobile-details small { color:#64748b;font-size:10px; } .mrpen-modern-surface .plan-mobile-details strong { font-size:12px;overflow-wrap:anywhere; } .mrpen-modern-surface .plan-mobile-actions { display:flex;flex-wrap:wrap;gap:7px;border-top:1px solid #edf1f7;padding-top:10px; } .mrpen-modern-surface .plan-table-scroll { display:block !important;width:100% !important;min-width:0 !important;max-width:100% !important;overflow-x:scroll !important;overflow-y:hidden !important;touch-action:pan-x pan-y;overscroll-behavior-x:contain;scrollbar-width:thin; } .mrpen-modern-surface .plan-table-scroll > table { display:table !important;width:max-content !important;min-width:650px !important;max-width:none !important;overflow:visible !important;white-space:nowrap; } .mrpen-modern-surface .plan-table-scroll th:last-child,.mrpen-modern-surface .plan-table-scroll td:last-child { position:sticky;right:0; } .mrpen-modern-surface .panelTitle { align-items:flex-start;flex-wrap:wrap; } .mrpen-modern-surface .panelTitle > button { max-width:100%; } .mrpen-modern-surface [style*=grid-template-columns] { min-width:0; } }'
  ].join('\n');
  return <style>{css}</style>;
}

function UserProfileControl({ profile, onLogout }) {
  const [open, setOpen] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [photoMessage, setPhotoMessage] = useState('');
  const [profileName, setProfileName] = useState(profile?.full_name || '');
  const [profilePhone, setProfilePhone] = useState(profile?.phone || '');
  const [newPassword, setNewPassword] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const fileInput = useRef(null);
  const roleLabels = {
    super_admin:'Super administrateur', chef_etablissement:'Chef d’établissement',
    directeur_etudes:'Directeur des études', prefet_etudes:'Préfet des études',
    comptable:'Comptable', percepteur:'Percepteur', charge_discipline:'Chargé de discipline',
    enseignant:'Enseignant', eleve:'Élève', parent:'Parent / responsable',
    promoteur:'Promoteur', institution_account:'Compte institutionnel'
  };
  const fullName = profile?.full_name || profile?.email || 'Utilisateur';
  const initials = fullName.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]?.toUpperCase()).join('') || 'U';

  useEffect(() => {
    setProfileName(profile?.full_name || '');
    setProfilePhone(profile?.phone || '');
  }, [profile?.full_name, profile?.phone]);

  async function saveParentProfile(event) {
    event.preventDefault();
    setProfileSaving(true); setProfileMessage('');
    try {
      const updates = { full_name: profileName.trim(), phone: profilePhone.trim() || null };
      if (!updates.full_name) throw new Error('Le nom complet est obligatoire.');
      const { error: profileError } = await supabase.from('Profiles').update(updates).eq('id', profile.id);
      if (profileError) throw profileError;
      if (newPassword.trim()) {
        if (newPassword.trim().length < 8) throw new Error('Le mot de passe doit contenir au moins 8 caractères.');
        const { error: passwordError } = await supabase.auth.updateUser({ password: newPassword.trim() });
        if (passwordError) throw passwordError;
      }
      setNewPassword('');
      setProfileMessage('Profil mis à jour. Rechargez la page pour actualiser le nom affiché partout.');
    } catch (error) {
      setProfileMessage(error?.message || 'Mise à jour impossible.');
    } finally { setProfileSaving(false); }
  }

  useEffect(() => {
    const openProfileFromParentMenu = () => setOpen(true);
    window.addEventListener('mrpen-open-profile', openProfileFromParentMenu);
    return () => window.removeEventListener('mrpen-open-profile', openProfileFromParentMenu);
  }, []);

  useEffect(() => {
    let active = true;
    let storagePath = '';
    async function refreshPhoto() {
      if (!supabase || !profile?.id) return;
      if (!storagePath) {
        const { data, error } = await supabase.from('user_profile_photos')
          .select('storage_path').eq('user_id', profile.id).maybeSingle();
        if (!active || error || !data?.storage_path) return;
        storagePath = data.storage_path;
      }
      const { data: signed, error: signedError } = await supabase.storage
        .from('profile-photos').createSignedUrl(storagePath, 3600);
      if (active && !signedError && signed?.signedUrl) setPhotoUrl(signed.signedUrl);
    }
    refreshPhoto();
    // Renouveler avant l'expiration de l'URL signée (valable une heure).
    const refreshTimer = setInterval(refreshPhoto, 50 * 60 * 1000);
    return () => { active = false; clearInterval(refreshTimer); };
  }, [profile?.id]);

  async function uploadPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoMessage('');
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) {
      setPhotoMessage('Format accepté : JPG, PNG ou WEBP.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoMessage('La photo ne doit pas dépasser 5 Mo.');
      event.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const safeName = file.name.toLowerCase().replace(/[^a-z0-9.-]/g,'-').slice(-70) || 'photo';
      const path = profile.id + '/' + Date.now() + '-' + safeName;
      const { data: uploaded, error: uploadError } = await supabase.storage
        .from('profile-photos').upload(path, file, { contentType:file.type, upsert:false, cacheControl:'3600' });
      if (uploadError) throw uploadError;
      const { error: saveError } = await supabase.from('user_profile_photos').upsert({
        user_id:profile.id, storage_path:uploaded.path, updated_at:new Date().toISOString()
      }, { onConflict:'user_id' });
      if (saveError) throw saveError;
      const { data: signed, error: signedError } = await supabase.storage
        .from('profile-photos').createSignedUrl(uploaded.path, 3600);
      if (signedError) throw signedError;
      setPhotoUrl(signed.signedUrl);
      setPhotoMessage('Photo de profil mise à jour.');
    } catch (error) {
      setPhotoMessage('Enregistrement impossible : ' + (error?.message || 'erreur inconnue'));
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  return <div style={{position:'relative',display:'flex',alignItems:'center',gap:9,flexShrink:0}}>
    <button type="button" onClick={()=>setOpen(value=>!value)} aria-expanded={open}
      style={{display:'flex',alignItems:'center',gap:10,border:'1px solid #dbe6f2',borderRadius:30,
        padding:'5px 10px 5px 5px',background:'#fff',color:'#102c62',cursor:'pointer',maxWidth:'min(340px,55vw)'}}>
      <span style={{width:44,height:44,borderRadius:'50%',overflow:'hidden',display:'grid',placeItems:'center',
        background:'#dcecff',color:'#123b70',fontWeight:800,flexShrink:0,border:'2px solid #d9e7f7'}}>
        {photoUrl?<img src={photoUrl} alt="Photo de profil" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:initials}
      </span>
      <span style={{display:'flex',flexDirection:'column',alignItems:'flex-start',minWidth:0,textAlign:'left'}}>
        <strong style={{fontSize:13,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:'190px'}}>{fullName}</strong>
        <small style={{fontSize:11,color:'#45617f'}}>{roleLabels[profile?.role] || 'Utilisateur'}</small>
      </span>
      <span aria-hidden="true">⌄</span>
    </button>
    {open && <div style={{position:'absolute',zIndex:1000,right:0,top:'calc(100% + 8px)',width:255,
      background:'#fff',border:'1px solid #dce6f1',borderRadius:14,padding:10,
      boxShadow:'0 14px 34px rgba(12,38,75,.2)',color:'#102c62'}}>
      <div style={{display:'flex',alignItems:'center',gap:9,padding:'7px 6px 11px',borderBottom:'1px solid #e8eef5',marginBottom:7}}>
        <span style={{width:42,height:42,borderRadius:'50%',overflow:'hidden',display:'grid',placeItems:'center',background:'#dcecff',fontWeight:800}}>
          {photoUrl?<img src={photoUrl} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:initials}
        </span>
        <span style={{minWidth:0}}><strong style={{display:'block',fontSize:12}}>{fullName}</strong><small>{roleLabels[profile?.role] || 'Utilisateur'}</small></span>
      </div>
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} style={{display:'none'}}/>
      <button type="button" disabled={uploading} onClick={()=>fileInput.current?.click()}
        style={{width:'100%',textAlign:'left',border:0,borderRadius:9,padding:'10px',background:'#087bea',color:'#fff',fontWeight:700,cursor:'pointer'}}>
        {uploading?'Envoi de la photo...':'📷  Changer ma photo'}
      </button>
      {photoMessage&&<p role="status" style={{fontSize:11,lineHeight:1.4,margin:'8px 4px',color:photoMessage.startsWith('Photo')?'#087a4a':'#b42318'}}>{photoMessage}</p>}
      {profile?.role === 'parent' && <form onSubmit={saveParentProfile} style={{display:'grid',gap:7,padding:'10px 4px',borderTop:'1px solid #e8eef5',marginTop:8}}>
        <strong style={{fontSize:12}}>Informations personnelles</strong>
        <label style={{fontSize:11,fontWeight:700}}>Nom complet</label>
        <input value={profileName} onChange={e=>setProfileName(e.target.value)} required style={{width:'100%',boxSizing:'border-box',padding:8,border:'1px solid #cbd8e8',borderRadius:7}}/>
        <label style={{fontSize:11,fontWeight:700}}>Téléphone</label>
        <input type="tel" value={profilePhone} onChange={e=>setProfilePhone(e.target.value)} style={{width:'100%',boxSizing:'border-box',padding:8,border:'1px solid #cbd8e8',borderRadius:7}}/>
        <label style={{fontSize:11,fontWeight:700}}>Nouveau mot de passe (facultatif)</label>
        <input type="password" minLength={8} value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="8 caractères minimum" style={{width:'100%',boxSizing:'border-box',padding:8,border:'1px solid #cbd8e8',borderRadius:7}}/>
        {profileMessage&&<small role="status" style={{color:profileMessage.startsWith('Profil')?'#087a4a':'#b42318'}}>{profileMessage}</small>}
        <button type="submit" disabled={profileSaving} style={{width:'100%',border:0,borderRadius:8,padding:9,background:'#123b70',color:'#fff',fontWeight:700}}>{profileSaving?'Enregistrement...':'Enregistrer mon profil'}</button>
      </form>}
      <button type="button" onClick={onLogout} style={{width:'100%',textAlign:'left',border:0,borderRadius:9,padding:'10px',marginTop:5,background:'#fff',color:'#b42318',fontWeight:700,cursor:'pointer'}}>↪ Déconnexion</button>
    </div>}
  </div>;
}

function GlobalZoomControl() {
  const [zoom, setZoom] = useState(() => {
    try {
      const saved = Number(window.localStorage.getItem('mrpen-platform-zoom'));
      return Number.isFinite(saved) && saved >= 50 && saved <= 150 ? saved : 100;
    } catch { return 100; }
  });
  const [position, setPosition] = useState(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem('mrpen-zoom-position') || 'null');
      return saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)
        ? { left: saved.left, top: saved.top } : { right: 12, top: 12 };
    } catch { return { right: 12, top: 12 }; }
  });
  const dragRef = useRef(null);

  useEffect(() => {
    document.documentElement.style.zoom = String(zoom / 100);
    try { window.localStorage.setItem('mrpen-platform-zoom', String(zoom)); } catch {}
    return () => { document.documentElement.style.zoom = ''; };
  }, [zoom]);

  const changeZoom = amount => setZoom(current => Math.max(50, Math.min(150, current + amount)));
  const startDrag = event => {
    event.preventDefault();
    const rect = event.currentTarget.parentElement.getBoundingClientRect();
    dragRef.current = { pointerId: event.pointerId, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = event => {
    if (!dragRef.current || dragRef.current.pointerId !== event.pointerId) return;
    const width = event.currentTarget.offsetWidth;
    const height = event.currentTarget.offsetHeight;
    const left = Math.max(0, Math.min(window.innerWidth - width, event.clientX - dragRef.current.offsetX));
    const top = Math.max(0, Math.min(window.innerHeight - height, event.clientY - dragRef.current.offsetY));
    const next = { left, top };
    setPosition(next);
    try { window.localStorage.setItem('mrpen-zoom-position', JSON.stringify(next)); } catch {}
  };
  const stopDrag = event => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  };
  const buttonStyle = {
    width:34, height:34, border:'1px solid #cbd8e8', borderRadius:9,
    background:'#fff', color:'#123b70', display:'grid', placeItems:'center',
    cursor:'pointer', padding:0
  };

  return <div role="group" aria-label="Réglage du zoom de la plateforme"
    onPointerMove={moveDrag} onPointerUp={stopDrag} onPointerCancel={stopDrag}
    style={{
      position:'fixed', ...(position.left !== undefined ? {left:position.left,top:position.top} : {right:position.right,top:position.top}),
      zIndex:10020, display:'flex', alignItems:'center', gap:6, padding:'5px 7px',
      borderRadius:12, background:'#fff', border:'1px solid #d7e2ef',
      boxShadow:'0 4px 16px rgba(15,40,80,.16)', color:'#123b70', touchAction:'none'
    }}>
    <button type="button" aria-label="Déplacer les commandes de zoom" title="Maintenir et glisser pour déplacer"
      onPointerDown={startDrag} style={{...buttonStyle,width:30,background:'#eef4fb',cursor:'grab',fontSize:18,fontWeight:800}}>⠿</button>
    <button type="button" aria-label="Réduire le zoom" title="Réduire" disabled={zoom<=50}
      onClick={()=>changeZoom(-10)} style={{...buttonStyle,opacity:zoom<=50?.45:1}}><ZoomOut size={17}/></button>
    <span aria-live="polite" style={{minWidth:43,textAlign:'center',fontSize:12,fontWeight:800}}>{zoom}%</span>
    <button type="button" aria-label="Agrandir le zoom" title="Agrandir" disabled={zoom>=150}
      onClick={()=>changeZoom(10)} style={{...buttonStyle,opacity:zoom>=150?.45:1}}><ZoomIn size={17}/></button>
    <button type="button" aria-label="Réinitialiser le zoom à 100 %" title="Réinitialiser à 100 %"
      onClick={()=>setZoom(100)} style={{...buttonStyle,width:31,height:34}}><RotateCcw size={15}/></button>
  </div>;
}

async function checkSchoolEntitlement(schoolId) {
  if (!supabase || !schoolId) return { allowed: false, reasonType: 'account', reason: 'Établissement non identifié.' };
  const { data: school, error: schoolError } = await supabase
    .from('schools').select('is_active').eq('school_uuid', schoolId).maybeSingle();
  if (schoolError || !school || school.is_active === false) {
    return { allowed: false, reasonType: 'administrative', reason: 'L’accès de votre établissement a été suspendu ou rendu indisponible par l’administration. Veuillez contacter Mr-pen.' };
  }
  const { data: subscriptions, error: subscriptionError } = await supabase
    .from('school_subscriptions')
    .select('status,starts_at,trial_ends_at,ends_at,created_at')
    .eq('school_uuid', schoolId)
    .in('status', ['trial', 'active', 'suspended'])
    .order('created_at', { ascending: false });
  if (subscriptionError) {
    return { allowed: false, reasonType: 'subscription', reason: 'Vérification de l’abonnement impossible. Veuillez réessayer ou contacter Mr-pen.' };
  }
  const now = Date.now();
  const rows = subscriptions || [];
  const hasValidTrial = rows.some(item =>
    item.status === 'trial' &&
    item.trial_ends_at &&
    new Date(item.trial_ends_at).getTime() > now
  );
  const hasValidPaidSubscription = rows.some(item =>
    item.status === 'active' &&
    item.starts_at &&
    item.ends_at &&
    new Date(item.starts_at).getTime() <= now &&
    new Date(item.ends_at).getTime() > now
  );
  if (hasValidTrial || hasValidPaidSubscription) return { allowed: true };
  if (rows.some(item => item.status === 'suspended')) {
    return { allowed: false, reasonType: 'subscription', reason: 'La période d’essai ou l’abonnement de votre établissement a été suspendu par l’administration Mr-pen. Contactez l’administration si vous souhaitez contester cette suspension.' };
  }
  return { allowed: false, reasonType: 'subscription', reason: 'Aucun essai ou abonnement valide n’est disponible. Choisissez un forfait et effectuez le réabonnement pour rétablir l’accès.' };
}

function App() {
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [workspaceSchoolId, setWorkspaceSchoolId] = useState(null);
  const [schoolEntitlement, setSchoolEntitlement] = useState({ allowed: true });

  useEffect(() => {
    if (!user || !profile?.school_id || profile.role === 'super_admin') return undefined;
    let checking = false;
    const enforceEntitlement = async () => {
      if (checking) return;
      checking = true;
      try {
        const entitlement = await checkSchoolEntitlement(profile.school_id);
        setSchoolEntitlement(entitlement);
      } finally {
        checking = false;
      }
    };
    enforceEntitlement();
    const interval = window.setInterval(enforceEntitlement, 30000);
    const onFocus = () => enforceEntitlement();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [user, profile?.school_id, profile?.role]);

  async function handleLogin(e) {
    e.preventDefault();
    setMessage('');
    if (!supabase) {
      setMessage('La configuration Supabase est incomplète.');
      return;
    }
    setLoading(true);
    try {
      const enteredIdentifier = loginIdentifier.trim();
      const credentials = enteredIdentifier.includes('@')
        ? { email: enteredIdentifier.toLowerCase(), password }
        : { email: phoneLoginAlias(enteredIdentifier), password };
      const { data, error } = await supabase.auth.signInWithPassword(credentials);
      if (error) throw error;

      const { data: userProfile, error: profileError } = await supabase
        .from('Profiles')
        .select('id, full_name, email, phone, role, school_id, is_active')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profileError) {
        await supabase.auth.signOut();
        throw new Error('Impossible de charger votre profil : ' + profileError.message);
      }
      if (!userProfile) {
        await supabase.auth.signOut();
        throw new Error('Votre compte existe, mais aucun profil scolaire correspondant n’a été trouvé.');
      }
      if (userProfile.is_active === false) {
        await supabase.auth.signOut();
        throw new Error('Votre compte est suspendu. Contactez l’administrateur de Gestion Scolaire RDC.');
      }
      let entitlement = { allowed: true };
      if (userProfile.school_id) {
        entitlement = await checkSchoolEntitlement(userProfile.school_id);
      }
      if (userProfile.role !== 'super_admin' && !userProfile.school_id) {
        await supabase.auth.signOut();
        throw new Error('Votre compte n’est pas encore rattaché à un établissement. Contactez le responsable de votre école.');
      }
      if (userProfile.role === 'super_admin' && userProfile.school_id) {
        await supabase.auth.signOut();
        throw new Error('Le profil Super administrateur doit être indépendant de toute école. Contactez Mr-pen.');
      }
      setWorkspaceSchoolId(null);
      setSchoolEntitlement(entitlement);
      setUser(data.user);
      setProfile(userProfile);
      setMessage('');
    } catch (error) {
      setMessage('Connexion refusée : ' + error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setWorkspaceSchoolId(null);
    setSchoolEntitlement({ allowed: true });
    setLoginIdentifier('');
    setPassword('');
  }

  if (user && profile) {
    if (profile.role !== 'super_admin' && profile.school_id && !schoolEntitlement.allowed) {
      return <div className="mrpen-modern-surface"><ModernTheme /><GlobalZoomControl />
        <SchoolDashboard profile={profile} onLogout={handleLogout} onSwitchSchool={setWorkspaceSchoolId}
          restrictedAccess accessReason={schoolEntitlement.reason}
          subscriptionOnly={schoolEntitlement.reasonType === 'subscription'} />
      </div>;
    }
    if (profile.role === 'super_admin') {
      return <div className="mrpen-modern-surface"><ModernTheme /><GlobalZoomControl /><AdminDashboard profile={profile} onLogout={handleLogout} /></div>;
    }
    if (profile.role === 'parent') {
      return <div className="mrpen-modern-surface"><ModernTheme /><GlobalZoomControl /><ParentDashboard profile={profile} onLogout={handleLogout} /><ParentAppointmentCenter profile={profile} /><ConversationCenter profile={profile} /></div>;
    }
    if (profile.role === 'enseignant') {
      return <div className="mrpen-modern-surface"><ModernTheme /><GlobalZoomControl /><TeacherDashboard profile={profile} onLogout={handleLogout} /><ConversationCenter profile={profile} /></div>;
    }
    if (profile.role === 'eleve') {
      return <div className="mrpen-modern-surface"><ModernTheme /><GlobalZoomControl /><StudentDashboard profile={profile} onLogout={handleLogout} /><ConversationCenter profile={profile} /></div>;
    }
    return <div className="mrpen-modern-surface"><ModernTheme /><GlobalZoomControl /><SchoolDashboard profile={workspaceSchoolId ? { ...profile, school_id: workspaceSchoolId } : profile} onLogout={handleLogout} onSwitchSchool={setWorkspaceSchoolId} /><ParentAppointmentCenter profile={profile} /><ConversationCenter profile={profile} /></div>;
  }

  return (
    <div className="mrpen-modern-surface"><ModernTheme />
    <main style={styles.page}>
      <section style={styles.card}>
        <div style={styles.logo}><GraduationCap size={42} /></div>
        <EducationEmblem />
        <h1 style={styles.title}>Gestion Scolaire RDC</h1>
        <p style={styles.subtitle}>La gestion scolaire simplifiée en RDC</p>
        <div style={styles.brand}><School size={17} /> MR-PEN</div>
        <form onSubmit={handleLogin}>
          <label style={styles.label}>Compte institutionnel : adresse e-mail · Personnel : numéro de téléphone</label>
          <div style={styles.inputBox}>
            <Mail size={19} color="#64748b" />
            <input type="text" placeholder="E-mail institutionnel ou téléphone personnel" value={loginIdentifier}
              onChange={e => setLoginIdentifier(e.target.value)} required style={styles.input} />
          </div>
          <label style={styles.label}>Mot de passe</label>
          <div style={styles.inputBox}>
            <Lock size={19} color="#64748b" />
            <input type={showPassword ? 'text' : 'password'} placeholder="Votre mot de passe"
              value={password} onChange={e => setPassword(e.target.value)} required style={styles.input} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} style={styles.eye}>
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {message && <p style={styles.error}>{message}</p>}
          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? <LoaderCircle size={19} /> : <Lock size={18} />}
            {loading ? 'Connexion en cours...' : 'Se connecter'}
          </button>
        </form>
        <p style={styles.footer}>© 2026 Mr-pen · Gestion Scolaire RDC</p>
      </section>
    </main></div>
  );
}



function TeacherAppreciationsWorkspace({ profile }) {
  const [assignments,setAssignments]=useState([]);
  const [selected,setSelected]=useState('');
  const [term,setTerm]=useState('Trimestre 1');
  const [bulletinSearch,setBulletinSearch]=useState('');
  const [bulletinPage,setBulletinPage]=useState(1);
  const [students,setStudents]=useState([]);
  const [values,setValues]=useState({});
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [studentSearch,setStudentSearch]=useState('');
  const [studentPage,setStudentPage]=useState(1);
  const rosterRequest=useRef(0);
  const assignmentsRequest=useRef(0);

  async function loadAssignments(){
    const requestId=++assignmentsRequest.current;
    setLoading(true);setError('');
    const {data:people,error:staffError}=await teacherStaffQuery(profile, 'id');
    if(requestId!==assignmentsRequest.current)return;
    if(staffError||!people?.length||people.length!==1){
      setError(staffError?'Dossier enseignant inaccessible : '+staffError.message:
        people?.length>1?'Plusieurs fiches enseignant utilisent cette adresse.':'Aucune fiche enseignant active ne correspond à votre compte.');
      setLoading(false);return;
    }
    const [ar,cr,sr]=await Promise.all([
      supabase.from('teacher_assignments').select('id,class_id,subject_id').eq('school_uuid',profile.school_id).eq('staff_id',people[0].id).eq('is_active',true),
      supabase.from('classes').select('id,name,school_year_id').eq('school_uuid',profile.school_id),
      supabase.from('subjects').select('id,name').eq('school_uuid',profile.school_id)
    ]);
    if(requestId!==assignmentsRequest.current)return;
    const failed=[ar,cr,sr].find(x=>x.error);
    if(failed){setError('Chargement des affectations impossible : '+failed.error.message);setLoading(false);return;}
    const cm=new Map((cr.data||[]).map(x=>[String(x.id),x]));
    const sm=new Map((sr.data||[]).map(x=>[String(x.id),x.name]));
    const rows=(ar.data||[]).map(x=>({...x,className:cm.get(String(x.class_id))?.name||'Classe',
      school_year_id:cm.get(String(x.class_id))?.school_year_id,subjectName:sm.get(String(x.subject_id))||'Matière'}))
      .filter(x=>x.school_year_id);
    rows.sort((a,b)=>a.className.localeCompare(b.className,'fr',{sensitivity:'base'})||a.subjectName.localeCompare(b.subjectName,'fr',{sensitivity:'base'}));
    setAssignments(rows);
    setSelected(v=>rows.some(x=>x.id===v)?v:(rows[0]?.id||''));
    setLoading(false);
  }

  async function loadRoster(){
    const requestId=++rosterRequest.current;
    const assignment=assignments.find(x=>x.id===selected);
    if(!assignment){setStudents([]);setValues({});return;}
    setLoading(true);setError('');
    const {data:enrollments,error:ee}=await supabase.from('enrollments').select('student_id')
      .eq('school_uuid',profile.school_id).eq('class_id',assignment.class_id).eq('school_year_id',assignment.school_year_id).eq('status','inscrit');
    if(requestId!==rosterRequest.current)return;
    if(ee){setError('Liste des élèves inaccessible : '+ee.message);setLoading(false);return;}
    const ids=(enrollments||[]).map(x=>x.student_id);
    if(!ids.length){setStudents([]);setValues({});setLoading(false);return;}
    const [st,ap]=await Promise.all([
      supabase.from('students').select('id,matricule,nom,post_nom,prenom').eq('school_uuid',profile.school_id).in('id',ids).order('nom'),
      supabase.from('student_subject_appreciations').select('student_id,appreciation')
        .eq('school_uuid',profile.school_id).eq('teacher_assignment_id',assignment.id)
        .eq('school_year_id',assignment.school_year_id).eq('term',term)
    ]);
    if(requestId!==rosterRequest.current)return;
    if(st.error||ap.error){setError('Chargement des appréciations impossible : '+(st.error||ap.error).message);setLoading(false);return;}
    setStudents(st.data||[]);
    const next={};(ap.data||[]).forEach(x=>next[String(x.student_id)]=x.appreciation);
    setValues(next);setLoading(false);
  }

  useEffect(()=>{loadAssignments();},[profile.id,profile.school_id]);
  useEffect(()=>{if(selected)loadRoster();else{setStudents([]);setValues({});}},[selected,term,assignments]);

  async function saveAppreciations(){
    const assignment=assignments.find(x=>x.id===selected);
    if(!assignment)return;
    if(!term.trim()){setError('Indiquez la période scolaire avant l’enregistrement.');return;}
    const rows=students.filter(st=>(values[String(st.id)]||'').trim()).map(st=>({
      school_uuid:profile.school_id,school_year_id:assignment.school_year_id,class_id:assignment.class_id,
      student_id:st.id,subject_id:assignment.subject_id,teacher_assignment_id:assignment.id,
      term:term.trim(),appreciation:values[String(st.id)].trim(),created_by:profile.id
    }));
    if(!rows.length){setError('Saisissez au moins une appréciation avant l’enregistrement.');return;}
    setSaving(true);setError('');setNotice('');
    const {error:saveError}=await supabase.from('student_subject_appreciations').upsert(rows,{
      onConflict:'school_uuid,school_year_id,class_id,student_id,subject_id,teacher_assignment_id,term'
    });
    if(saveError)setError('Enregistrement impossible. Vérifiez que la période n’est pas déjà publiée et que votre affectation est toujours active : '+saveError.message);
    else setNotice(rows.length+' appréciation(s) enregistrée(s). La direction pourra les intégrer au bulletin officiel.');
    setSaving(false);
  }

  const current=assignments.find(x=>x.id===selected);
  const filteredStudents=students.filter(st=>[st.matricule,st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ').toLowerCase().includes(studentSearch.trim().toLowerCase()));
  const studentPageSize=20;
  const studentPageCount=Math.max(1,Math.ceil(filteredStudents.length/studentPageSize));
  const visibleStudents=filteredStudents.slice((studentPage-1)*studentPageSize,studentPage*studentPageSize);
  return <section style={styles.panel}>
    <div style={styles.panelTitle}><div><h2>Appréciations par matière</h2><p>Rédigez une appréciation personnelle pour chaque élève de vos classes. Les appréciations sont rattachées à votre matière et à la période choisie.</p></div>
      <button type="button" onClick={loadAssignments} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
    <p style={styles.note}>Au secondaire, y compris en 7e et 8e année de l’éducation de base, la direction des études assure le suivi des appréciations. Au primaire, cette responsabilité revient au chef d’établissement. Après publication officielle des résultats de la période, les appréciations sont verrouillées pour l’enseignant.</p>
    {error&&<p style={styles.error}>{error}</p>}{notice&&<p style={styles.notice}><CheckCircle2 size={17}/> {notice}</p>}
    {loading&&!assignments.length?<p style={styles.muted}>Chargement des affectations...</p>:!assignments.length?<div style={styles.empty}>Aucune affectation active avec une année scolaire n’est disponible.</div>:<>
      <div style={styles.field}><label style={styles.label}>Classe et matière</label>
        <select style={styles.textInput} value={selected} onChange={e=>setSelected(e.target.value)}>
          {assignments.map(x=><option key={x.id} value={x.id}>{x.className} — {x.subjectName}</option>)}
        </select></div>
      <div style={styles.field}><label style={styles.label}>Période</label>
        <input style={styles.textInput} value={term} onChange={e=>setTerm(e.target.value)} maxLength={40} placeholder="Ex. Trimestre 1"/></div>
      {loading?<p style={styles.muted}>Chargement des élèves...</p>:!students.length?<div style={styles.empty}>Aucun élève inscrit dans cette classe pour cette année scolaire.</div>:<>
        <p style={styles.planDescription}>{current?.className} · {current?.subjectName} · {students.length} élève(s)</p>
        <div style={{...styles.field,marginTop:12}}><label style={styles.label}>Rechercher un élève</label><input style={styles.textInput} value={studentSearch} onChange={e=>{setStudentSearch(e.target.value);setStudentPage(1);}} placeholder="Nom, post-nom, prénom ou matricule..."/></div>
        <div style={{overflowX:'auto',border:'1px solid #dce5ef',borderRadius:10}}>
          <table style={{width:'100%',borderCollapse:'collapse',minWidth:620,fontSize:13}}>
            <thead><tr style={{background:'#eef4fa',color:'#123b70',textAlign:'left'}}>{['N°','Matricule','Élève','Appréciation'].map(h=><th key={h} style={{padding:10,borderBottom:'1px solid #dce5ef'}}>{h}</th>)}</tr></thead>
            <tbody>{visibleStudents.map((st,index)=><tr key={st.id}>
              <td style={{padding:9,borderBottom:'1px solid #e8edf3'}}>{(studentPage-1)*studentPageSize+index+1}</td>
              <td style={{padding:9,borderBottom:'1px solid #e8edf3',whiteSpace:'nowrap'}}>{st.matricule||'—'}</td>
              <td style={{padding:9,borderBottom:'1px solid #e8edf3',fontWeight:650,minWidth:170}}>{[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ')}</td>
              <td style={{padding:9,borderBottom:'1px solid #e8edf3',minWidth:280}}><textarea style={{...styles.textInput,minHeight:65,resize:'vertical'}} value={values[String(st.id)]||''} maxLength={1200} onChange={e=>setValues(v=>({...v,[String(st.id)]:e.target.value}))} placeholder="Travail, progrès et points à améliorer..."/></td>
            </tr>)}</tbody>
          </table>
        </div>
        {!filteredStudents.length&&<div style={styles.empty}>Aucun élève ne correspond à cette recherche.</div>}
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap',marginTop:12}}>
          <span style={styles.muted}>Page {studentPage} / {studentPageCount} · {filteredStudents.length} élève(s)</span>
          <div style={{display:'flex',gap:8}}><button type="button" style={styles.secondaryButton} disabled={studentPage<=1} onClick={()=>setStudentPage(p=>Math.max(1,p-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={studentPage>=studentPageCount} onClick={()=>setStudentPage(p=>Math.min(studentPageCount,p+1))}>Suivant</button></div>
        </div>
        <button type="button" disabled={saving} onClick={saveAppreciations} style={styles.primaryButton}>
          {saving?'Enregistrement...':'Enregistrer les appréciations'}
        </button>
      </>}
    </>}
  </section>;
}


function TeacherGradingSheetWorkspace({ profile }) {
  const [assignments,setAssignments]=useState([]);
  const [selected,setSelected]=useState('');
  const [term,setTerm]=useState('Trimestre 1');
  const [assessments,setAssessments]=useState([]);
  const [students,setStudents]=useState([]);
  const [marks,setMarks]=useState([]);
  const [school,setSchool]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const sheetRequest=useRef(0);
  const assignmentRequest=useRef(0);

  async function loadAssignments(){
    const requestId=++assignmentRequest.current;
    setLoading(true);setError('');
    const [peopleResult,schoolResult]=await Promise.all([
      teacherStaffQuery(profile, 'id'),
      supabase.from('schools').select('name,logo_url').eq('school_uuid',profile.school_id).maybeSingle()
    ]);
    if(requestId!==assignmentRequest.current)return;
    if(peopleResult.error||schoolResult.error||!peopleResult.data?.length||peopleResult.data.length!==1){
      setError(peopleResult.error?'Chargement du dossier enseignant impossible : '+peopleResult.error.message:
        schoolResult.error?'Chargement de l’établissement impossible : '+schoolResult.error.message:
        peopleResult.data?.length>1?'Plusieurs fiches enseignant utilisent cette adresse.':
        'Aucun dossier enseignant actif ne correspond à votre compte.');
      setLoading(false);return;
    }
    setSchool(schoolResult.data||null);
    const [ar,cr,sr]=await Promise.all([
      supabase.from('teacher_assignments').select('id,class_id,subject_id')
        .eq('school_uuid',profile.school_id).eq('staff_id',peopleResult.data[0].id).eq('is_active',true),
      supabase.from('classes').select('id,name,school_year_id').eq('school_uuid',profile.school_id),
      supabase.from('subjects').select('id,name').eq('school_uuid',profile.school_id)
    ]);
    if(requestId!==assignmentRequest.current)return;
    const failed=[ar,cr,sr].find(x=>x.error);
    if(failed){setError('Chargement des affectations impossible : '+failed.error.message);setLoading(false);return;}
    const classes=new Map((cr.data||[]).map(x=>[String(x.id),x]));
    const subjects=new Map((sr.data||[]).map(x=>[String(x.id),x.name]));
    const rows=(ar.data||[]).map(x=>({...x,className:classes.get(String(x.class_id))?.name||'Classe',
      school_year_id:classes.get(String(x.class_id))?.school_year_id,subjectName:subjects.get(String(x.subject_id))||'Matière'}))
      .filter(x=>x.school_year_id);
    setAssignments(rows);
    setSelected(v=>rows.some(x=>x.id===v)?v:(rows[0]?.id||''));
    setLoading(false);
  }

  async function loadSheet(){
    const requestId=++sheetRequest.current;
    const assignment=assignments.find(x=>x.id===selected);
    if(!assignment){setAssessments([]);setStudents([]);setMarks([]);return;}
    setLoading(true);setError('');setNotice('');
    const [assessmentResult,enrollmentResult]=await Promise.all([
      supabase.from('class_assessments')
        .select('id,title,assessment_date,max_score,status,term')
        .eq('school_uuid',profile.school_id).eq('teacher_assignment_id',assignment.id)
        .eq('class_id',assignment.class_id).eq('term',term.trim()).order('assessment_date').order('created_at'),
      supabase.from('enrollments').select('student_id')
        .eq('school_uuid',profile.school_id).eq('class_id',assignment.class_id)
        .eq('school_year_id',assignment.school_year_id).eq('status','inscrit')
    ]);
    if(requestId!==sheetRequest.current)return;
    if(assessmentResult.error||enrollmentResult.error){
      setError('Chargement de la fiche de cotation impossible : '+(assessmentResult.error||enrollmentResult.error).message);
      setLoading(false);return;
    }
    const ids=(enrollmentResult.data||[]).map(x=>x.student_id);
    const [studentResult,markResult]=await Promise.all([
      ids.length?supabase.from('students').select('id,matricule,nom,post_nom,prenom')
        .eq('school_uuid',profile.school_id).in('id',ids).order('nom').order('post_nom').order('prenom'):{data:[],error:null},
      assessmentResult.data?.length?supabase.from('student_marks')
        .select('assessment_id,student_id,score').eq('school_uuid',profile.school_id)
        .in('assessment_id',assessmentResult.data.map(x=>x.id)):{data:[],error:null}
    ]);
    if(requestId!==sheetRequest.current)return;
    if(studentResult.error||markResult.error){
      setError('Chargement des notes impossible : '+(studentResult.error||markResult.error).message);
      setLoading(false);return;
    }
    setAssessments(assessmentResult.data||[]);
    setStudents(studentResult.data||[]);
    setMarks(markResult.data||[]);
    setLoading(false);
  }

  useEffect(()=>{loadAssignments();},[profile.id,profile.school_id]);
  useEffect(()=>{if(selected&&assignments.length)loadSheet();},[selected,term,assignments]);

  const assignment=assignments.find(x=>x.id===selected);
  const markFor=(studentId,assessmentId)=>marks.find(x=>x.student_id===studentId&&x.assessment_id===assessmentId)?.score;
  const statsFor=student=>{
    const entered=assessments.map(a=>({a,score:markFor(student.id,a.id)})).filter(x=>x.score!==undefined&&x.score!==null);
    const total=entered.reduce((sum,x)=>sum+Number(x.score),0);
    const maximum=entered.reduce((sum,x)=>sum+Number(x.a.max_score),0);
    return {total,maximum,average:maximum>0?(total/maximum)*100:null,entered:entered.length};
  };
  function printSheet(){
    if(!assignment||!students.length){setError('Aucun élève à imprimer pour cette fiche.');return;}
    const headers=['N°','Matricule','Nom complet',...assessments.map(a=>a.title+' / '+a.max_score),'Total obtenu','Maximum','Résultat (%)'];
    const rows=students.map((student,index)=>{
      const stats=statsFor(student);
      return [index+1,student.matricule||'—',[student.nom,student.post_nom,student.prenom].filter(Boolean).join(' '),
        ...assessments.map(a=>markFor(student.id,a.id)??'—'),
        stats.entered?stats.total.toFixed(2):'—',stats.entered?stats.maximum.toFixed(2):'—',
        stats.average===null?'—':stats.average.toFixed(2)+' %'];
    });
    printWorkspaceReport({schoolName:school?.name||'Établissement scolaire',logoUrl:school?.logo_url||'',
      title:'FICHE DE COTATION — COURS : '+assignment.subjectName,
      subtitle:[assignment.className,term,'Enseignant : '+(profile.full_name||profile.email||'')].filter(Boolean).join(' · '),
      headers,rows,orientation:'landscape',signatureBlocks:['Le Directeur des études']});
  }

  return <section style={styles.panel}>
    <div style={styles.panelTitle}><div><h2>Fiche de cotation</h2>
      <p>Récapitulatif des notes par élève, classe, matière et période.</p></div>
      <button type="button" onClick={loadAssignments} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
    {error&&<p style={styles.error}>{error}</p>}{notice&&<p style={styles.notice}>{notice}</p>}
    <div style={styles.field}><label style={styles.label}>Classe et matière</label>
      <select style={styles.textInput} value={selected} onChange={e=>setSelected(e.target.value)}>
        <option value="">Choisir une affectation</option>
        {assignments.map(x=><option key={x.id} value={x.id}>{x.className} — {x.subjectName}</option>)}
      </select></div>
    <div style={styles.field}><label style={styles.label}>Période</label>
      <input style={styles.textInput} value={term} onChange={e=>setTerm(e.target.value)} maxLength={40} placeholder="Ex. Trimestre 1"/></div>
    {loading?<p style={styles.muted}>Chargement de la fiche...</p>:!assignment?
      <div style={styles.empty}>Aucune affectation active disponible.</div>:
      <div style={styles.planCard}>
        <div style={styles.planTop}><div><h3 style={{margin:'0 0 5px',color:'#123b70'}}>{assignment.className} — {assignment.subjectName}</h3>
          <p style={styles.planDescription}>{term} · {students.length} élève(s) · {assessments.length} évaluation(s)</p></div></div>
        {!assessments.length?<div style={styles.empty}>Aucune évaluation n’a encore été créée pour cette matière et cette période. Créez d’abord les évaluations dans « Évaluations et notes ».</div>:
          !students.length?<div style={styles.empty}>Aucun élève inscrit dans cette classe pour l’année scolaire concernée.</div>:
          <>
            <div style={{overflowX:'auto',marginTop:12}}>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:620}}>
                <thead><tr>
                  <th style={{textAlign:'left',padding:7,borderBottom:'1px solid #dbe3ee'}}>Élève</th>
                  {assessments.map(a=><th key={a.id} style={{padding:7,borderBottom:'1px solid #dbe3ee',textAlign:'center'}}>{a.title}<br/><span style={styles.duration}>/{a.max_score}</span></th>)}
                  <th style={{padding:7,borderBottom:'1px solid #dbe3ee'}}>Résultat (%)</th>
                </tr></thead>
                <tbody>{students.map(student=>{
                  const stats=statsFor(student);
                  return <tr key={student.id}>
                    <td style={{padding:7,borderBottom:'1px solid #edf1f6'}}><strong>{[student.nom,student.post_nom,student.prenom].filter(Boolean).join(' ')}</strong><br/><span style={styles.duration}>{student.matricule||'Sans matricule'}</span></td>
                    {assessments.map(a=><td key={a.id} style={{padding:7,textAlign:'center',borderBottom:'1px solid #edf1f6'}}>{markFor(student.id,a.id)??'—'}</td>)}
                    <td style={{padding:7,textAlign:'center',fontWeight:700,borderBottom:'1px solid #edf1f6'}}>{stats.average===null?'—':stats.average.toFixed(2)+' %'}</td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
            <p style={styles.planDescription}>Les cases « — » correspondent aux notes non encore saisies. Les notes sont reprises des évaluations existantes ; cette fiche ne modifie pas les notes.</p>
            <button type="button" onClick={printSheet} style={styles.primaryButton}>Imprimer la fiche de cotation</button>
          </>}
      </div>}
  </section>;
}

function TeacherClassesWorkspace({ profile }) {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [expandedStudent, setExpandedStudent] = useState('');
  const [studentPage, setStudentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const rosterRequest = useRef(0);

  async function loadClasses() {
    setLoading(true); setError(''); setNotice('');
    const { data: people, error: staffError } = await teacherStaffQuery(profile, 'id');
    if (staffError || !people?.length || people.length !== 1) {
      setError(staffError ? staffError.message : 'Votre fiche enseignant active doit être reliée à votre compte personnel. Contactez la direction.');
      setClasses([]); setStudents([]); setClassId(''); setLoading(false); return;
    }
    const { data: assignments, error: assignmentError } = await supabase.from('teacher_assignments')
      .select('class_id').eq('school_uuid', profile.school_id).eq('staff_id', people[0].id).eq('is_active', true);
    if (assignmentError) { setError(assignmentError.message); setClasses([]); setStudents([]); setClassId(''); setLoading(false); return; }
    const ids = [...new Set((assignments || []).map(a => a.class_id))];
    if (!ids.length) {
      setClasses([]); setStudents([]); setClassId(''); setRosterLoading(false); setLoading(false); return;
    }
    const { data: rows, error: classError } = await supabase.from('classes')
      .select('id,name,grade,section,option,level_type').eq('school_uuid', profile.school_id).in('id', ids).order('name');
    if (classError) { setError(classError.message); setClasses([]); setStudents([]); setClassId(''); setLoading(false); return; }
    const available = rows || [];
    setClasses(available);
    const nextId = available.some(c => String(c.id) === String(classId)) ? String(classId) : (available[0] ? String(available[0].id) : '');
    setClassId(nextId);
    if (!nextId) setStudents([]);
    setLoading(false);
  }

  async function loadRoster(id) {
    const requestId = ++rosterRequest.current;
    setError(''); setNotice(''); setExpandedStudent(''); setRosterLoading(true); setStudents([]);
    const { data: enrollments, error: enrollmentError } = await supabase.from('enrollments')
      .select('student_id').eq('school_uuid', profile.school_id).eq('class_id', Number(id)).eq('status', 'inscrit');
    if (requestId !== rosterRequest.current) return;
    if (enrollmentError) { setError(enrollmentError.message); setRosterLoading(false); return; }
    const studentIds = [...new Set((enrollments || []).map(e => e.student_id))];
    if (!studentIds.length) { setStudents([]); setRosterLoading(false); return; }
    const { data: people, error: studentsError } = await supabase.from('students')
      .select('id,matricule,nom,post_nom,prenom,sexe,date_naissance,lieu_naissance')
      .eq('school_uuid', profile.school_id).in('id', studentIds)
      .order('nom').order('post_nom').order('prenom');
    if (requestId !== rosterRequest.current) return;
    if (studentsError) { setError(studentsError.message); setStudents([]); setRosterLoading(false); return; }
    setStudents(people || []);
    setRosterLoading(false);
  }

  useEffect(() => { loadClasses(); }, [profile.id, profile.school_id]);
  useEffect(() => {
    if (classId) loadRoster(classId);
    else { rosterRequest.current += 1; setStudents([]); setRosterLoading(false); }
  }, [classId, profile.school_id]);

  const selectedClass = classes.find(c => String(c.id) === String(classId));
  const normalizedSearch = search.trim().toLocaleLowerCase('fr');
  const filteredStudents = students.filter(st => [st.matricule,st.nom,st.post_nom,st.prenom]
    .filter(Boolean).join(' ').toLocaleLowerCase('fr').includes(normalizedSearch));
  const studentPageSize = 20;
  const studentPageCount = Math.max(1, Math.ceil(filteredStudents.length / studentPageSize));
  const safeStudentPage = Math.min(studentPage, studentPageCount);
  const visibleStudents = filteredStudents.slice((safeStudentPage - 1) * studentPageSize, safeStudentPage * studentPageSize);
  const levelLabel = selectedClass?.level_type === 'primaire' ? 'Primaire' :
    selectedClass?.level_type === 'education_base' ? 'Éducation de base (secondaire)' :
    selectedClass?.level_type === 'secondaire' ? 'Secondaire' : '';

  return <div>
    <div className={styles.panelTitle}><div><h2>Mes classes</h2><p>Listes des élèves inscrits dans vos classes attribuées.</p></div>
      <button type="button" onClick={loadClasses} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
    {error && <p style={styles.error}>{error}</p>}
    {loading ? <p style={styles.muted}>Chargement de vos classes...</p> : !classes.length ?
      <div style={styles.empty}>Aucune classe ne vous est encore attribuée. Contactez la direction.</div> : <>
      <div style={styles.field}><label style={styles.label}>Choisir une classe</label>
        <select style={styles.textInput} value={classId} onChange={e=>setClassId(e.target.value)}>
          {classes.map(c=><option key={c.id} value={c.id}>{c.name}{c.option?' · '+c.option:''}</option>)}
        </select></div>
      {selectedClass && <div style={{...styles.planCard,marginTop:12}}>
        <div className={styles.planTop}><h3>{selectedClass.name}</h3><span style={styles.duration}>{rosterLoading?'Chargement…':students.length+' élève(s)'}</span></div>
        <p style={styles.planDescription}>{[levelLabel,selectedClass.grade,selectedClass.section,selectedClass.option].filter(Boolean).join(' · ')}</p>
      </div>}
      <div style={{...styles.field,marginTop:14}}><label style={styles.label}>Rechercher un élève</label>
        <input style={styles.textInput} value={search} onChange={e=>{setSearch(e.target.value);setStudentPage(1);setExpandedStudent('');}} placeholder="Nom, post-nom, prénom ou matricule"/></div>
      {rosterLoading ? <p style={styles.muted}>Chargement des élèves de cette classe...</p> : !filteredStudents.length ?
        <div style={styles.empty}>Aucun élève inscrit trouvé dans cette classe.</div> : <>
        <div style={{overflowX:'auto',border:'1px solid #dce5ef',borderRadius:10}}>
          <table style={{width:'100%',borderCollapse:'collapse',minWidth:560,fontSize:13}}>
            <thead><tr style={{background:'#eef4fa',color:'#123b70',textAlign:'left'}}>
              {['N°','Matricule','Nom complet','Sexe','Fiche'].map(label=><th key={label} style={{padding:9,borderBottom:'1px solid #dce5ef'}}>{label}</th>)}
            </tr></thead>
            <tbody>{visibleStudents.map((st,index)=>{
              const fullName=[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ');
              const opened=expandedStudent===String(st.id);
              return <React.Fragment key={st.id}>
                <tr>
                  <td style={{padding:9,borderBottom:'1px solid #e8edf3'}}>{(safeStudentPage-1)*studentPageSize+index+1}</td>
                  <td style={{padding:9,borderBottom:'1px solid #e8edf3',whiteSpace:'nowrap'}}>{st.matricule||'—'}</td>
                  <td style={{padding:9,borderBottom:'1px solid #e8edf3',fontWeight:650}}>{fullName}</td>
                  <td style={{padding:9,borderBottom:'1px solid #e8edf3'}}>{st.sexe||'—'}</td>
                  <td style={{padding:9,borderBottom:'1px solid #e8edf3'}}><button type="button" style={styles.secondaryButton} onClick={()=>setExpandedStudent(opened?'':String(st.id))}>{opened?'Fermer':'Voir'}</button></td>
                </tr>
                {opened&&<tr><td colSpan={5} style={{padding:12,background:'#f8fafc',borderBottom:'1px solid #e8edf3'}}>
                  <strong>Date de naissance :</strong> {st.date_naissance?formatPaymentDate(st.date_naissance):'Non renseignée'} · <strong>Lieu :</strong> {st.lieu_naissance||'Non renseigné'}
                  <p style={{...styles.note,marginBottom:0}}>Les notes et appréciations de votre matière se consultent dans « Évaluations et notes » et « Appréciations des élèves ». Les résultats officiels restent publiés par la direction.</p>
                </td></tr>}
              </React.Fragment>;
            })}</tbody>
          </table>
        </div>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap',marginTop:12}}>
          <span style={styles.muted}>Page {safeStudentPage} / {studentPageCount} · {filteredStudents.length} élève(s)</span>
          <div style={{display:'flex',gap:8}}>
            <button type="button" style={styles.secondaryButton} disabled={safeStudentPage<=1} onClick={()=>setStudentPage(p=>Math.max(1,p-1))}>Précédent</button>
            <button type="button" style={styles.secondaryButton} disabled={safeStudentPage>=studentPageCount} onClick={()=>setStudentPage(p=>Math.min(studentPageCount,p+1))}>Suivant</button>
          </div>
        </div>
        </>}
    </>}
  </div>;
}


const DEFAULT_PEDAGOGICAL_DOCUMENTS = [
  {code:'cahier_journal',name:'Cahier journal de classe'},
  {code:'cahiers_preparation',name:'Cahiers de préparation'},
  {code:'prevision_matieres',name:'Prévision des matières'},
  {code:'cahier_compositions',name:'Cahier des compositions'}
];

function PedagogicalDocumentsWorkspace({ profile }) {
  const isTeacher = profile.role === 'enseignant';
  const [documents,setDocuments]=useState([]);
  const [staffMap,setStaffMap]=useState({});
  const [customName,setCustomName]=useState('');
  const [observations,setObservations]=useState({});
  const [statuses,setStatuses]=useState({});
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState('');
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');

  async function loadDocuments() {
    setLoading(true);setError('');setNotice('');
    let ownStaffId=null;
    if(isTeacher){
      const {data:people,error:staffError}=await teacherStaffQuery(profile,'id');
      if(staffError||!people?.length||people.length!==1){
        setError(staffError?'Dossier enseignant inaccessible : '+staffError.message:
          people?.length>1?'Plusieurs fiches enseignant sont rattachées à ce compte.':
          'Aucune fiche enseignant active ne correspond à votre compte.');
        setLoading(false);return;
      }
      ownStaffId=people[0].id;
      const {error:seedError}=await supabase.from('teacher_pedagogical_documents').upsert(
        DEFAULT_PEDAGOGICAL_DOCUMENTS.map(item=>({school_uuid:profile.school_id,staff_id:ownStaffId,
          document_code:item.code,document_name:item.name})),
        {onConflict:'school_uuid,staff_id,document_code',ignoreDuplicates:true}
      );
      if(seedError){setError('Initialisation de la liste impossible : '+seedError.message);setLoading(false);return;}
    }
    const {data:rows,error:rowsError}=await supabase.from('teacher_pedagogical_documents')
      .select('id,staff_id,document_code,document_name,teacher_declared,teacher_note,validation_status,director_observation,validated_at')
      .eq('school_uuid',profile.school_id).order('document_name');
    if(rowsError){setError('Chargement des documents impossible : '+rowsError.message);setLoading(false);return;}
    let names={};
    let visibleRows=rows||[];
    if(!isTeacher && visibleRows.length){
      const [peopleResult,schoolResult]=await Promise.all([
        supabase.from('staff').select('id,nom,post_nom,prenom,matricule')
          .eq('school_uuid',profile.school_id).ilike('fonction','enseignant'),
        supabase.from('schools').select('school_type').eq('school_uuid',profile.school_id).maybeSingle()
      ]);
      if(peopleResult.error||schoolResult.error){setError('Chargement des informations de contrôle impossible : '+(peopleResult.error||schoolResult.error).message);setLoading(false);return;}
      const people=peopleResult.data||[];
      people.forEach(person=>names[String(person.id)]=[person.nom,person.post_nom,person.prenom].filter(Boolean).join(' ')||person.matricule||'Enseignant');
      const schoolType=schoolResult.data?.school_type||'complexe';
      if(schoolType==='primaire' && profile.role!=='chef_etablissement') visibleRows=[];
      else if(schoolType==='secondaire' && profile.role!=='directeur_etudes') visibleRows=[];
      else if(schoolType==='complexe'){
        const staffIds=people.map(person=>person.id);
        if(staffIds.length){
          const {data:assignments,error:assignmentError}=await supabase.from('teacher_assignments')
            .select('staff_id,class_id').eq('school_uuid',profile.school_id).eq('is_active',true).in('staff_id',staffIds);
          if(assignmentError){setError('Chargement des affectations pédagogiques impossible : '+assignmentError.message);setLoading(false);return;}
          const classIds=[...new Set((assignments||[]).map(item=>item.class_id))];
          const {data:classes,error:classError}=classIds.length
            ?await supabase.from('classes').select('id,level_type').eq('school_uuid',profile.school_id).in('id',classIds)
            :{data:[],error:null};
          if(classError){setError('Chargement des niveaux de classe impossible : '+classError.message);setLoading(false);return;}
          const levelByClass=new Map((classes||[]).map(item=>[String(item.id),item.level_type]));
          const expectedLevel=profile.role==='chef_etablissement'?'primaire':'secondaire';
          const eligibleStaff=new Set((assignments||[]).filter(item=>{
            const level=levelByClass.get(String(item.class_id));
            return expectedLevel==='primaire'?level==='primaire':level==='secondaire'||level==='education_base';
          }).map(item=>String(item.staff_id)));
          visibleRows=visibleRows.filter(row=>eligibleStaff.has(String(row.staff_id)));
        }else visibleRows=[];
      }
    }
    setStaffMap(names);
    setDocuments(isTeacher?visibleRows.filter(row=>String(row.staff_id)===String(ownStaffId)):visibleRows);
    const nextStatus={},nextObs={};
    (rows||[]).forEach(row=>{nextStatus[row.id]=row.validation_status;nextObs[row.id]=row.director_observation||'';});
    setStatuses(nextStatus);setObservations(nextObs);setLoading(false);
  }

  useEffect(()=>{loadDocuments();},[profile.id,profile.school_id,profile.role]);

  async function updateDeclaration(row,declared){
    setSaving(row.id);setError('');setNotice('');
    const {error:updateError}=await supabase.from('teacher_pedagogical_documents')
      .update({teacher_declared:declared}).eq('id',row.id).eq('school_uuid',profile.school_id);
    if(updateError)setError('Modification impossible : '+updateError.message);
    else {setDocuments(current=>current.map(item=>item.id===row.id?{...item,teacher_declared:declared}:item));
      setNotice('Votre déclaration a été enregistrée. La validation reste réservée à la direction.');}
    setSaving(''); 
  }

  async function addCustomDocument(e){
    e.preventDefault();
    const name=customName.trim();
    if(!name)return;
    const {data:people,error:staffError}=await teacherStaffQuery(profile,'id');
    if(staffError||!people?.length||people.length!==1){setError('Votre dossier enseignant est inaccessible.');return;}
    setSaving('new');setError('');setNotice('');
    const code='autre-'+Date.now().toString(36);
    const {error:insertError}=await supabase.from('teacher_pedagogical_documents').insert({
      school_uuid:profile.school_id,staff_id:people[0].id,document_code:code,document_name:name
    });
    if(insertError)setError('Ajout impossible : '+insertError.message);
    else {setCustomName('');setNotice('Document ajouté à votre liste. Cochez-le lorsque vous êtes prêt à le présenter.');await loadDocuments();}
    setSaving('');
  }

  async function saveReview(row){
    if(!statuses[row.id])return;
    setSaving(row.id);setError('');setNotice('');
    const {error:updateError}=await supabase.from('teacher_pedagogical_documents').update({
      validation_status:statuses[row.id],
      director_observation:(observations[row.id]||'').trim()||null,
      validated_by:profile.id,
      validated_at:new Date().toISOString()
    }).eq('id',row.id).eq('school_uuid',profile.school_id);
    if(updateError)setError('Validation impossible : '+updateError.message);
    else {setNotice('Contrôle enregistré pour « '+row.document_name+' ».');await loadDocuments();}
    setSaving('');
  }

  const statusLabel={pending:'En attente de vérification',validated:'Validé après présentation',to_correct:'À corriger',not_present:'Non présenté'};
  const statusStyle={pending:styles.pendingBadge,validated:styles.activeBadge,to_correct:styles.inactiveBadge,not_present:styles.inactiveBadge};
  const [documentSearch,setDocumentSearch]=useState('');
  const [documentPage,setDocumentPage]=useState(1);
  const documentPageSize=20;
  const filteredDocuments=documents.filter(row=>{
    const haystack=[row.document_name,staffMap[String(row.staff_id)],statusLabel[row.validation_status],row.director_observation].join(' ').toLocaleLowerCase();
    return haystack.includes(documentSearch.trim().toLocaleLowerCase());
  });
  const documentPageCount=Math.max(1,Math.ceil(filteredDocuments.length/documentPageSize));
  const visibleDocuments=filteredDocuments.slice((documentPage-1)*documentPageSize,documentPage*documentPageSize);
  function printPedagogicalDocuments(){
    printWorkspaceReport({schoolName:'Établissement scolaire',title:'REGISTRE DES DOCUMENTS PÉDAGOGIQUES',
      subtitle:isTeacher?'Déclaration des documents détenus':'Contrôle des documents présentés par les enseignants',
      headers:isTeacher?['N°','Document','Déclaration','Statut','Observation direction']:['N°','Enseignant','Document','Déclaration','Statut','Observation'],
      rows:filteredDocuments.map((row,index)=>isTeacher
        ?[index+1,row.document_name,row.teacher_declared?'Prêt à présenter':'Non déclaré',statusLabel[row.validation_status]||row.validation_status,row.director_observation||'—']
        :[index+1,staffMap[String(row.staff_id)]||'Enseignant',row.document_name,row.teacher_declared?'Prêt à présenter':'Non déclaré',statusLabel[row.validation_status]||row.validation_status,row.director_observation||'—']),
      orientation:'landscape',signatureBlocks:isTeacher?['L’Enseignant','Le Directeur des études / Chef d’établissement']:['Le Directeur des études / Chef d’établissement']});
  }

  return <section style={styles.panel}>
    <div style={styles.panelTitle}><div><h2>Documents pédagogiques physiques</h2>
      <p>{isTeacher?'Déclarez les documents que vous détenez et présentez-les physiquement à la direction pour vérification.':'Vérifiez physiquement les documents présentés par les enseignants et enregistrez votre visa.'}</p></div>
      <button type="button" onClick={loadDocuments} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
    <div style={styles.note}>{isTeacher?'La coche est une déclaration de l’enseignant, pas une validation. Aucun fichier ni aucune photo ne doit être envoyé.':'Validez uniquement après avoir examiné le document physique. Au primaire, le contrôle relève du Chef d’établissement ; au secondaire, du Directeur des études.'}</div>
    {error&&<p style={styles.error}>{error}</p>}{notice&&<p style={styles.notice}><CheckCircle2 size={17}/> {notice}</p>}
    {loading?<p style={styles.muted}>Chargement des documents...</p>:!documents.length?
      <div style={styles.empty}>Aucun document à afficher pour le moment.</div>:
      <>
        <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',margin:'12px 0'}}>
          <input value={documentSearch} onChange={e=>{setDocumentSearch(e.target.value);setDocumentPage(1);}}
            placeholder="Rechercher document, enseignant ou statut..." style={{...styles.textInput,flex:'1 1 240px',minWidth:0}}/>
          <button type="button" onClick={printPedagogicalDocuments} style={styles.secondaryButton}>Imprimer le registre filtré</button>
        </div>
        <div style={{overflowX:'auto'}}>
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:isTeacher?620:850}}>
            <thead><tr>{(isTeacher?['N°','Document','Déclaration','Statut','Dernier contrôle']:['N°','Enseignant','Document','Déclaration','Contrôle','Observation','Action']).map(h=><th key={h} style={{textAlign:'left',padding:'9px 7px',background:'#edf3f9',borderBottom:'1px solid #d5dfeb',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
            <tbody>{visibleDocuments.map((row,index)=><tr key={row.id}>
              <td style={{padding:7,borderBottom:'1px solid #e5eaf0'}}>{(documentPage-1)*documentPageSize+index+1}</td>
              {!isTeacher&&<td style={{padding:7,borderBottom:'1px solid #e5eaf0'}}>{staffMap[String(row.staff_id)]||'Enseignant'}</td>}
              <td style={{padding:7,borderBottom:'1px solid #e5eaf0',fontWeight:600}}>{row.document_name}</td>
              <td style={{padding:7,borderBottom:'1px solid #e5eaf0'}}>{isTeacher?<label style={{display:'flex',gap:6,alignItems:'center'}}><input type="checkbox" checked={!!row.teacher_declared} disabled={saving===row.id} onChange={e=>updateDeclaration(row,e.target.checked)}/> Prêt à présenter</label>:row.teacher_declared?'Prêt à présenter':'Non déclaré'}</td>
              {isTeacher?<><td style={{padding:7,borderBottom:'1px solid #e5eaf0'}}>{statusLabel[row.validation_status]||row.validation_status}{row.validated_at?' · '+new Date(row.validated_at).toLocaleDateString('fr-FR'):''}{row.director_observation?' · '+row.director_observation:''}</td></>:<>
                <td style={{padding:7,borderBottom:'1px solid #e5eaf0',minWidth:165}}><select style={{...styles.textInput,padding:6,fontSize:12}} value={statuses[row.id]||'pending'} onChange={e=>setStatuses(v=>({...v,[row.id]:e.target.value}))}><option value="pending">En attente</option><option value="validated">Validé</option><option value="to_correct">À corriger</option><option value="not_present">Non présenté</option></select></td>
                <td style={{padding:7,borderBottom:'1px solid #e5eaf0',minWidth:170}}><input style={{...styles.textInput,padding:6,fontSize:12}} value={observations[row.id]||''} onChange={e=>setObservations(v=>({...v,[row.id]:e.target.value}))} placeholder="Observation..."/></td>
                <td style={{padding:7,borderBottom:'1px solid #e5eaf0'}}><button type="button" disabled={saving===row.id} onClick={()=>saveReview(row)} style={{...styles.primaryButton,padding:'7px 9px',fontSize:11}}>{saving===row.id?'...':'Enregistrer'}</button></td>
              </>}
            </tr>)}</tbody>
          </table>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10,fontSize:12}}>
          <span>{filteredDocuments.length} document(s) · Page {Math.min(documentPage,documentPageCount)}/{documentPageCount}</span>
          <div style={{display:'flex',gap:6}}><button type="button" disabled={documentPage<=1} onClick={()=>setDocumentPage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type="button" disabled={documentPage>=documentPageCount} onClick={()=>setDocumentPage(p=>Math.min(documentPageCount,p+1))} style={styles.secondaryButton}>Suivant</button></div>
        </div>
      </>}
    {isTeacher&&<form onSubmit={addCustomDocument} style={{...styles.planCard,marginTop:16}}>
      <h3 style={{margin:'0 0 8px',color:'#123b70'}}>Ajouter un autre document</h3>
      <p style={styles.planDescription}>Ajoutez un document physique exigé par votre établissement.</p>
      <div style={styles.field}><label style={styles.label}>Nom du document</label>
        <input style={styles.textInput} value={customName} onChange={e=>setCustomName(e.target.value)}
          maxLength={120} placeholder="Ex. cahier de textes, journal de laboratoire..." /></div>
      <button type="submit" disabled={saving==='new'||!customName.trim()} style={styles.primaryButton}>
        {saving==='new'?'Ajout...':'Ajouter à ma liste'}</button>
    </form>}
  </section>;
}

function TeacherDashboard({ profile, onLogout }) {
  const [schoolName, setSchoolName] = useState('');
  const [schoolLogoUrl, setSchoolLogoUrl] = useState('');
  const [availableWorkspaces, setAvailableWorkspaces] = useState([]);
  const [canTakeAttendance, setCanTakeAttendance] = useState(false);
  useEffect(() => {
    let cancelled = false;
    async function loadWorkspaces() {
      if (!supabase || profile.role !== 'promoteur') return;
      const { data: memberships, error: membershipError } = await supabase
        .from('school_memberships').select('school_uuid,role')
        .eq('user_id', profile.id).eq('is_active', true);
      if (membershipError) { setError('Chargement des structures autorisées impossible : ' + membershipError.message); return; }
      const ids = (memberships || []).map(item => item.school_uuid);
      if (!ids.length) return;
      const { data: schools, error: schoolsError } = await supabase
        .from('schools').select('school_uuid,name,school_type').in('school_uuid', ids);
      if (schoolsError) { setError('Chargement des établissements impossible : ' + schoolsError.message); return; }
      if (!cancelled) setAvailableWorkspaces(schools || []);
    }
    loadWorkspaces();
    return () => { cancelled = true; };
  }, [profile.id, profile.role]);
  const [staff, setStaff] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('classes');
  const teacherLoadRequest = useRef(0);

  async function loadTeacherData() {
    const requestId = ++teacherLoadRequest.current;
    setLoading(true); setError('');
    const { data: school } = await supabase.from('schools').select('name,logo_url').eq('school_uuid', profile.school_id).maybeSingle();
    if (requestId !== teacherLoadRequest.current) return;
    if (school?.name) setSchoolName(school.name); setSchoolLogoUrl(school?.logo_url || '');
    const { data: people, error: staffError } = await teacherStaffQuery(profile, 'id,matricule,nom,post_nom,prenom,email,telephone,academic_grade');
    if (requestId !== teacherLoadRequest.current) return;
    if (staffError) { setError('Recherche de votre dossier enseignant impossible : ' + staffError.message); setLoading(false); return; }
    if (!people?.length) { setStaff(null); setLessons([]); setServices([]); setError('Aucun dossier enseignant actif n’est relié à votre compte. Demandez au chef d’établissement de vérifier le rattachement de votre compte à votre fiche du personnel.'); setLoading(false); return; }
    if (people.length > 1) { setError('Plusieurs fiches enseignant utilisent cette adresse. La direction doit corriger les doublons.'); setLoading(false); return; }
    const person = people[0]; setStaff(person);
    const { data: assignments, error: assignmentError } = await supabase.from('teacher_assignments')
      .select('id,class_id,subject_id,weekly_hours').eq('school_uuid', profile.school_id).eq('staff_id', person.id).eq('is_active', true);
    if (requestId !== teacherLoadRequest.current) return;
    if (assignmentError) { setError('Chargement de vos affectations impossible : ' + assignmentError.message); setLoading(false); return; }
    const ids = (assignments || []).map(a => a.id);
    if (!ids.length) { setLessons([]); setServices([]); setCanTakeAttendance(false); setLoading(false); return; }
    const classIds = [...new Set(assignments.map(a => a.class_id))];
    const subjectIds = [...new Set(assignments.map(a => a.subject_id))];
    const [classesResult, subjectsResult, timetableResult, serviceResult] = await Promise.all([
      supabase.from('classes').select('id,name,grade,section,option,level_type').eq('school_uuid', profile.school_id).in('id', classIds),
      supabase.from('subjects').select('id,name').eq('school_uuid', profile.school_id).in('id', subjectIds),
      supabase.from('class_timetable_entries').select('id,assignment_id,weekday,period_no,start_time,end_time').eq('school_uuid', profile.school_id).in('assignment_id', ids).order('weekday').order('period_no'),
      supabase.from('teacher_daily_services').select('assignment_id,attendance_date,status,hours_worked,observation').eq('school_uuid', profile.school_id).in('assignment_id', ids).order('attendance_date', { ascending: false }).limit(30)
    ]);
    if (requestId !== teacherLoadRequest.current) return;
    const failed = [classesResult, subjectsResult, timetableResult, serviceResult].find(x => x.error);
    if (failed) { setError('Chargement de votre espace enseignant impossible : ' + failed.error.message); setLoading(false); return; }
    setCanTakeAttendance((classesResult.data || []).some(x => x.level_type === 'primaire'));
    const classMap = new Map((classesResult.data || []).map(x => [String(x.id), x]));
    const subjectMap = new Map((subjectsResult.data || []).map(x => [String(x.id), x]));
    const assignmentMap = new Map(assignments.map(x => [String(x.id), x]));
    const dayNames = {1:'Lundi',2:'Mardi',3:'Mercredi',4:'Jeudi',5:'Vendredi',6:'Samedi'};
    setLessons((timetableResult.data || []).map(entry => {
      const a = assignmentMap.get(String(entry.assignment_id));
      const c = classMap.get(String(a?.class_id));
      const sub = subjectMap.get(String(a?.subject_id));
      return {...entry, subject:sub?.name || 'Matière', className:c?.name || 'Classe', day:dayNames[entry.weekday] || 'Jour', weeklyHours:a?.weekly_hours || 0};
    }));
    setServices((serviceResult.data || []).map(item => ({...item, subject:subjectMap.get(String(assignmentMap.get(String(item.assignment_id))?.subject_id))?.name || 'Matière', className:classMap.get(String(assignmentMap.get(String(item.assignment_id))?.class_id))?.name || 'Classe'})));
    setLoading(false);
  }
  useEffect(() => { loadTeacherData(); }, [profile.id, profile.school_id]);
  const fullName = staff ? [staff.nom, staff.post_nom, staff.prenom].filter(Boolean).join(' ') : (profile.full_name || 'Enseignant');
  const weekdayOrder = {Lundi:1,Mardi:2,Mercredi:3,Jeudi:4,Vendredi:5,Samedi:6};
  const sortedLessons = [...lessons].sort((a,b)=>(weekdayOrder[a.day]-weekdayOrder[b.day]) || a.period_no-b.period_no);
  const teacherSections = [
    {id:'classes',title:'Mes classes',icon:Users},
    ...(canTakeAttendance ? [{id:'attendance',title:'Appel de ma classe',icon:ClipboardList}] : []),
    {id:'lessons',title:'Emploi du temps',icon:CalendarDays},
    {id:'services',title:'Mes prestations',icon:CheckCircle2},
    {id:'grades',title:'Évaluations et notes',icon:BookOpen},
    {id:'appreciations',title:'Appréciations',icon:Users},
    {id:'grading-sheet',title:'Fiche de cotation',icon:ClipboardList},
    {id:'pedagogical-docs',title:'Documents pédagogiques',icon:BookOpen}
  ];
  return (
    <main className="mrpen-workspace-layout" style={styles.adminPage}>
      <WorkspaceSidebar profile={profile} sections={teacherSections} active={activeTab} onSelect={setActiveTab} label="ESPACE ENSEIGNANT" homeId="classes" homeTitle="Tableau de bord" />
      <header style={styles.adminHeader}><div style={styles.headerInner}>
        <div style={styles.headerBrand}><div style={styles.smallLogo}><GraduationCap size={25}/></div><div><strong>Gestion Scolaire RDC</strong><span>Espace enseignant · {schoolName || 'Établissement'}</span></div><EducationEmblem compact/></div>
        <UserProfileControl profile={profile} onLogout={onLogout} />
      </div></header>
      <div style={styles.adminContent}>
        <section className="mrpen-hero-banner mrpen-role-hero"><div className="mrpen-hero-school-mark">{schoolLogoUrl ? <img src={schoolLogoUrl} alt={`Logo de ${schoolName || 'l’établissement'}`}/> : <div className="mrpen-hero-logo-placeholder"><School size={34}/></div>}</div><div className="mrpen-hero-copy"><span className="mrpen-hero-eyebrow">ESPACE PROFESSIONNEL</span><h1>Bienvenue {fullName}</h1><strong className="mrpen-hero-school-name">{schoolName || 'Votre établissement'}</strong><p>{staff?.academic_grade || 'Enseignant'} · Votre espace pédagogique</p></div><div className="mrpen-hero-flag" aria-label="Drapeau de la RDC"><span>★</span></div></section>
        {restrictedAccess && <section role="alert" style={{...styles.panel,border:'2px solid #f59e0b',background:'#fffbeb',marginBottom:16}}>
          <div style={styles.panelTitle}><div><h2 style={{color:'#92400e'}}>Accès à l’établissement temporairement limité</h2>
            <p style={{color:'#78350f',marginTop:8}}>{accessReason}</p>
            <p style={{color:'#78350f',marginTop:8}}>Tous les comptes de cet établissement sont concernés. Les autres fonctions seront réactivées après validation du réabonnement par l’administration Mr-pen.</p>
          </div></div>
        </section>}
        {error && <p style={styles.error}>{error}</p>}
        <section style={styles.panel}>
          <div style={styles.panelTitle}><div><h2>Mon travail scolaire</h2><p>Consultation limitée à vos propres affectations et prestations.</p></div><button type="button" onClick={loadTeacherData} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
          {!loading && staff && <DashboardMetricGrid title="Mes indicateurs" metrics={[
            {label:'Classes suivies',value:new Set(lessons.map(x=>x.className)).size},
            {label:'Cours programmés',value:lessons.length},
            {label:'Prestations enregistrées',value:services.length}
          ]}/>}
          <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:16}}>
            <button type="button" onClick={()=>setActiveTab('classes')} style={activeTab==='classes'?styles.primaryButton:styles.secondaryButton}>Mes classes</button>
            {canTakeAttendance && <button type="button" onClick={()=>setActiveTab('attendance')} style={activeTab==='attendance'?styles.primaryButton:styles.secondaryButton}>Appel de ma classe</button>}
            <button type="button" onClick={()=>setActiveTab('lessons')} style={activeTab==='lessons'?styles.primaryButton:styles.secondaryButton}>Mon emploi du temps</button>
            <button type="button" onClick={()=>setActiveTab('services')} style={activeTab==='services'?styles.primaryButton:styles.secondaryButton}>Mes prestations</button>
            <button type="button" onClick={()=>setActiveTab('grades')} style={activeTab==='grades'?styles.primaryButton:styles.secondaryButton}>Évaluations et notes</button>
            <button type="button" onClick={()=>setActiveTab('appreciations')} style={activeTab==='appreciations'?styles.primaryButton:styles.secondaryButton}>Appréciations des élèves</button>
            <button type="button" onClick={()=>setActiveTab('grading-sheet')} style={activeTab==='grading-sheet'?styles.primaryButton:styles.secondaryButton}>Fiche de cotation</button>
            <button type="button" onClick={()=>setActiveTab('pedagogical-docs')} style={activeTab==='pedagogical-docs'?styles.primaryButton:styles.secondaryButton}>Documents pédagogiques</button>
          </div>
          {activeTab==='pedagogical-docs'?<PedagogicalDocumentsWorkspace profile={profile}/>:activeTab==='attendance'?<StudentAttendanceWorkspace profile={profile}/>:activeTab==='classes'?<TeacherClassesWorkspace profile={profile}/>:activeTab==='grading-sheet'?<TeacherGradingSheetWorkspace profile={profile}/>:activeTab==='appreciations'?<TeacherAppreciationsWorkspace profile={profile}/>:activeTab==='grades'?<AssessmentWorkspace profile={profile}/>:loading?<p style={styles.muted}>Chargement de votre dossier...</p>:activeTab==='lessons'?<><div style={{display:'flex',justifyContent:'flex-end',marginBottom:10}}><button type="button" onClick={()=>printWorkspaceReport({schoolName,title:'Rapport de l’emploi du temps',subtitle:fullName,headers:['Jour','Matière','Classe','Horaire','Heures/semaine'],rows:sortedLessons.map(x=>[x.day,x.subject,x.className,String(x.start_time).slice(0,5)+' – '+String(x.end_time).slice(0,5),x.weeklyHours])})} style={styles.secondaryButton}>Imprimer mon rapport</button></div>{sortedLessons.length?<div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}><thead><tr>{['Jour','Matière','Classe','Horaire','Heures / semaine'].map(h=><th key={h} style={{textAlign:'left',padding:9,borderBottom:'2px solid #dbe3ee',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{sortedLessons.map(item=><tr key={item.id}>{[item.day,item.subject,item.className,String(item.start_time).slice(0,5)+' – '+String(item.end_time).slice(0,5),item.weeklyHours+' h'].map((v,i)=><td key={i} style={{padding:9,borderBottom:'1px solid #edf1f6'}}>{v}</td>)}</tr>)}</tbody></table></div>:<div style={styles.empty}>Aucun cours n’est encore placé dans votre emploi du temps. Contactez la direction des études.</div>}</>:<><div style={{display:'flex',justifyContent:'flex-end',marginBottom:10}}><button type="button" onClick={()=>printWorkspaceReport({schoolName,title:'Rapport des prestations de l’enseignant',subtitle:fullName,headers:['Date','Matière','Classe','Statut','Heures','Observation'],rows:services.map(x=>[x.attendance_date,x.subject,x.className,x.status==='present'?'Présent':'Absent',x.hours_worked,x.observation])})} style={styles.secondaryButton}>Imprimer mon rapport</button></div>{services.length?<div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}><thead><tr>{['Date','Matière','Classe','Statut','Heures','Observation'].map(h=><th key={h} style={{textAlign:'left',padding:9,borderBottom:'2px solid #dbe3ee',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{services.map((item,index)=><tr key={item.assignment_id+'-'+item.attendance_date+'-'+index}>{[new Date(item.attendance_date+'T12:00:00').toLocaleDateString('fr-FR'),item.subject,item.className,item.status==='present'?'Présent':item.status==='absent'?'Absent':item.status,item.hours_worked||0,item.observation||'—'].map((v,i)=><td key={i} style={{padding:9,borderBottom:'1px solid #edf1f6'}}>{v}</td>)}</tr>)}</tbody></table></div>:<div style={styles.empty}>Aucune prestation n’a encore été enregistrée pour vos cours.</div>}</>}
        </section>
        <p style={styles.footer}>© 2026 Mr-pen · Gestion Scolaire RDC</p>
      </div>
    </main>
  );
}



function AssessmentWorkspace({ profile }) {
  const [assignments,setAssignments]=useState([]);
  const [assessments,setAssessments]=useState([]);
  const [selectedAssignment,setSelectedAssignment]=useState('');
  const [selectedAssessment,setSelectedAssessment]=useState('');
  const [roster,setRoster]=useState([]);
  const [scores,setScores]=useState({});
  const [title,setTitle]=useState('');
  const [term,setTerm]=useState('Trimestre 1');
  const [assessmentDate,setAssessmentDate]=useState(new Date().toISOString().slice(0,10));
  const [maxScore,setMaxScore]=useState('20');
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [rosterSearch,setRosterSearch]=useState('');
  const [rosterPage,setRosterPage]=useState(1);
  const rosterRequest=useRef(0);

  async function loadWorkspace(){
    setLoading(true);setError('');
    let staffId=null;
    if(profile.role==='enseignant'){
      const {data:people,error:staffError}=await teacherStaffQuery(profile, 'id');
      if(staffError||!people?.length||people.length!==1){
        setError(staffError?'Dossier enseignant inaccessible : '+staffError.message:
          people?.length>1?'Plusieurs fiches enseignant utilisent cette adresse.':'Aucune fiche enseignant active ne correspond à votre compte.');
        setLoading(false);return;
      }
      staffId=people[0].id;
    }
    let aq=supabase.from('teacher_assignments').select('id,class_id,subject_id')
      .eq('school_uuid',profile.school_id).eq('is_active',true);
    if(staffId)aq=aq.eq('staff_id',staffId);
    const [ar,er,cr,sr]=await Promise.all([
      aq,
      supabase.from('class_assessments').select('id,class_id,subject_id,teacher_assignment_id,title,term,assessment_date,max_score,status')
        .eq('school_uuid',profile.school_id).order('assessment_date',{ascending:false}),
      supabase.from('classes').select('id,name').eq('school_uuid',profile.school_id),
      supabase.from('subjects').select('id,name').eq('school_uuid',profile.school_id)
    ]);
    const failed=[ar,er,cr,sr].find(x=>x.error);
    if(failed){setError('Chargement impossible : '+failed.error.message);setLoading(false);return;}
    const cm=new Map((cr.data||[]).map(x=>[String(x.id),x.name]));
    const sm=new Map((sr.data||[]).map(x=>[String(x.id),x.name]));
    const aa=(ar.data||[]).map(a=>({...a,className:cm.get(String(a.class_id))||'Classe',subjectName:sm.get(String(a.subject_id))||'Matière'}));
    const assignedIds=new Set(aa.map(a=>String(a.id)));
    const ee=(er.data||[]).filter(a=>!staffId||assignedIds.has(String(a.teacher_assignment_id)))
      .map(a=>({...a,className:cm.get(String(a.class_id))||'Classe',subjectName:sm.get(String(a.subject_id))||'Matière'}));
    setAssignments(aa);setAssessments(ee);
    setSelectedAssignment(v=>aa.some(a=>String(a.id)===v)?v:(aa[0]?String(aa[0].id):''));
    setSelectedAssessment(v=>ee.some(a=>a.id===v)?v:(ee[0]?.id||''));
    setLoading(false);
  }

  async function loadRoster(){
    const requestId=++rosterRequest.current;
    const a=assessments.find(x=>x.id===selectedAssessment);
    if(!a){setRoster([]);setScores({});return;}
    const {data:enrollments,error:ee}=await supabase.from('enrollments').select('student_id')
      .eq('school_uuid',profile.school_id).eq('class_id',a.class_id).eq('school_year_id',a.school_year_id).eq('status','inscrit');
    if(requestId!==rosterRequest.current)return;
    if(ee){setError('Liste des élèves inaccessible : '+ee.message);return;}
    const ids=(enrollments||[]).map(x=>x.student_id);
    if(!ids.length){setRoster([]);setScores({});return;}
    const [st,mk]=await Promise.all([
      supabase.from('students').select('id,matricule,nom,post_nom,prenom').eq('school_uuid',profile.school_id).in('id',ids).order('nom'),
      supabase.from('student_marks').select('student_id,score').eq('assessment_id',a.id)
    ]);
    if(requestId!==rosterRequest.current)return;
    if(st.error||mk.error){setError('Chargement de la classe impossible : '+(st.error||mk.error).message);return;}
    setRoster(st.data||[]);
    const values={};(mk.data||[]).forEach(x=>values[String(x.student_id)]=String(x.score));
    setScores(values);
  }

  useEffect(()=>{loadWorkspace();},[profile.id,profile.school_id]);
  useEffect(()=>{if(selectedAssessment)loadRoster();else{setRoster([]);setScores({});}},[selectedAssessment,assessments]);

  async function createAssessment(e){
    e.preventDefault();const a=assignments.find(x=>String(x.id)===selectedAssignment);
    if(!a||!title.trim()||!term.trim()||Number(maxScore)<=0){setError('Complétez tous les champs et choisissez une affectation.');return;}
    setSaving(true);setError('');setNotice('');
    const {data,error:err}=await supabase.from('class_assessments').insert({
      school_uuid:profile.school_id,class_id:a.class_id,subject_id:a.subject_id,teacher_assignment_id:a.id,
      title:title.trim(),term:term.trim(),assessment_date:assessmentDate,max_score:Number(maxScore),status:'draft',created_by:profile.id
    }).select('id').single();
    if(err)setError('Création impossible : '+err.message);
    else{setTitle('');setSelectedAssessment(data.id);setNotice('Évaluation créée. Saisissez maintenant les notes.');await loadWorkspace();}
    setSaving(false);
  }

  async function saveMarks(quiet=false){
    const a=assessments.find(x=>x.id===selectedAssessment);
    if(!a||!roster.length){if(!quiet)setError('Aucun élève inscrit dans cette classe.');return false;}
    if(a.status==='published'){if(!quiet)setError('Cette évaluation est déjà publiée : les notes sont verrouillées.');return false;}
    if(profile.role==='enseignant'&&a.status!=='draft'){if(!quiet)setError('Évaluation déjà transmise : vous ne pouvez plus modifier les notes.');return false;}
    const rows=[];
    for(const st of roster){
      const raw=scores[String(st.id)];if(raw===undefined||raw==='')continue;
      const score=Number(raw);
      if(!Number.isFinite(score)||score<0||score>Number(a.max_score)){setError('Une note est invalide. Maximum : '+a.max_score+' points.');return false;}
      rows.push({school_uuid:profile.school_id,assessment_id:a.id,student_id:st.id,score,
        assessment_title:a.title,term:a.term,subject_name:a.subjectName,assessment_date:a.assessment_date,
        max_score_snapshot:a.max_score,entered_by:profile.id});
    }
    if(!rows.length){if(!quiet)setError('Saisissez au moins une note.');return false;}
    setSaving(true);setError('');setNotice('');
    const {error:err}=await supabase.from('student_marks').upsert(rows,{onConflict:'assessment_id,student_id'});
    setSaving(false);
    if(err){setError('Enregistrement impossible : '+err.message);return false;}
    if(!quiet)setNotice(rows.length+' note(s) enregistrée(s).');
    await loadRoster();return true;
  }

  async function submitAssessment(){
    const a=assessments.find(x=>x.id===selectedAssessment);
    if(!a||!roster.length||roster.some(st=>scores[String(st.id)]===undefined||scores[String(st.id)]==='')){
      setError('Chaque élève inscrit doit avoir une note avant de transmettre cette évaluation à la direction.');return;
    }
    if(!(await saveMarks(true)))return;
    setSaving(true);setError('');setNotice('');
    const {error:submitError}=await supabase.from('class_assessments')
      .update({status:'submitted'}).eq('id',a.id).eq('school_uuid',profile.school_id).eq('status','draft');
    if(submitError)setError('Transmission à la direction impossible : '+submitError.message);
    else setNotice('Résultats transmis au Directeur des études. Vous ne pourrez plus les modifier après transmission.');
    setSaving(false);await loadWorkspace();await loadRoster();
  }

  async function publishAssessment(){
    const a=assessments.find(x=>x.id===selectedAssessment);
    if(!a||a.status!=='submitted'||!roster.length||roster.some(st=>scores[String(st.id)]===undefined||scores[String(st.id)]==='')){
      setError('La validation exige une évaluation transmise et une note pour chaque élève inscrit.');return;
    }
    setSaving(true);setError('');setNotice('');
    const {error:publishError}=await supabase.from('class_assessments')
      .update({status:'published'}).eq('id',a.id).eq('school_uuid',profile.school_id).eq('status','submitted');
    if(publishError)setError('Visa et publication impossibles : '+publishError.message);
    else setNotice('Évaluation validée et publiée. Les notes sont désormais verrouillées pour l’enseignant.');
    setSaving(false);await loadWorkspace();await loadRoster();
  }

  const current=assessments.find(x=>x.id===selectedAssessment);
  const filteredRoster=roster.filter(st=>[st.matricule,st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ').toLowerCase().includes(rosterSearch.trim().toLowerCase()));
  const rosterPageSize=20;
  const rosterPageCount=Math.max(1,Math.ceil(filteredRoster.length/rosterPageSize));
  const visibleRoster=filteredRoster.slice((rosterPage-1)*rosterPageSize,rosterPage*rosterPageSize);
  return <section style={styles.panel}>
    <div style={styles.panelTitle}><div><h2>Évaluations et saisie des notes</h2><p>Les résultats sont isolés par établissement et par dossier d’élève.</p></div><button type="button" onClick={loadWorkspace} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
    {error&&<p style={styles.error}>{error}</p>}{notice&&<p style={styles.notice}><CheckCircle2 size={17}/> {notice}</p>}
    {loading?<p style={styles.muted}>Chargement...</p>:assignments.length===0?<div style={styles.empty}>Aucune affectation active n’est disponible. Demandez à la direction de vérifier les affectations.</div>:<>
      <details style={{...styles.planCard,marginBottom:16}}>
        <summary style={{cursor:'pointer',fontWeight:700,color:'#123b70'}}>＋ Créer une nouvelle évaluation</summary>
        <form onSubmit={createAssessment} style={{marginTop:14}}>
        <h3 style={{marginTop:0,color:'#123b70'}}>Créer une évaluation</h3>
        <div style={styles.field}><label style={styles.label}>Classe et matière</label><select style={styles.textInput} value={selectedAssignment} onChange={e=>setSelectedAssignment(e.target.value)} required>{assignments.map(a=><option key={a.id} value={a.id}>{a.className} — {a.subjectName}</option>)}</select></div>
        <div style={styles.formGrid}>
          <div style={styles.field}><label style={styles.label}>Titre</label><input style={styles.textInput} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Interrogation, examen..." required/></div>
          <div style={styles.field}><label style={styles.label}>Période</label><input style={styles.textInput} value={term} onChange={e=>setTerm(e.target.value)} required/></div>
          <div style={styles.field}><label style={styles.label}>Date</label><input type="date" style={styles.textInput} value={assessmentDate} onChange={e=>setAssessmentDate(e.target.value)} required/></div>
          <div style={styles.field}><label style={styles.label}>Maximum des points</label><input type="number" min="1" max="1000" step="0.5" style={styles.textInput} value={maxScore} onChange={e=>setMaxScore(e.target.value)} required/></div>
        </div>
        <button type="submit" disabled={saving} style={styles.primaryButton}>{saving?'Création...':'Créer l’évaluation'}</button>
        </form>
      </details>
      <div style={styles.field}><label style={styles.label}>Évaluations enregistrées</label><select style={styles.textInput} value={selectedAssessment} onChange={e=>setSelectedAssessment(e.target.value)}><option value="">Choisir une évaluation</option>{assessments.map(a=><option key={a.id} value={a.id}>{a.title} — {a.className} / {a.subjectName} ({a.term})</option>)}</select></div>
      {current&&<div style={{...styles.planCard,marginTop:14}}><div style={{display:'flex',justifyContent:'flex-end',marginBottom:10}}><button type="button" style={styles.secondaryButton} onClick={()=>printWorkspaceReport({title:'Rapport d’évaluation et de notes',subtitle:current.className+' · '+current.subjectName+' · '+current.term+' · '+current.title,headers:['N°','Matricule','Nom complet','Note / '+current.max_score],rows:roster.map((st,i)=>[i+1,st.matricule,[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' '),scores[String(st.id)]??'Non saisi'])})}>Imprimer le rapport</button></div>
        <div style={styles.planTop}><div><h3 style={{margin:'0 0 5px',color:'#123b70'}}>{current.title}</h3><p style={styles.planDescription}>{current.className} · {current.subjectName} · {current.term}</p></div><span style={current.status==='published'?styles.activeBadge:styles.pendingBadge}>{current.status==='published'?'Publié':current.status==='submitted'?'Transmis à la direction':'Saisie en cours'}</span></div>
        <p style={styles.planDescription}>Barème : {current.max_score} points · Date : {new Date(current.assessment_date+'T12:00:00').toLocaleDateString('fr-FR')}</p>
        {!roster.length?<div style={styles.empty}>Aucun élève inscrit trouvé dans cette classe.</div>:<>
          <div style={{...styles.field,marginTop:12}}><label style={styles.label}>Rechercher un élève</label><input style={styles.textInput} value={rosterSearch} onChange={e=>{setRosterSearch(e.target.value);setRosterPage(1);}} placeholder="Nom, post-nom, prénom ou matricule..."/></div>
          <div style={{overflowX:'auto',border:'1px solid #dce5ef',borderRadius:10}}>
            <table style={{width:'100%',borderCollapse:'collapse',minWidth:540,fontSize:13}}>
              <thead><tr style={{background:'#eef4fa',color:'#123b70',textAlign:'left'}}>{['N°','Matricule','Nom complet','Note / '+current.max_score].map(h=><th key={h} style={{padding:10,borderBottom:'1px solid #dce5ef'}}>{h}</th>)}</tr></thead>
              <tbody>{visibleRoster.map((st,index)=><tr key={st.id}>
                <td style={{padding:9,borderBottom:'1px solid #e8edf3'}}>{(rosterPage-1)*rosterPageSize+index+1}</td>
                <td style={{padding:9,borderBottom:'1px solid #e8edf3',whiteSpace:'nowrap'}}>{st.matricule||'—'}</td>
                <td style={{padding:9,borderBottom:'1px solid #e8edf3',fontWeight:650,minWidth:180}}>{[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ')}</td>
                <td style={{padding:9,borderBottom:'1px solid #e8edf3',minWidth:120}}><input aria-label={'Note de '+[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ')} type="number" min="0" max={current.max_score} step="0.25" disabled={current.status==='published'||(profile.role==='enseignant'&&current.status!=='draft')} style={styles.textInput} value={scores[String(st.id)]??''} onChange={e=>setScores(v=>({...v,[String(st.id)]:e.target.value}))}/></td>
              </tr>)}</tbody>
            </table>
          </div>
          {!filteredRoster.length&&<div style={styles.empty}>Aucun élève ne correspond à cette recherche.</div>}
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap',marginTop:12}}>
            <span style={styles.muted}>Page {rosterPage} / {rosterPageCount} · {filteredRoster.length} élève(s)</span>
            <div style={{display:'flex',gap:8}}><button type="button" style={styles.secondaryButton} disabled={rosterPage<=1} onClick={()=>setRosterPage(p=>Math.max(1,p-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={rosterPage>=rosterPageCount} onClick={()=>setRosterPage(p=>Math.min(rosterPageCount,p+1))}>Suivant</button></div>
          </div>
          {profile.role==='enseignant'?(current.status==='draft'&&<div style={{display:'flex',gap:9,flexWrap:'wrap',marginTop:14}}><button type="button" onClick={()=>saveMarks(false)} disabled={saving} style={styles.primaryButton}>{saving?'Enregistrement...':'Enregistrer les notes'}</button><button type="button" onClick={submitAssessment} disabled={saving} style={styles.secondaryButton}>Transmettre à la direction</button></div>):(current.status!=='published'&&<div style={{display:'flex',gap:9,flexWrap:'wrap',marginTop:14}}><button type="button" onClick={()=>saveMarks(false)} disabled={saving} style={styles.primaryButton}>{saving?'Enregistrement...':'Enregistrer les corrections'}</button>{current.status==='submitted'&&<button type="button" onClick={publishAssessment} disabled={saving||!roster.length||roster.some(st=>scores[String(st.id)]===undefined||scores[String(st.id)]==='')} style={styles.secondaryButton}>{saving?'Validation...':'Apposer le visa et publier'}</button>}</div>)}
        </>}
      </div>}
      <div style={styles.note}>Les résultats restent privés pendant la saisie. L’enseignant transmet les notes au responsable de direction. Au secondaire, y compris en 7e et 8e éducation de base, le Directeur des études vérifie et publie ; au primaire, cette responsabilité revient au Chef d’établissement. Après publication, les notes sont verrouillées.</div>
    </>}
  </section>;
}




function getActiveSchoolPrintLogo() {
  const logo=document.querySelector('[data-school-logo] img, .mrpen-hero-school-mark img, .school-logo img');
  return logo?.currentSrc||logo?.src||'';
}

function printWorkspaceReport({schoolName='Établissement scolaire',logoUrl='',title='Rapport d’activité',subtitle='',headers=[],rows=[],orientation='portrait',signatureBlocks=['Le responsable','Le Chef d’établissement']}) {
  const esc=value=>String(value??'—').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  logoUrl=logoUrl||getActiveSchoolPrintLogo();
  const popup=window.open('','_blank');
  if(!popup){alert('Autorisez les fenêtres contextuelles pour imprimer le rapport.');return;}
  const head=headers.map(x=>'<th>'+esc(x)+'</th>').join('');
  const body=rows.map(row=>'<tr>'+row.map(cell=>'<td>'+esc(cell)+'</td>').join('')+'</tr>').join('');
  const logo=logoUrl?'<img src="'+esc(logoUrl)+'" alt="Logo de l’établissement" style="width:64px;height:64px;object-fit:contain;margin-right:12px">':'';
  popup.document.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>@page{size:A4 '+(orientation==='landscape'?'landscape':'portrait')+';margin:10mm}body{font-family:Arial,sans-serif;color:#172b4d;font-size:11px}h1,h2,p{text-align:center}h1{font-size:20px;margin-bottom:5px}h2{font-size:16px;margin-top:18px}p{color:#475569}table{width:100%;border-collapse:collapse;margin-top:18px}th,td{border:1px solid #94a3b8;padding:7px;text-align:left}th{background:#eaf1fb}thead{display:table-header-group}tfoot{display:table-footer-group}tr{page-break-inside:avoid;break-inside:avoid}td,th{overflow-wrap:anywhere}.signatures{display:flex;justify-content:space-between;gap:18px;margin-top:42px;text-align:center;break-inside:avoid;page-break-inside:avoid}.signatures div{width:40%}.schoolhead{display:flex;align-items:center;justify-content:center;break-inside:avoid}.schoolhead h1{text-align:left}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}table{page-break-inside:auto}thead{display:table-header-group}tr{page-break-inside:avoid;break-inside:avoid}.signatures{page-break-inside:avoid;break-inside:avoid}}</style></head><body><div class="schoolhead">'+logo+'<h1>'+esc(schoolName)+'</h1></div><h2>'+esc(title)+'</h2><p>'+esc(subtitle)+'</p><table><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table><div class="signatures">'+signatureBlocks.map(label=>'<div>'+esc(label)+'<br><br><br>Signature et visa</div>').join('')+'</div><script>window.onload=function(){window.print();};</script></body></html>');
  popup.document.close();
}


function printVisibleWorkspaceReport({schoolName='Établissement scolaire',title='Rapport de travail',signatureBlocks=['Le responsable de la rubrique','Le Chef d’établissement'],sourceSelector=null}) {
  // Règle globale : impression isolée, identité de l’établissement et zones de visa.
  const source=sourceSelector?document.querySelector(sourceSelector):(document.querySelector('[data-print-report]')||document.querySelector('.adminContent'));
  // Si une cible précise est demandée, ne jamais imprimer toute l'application en solution de secours.
  if(!source){alert(sourceSelector?'La zone précise du rapport est introuvable. Actualisez la page puis réessayez.':'Aucun rapport disponible dans cette rubrique.');return;}
  const logo=source.querySelector('[data-school-logo] img, .mrpen-hero-school-mark img, .school-logo img')||document.querySelector('[data-school-logo] img, .mrpen-hero-school-mark img, .school-logo img');
  const logoUrl=logo?.currentSrc||logo?.src||'';
  const clone=source.cloneNode(true);
  clone.querySelectorAll('details').forEach(el=>{el.open=true;});
  clone.querySelectorAll('button,input,select,textarea,form,[role="button"],[data-print-exclude],.no-print,.sectionToolbar,.adminHeader,.logoutButton,.sidebar,.bottomNav,.appNav,.mrpen-hero-banner,.mrpen-hero-copy,.mrpen-hero-flag,.mrpen-hero-school-mark,.footer,.mrpen-sidebar-footer').forEach(el=>el.remove());
  clone.querySelectorAll('[aria-hidden="true"]').forEach(el=>el.remove());
  const popup=window.open('','_blank');
  if(!popup){alert('Autorisez les fenêtres contextuelles pour imprimer le rapport.');return;}
  const safe=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const logoMarkup=logoUrl?'<img src="'+safe(logoUrl)+'" alt="Logo de l’établissement" style="width:62px;height:62px;object-fit:contain">':'';
  popup.document.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safe(title)+'</title><style>@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#172b4d;font-size:11px;margin:0;line-height:1.45}.document-head{display:flex;align-items:center;justify-content:center;gap:14px;border-bottom:2px solid #234b78;padding-bottom:10px;margin-bottom:14px}.document-head h1{font-size:19px;text-align:left;margin:0}.document-title{font-size:16px;text-align:center;margin:12px 0 18px;color:#123b70}h2,h3{color:#123b70;break-after:avoid}p{line-height:1.45}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #94a3b8;padding:6px;text-align:left;overflow-wrap:anywhere}th{background:#eaf1fb}thead{display:table-header-group}tr{break-inside:avoid}article,section,details{break-inside:auto;margin-bottom:12px}details>summary{font-weight:bold;margin:10px 0;color:#123b70}.adminContent{width:100%!important;max-width:none!important;margin:0!important;padding:0!important}.panel,.planCard{box-shadow:none!important;max-width:none!important}img{max-width:100%;height:auto}.document-signatures{display:flex;justify-content:space-around;gap:24px;margin-top:42px;break-inside:avoid;text-align:center}.document-signatures>div{flex:1;min-width:0}.signature-space{height:48px;border-bottom:1px solid #64748b;margin:0 8px 5px}@media print{button,form,input,select,textarea,[data-print-exclude],.no-print{display:none!important}body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style></head><body><header class="document-head">'+logoMarkup+'<h1>'+safe(schoolName)+'</h1></header><h2 class="document-title">'+safe(title)+'</h2><main>'+clone.innerHTML+'</main><footer class="document-signatures">'+signatureBlocks.map(label=>'<div><strong>'+safe(label)+'</strong><div class="signature-space"></div><span>Nom, signature et visa</span></div>').join('')+'</footer><script>window.onload=function(){window.focus();window.print();};</script></body></html>');
  popup.document.close();
}

function calculateReportCards(marks=[]) {
  const terms={};
  (marks||[]).forEach(mark=>{
    const term=String(mark.term||'Période non précisée').trim();
    const subject=String(mark.subject_name||'Matière non précisée').trim();
    const max=Number(mark.max_score_snapshot);
    const score=Number(mark.score);
    if(!Number.isFinite(score)||!Number.isFinite(max)||max<=0||score<0||score>max)return;
    terms[term] ||= {};
    terms[term][subject] ||= {count:0,total:0,maximum:0};
    terms[term][subject].count+=1;
    terms[term][subject].total+=score;
    terms[term][subject].maximum+=max;
  });
  return Object.entries(terms).map(([term,subjects])=>{
    const rows=Object.entries(subjects).map(([subject,data])=>({
      subject,count:data.count,total:data.total,maximum:data.maximum,
      percentage:data.maximum>0?(data.total/data.maximum)*100:null
    }));
    const total=rows.reduce((sum,row)=>sum+row.total,0);
    const maximum=rows.reduce((sum,row)=>sum+row.maximum,0);
    const general=maximum>0?(total/maximum)*100:null;
    return {term,subjects:rows,total,maximum,general};
  }).sort((a,b)=>a.term.localeCompare(b.term,'fr'));
}


function PublishedReportCards({ studentId, schoolUuid, studentName, marks=[] }) {
  const [reports,setReports]=useState([]);
  const [school,setSchool]=useState(null);
  const [classes,setClasses]=useState({});
  const [years,setYears]=useState({});
  const [subjects,setSubjects]=useState({});
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');

  useEffect(()=>{
    let active=true;
    async function load(){
      setLoading(true);setError('');
      const [dr,sr]=await Promise.all([
        supabase.from('student_term_decisions')
          .select('id,school_year_id,class_id,term,decision,conduct,general_appreciation,head_comment,published_at,class_rank,class_size')
          .eq('school_uuid',schoolUuid).eq('student_id',studentId).eq('is_published',true)
          .order('published_at',{ascending:false}),
        supabase.from('schools').select('name,logo_url,address').eq('school_uuid',schoolUuid).maybeSingle()
      ]);
      if(!active)return;
      if(dr.error||sr.error){setError('Chargement des bulletins officiels impossible : '+(dr.error||sr.error).message);setLoading(false);return;}
      const decisions=dr.data||[];
      setSchool(sr.data||null);
      if(!decisions.length){setReports([]);setLoading(false);return;}
      const classIds=[...new Set(decisions.map(x=>x.class_id))];
      const yearIds=[...new Set(decisions.map(x=>x.school_year_id))];
      const [cr,yr,ar]=await Promise.all([
        supabase.from('classes').select('id,name').eq('school_uuid',schoolUuid).in('id',classIds),
        supabase.from('school_years').select('id,name').eq('school_uuid',schoolUuid).in('id',yearIds),
        supabase.from('student_subject_appreciations').select('id,school_year_id,class_id,subject_id,term,appreciation')
          .eq('school_uuid',schoolUuid).eq('student_id',studentId)
      ]);
      if(!active)return;
      if(cr.error||yr.error||ar.error){setError('Chargement des détails du bulletin impossible : '+(cr.error||yr.error||ar.error).message);setLoading(false);return;}
      const apps=ar.data||[];
      const subjectIds=[...new Set(apps.map(x=>x.subject_id))];
      const sr2=subjectIds.length?await supabase.from('subjects').select('id,name').eq('school_uuid',schoolUuid).in('id',subjectIds):{data:[],error:null};
      if(!active)return;
      if(sr2.error){setError('Chargement des matières impossible : '+sr2.error.message);setLoading(false);return;}
      setClasses(Object.fromEntries((cr.data||[]).map(x=>[String(x.id),x.name])));
      setYears(Object.fromEntries((yr.data||[]).map(x=>[String(x.id),x.name])));
      setSubjects(Object.fromEntries((sr2.data||[]).map(x=>[String(x.id),x.name])));
      setReports(decisions.map(d=>({...d,appreciations:apps.filter(a=>
        a.school_year_id===d.school_year_id&&a.class_id===d.class_id&&a.term===d.term)})));
      setLoading(false);
    }
    if(studentId&&schoolUuid)load();
    return ()=>{active=false;};
  },[studentId,schoolUuid]);

  function printOfficial(report){
    const periodMarks=marks.filter(x=>(x.term||'Période non précisée')===report.term);
    const calculated=calculateReportCards(periodMarks)[0];
    const rows=(calculated?.subjects||[]).map(row=>{
      const app=report.appreciations.find(x=>subjects[String(x.subject_id)]===row.subject);
      return [row.subject,row.count,row.maximum.toFixed(2),row.total.toFixed(2),row.percentage.toFixed(2)+' %',app?.appreciation||'—'];
    });
    rows.push(['TOTAL GÉNÉRAL','',calculated?.maximum.toFixed(2)||'—',calculated?.total.toFixed(2)||'—','', '']);
    rows.push(['Moyenne générale','','','',calculated?.general==null?'—':calculated.general.toFixed(2)+' %',report.class_rank?`Place : ${report.class_rank}e / ${report.class_size||'—'}`:'Place non enregistrée']);
    rows.push(['Décision de fin de période','','','','',report.decision||'—']);
    rows.push(['Conduite','','','','',report.conduct||'—']);
    rows.push(['Appréciation générale','','','','',report.general_appreciation||'—']);
    rows.push(['Observation de la direction','','','','',report.head_comment||'—']);
    printWorkspaceReport({schoolName:school?.name||'Établissement scolaire',logoUrl:school?.logo_url||'',
      title:'Bulletin scolaire officiel',
      subtitle:[studentName,classes[String(report.class_id)],years[String(report.school_year_id)],report.term].filter(Boolean).join(' · '),
      headers:['Cours / rubrique','Évaluations','Total points attendus','Total points obtenus','Pourcentage','Appréciation'],rows});
  }

  if(loading)return <p style={styles.muted}>Chargement des bulletins officiels...</p>;
  if(error)return <p style={styles.error}>{error}</p>;
  if(!reports.length)return <div style={styles.empty}>Aucun bulletin officiel n’a encore été publié par la direction. Les notes publiées restent consultables dans l’espace des résultats.</div>;
  return <div style={styles.planList}>{reports.map(report=>{
    const calculated=calculateReportCards(marks.filter(x=>(x.term||'Période non précisée')===report.term))[0];
    return <article key={report.id} style={styles.planCard}>
      <div style={styles.planTop}><div><h3 style={{margin:'0 0 4px',color:'#123b70'}}>Bulletin officiel · {report.term}</h3>
        <span style={styles.duration}>{classes[String(report.class_id)]||'Classe'} · {years[String(report.school_year_id)]||'Année scolaire'}</span></div>
        <span style={styles.activeBadge}>Publié</span></div>
      {calculated?<div style={{marginTop:10,overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
        <thead><tr><th style={{textAlign:'left',padding:7,borderBottom:'1px solid #dbe3ee'}}>Matière</th><th style={{padding:7,borderBottom:'1px solid #dbe3ee'}}>Total attendu</th><th style={{padding:7,borderBottom:'1px solid #dbe3ee'}}>Total obtenu</th><th style={{padding:7,borderBottom:'1px solid #dbe3ee'}}>Résultat (%)</th></tr></thead>
        <tbody>{calculated.subjects.map(row=><tr key={row.subject}><td style={{padding:7,borderBottom:'1px solid #edf1f6'}}>{row.subject}</td><td style={{textAlign:'right',padding:7,borderBottom:'1px solid #edf1f6'}}>{row.maximum.toFixed(2)}</td><td style={{textAlign:'right',padding:7,borderBottom:'1px solid #edf1f6'}}>{row.total.toFixed(2)}</td><td style={{textAlign:'right',padding:7,borderBottom:'1px solid #edf1f6'}}>{row.percentage.toFixed(2)+' %'}</td></tr>)}
        <tr><td style={{padding:7,borderTop:'2px solid #cbd5e1'}}><strong>TOTAL GÉNÉRAL</strong></td><td style={{textAlign:'right',padding:7,borderTop:'2px solid #cbd5e1'}}><strong>{calculated.maximum.toFixed(2)}</strong></td><td style={{textAlign:'right',padding:7,borderTop:'2px solid #cbd5e1'}}><strong>{calculated.total.toFixed(2)}</strong></td><td style={{textAlign:'right',padding:7,borderTop:'2px solid #cbd5e1'}}>—</td></tr></tbody>
      </table><p style={styles.planDescription}>Moyenne générale (total obtenu ÷ total maximum) : <strong>{calculated.general===null?'—':calculated.general.toFixed(2)+' %'}</strong></p>
      <p style={styles.planDescription}><strong>Place en classe :</strong> {report.class_rank?`${report.class_rank}e / ${report.class_size||'—'}`:'Non enregistrée'}</p></div>:<p style={styles.planDescription}>Aucune note publiée pour cette période.</p>}
      <p style={styles.planDescription}><strong>Décision :</strong> {report.decision}</p>
      {report.conduct&&<p style={styles.planDescription}><strong>Conduite :</strong> {report.conduct}</p>}
      {report.general_appreciation&&<p style={styles.planDescription}><strong>Appréciation générale :</strong> {report.general_appreciation}</p>}
      {report.head_comment&&<p style={styles.planDescription}><strong>Observation de la direction :</strong> {report.head_comment}</p>}
      {report.appreciations.length>0&&<div style={{marginTop:8}}><strong>Appréciations des enseignants</strong>{report.appreciations.map(app=><p key={app.id} style={styles.planDescription}><strong>{subjects[String(app.subject_id)]||'Matière'} :</strong> {app.appreciation}</p>)}</div>}
      <button type="button" onClick={()=>printOfficial(report)} style={styles.secondaryButton}>Imprimer le bulletin officiel</button>
      <p style={styles.planDescription}>Publié le {new Date(report.published_at).toLocaleDateString('fr-FR')}</p>
    </article>;
  })}</div>;
}

function ReportCardSummary({ marks=[] }) {
  const reports=calculateReportCards(marks);
  if(!reports.length)return <div style={styles.empty}>Aucun résultat publié pour cette période. Les moyennes apparaîtront dès que les enseignants publieront des notes.</div>;
  return <div style={styles.planList}>{reports.map(report=><article key={report.term} style={styles.planCard}>
    <div style={styles.planTop}><h3 style={{margin:0,color:'#123b70'}}>Relevé provisoire · {report.term}</h3><span style={styles.activeBadge}>Calculé</span></div><div style={{display:'flex',justifyContent:'flex-end',marginTop:8}}><button type="button" style={styles.secondaryButton} onClick={()=>printWorkspaceReport({title:'Relevé périodique',subtitle:'Période : '+report.term,headers:['Matière','Nombre d’évaluations','Points obtenus / maximum','Résultat (%)'],rows:[...report.subjects.map(row=>[row.subject,row.count,row.total.toFixed(2)+' / '+row.maximum.toFixed(2),row.percentage.toFixed(2)+' %']),['Moyenne générale','',report.total.toFixed(2)+' / '+report.maximum.toFixed(2),report.general===null?'—':report.general.toFixed(2)+' %']]})}>Imprimer le relevé provisoire</button></div>
    <div style={{overflowX:'auto',marginTop:10}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
      <thead><tr><th style={{textAlign:'left',padding:8,borderBottom:'1px solid #dbe3ee'}}>Matière</th><th style={{textAlign:'center',padding:8,borderBottom:'1px solid #dbe3ee'}}>Évaluations</th><th style={{textAlign:'right',padding:8,borderBottom:'1px solid #dbe3ee'}}>Points obtenus / maximum</th><th style={{textAlign:'right',padding:8,borderBottom:'1px solid #dbe3ee'}}>Résultat (%)</th></tr></thead>
      <tbody>{report.subjects.map(row=><tr key={row.subject}><td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{row.subject}</td><td style={{textAlign:'center',padding:8,borderBottom:'1px solid #edf1f6'}}>{row.count}</td><td style={{textAlign:'right',padding:8,borderBottom:'1px solid #edf1f6'}}>{row.total.toFixed(2)} / {row.maximum.toFixed(2)}</td><td style={{textAlign:'right',padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700}}>{row.percentage.toFixed(2)+' %'}</td></tr>)}</tbody>
    </table></div>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,marginTop:12,padding:12,background:'#eef4fb',borderRadius:10}}>
      <strong>Moyenne générale (total obtenu ÷ total maximum)</strong><strong style={{fontSize:20,color:'#123b70'}}>{report.general===null?'—':report.general.toFixed(2)+' %'}</strong>
    </div>
    <p style={styles.planDescription}>Calcul provisoire à partir des évaluations publiées. Ce relevé ne remplace pas le bulletin officiel validé par la direction.</p>
  </article>)}</div>;
}

function BulletinWorkspace({ profile }) {
  const [classes,setClasses]=useState([]);
  const [classId,setClassId]=useState('');
  const [students,setStudents]=useState([]);
  const [marks,setMarks]=useState([]);
  const [appreciations,setAppreciations]=useState([]);
  const [decisions,setDecisions]=useState([]);
  const [subjectNames,setSubjectNames]=useState({});
  const [schoolIdentity,setSchoolIdentity]=useState(null);
  const [drafts,setDrafts]=useState({});
  const [loading,setLoading]=useState(true);
  const [savingId,setSavingId]=useState('');
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [term,setTerm]=useState('Trimestre 1');

  async function loadClasses(){
    setLoading(true);setError('');
    const [classesResult,schoolResult]=await Promise.all([
      supabase.from('classes').select('id,name,grade,section,option,school_year_id,level_type').eq('school_uuid',profile.school_id).order('name'),
      supabase.from('schools').select('name,logo_url,address').eq('school_uuid',profile.school_id).maybeSingle()
    ]);
    const err=classesResult.error;
    if(err)setError('Chargement des classes impossible : '+err.message);
    else{
      setSchoolIdentity(schoolResult.data||null);
      setClasses(classesResult.data||[]);
      setClassId(current=>(classesResult.data||[]).some(x=>String(x.id)===current)?current:(classesResult.data?.[0]?String(classesResult.data[0].id):''));
    }
    setLoading(false);
  }
  async function loadClassBulletins(){
    const selectedClass=classes.find(x=>String(x.id)===classId);
    if(!selectedClass){setStudents([]);setMarks([]);setAppreciations([]);setDecisions([]);return;}
    setLoading(true);setError('');setNotice('');
    const {data:enrollments,error:enrollmentError}=await supabase.from('enrollments')
      .select('student_id').eq('school_uuid',profile.school_id).eq('class_id',Number(classId))
      .eq('school_year_id',selectedClass.school_year_id).eq('status','inscrit');
    if(enrollmentError){setError('Chargement des inscriptions impossible : '+enrollmentError.message);setLoading(false);return;}
    const ids=(enrollments||[]).map(x=>x.student_id);
    if(!ids.length){setStudents([]);setMarks([]);setAppreciations([]);setDecisions([]);setLoading(false);return;}
    const {data:periodAssessments,error:assessmentError}=await supabase.from('class_assessments')
      .select('id').eq('school_uuid',profile.school_id).eq('class_id',Number(classId)).eq('term',term.trim());
    if(assessmentError){setError('Chargement des évaluations de la période impossible : '+assessmentError.message);setLoading(false);return;}
    const assessmentIds=(periodAssessments||[]).map(x=>x.id);
    const [sr,mr,ar,dr,subr]=await Promise.all([
      supabase.from('students').select('id,matricule,nom,post_nom,prenom').eq('school_uuid',profile.school_id).in('id',ids).order('nom'),
      assessmentIds.length
        ? supabase.from('student_marks').select('id,student_id,term,subject_name,score,max_score_snapshot')
            .eq('school_uuid',profile.school_id).in('student_id',ids).in('assessment_id',assessmentIds)
        : Promise.resolve({data:[],error:null}),
      supabase.from('student_subject_appreciations').select('id,student_id,subject_id,teacher_assignment_id,term,appreciation')
        .eq('school_uuid',profile.school_id).eq('class_id',Number(classId)).eq('school_year_id',selectedClass.school_year_id).in('student_id',ids),
      supabase.from('student_term_decisions').select('id,student_id,term,decision,conduct,general_appreciation,head_comment,is_published,published_at,published_by')
        .eq('school_uuid',profile.school_id).eq('class_id',Number(classId)).eq('school_year_id',selectedClass.school_year_id).in('student_id',ids),
      supabase.from('subjects').select('id,name').eq('school_uuid',profile.school_id)
    ]);
    const failed=[sr,mr,ar,dr,subr].find(x=>x.error);
    if(failed){setError('Chargement des bulletins impossible : '+failed.error.message);setLoading(false);return;}
    setStudents(sr.data||[]);setMarks(mr.data||[]);setAppreciations(ar.data||[]);setDecisions(dr.data||[]);
    setSubjectNames(Object.fromEntries((subr.data||[]).map(x=>[String(x.id),x.name])));
    const next={};
    (dr.data||[]).forEach(x=>{next[String(x.student_id)+'|'+x.term]={
      decision:x.decision||'',conduct:x.conduct||'',general_appreciation:x.general_appreciation||'',
      head_comment:x.head_comment||'',is_published:!!x.is_published
    };});
    setDrafts(next);setLoading(false);
  }
  useEffect(()=>{loadClasses();},[profile.school_id]);
  useEffect(()=>{if(classId&&classes.length)loadClassBulletins();},[classId,classes]);
  const selectedClass=classes.find(x=>String(x.id)===classId);
  const selectedMarks=marks.filter(x=>(x.term||'Période non précisée')===term);
  const className=selectedClass?.name||'Classe';
  const readOnly=(profile.role==='chef_etablissement'&&selectedClass?.level_type!=='primaire')||(profile.role==='directeur_etudes'&&selectedClass?.level_type==='primaire');
  const decisionFor=st=>decisions.find(x=>x.student_id===st.id&&x.term===term);
  const draftFor=st=>drafts[String(st.id)+'|'+term]||{
    decision:'',conduct:'',general_appreciation:'',head_comment:'',is_published:false
  };
  const appreciationFor=st=>appreciations.filter(x=>x.student_id===st.id&&x.term===term);
  const classRankings=students.map(st=>({studentId:st.id,average:calculateReportCards(selectedMarks.filter(x=>x.student_id===st.id))[0]?.general??null}))
    .filter(x=>Number.isFinite(x.average))
    .sort((a,b)=>b.average-a.average);
  const rankDataFor=st=>{
    const average=calculateReportCards(selectedMarks.filter(x=>x.student_id===st.id))[0]?.general;
    if(!Number.isFinite(average))return {rank:null,size:classRankings.length};
    return {rank:classRankings.findIndex(x=>x.average===average)+1,size:classRankings.length};
  };
  const placeFor=st=>{
    const rank=rankDataFor(st);
    return rank.rank?String(rank.rank)+'e / '+rank.size:'—';
  };

  function updateDraft(st,field,value){
    const key=String(st.id)+'|'+term;
    setDrafts(v=>({...v,[key]:{...draftFor(st),[field]:value}}));
  }
  async function saveDecision(st,publish=false){
    if(!selectedClass||readOnly)return;
    const draft=draftFor(st);
    const existing=decisionFor(st);
    if(!draft.decision.trim()){setError('Veuillez saisir la décision de fin de période pour '+[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ')+'.');return;}
    setSavingId(String(st.id));setError('');setNotice('');
    const alreadyPublished=!!existing?.is_published;
    const {data:row,error:saveError}=await supabase.from('student_term_decisions').upsert({
      school_uuid:profile.school_id,school_year_id:selectedClass.school_year_id,class_id:selectedClass.id,
      student_id:st.id,term:term.trim(),decision:draft.decision.trim(),
      conduct:draft.conduct.trim()||null,general_appreciation:draft.general_appreciation.trim()||null,
      head_comment:draft.head_comment.trim()||null,
      is_published:alreadyPublished,published_at:existing?.published_at||null,published_by:existing?.published_by||null,
      created_by:profile.id
    },{onConflict:'school_uuid,school_year_id,class_id,student_id,term'}).select('id').single();
    if(saveError){setError('Enregistrement de la décision impossible : '+saveError.message);setSavingId('');return;}
    if(publish&&!alreadyPublished){
      const rank=rankDataFor(st);
      const {error:publishError}=await supabase.from('student_term_decisions').update({
        is_published:true,published_at:new Date().toISOString(),published_by:profile.id,
        class_rank:rank.rank,class_size:rank.rank?rank.size:null
      }).eq('id',row.id).eq('school_uuid',profile.school_id);
      if(publishError){setError('Publication impossible : '+publishError.message);setSavingId('');return;}
    }
    setNotice(publish?'Bulletin officiel publié pour cet élève.':'Décision enregistrée'+(alreadyPublished?' sans retirer la publication existante.':' en brouillon.'));
    await loadClassBulletins();setSavingId('');
  }
  function printStudentBulletin(st){
    const report=calculateReportCards(selectedMarks.filter(x=>x.student_id===st.id))[0];
    const apps=appreciationFor(st);
    const rows=(report?.subjects||[]).map(x=>{
      const app=apps.find(a=>subjectNames[String(a.subject_id)]===x.subject);
      return [x.subject,x.maximum.toFixed(2),x.total.toFixed(2),x.percentage.toFixed(2)+' %',app?.appreciation||'—'];
    });
    const decision=decisionFor(st);
    rows.push(['TOTAL',report?.maximum.toFixed(2)||'—',report?.total.toFixed(2)||'—','','']);
    rows.push(['Moyenne générale','','',report?.general==null?'—':report.general.toFixed(2)+' %','Place : '+placeFor(st)]);
    rows.push(['Décision', '', decision?.decision||'—','']);
    rows.push(['Conduite', '', decision?.conduct||'—','']);
    rows.push(['Appréciation générale', '', '', decision?.general_appreciation||'—']);
    rows.push(['Observation de la direction', '', '', decision?.head_comment||'—']);
    printWorkspaceReport({schoolName:schoolIdentity?.name||'Établissement scolaire',logoUrl:schoolIdentity?.logo_url||'',title:'Bulletin scolaire officiel',subtitle:[className,[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' '),st.matricule||'',term].filter(Boolean).join(' · '),
      headers:['Matière / rubrique','Évaluations','Points obtenus / maximum','Résultat (%)','Appréciation'],rows});
  }
  return <section style={styles.panel}>
    <div style={styles.panelTitle}><div><h2>Bulletins officiels et décisions</h2><p>Vérifiez les moyennes, recueillez les appréciations des enseignants et publiez la décision de fin de période.</p></div>
      <button type="button" onClick={loadClasses} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
    {error&&<p style={styles.error}>{error}</p>}{notice&&<p style={styles.notice}><CheckCircle2 size={17}/> {notice}</p>}
    <div style={styles.field}><label style={styles.label}>Classe</label><select style={styles.textInput} value={classId} onChange={e=>setClassId(e.target.value)}><option value="">Choisir une classe</option>{classes.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
    <div style={styles.field}><label style={styles.label}>Période scolaire</label><input style={styles.textInput} value={term} onChange={e=>setTerm(e.target.value)} maxLength={40} placeholder="Ex. Trimestre 1"/></div>
    {loading?<p style={styles.muted}>Chargement des bulletins...</p>:!students.length?<div style={styles.empty}>Aucun élève inscrit dans cette classe pour l’année scolaire sélectionnée.</div>:<>
      <p style={styles.planDescription}>{className} · {students.length} élève(s) inscrit(s). Les décisions sont saisies manuellement : aucune moyenne ou règle de réussite n’est imposée automatiquement.</p>
      <div style={{display:'flex',justifyContent:'flex-end',marginBottom:10}}>
        <button type="button" style={styles.secondaryButton} onClick={()=>printWorkspaceReport({title:'Rapport des moyennes de la classe',subtitle:className+' · '+term,
          headers:['N°','Matricule','Élève','Moyenne générale (%)'],
          rows:students.map((st,i)=>{const r=calculateReportCards(selectedMarks.filter(x=>x.student_id===st.id))[0];return [i+1,st.matricule,[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' '),r?.general==null?'—':r.general.toFixed(2)+' %'];})})}>Imprimer les moyennes de la classe</button>
      </div>
      <div style={{display:'flex',gap:9,flexWrap:'wrap',alignItems:'end',margin:'12px 0'}}>
        <div style={{...styles.field,flex:'1 1 240px',margin:0}}>
          <label style={styles.label}>Rechercher un élève, matricule ou moyenne</label>
          <input type="search" style={styles.textInput} value={bulletinSearch} onChange={e=>{setBulletinSearch(e.target.value);setBulletinPage(1);}} placeholder="Nom, matricule, moyenne, place..."/>
        </div>
      </div>
      <div style={{overflowX:'auto',border:'1px solid #dbe5ef',borderRadius:10}}>
        <table style={{width:'100%',minWidth:650,borderCollapse:'collapse',fontSize:12}}>
          <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Matricule','Élève','Moyenne générale','Place','Bulletin / décision'].map(h=><th key={h} style={{padding:9,borderBottom:'1px solid #cbd8e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
          <tbody>{visibleBulletinStudents.map(st=>{
        const studentMarks=selectedMarks.filter(x=>x.student_id===st.id);
        const report=calculateReportCards(studentMarks)[0];
        const apps=appreciationFor(st);
        const existing=decisionFor(st);
        const draft=draftFor(st);
        return <tr key={st.id}>
          <td style={{padding:9,borderBottom:'1px solid #e8edf3',whiteSpace:'nowrap'}}>{st.matricule||'—'}</td>
          <td style={{padding:9,borderBottom:'1px solid #e8edf3',fontWeight:650}}>{[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ')}</td>
          <td style={{padding:9,borderBottom:'1px solid #e8edf3',whiteSpace:'nowrap'}}>{report?.general==null?'—':report.general.toFixed(2)+' %'}</td>
          <td style={{padding:9,borderBottom:'1px solid #e8edf3'}}>{placeFor(st)}</td>
          <td style={{padding:8,borderBottom:'1px solid #e8edf3',minWidth:170}}>
            <details>
              <summary style={{cursor:'pointer',color:'#123b70',fontWeight:650,padding:5}}>Ouvrir / modifier</summary>
              <div style={{padding:'8px 2px'}}>
          <div style={styles.planTop}><div><h3 style={{margin:'0 0 4px',color:'#123b70'}}>{[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ')}</h3>
            <span style={styles.duration}>Matricule : {st.matricule||'—'}</span></div>
            <div style={{textAlign:'right'}}><strong style={{fontSize:19,color:'#123b70',display:'block'}}>{report?.general==null?'—':report.general.toFixed(2)+' %'}</strong><span style={{fontSize:12,color:'#64748b'}}>Place : {placeFor(st)}</span></div></div>
          {report?<div style={{marginTop:12,overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
            <thead><tr><th style={{textAlign:'left',padding:7,borderBottom:'1px solid #dbe3ee'}}>Cours</th><th style={{padding:7,borderBottom:'1px solid #dbe3ee'}}>Total attendu</th><th style={{padding:7,borderBottom:'1px solid #dbe3ee'}}>Total obtenu</th><th style={{padding:7,borderBottom:'1px solid #dbe3ee'}}>Pourcentage</th></tr></thead>
            <tbody>{report.subjects.map(row=><tr key={row.subject}><td style={{padding:7,borderBottom:'1px solid #edf1f6'}}>{row.subject}</td><td style={{textAlign:'right',padding:7,borderBottom:'1px solid #edf1f6'}}>{row.maximum.toFixed(2)}</td><td style={{textAlign:'right',padding:7,borderBottom:'1px solid #edf1f6'}}>{row.total.toFixed(2)}</td><td style={{textAlign:'right',padding:7,borderBottom:'1px solid #edf1f6'}}>{row.percentage.toFixed(2)+' %'}</td></tr>)}
              <tr style={{fontWeight:700,background:'#f3f6fa'}}><td style={{padding:7}}>TOTAL GÉNÉRAL</td><td style={{textAlign:'right',padding:7}}>{report.maximum.toFixed(2)}</td><td style={{textAlign:'right',padding:7}}>{report.total.toFixed(2)}</td><td style={{textAlign:'right',padding:7}}>—</td></tr>
            </tbody>
          </table><p style={styles.planDescription}><strong>Moyenne générale :</strong> {report.general.toFixed(2)} % · <strong>Place :</strong> {placeFor(st)}</p></div>:<p style={styles.planDescription}>Aucune note enregistrée pour cette période.</p>}
          <div style={{marginTop:12,padding:11,borderRadius:10,background:'#f3f6fa'}}>
            <strong>Appréciations des enseignants</strong>
            {apps.length?apps.map(app=><p key={app.id} style={{fontSize:13,margin:'7px 0'}}><strong>{subjectNames[String(app.subject_id)]||'Matière'} :</strong> {app.appreciation}</p>):<p style={styles.planDescription}>Aucune appréciation saisie pour cette période.</p>}
          </div>
          {readOnly?<div style={{marginTop:14,padding:12,borderRadius:10,background:'#f3f6fa'}}>
            <p style={styles.planDescription}><strong>Décision :</strong> {existing?.decision||'—'}</p>
            <p style={styles.planDescription}><strong>Conduite :</strong> {existing?.conduct||'—'}</p>
            <p style={styles.planDescription}><strong>Appréciation générale :</strong> {existing?.general_appreciation||'—'}</p>
            <p style={styles.planDescription}><strong>Observation de la direction :</strong> {existing?.head_comment||'—'}</p>
          </div>:<div style={{marginTop:14,display:'grid',gap:10}}>
            <div style={styles.field}><label style={styles.label}>Décision de fin de période</label><input style={styles.textInput} value={draft.decision}
              onChange={e=>updateDraft(st,'decision',e.target.value)} maxLength={80} placeholder="Saisir la décision validée par la direction"/></div>
            <div style={styles.field}><label style={styles.label}>Conduite</label><input style={styles.textInput} value={draft.conduct}
              onChange={e=>updateDraft(st,'conduct',e.target.value)} maxLength={300} placeholder="Appréciation de la conduite"/></div>
            <div style={styles.field}><label style={styles.label}>Appréciation générale</label><textarea style={{...styles.textInput,minHeight:70}} value={draft.general_appreciation}
              onChange={e=>updateDraft(st,'general_appreciation',e.target.value)} maxLength={1200} placeholder="Appréciation globale du travail de l’élève"/></div>
            <div style={styles.field}><label style={styles.label}>Observation de la direction</label><textarea style={{...styles.textInput,minHeight:65}} value={draft.head_comment}
              onChange={e=>updateDraft(st,'head_comment',e.target.value)} maxLength={1200} placeholder="Conseil ou observation officielle"/></div>
          </div>}
          <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:12}}>
            {!readOnly&&<button type="button" disabled={savingId===String(st.id)} onClick={()=>saveDecision(st,false)} style={styles.secondaryButton}>Enregistrer le brouillon</button>}
            {!readOnly&&<button type="button" disabled={savingId===String(st.id)} onClick={()=>saveDecision(st,true)} style={styles.primaryButton}>Publier le bulletin officiel</button>}
            {existing?.is_published&&<button type="button" onClick={()=>printStudentBulletin(st)} style={styles.secondaryButton}>Imprimer le bulletin officiel</button>}
          </div>
          {existing?.is_published&&<p style={{...styles.planDescription,marginTop:8}}>Bulletin publié le {new Date(existing.published_at).toLocaleString('fr-FR')}.</p>}
              </div>
            </details>
          </td>
        </tr>;
      })}
      {!visibleBulletinStudents.length&&<tr><td colSpan="5" style={{padding:16,textAlign:'center'}}>Aucun élève ne correspond à cette recherche.</td></tr>}
      </tbody>
        </table>
      </div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}>
        <small style={styles.planDescription}>{filteredBulletinStudents.length} élève(s) · Page {safeBulletinPage}/{bulletinPageCount} · {bulletinPageSize} par page</small>
        <div style={{display:'flex',gap:7}}>
          <button type="button" style={styles.secondaryButton} disabled={safeBulletinPage<=1} onClick={()=>setBulletinPage(p=>Math.max(1,p-1))}>Précédent</button>
          <button type="button" style={styles.secondaryButton} disabled={safeBulletinPage>=bulletinPageCount} onClick={()=>setBulletinPage(p=>Math.min(bulletinPageCount,p+1))}>Suivant</button>
        </div>
      </div>
    </>}
  </section>;
}

function StudentDashboard({ profile, onLogout, studentId: linkedStudentId = null, schoolUuid: linkedSchoolUuid = null, onBack = null, viewerLabel = 'élève', initialTab = 'overview' }) {
  const [schoolName, setSchoolName] = useState('');
  const [schoolLogoUrl, setSchoolLogoUrl] = useState('');
  const [schoolUuid, setSchoolUuid] = useState('');
  const [student, setStudent] = useState(null);
  const [className, setClassName] = useState('');
  const [timetable, setTimetable] = useState([]);
  const [marks, setMarks] = useState([]);
  const [feeCharges, setFeeCharges] = useState([]);
  const [feeChargeSearch, setFeeChargeSearch] = useState('');
  const [feeChargePage, setFeeChargePage] = useState(1);
  const [feePayments, setFeePayments] = useState([]);
  const [feePaymentSearch, setFeePaymentSearch] = useState('');
  const [feePaymentPage, setFeePaymentPage] = useState(1);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [attendancePage, setAttendancePage] = useState(1);
  const [appreciations, setAppreciations] = useState([]);
  const [appreciationSearch, setAppreciationSearch] = useState('');
  const [appreciationPage, setAppreciationPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('overview');

  async function loadStudentData() {
    setLoading(true); setError('');
    let link = null;
    if (linkedStudentId && linkedSchoolUuid) {
      // Vue en lecture seule du dossier d'un enfant depuis le compte de son parent.
      // Le lien parent-enfant est déjà contrôlé par student_guardians dans l'espace famille.
      link = { student_id: linkedStudentId, school_uuid: linkedSchoolUuid };
    } else {
      const { data: accountLink, error: linkError } = await supabase.from('student_accounts')
        .select('student_id,school_uuid').eq('profile_id', profile.id).maybeSingle();
      if (linkError) { setError('Chargement du rattachement impossible : ' + linkError.message); setLoading(false); return; }
      link = accountLink;
    }
    if (!link) { setError('Votre compte n’est pas encore lié à un dossier élève. Contactez la direction de votre établissement.'); setLoading(false); return; }
    setSchoolUuid(link.school_uuid);
    const [schoolResult, studentResult, enrollmentResult] = await Promise.all([
      supabase.from('schools').select('name,logo_url').eq('school_uuid', link.school_uuid).maybeSingle(),
      supabase.from('students').select('id,matricule,nom,post_nom,prenom,sexe,annee_scolaire').eq('id', link.student_id).eq('school_uuid', link.school_uuid).maybeSingle(),
      supabase.from('enrollments').select('class_id,school_year_id,status,enrollment_date').eq('student_id', link.student_id).eq('school_uuid', link.school_uuid).eq('status','inscrit').order('created_at',{ascending:false}).limit(1).maybeSingle()
    ]);
    if (schoolResult.error || studentResult.error || enrollmentResult.error) {
      setError('Chargement du dossier scolaire impossible : ' + (schoolResult.error || studentResult.error || enrollmentResult.error).message);
      setLoading(false); return;
    }
    if (schoolResult.data?.name) setSchoolName(schoolResult.data.name); setSchoolLogoUrl(schoolResult.data?.logo_url || '');
    if (!studentResult.data) { setError('Le dossier élève rattaché à ce compte est introuvable. Contactez la direction.'); setLoading(false); return; }
    setStudent(studentResult.data);
    const {data:publishedMarks,error:marksError}=await supabase.from('student_marks')
      .select('id,assessment_title,term,subject_name,assessment_date,score,max_score_snapshot')
      .eq('school_uuid',link.school_uuid).eq('student_id',link.student_id)
      .not('published_at','is',null).order('assessment_date',{ascending:false});
    if(marksError)setError('Chargement des résultats impossible : '+marksError.message);
    else setMarks(publishedMarks||[]);
    const [feeResult,paymentResult,appreciationResult]=await Promise.all([
      supabase.from('student_fee_charges').select('id,student_id,school_year_id,fee_title,category,amount_due,currency,due_date,installment_schedule_id').eq('school_uuid',link.school_uuid).eq('student_id',link.student_id).order('created_at',{ascending:false}),
      supabase.from('student_fee_payments').select('id,charge_id,amount_paid,currency,payment_method,transaction_reference,payment_date,status').eq('school_uuid',link.school_uuid).eq('student_id',link.student_id).eq('status','confirmed').order('payment_date',{ascending:false}),
      supabase.from('student_subject_appreciations').select('id,term,appreciation,created_at').eq('school_uuid',link.school_uuid).eq('student_id',link.student_id).order('created_at',{ascending:false})
    ]);
    if(feeResult.error)setError('Chargement des frais scolaires impossible : '+feeResult.error.message);
    else setFeeCharges(feeResult.data||[]);
    if(paymentResult.error)setError('Chargement des versements impossible : '+paymentResult.error.message);
    else setFeePayments(paymentResult.data||[]);
    if(appreciationResult.error)setError('Chargement des appréciations impossible : '+appreciationResult.error.message);
    else setAppreciations(appreciationResult.data||[]);
    if (enrollmentResult.data?.class_id) {
      const classId = enrollmentResult.data.class_id;
      const [classResult, assignmentResult] = await Promise.all([
        supabase.from('classes').select('id,name,grade,section,option').eq('id',classId).eq('school_uuid',link.school_uuid).maybeSingle(),
        supabase.from('teacher_assignments').select('id,subject_id,weekly_hours').eq('school_uuid',link.school_uuid).eq('class_id',classId).eq('is_active',true)
      ]);
      if (classResult.error || assignmentResult.error) setError('Chargement de la classe impossible : ' + (classResult.error || assignmentResult.error).message);
      else {
        setClassName(classResult.data?.name || 'Classe non précisée');
        const {data:attendanceRows,error:attendanceError}=await supabase.from('student_attendance_records')
          .select('id,attendance_date,status,note').eq('school_uuid',link.school_uuid)
          .eq('class_id',classId).eq('student_id',link.student_id).order('attendance_date',{ascending:false});
        if(attendanceError)setError('Chargement des présences impossible : '+attendanceError.message);
        else setAttendanceRecords(attendanceRows||[]);
        const assignments = assignmentResult.data || [];
        const ids = assignments.map(x=>x.id);
        if (ids.length) {
          const [subjectResult, entriesResult] = await Promise.all([
            supabase.from('subjects').select('id,name').eq('school_uuid',link.school_uuid),
            supabase.from('class_timetable_entries').select('id,assignment_id,weekday,period_no,start_time,end_time').eq('school_uuid',link.school_uuid).in('assignment_id',ids).order('weekday').order('period_no')
          ]);
          if (subjectResult.error || entriesResult.error) setError('Chargement de l’emploi du temps impossible : ' + (subjectResult.error || entriesResult.error).message);
          else {
            const subjectMap=new Map((subjectResult.data||[]).map(x=>[String(x.id),x.name]));
            const assignmentMap=new Map(assignments.map(x=>[String(x.id),x]));
            const days={1:'Lundi',2:'Mardi',3:'Mercredi',4:'Jeudi',5:'Vendredi',6:'Samedi'};
            setTimetable((entriesResult.data||[]).map(entry=>({...entry,day:days[entry.weekday]||'Jour',subject:subjectMap.get(String(assignmentMap.get(String(entry.assignment_id))?.subject_id))||'Matière'})));
          }
        } else setTimetable([]);
      }
    } else setClassName('Aucune inscription active');
    setLoading(false);
  }
  useEffect(()=>{loadStudentData();},[profile.id, linkedStudentId, linkedSchoolUuid]);
  useEffect(()=>{setTab(initialTab || 'overview');},[initialTab]);
  const fullName=student?[student.nom,student.post_nom,student.prenom].filter(Boolean).join(' '):(profile.full_name||'Élève');
  const days={Lundi:1,Mardi:2,Mercredi:3,Jeudi:4,Vendredi:5,Samedi:6};
  const sorted=[...timetable].sort((a,b)=>(days[a.day]-days[b.day])||a.period_no-b.period_no);
  const filteredAppreciations=appreciations.filter(item=>[item.term||'Période non précisée',item.appreciation||''].join(' ').toLocaleLowerCase('fr').includes(appreciationSearch.trim().toLocaleLowerCase('fr')));
  const appreciationPageSize=10;
  const appreciationPageCount=Math.max(1,Math.ceil(filteredAppreciations.length/appreciationPageSize));
  const safeAppreciationPage=Math.min(appreciationPage,appreciationPageCount);
  const visibleAppreciations=filteredAppreciations.slice((safeAppreciationPage-1)*appreciationPageSize,safeAppreciationPage*appreciationPageSize);
  const studentSections = [
    {id:'timetable',title:'Emploi du temps',icon:CalendarDays},
    {id:'results',title:'Résultats',icon:BookOpen},
    {id:'fees',title:'Mes frais',icon:Wallet},
    {id:'attendance',title:'Présences',icon:ClipboardList},
    {id:'conduct',title:'Comportement',icon:ShieldCheck}
  ];
  return (
    <main className="mrpen-workspace-layout" style={styles.adminPage}>
      <WorkspaceSidebar profile={profile} sections={studentSections} active={tab} onSelect={setTab} label={viewerLabel==='parent'?'ESPACE FAMILLE':'ESPACE ÉLÈVE'} homeId="overview" homeTitle={viewerLabel==='parent'?'Dossier de mon enfant':'Tableau de bord'} />
      <header style={styles.adminHeader}><div style={styles.headerInner}><div style={styles.headerBrand}><div style={styles.smallLogo}><GraduationCap size={25}/></div><div><strong>Gestion Scolaire RDC</strong><span>Espace {viewerLabel} · {schoolName||'Établissement'}</span></div><EducationEmblem compact/></div><div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>{onBack&&<button type="button" onClick={onBack} style={styles.secondaryButton}>← Retour à mes enfants</button>}<UserProfileControl profile={profile} onLogout={onLogout} /></div></div></header>
      <div style={styles.adminContent}>
        <section className="mrpen-hero-banner mrpen-role-hero"><div className="mrpen-hero-school-mark">{schoolLogoUrl ? <img src={schoolLogoUrl} alt={`Logo de ${schoolName || 'l’établissement'}`}/> : <div className="mrpen-hero-logo-placeholder"><School size={34}/></div>}</div><div className="mrpen-hero-copy"><span className="mrpen-hero-eyebrow">{viewerLabel==='parent'?'SUIVI SCOLAIRE DE VOTRE ENFANT':'ESPACE PERSONNEL DE L’ÉLÈVE'}</span><h1>Bienvenue {fullName}</h1><strong className="mrpen-hero-school-name">{schoolName||'Votre établissement'}</strong><p>{className||'Dossier scolaire'} · {viewerLabel==='parent'?'Consultation familiale':'Mon parcours scolaire'}</p></div><div className="mrpen-hero-flag" aria-label="Drapeau de la RDC"><span>★</span></div></section>
        {error&&<p style={styles.error}>{error}</p>}
        <section style={styles.panel}>
          <div style={styles.panelTitle}><div><h2>{viewerLabel==='parent'?'Dossier scolaire de votre enfant':'Mon dossier scolaire'}</h2><p>{viewerLabel==='parent'?'Consultation en lecture seule depuis votre compte parent.':'Informations de votre propre dossier uniquement.'}</p></div><button type="button" onClick={loadStudentData} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
          {loading?<p style={styles.muted}>Chargement de votre dossier...</p>:student&&<>
            <DashboardMetricGrid title="Mon dossier scolaire" metrics={[
              {label:'Matricule',value:student.matricule||'Non attribué'},
              {label:'Classe actuelle',value:className||'Non renseignée'},
              {label:'Année scolaire',value:student.annee_scolaire||'En cours'}
            ]}/>
            <div style={{display:'flex',gap:8,flexWrap:'wrap',margin:'18px 0'}}>
              <button type="button" onClick={()=>setTab('overview')} style={tab==='overview'?styles.primaryButton:styles.secondaryButton}>Mon dossier</button>
              <button type="button" onClick={()=>setTab('timetable')} style={tab==='timetable'?styles.primaryButton:styles.secondaryButton}>Mon emploi du temps</button>
              <button type="button" onClick={()=>setTab('results')} style={tab==='results'?styles.primaryButton:styles.secondaryButton}>Mes résultats</button>
              <button type="button" onClick={()=>setTab('fees')} style={tab==='fees'?styles.primaryButton:styles.secondaryButton}>Mes frais</button>
              <button type="button" onClick={()=>setTab('attendance')} style={tab==='attendance'?styles.primaryButton:styles.secondaryButton}>Mes présences</button>
              <button type="button" onClick={()=>setTab('conduct')} style={tab==='conduct'?styles.primaryButton:styles.secondaryButton}>Mon comportement</button>
            </div>
            {tab==='overview'&&<div className={styles.note}>Votre compte est lié au dossier {student.matricule||''}. Pour toute correction de votre identité ou de votre inscription, adressez-vous au secrétariat.</div>}
            {tab==='timetable'&&(sorted.length?<div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}><thead><tr>{['Jour','Matière','Horaire'].map(h=><th key={h} style={{textAlign:'left',padding:9,borderBottom:'2px solid #dbe3ee'}}>{h}</th>)}</tr></thead><tbody>{sorted.map(item=><tr key={item.id}><td style={{padding:9,borderBottom:'1px solid #edf1f6'}}>{item.day}</td><td style={{padding:9,borderBottom:'1px solid #edf1f6'}}>{item.subject}</td><td style={{padding:9,borderBottom:'1px solid #edf1f6'}}>{String(item.start_time).slice(0,5)} – {String(item.end_time).slice(0,5)}</td></tr>)}</tbody></table></div>:<div style={styles.empty}>Aucun cours n’est encore programmé pour votre classe.</div>)}
            {tab==='results'&&<><PublishedReportCards studentId={student?.id} schoolUuid={schoolUuid} studentName={fullName} marks={marks}/><ReportCardSummary marks={marks}/></>}
            {tab==='fees'&&(()=>{
              const paidByCharge=new Map();
              feePayments.forEach(payment=>paidByCharge.set(payment.charge_id,(paidByCharge.get(payment.charge_id)||0)+Number(payment.amount_paid||0)));
              const currencies=[...new Set([...feeCharges.map(x=>x.currency||'CDF'),...feePayments.map(x=>x.currency||'CDF')])];
              const moneyValue=(value,currency)=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0}).format(Number(value||0))+' '+(currency||'CDF');
              return <div style={{display:'grid',gap:14}}>
                {currencies.map(currency=>{
                  const charges=feeCharges.filter(x=>(x.currency||'CDF')===currency);
                  const payments=feePayments.filter(x=>(x.currency||'CDF')===currency);
                  const totalDue=charges.reduce((sum,charge)=>sum+Number(charge.amount_due||0),0);
                  const totalPaid=charges.reduce((sum,charge)=>sum+Math.min(Number(charge.amount_due||0),paidByCharge.get(charge.id)||0),0);
                  return <section key={currency} style={{display:'grid',gap:10}}>
                    <DashboardMetricGrid title={'Situation de mes frais scolaires · '+currency} metrics={[
                      {label:'Total exigé',value:moneyValue(totalDue,currency)},
                      {label:'Déjà payé',value:moneyValue(totalPaid,currency)},
                      {label:'Solde restant',value:moneyValue(Math.max(0,totalDue-totalPaid),currency)},
                      {label:'Avancement',value:totalDue?Math.round(totalPaid/totalDue*100)+'%':'—'}
                    ]}/>
                    {charges.length?(()=>{
                      const matchingCharges=charges.filter(charge=>[charge.fee_title,charge.category,charge.due_date,charge.amount_due].filter(Boolean).join(' ').toLocaleLowerCase('fr').includes(feeChargeSearch.trim().toLocaleLowerCase('fr')));
                      const pageSize=10;
                      const pageCount=Math.max(1,Math.ceil(matchingCharges.length/pageSize));
                      const safePage=Math.min(feeChargePage,pageCount);
                      const visibleCharges=matchingCharges.slice((safePage-1)*pageSize,safePage*pageSize);
                      return <div style={{display:'grid',gap:8}}>
                        <div style={{display:'flex',gap:8,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'}}>
                          <input type="search" aria-label="Rechercher un frais scolaire" value={feeChargeSearch} onChange={event=>{setFeeChargeSearch(event.target.value);setFeeChargePage(1);}} placeholder="Rechercher un frais, une échéance ou un montant…" style={{...styles.textInput,flex:'1 1 240px',minWidth:180}}/>
                          <small style={styles.planDescription}>{matchingCharges.length} frais</small>
                        </div>
                        {!matchingCharges.length?<div style={styles.empty}>Aucun frais ne correspond à cette recherche.</div>:<>
                          <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
                            <table style={{width:'100%',minWidth:620,borderCollapse:'collapse',fontSize:12}}>
                              <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Frais','Échéance','Attendu','Payé','Solde','Statut'].map(label=><th key={label} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{label}</th>)}</tr></thead>
                              <tbody>{visibleCharges.map(charge=>{
                                const paid=paidByCharge.get(charge.id)||0;
                                const due=Number(charge.amount_due||0);
                                const balance=Math.max(0,due-paid);
                                return <tr key={charge.id}>
                                  <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700}}>{charge.fee_title||charge.category||'Frais scolaires'}</td>
                                  <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{charge.due_date||'—'}</td>
                                  <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{moneyValue(due,currency)}</td>
                                  <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{moneyValue(paid,currency)}</td>
                                  <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700,whiteSpace:'nowrap'}}>{moneyValue(balance,currency)}</td>
                                  <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700,color:balance===0?'#087a4a':paid>0?'#a16207':'#b91c1c'}}>{balance===0?'Payé':paid>0?'Partiellement payé':'À payer'}</td>
                                </tr>;
                              })}</tbody>
                            </table>
                          </div>
                          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                            <small style={styles.planDescription}>Page {safePage} / {pageCount}</small>
                            <div style={{display:'flex',gap:6}}>
                              <button type="button" style={styles.secondaryButton} disabled={safePage<=1} onClick={()=>setFeeChargePage(page=>Math.max(1,page-1))}>Précédent</button>
                              <button type="button" style={styles.secondaryButton} disabled={safePage>=pageCount} onClick={()=>setFeeChargePage(page=>Math.min(pageCount,page+1))}>Suivant</button>
                            </div>
                          </div>
                        </>}
                      </div>;
                    })():<div style={styles.empty}>Aucun frais enregistré en {currency}.</div>}
                    <h3>Historique des versements confirmés · {currency}</h3>
                    {payments.length?(()=>{
                      const matchingPayments=payments.filter(payment=>[payment.payment_date,payment.payment_method,payment.transaction_reference,payment.amount_paid].filter(Boolean).join(' ').toLocaleLowerCase('fr').includes(feePaymentSearch.trim().toLocaleLowerCase('fr')));
                      const pageSize=10;
                      const pageCount=Math.max(1,Math.ceil(matchingPayments.length/pageSize));
                      const safePage=Math.min(feePaymentPage,pageCount);
                      const visiblePayments=matchingPayments.slice((safePage-1)*pageSize,safePage*pageSize);
                      return <div style={{display:'grid',gap:8}}>
                        <div style={{display:'flex',gap:8,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'}}>
                          <input type="search" aria-label="Rechercher un versement confirmé" value={feePaymentSearch} onChange={event=>{setFeePaymentSearch(event.target.value);setFeePaymentPage(1);}} placeholder="Rechercher date, montant, mode ou référence…" style={{...styles.textInput,flex:'1 1 240px',minWidth:180}}/>
                          <small style={styles.planDescription}>{matchingPayments.length} versement(s)</small>
                        </div>
                        {!matchingPayments.length?<div style={styles.empty}>Aucun versement ne correspond à cette recherche.</div>:<>
                          <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
                            <table style={{width:'100%',minWidth:540,borderCollapse:'collapse',fontSize:12}}>
                              <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Date','Montant','Mode de paiement','Référence','Statut'].map(label=><th key={label} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{label}</th>)}</tr></thead>
                              <tbody>{visiblePayments.map(payment=><tr key={payment.id}>
                                <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{payment.payment_date||'—'}</td>
                                <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700,whiteSpace:'nowrap'}}>{moneyValue(payment.amount_paid,currency)}</td>
                                <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{payment.payment_method||'Mode non précisé'}</td>
                                <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{payment.transaction_reference||'—'}</td>
                                <td style={{padding:8,borderBottom:'1px solid #edf1f6',color:'#087a4a',fontWeight:700}}>Confirmé</td>
                              </tr>)}</tbody>
                            </table>
                          </div>
                          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                            <small style={styles.planDescription}>Page {safePage} / {pageCount}</small>
                            <div style={{display:'flex',gap:6}}>
                              <button type="button" style={styles.secondaryButton} disabled={safePage<=1} onClick={()=>setFeePaymentPage(page=>Math.max(1,page-1))}>Précédent</button>
                              <button type="button" style={styles.secondaryButton} disabled={safePage>=pageCount} onClick={()=>setFeePaymentPage(page=>Math.min(pageCount,page+1))}>Suivant</button>
                            </div>
                          </div>
                        </>}
                      </div>;
                    })():<div style={styles.empty}>Aucun versement confirmé en {currency}.</div>}
                  </section>;
                })}
                {!currencies.length&&<div style={styles.empty}>Aucun frais scolaire n’est enregistré dans votre dossier.</div>}
              </div>;
            })()}
            {tab==='attendance'&&(()=>{
              const counts=attendanceRecords.reduce((result,row)=>{const status=String(row.status||'').toLowerCase();if(status==='present')result.present++;else if(status==='absent')result.absent++;else if(status==='late'||status==='retard')result.late++;else if(status==='excused')result.excused++;return result;},{present:0,absent:0,late:0,excused:0});
              return <div style={{display:'grid',gap:12}}>
                <DashboardMetricGrid title="Mon suivi des présences" metrics={[
                  {label:'Présences',value:counts.present},
                  {label:'Absences',value:counts.absent},
                  {label:'Retards',value:counts.late},
                  {label:'Absences justifiées',value:counts.excused}
                ]}/>
                {attendanceRecords.length?(()=>{
                  const matchingAttendance=attendanceRecords.filter(row=>[row.attendance_date,row.status,row.note].filter(Boolean).join(' ').toLocaleLowerCase('fr').includes(attendanceSearch.trim().toLocaleLowerCase('fr')));
                  const pageSize=15;
                  const pageCount=Math.max(1,Math.ceil(matchingAttendance.length/pageSize));
                  const safePage=Math.min(attendancePage,pageCount);
                  const visibleAttendance=matchingAttendance.slice((safePage-1)*pageSize,safePage*pageSize);
                  const attendanceLabel=row=>row.status==='present'?'Présent':row.status==='absent'?'Absent':row.status==='late'||row.status==='retard'?'En retard':row.status==='excused'?'Absence justifiée':row.status||'Non précisé';
                  return <div style={{display:'grid',gap:8}}>
                    <div style={{display:'flex',gap:8,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'}}>
                      <input type="search" aria-label="Rechercher un relevé de présence" value={attendanceSearch} onChange={event=>{setAttendanceSearch(event.target.value);setAttendancePage(1);}} placeholder="Rechercher date, statut ou observation…" style={{...styles.textInput,flex:'1 1 240px',minWidth:180}}/>
                      <small style={styles.planDescription}>{matchingAttendance.length} relevé(s)</small>
                    </div>
                    {!matchingAttendance.length?<div style={styles.empty}>Aucun relevé ne correspond à cette recherche.</div>:<>
                      <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
                        <table style={{width:'100%',minWidth:480,borderCollapse:'collapse',fontSize:12}}>
                          <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Date','Statut','Observation'].map(label=><th key={label} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{label}</th>)}</tr></thead>
                          <tbody>{visibleAttendance.map(row=><tr key={row.id}>
                            <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{row.attendance_date}</td>
                            <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700}}>{attendanceLabel(row)}</td>
                            <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{row.note||'—'}</td>
                          </tr>)}</tbody>
                        </table>
                      </div>
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                        <small style={styles.planDescription}>Page {safePage} / {pageCount}</small>
                        <div style={{display:'flex',gap:6}}>
                          <button type="button" style={styles.secondaryButton} disabled={safePage<=1} onClick={()=>setAttendancePage(page=>Math.max(1,page-1))}>Précédent</button>
                          <button type="button" style={styles.secondaryButton} disabled={safePage>=pageCount} onClick={()=>setAttendancePage(page=>Math.min(pageCount,page+1))}>Suivant</button>
                        </div>
                      </div>
                    </>}
                  </div>;
                })():<div style={styles.empty}>Aucun relevé de présence n’est encore disponible.</div>}
              </div>;
            })()}
            {tab==='conduct'&&<div style={{display:'grid',gap:10}}>
              <h3>Appréciations de mes enseignants</h3>
              {appreciations.length?<>
                <div style={{display:'flex',gap:8,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'}}>
                  <input type="search" aria-label="Rechercher une appréciation" value={appreciationSearch} onChange={e=>{setAppreciationSearch(e.target.value);setAppreciationPage(1);}} placeholder="Rechercher une période ou un commentaire…" style={{...styles.textInput,flex:'1 1 240px',minWidth:180}}/>
                  <small style={styles.planDescription}>{filteredAppreciations.length} appréciation(s)</small>
                </div>
                {!filteredAppreciations.length?<div style={styles.empty}>Aucune appréciation ne correspond à cette recherche.</div>:<>
                  <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
                    <table style={{width:'100%',minWidth:520,borderCollapse:'collapse',fontSize:12}}>
                      <thead><tr style={{background:'#edf4fb',textAlign:'left'}}><th style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>Période</th><th style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8'}}>Appréciation</th></tr></thead>
                      <tbody>{visibleAppreciations.map(item=><tr key={item.id}>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap',fontWeight:700}}>{item.term||'Période non précisée'}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{item.appreciation||'—'}</td>
                      </tr>)}</tbody>
                    </table>
                  </div>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                    <small style={styles.planDescription}>Page {safeAppreciationPage} / {appreciationPageCount} · 10 par page</small>
                    <div style={{display:'flex',gap:6}}>
                      <button type="button" style={styles.secondaryButton} disabled={safeAppreciationPage<=1} onClick={()=>setAppreciationPage(page=>Math.max(1,page-1))}>Précédent</button>
                      <button type="button" style={styles.secondaryButton} disabled={safeAppreciationPage>=appreciationPageCount} onClick={()=>setAppreciationPage(page=>Math.min(appreciationPageCount,page+1))}>Suivant</button>
                    </div>
                  </div>
                </>}
              </>:<div style={styles.empty}>Aucune appréciation n’a encore été enregistrée.</div>}
            </div>} 
          </>}
        </section>
        <p style={styles.footer}>© 2026 Mr-pen · Gestion Scolaire RDC</p>
      </div>
    </main>
  );
}


function ParentDashboard({ profile, onLogout }) {
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [marksByStudent, setMarksByStudent] = useState({});
  const [feesByStudent, setFeesByStudent] = useState({});
  const [paymentsByStudent, setPaymentsByStudent] = useState({});
  const [attendanceByStudent, setAttendanceByStudent] = useState({});
  const [parentConvocations, setParentConvocations] = useState([]);
  const [convocationAcks, setConvocationAcks] = useState({});
  const [ackSaving, setAckSaving] = useState({});
  const [schoolName, setSchoolName] = useState('');
  const [schoolLogoUrl, setSchoolLogoUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [parentNavActive, setParentNavActive] = useState('dashboard');
  const [parentRequestedTab, setParentRequestedTab] = useState('overview');
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [calendarSearch,setCalendarSearch]=useState('');
  const [calendarPage,setCalendarPage]=useState(1);
  const [paymentReceiptError, setPaymentReceiptError] = useState('');
  const [parentPaymentSearch,setParentPaymentSearch]=useState('');
  const [parentPaymentPage,setParentPaymentPage]=useState(1);
  const [parentChildSearch,setParentChildSearch]=useState('');
  const [parentChildPage,setParentChildPage]=useState(1);
  const [convocationSearch,setConvocationSearch]=useState('');
  const [convocationPage,setConvocationPage]=useState(1);
  const navigateParent = id => {
    setParentNavActive(id);
    const childTabs = { results: 'results', attendance: 'attendance', finances: 'fees', documents: 'results', conduct: 'conduct' };
    if (childTabs[id]) {
      if (children.length) {
        setParentRequestedTab(childTabs[id]);
        setSelectedChildId(children[0].id);
        document.getElementById('parent-children')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else document.getElementById('parent-children')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (id === 'communication') { window.dispatchEvent(new Event('mrpen-open-conversations')); return; }
    if (id === 'profile') { window.dispatchEvent(new Event('mrpen-open-profile')); return; }
    if (id === 'meeting') { window.dispatchEvent(new Event('mrpen-open-appointments')); return; }
    if (id === 'children') setSelectedChildId(null);
    const targets = { dashboard: 'parent-dashboard', children: 'parent-children', convocations: 'parent-convocations', calendar: 'parent-calendar' };
    document.getElementById(targets[id] || 'parent-dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const parentSections = [
    { id: 'dashboard', title: 'Tableau de bord', icon: LayoutGrid },
    { id: 'children', title: 'Mes enfants', icon: Users },
    { id: 'results', title: 'Résultats scolaires', icon: BookOpen },
    { id: 'attendance', title: 'Présences et absences', icon: ClipboardList },
    { id: 'finances', title: 'Situation financière', icon: Wallet },
    { id: 'documents', title: 'Bulletins et documents', icon: BookOpen },
    { id: 'calendar', title: 'Calendrier scolaire', icon: CalendarDays },
    { id: 'convocations', title: 'Convocations', icon: Bell },
    { id: 'communication', title: 'Communication avec la direction', icon: Mail },
    { id: 'meeting', title: 'Demander un rendez-vous', icon: CalendarDays },
    { id: 'profile', title: 'Mon profil', icon: Users }
  ];

  useEffect(() => {
    let active = true;
    async function loadParentData() {
      setLoading(true);
      setError('');
      const { data: links, error: linksError } = await supabase
        .from('student_guardians')
        .select('student_id, relationship, school_uuid')
        .eq('profile_id', profile.id)
        .eq('school_uuid', profile.school_id);
      if (!active) return;
      if (linksError) {
        setError('Chargement des enfants impossible : ' + linksError.message);
        setLoading(false);
        return;
      }
      const ids = (links || []).map(link => link.student_id);
      if (ids.length) {
        const { data: students, error: studentsError } = await supabase
          .from('students')
          .select('id, matricule, nom, post_nom, prenom, sexe, annee_scolaire, classe_id')
          .eq('school_uuid', profile.school_id)
          .in('id', ids)
          .order('nom');
        if (!active) return;
        if (studentsError) setError('Chargement des dossiers scolaires impossible : ' + studentsError.message);
        else {
          const byId = new Map((links || []).map(link => [link.student_id, link]));
          setChildren((students || []).map(student => ({
            ...student,
            school_uuid: byId.get(student.id)?.school_uuid,
            relationship: byId.get(student.id)?.relationship || 'Parent / responsable'
          })));
          const {data:publishedMarks,error:marksError}=await supabase.from('student_marks')
            .select('id,student_id,assessment_title,term,subject_name,assessment_date,score,max_score_snapshot')
            .in('student_id',ids).not('published_at','is',null).order('assessment_date',{ascending:false});
          if(marksError)setError('Chargement des résultats des enfants impossible : '+marksError.message);
          else {const grouped={};(publishedMarks||[]).forEach(mark=>{(grouped[mark.student_id] ||= []).push(mark);});setMarksByStudent(grouped);}
          const {data:feeRows,error:feesError}=await supabase.from('student_fee_charges')
            .select('id,student_id,fee_title,category,amount_due,currency,due_date,school_year_id')
            .in('student_id',ids).order('created_at',{ascending:false});
          if(feesError)setError('Chargement des frais scolaires impossible : '+feesError.message);
          else {const grouped={};(feeRows||[]).forEach(fee=>{(grouped[fee.student_id] ||= []).push(fee);});setFeesByStudent(grouped);}
          const {data:paymentRows,error:paymentsError}=await supabase.from('student_fee_payments')
            .select('id,student_id,charge_id,amount_paid,currency,payment_method,transaction_reference,payment_date,status')
            .in('student_id',ids).eq('status','confirmed').order('payment_date',{ascending:false});
          if(paymentsError)setError('Chargement des versements confirmés impossible : '+paymentsError.message);
          else {const grouped={};(paymentRows||[]).forEach(payment=>{(grouped[payment.student_id] ||= []).push(payment);});setPaymentsByStudent(grouped);}
          const attendanceSince = new Date(Date.now()-30*86400000).toISOString().slice(0,10);
          const {data:attendanceRows,error:attendanceError}=await supabase.from('student_attendance_records')
            .select('id,student_id,attendance_date,status,note').eq('school_uuid',profile.school_id)
            .in('student_id',ids).gte('attendance_date',attendanceSince).order('attendance_date',{ascending:false}).limit(150);
          if(attendanceError)setError('Chargement des alertes de présence impossible : '+attendanceError.message);
          else {const grouped={};(attendanceRows||[]).forEach(row=>{(grouped[row.student_id] ||= []).push(row);});setAttendanceByStudent(grouped);}
          const {data:convocationRows,error:convocationError}=await supabase.from('discipline_incidents')
            .select('id,school_uuid,student_id,incident_date,description,convocation_date,convocation_time,convocation_location,convocation_status')
            .in('student_id',ids).eq('measure','parent_meeting').in('convocation_status',['to_send','sent']).order('convocation_date',{ascending:true});
          if(convocationError)setError('Chargement des convocations impossible : '+convocationError.message);
          else {
            setParentConvocations(convocationRows||[]);
            const incidentIds=(convocationRows||[]).map(item=>item.id);
            if(incidentIds.length){
              const {data:ackRows,error:ackError}=await supabase.from('parent_convocation_acknowledgements')
                .select('incident_id,viewed_at,confirmed_at').in('incident_id',incidentIds).eq('parent_profile_id',profile.id);
              if(ackError)setError('Chargement des confirmations impossible : '+ackError.message);
              else {const map={};(ackRows||[]).forEach(row=>{map[row.incident_id]=row;});setConvocationAcks(map);}
            } else {setConvocationAcks({});}
          }
          const schoolId = links[0]?.school_uuid;
          if (schoolId) {
            const { data: events, error: calendarError } = await supabase.from('school_calendar_events')
              .select('id,title,event_type,start_date,end_date,source_label,verified')
              .or(`school_uuid.is.null,school_uuid.eq.${schoolId}`)
              .gte('end_date', new Date().toISOString().slice(0,10))
              .order('start_date', { ascending: true });
            if (calendarError) setError('Chargement du calendrier scolaire impossible : ' + calendarError.message);
            else setCalendarEvents(events || []);
            const { data: school } = await supabase.from('schools')
              .select('name,logo_url').eq('school_uuid', schoolId).maybeSingle();
            if (active && school?.name) setSchoolName(school.name); if (active) setSchoolLogoUrl(school?.logo_url || '');
          }
        }
      } else {
        setChildren([]);
      }
      if (active) setLoading(false);
    }
    loadParentData();
    return () => { active = false; };
  }, [profile.id]);

  const childName = child => [child.nom, child.post_nom, child.prenom].filter(Boolean).join(' ');
  const printPaymentReceipt = (payment, child) => {
    setPaymentReceiptError('');
    const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const popup = window.open('', '_blank', 'width=760,height=820');
    if (!popup) { setPaymentReceiptError('Autorisez les fenêtres contextuelles pour imprimer le reçu.'); return; }
    const logoUrl = getActiveSchoolPrintLogo();
    const logoMarkup = logoUrl ? '<img src="'+safe(logoUrl)+'" alt="Logo de l’établissement" style="width:66px;height:66px;object-fit:contain;margin-bottom:8px">' : '';
    const rows = [
      '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Reçu de paiement</title>',
      '<style>@page{size:A4;margin:18mm}body{font-family:Arial,sans-serif;color:#172b4d;padding:20px}header{text-align:center;border-bottom:3px solid #123b70;padding-bottom:18px}h1{color:#123b70;font-size:23px;margin:8px 0}.box{border:1px solid #cbd8e8;border-radius:10px;padding:18px;margin-top:20px}.line{display:flex;justify-content:space-between;gap:20px;padding:10px 0;border-bottom:1px solid #edf1f7}.amount{font-size:25px;font-weight:bold;color:#087a4a;text-align:center;margin:20px}.signatures{display:flex;gap:28px;margin-top:55px;text-align:center;break-inside:avoid}.signatures>div{flex:1;border-top:1px solid #64748b;padding-top:8px;min-height:72px}.foot{margin-top:34px;text-align:center;color:#64748b;font-size:12px}@media print{body{padding:0}}</style></head><body>',
      '<header>',logoMarkup,'<h1>',safe(schoolName || 'Établissement scolaire'),'</h1><strong>REÇU DE PAIEMENT SCOLAIRE</strong></header><div class="box">',
      '<div class="line"><strong>Élève</strong><span>',safe(childName(child) || 'Élève'),'</span></div>',
      '<div class="line"><strong>Matricule</strong><span>',safe(child.matricule || 'Non attribué'),'</span></div>',
      '<div class="line"><strong>Référence</strong><span>',safe(payment.transaction_reference || payment.id),'</span></div>',
      '<div class="line"><strong>Date</strong><span>',safe(formatPaymentDate(payment.payment_date)),'</span></div>',
      '<div class="line"><strong>Mode de paiement</strong><span>',safe(payment.payment_method || 'Non précisé'),'</span></div>',
      '<div class="amount">',safe(Number(payment.amount_paid || 0).toLocaleString('fr-FR')),' ',safe(payment.currency || 'CDF'),'</div>',
      '<p style="text-align:center">Paiement confirmé dans le système scolaire.</p></div>',
      '<div class="signatures"><div><strong>Le responsable financier</strong><br><br><br>Nom, signature et cachet</div><div><strong>Le parent / payeur</strong><br><br><br>Nom et signature</div></div>',
      '<div class="foot">Gestion Scolaire RDC – Mr-pen</div></body></html>'
    ];
    popup.document.write(rows.join('')); popup.document.close(); popup.focus(); popup.print();
  };
  const parentNotifications = [
    ...Object.entries(marksByStudent).flatMap(([studentId, rows]) => rows.slice(0,3).map(row => ({kind:'Résultat publié',date:row.assessment_date,studentId,detail:[row.subject_name,row.assessment_title].filter(Boolean).join(' · ')}))),
    ...Object.entries(paymentsByStudent).flatMap(([studentId, rows]) => rows.slice(0,3).map(row => ({kind:'Paiement confirmé',date:row.payment_date,studentId,detail:Number(row.amount_paid||0).toLocaleString('fr-FR')+' '+(row.currency||'CDF')}))),
    ...Object.entries(attendanceByStudent).flatMap(([studentId, rows]) => rows.filter(row=>['absent','late','retard'].includes(String(row.status||'').toLowerCase())).slice(0,3).map(row=>({kind:'Alerte de présence',date:row.attendance_date,studentId,detail:(String(row.status).toLowerCase()==='absent'?'Absence enregistrée': 'Retard enregistré')+(row.note?' · '+row.note:'')}))),
    ...parentConvocations.map(row => ({kind:'Convocation',date:row.convocation_date,studentId:String(row.student_id),detail:row.description||'Rendez-vous avec la direction'}))
  ].sort((a,b)=>new Date(b.date||0)-new Date(a.date||0)).slice(0,8);
  const unreadConvocations = parentConvocations.filter(item => !convocationAcks[item.id]?.confirmed_at).length;
  const filteredCalendarEvents=calendarEvents.filter(event=>[event.title,event.event_type,event.source_label,event.verified?'Vérifié':'Information',event.start_date,event.end_date].join(' ').toLocaleLowerCase('fr-FR').includes(calendarSearch.trim().toLocaleLowerCase('fr-FR')));
  const calendarPageSize=15;
  const calendarPageCount=Math.max(1,Math.ceil(filteredCalendarEvents.length/calendarPageSize));
  const safeCalendarPage=Math.min(calendarPage,calendarPageCount);
  const visibleCalendarEvents=filteredCalendarEvents.slice((safeCalendarPage-1)*calendarPageSize,safeCalendarPage*calendarPageSize);
  const filteredParentConvocations=parentConvocations.filter(item=>{
    const child=children.find(student=>String(student.id)===String(item.student_id));
    return [child?childName(child):'votre enfant',child?.matricule,item.description,item.convocation_date,item.convocation_time,item.convocation_location,convocationAcks[item.id]?.confirmed_at?'Prise en compte':'À consulter']
      .filter(Boolean).join(' ').toLocaleLowerCase('fr-FR').includes(convocationSearch.trim().toLocaleLowerCase('fr-FR'));
  });
  const convocationPageSize=15;
  const convocationPageCount=Math.max(1,Math.ceil(filteredParentConvocations.length/convocationPageSize));
  const safeConvocationPage=Math.min(convocationPage,convocationPageCount);
  const visibleParentConvocations=filteredParentConvocations.slice((safeConvocationPage-1)*convocationPageSize,safeConvocationPage*convocationPageSize);
  const parentOverview = (() => {
    const charges = Object.values(feesByStudent).flat();
    const payments = Object.values(paymentsByStudent).flat();
    const currencies = [...new Set([...charges.map(x=>x.currency||'CDF'),...payments.map(x=>x.currency||'CDF')])];
    const balances = currencies.map(currency => {
      const due = charges.filter(x=>(x.currency||'CDF')===currency).reduce((sum,x)=>sum+Number(x.amount_due||0),0);
      const paid = payments.filter(x=>(x.currency||'CDF')===currency).reduce((sum,x)=>sum+Number(x.amount_paid||0),0);
      return {currency,due,paid,remaining:Math.max(0,due-paid)};
    }).filter(x=>x.due>0||x.paid>0);
    const allAttendance = Object.values(attendanceByStudent).flat();
    const attendanceSummary = {
      present: allAttendance.filter(row => String(row.status||'').toLowerCase()==='present').length,
      absent: allAttendance.filter(row => String(row.status||'').toLowerCase()==='absent').length,
      late: allAttendance.filter(row => ['late','retard'].includes(String(row.status||'').toLowerCase())).length,
      excused: allAttendance.filter(row => String(row.status||'').toLowerCase()==='excused').length
    };
    const allMarks = Object.values(marksByStudent).flat();
    const scoredMarks = allMarks.filter(row => Number.isFinite(Number(row.score)) && Number(row.max_score_snapshot)>0);
    const resultsSummary = {
      count: allMarks.length,
      average: scoredMarks.length ? scoredMarks.reduce((sum,row)=>sum+(Number(row.score)/Number(row.max_score_snapshot))*100,0)/scoredMarks.length : null
    };
    return {children:children.length,results:allMarks.length,balances,attendanceSummary,resultsSummary};
  })();
  const parentPaymentRows=Object.entries(paymentsByStudent).flatMap(([studentId,rows])=>rows.map(payment=>({student:children.find(child=>String(child.id)===String(studentId)),payment}))).sort((a,b)=>new Date(b.payment.payment_date||0)-new Date(a.payment.payment_date||0));
  const filteredParentPayments=parentPaymentRows.filter(({student,payment})=>[student?childName(student):'Élève rattaché',payment.currency||'CDF',payment.payment_method||'',payment.transaction_reference||'',formatPaymentDate(payment.payment_date)].join(' ').toLowerCase().includes(parentPaymentSearch.trim().toLowerCase()));
  const parentPaymentPageSize=15;
  const parentPaymentPageCount=Math.max(1,Math.ceil(filteredParentPayments.length/parentPaymentPageSize));
  const visibleParentPayments=filteredParentPayments.slice((Math.min(parentPaymentPage,parentPaymentPageCount)-1)*parentPaymentPageSize,Math.min(parentPaymentPage,parentPaymentPageCount)*parentPaymentPageSize);
  const filteredParentChildren=children.filter(child=>[childName(child),child.matricule||'',child.classe_id||''].join(' ').toLowerCase().includes(parentChildSearch.trim().toLowerCase()));
  const parentChildPageSize=15;
  const parentChildPageCount=Math.max(1,Math.ceil(filteredParentChildren.length/parentChildPageSize));
  const visibleParentChildren=filteredParentChildren.slice((Math.min(parentChildPage,parentChildPageCount)-1)*parentChildPageSize,Math.min(parentChildPage,parentChildPageCount)*parentChildPageSize);

  return (
    <main className="mrpen-workspace-layout" style={styles.adminPage}>
      <WorkspaceSidebar profile={profile} sections={parentSections} active={parentNavActive} onSelect={navigateParent} label="ESPACE FAMILLE" homeId="dashboard" homeTitle="Tableau de bord familial" />
      <header style={styles.adminHeader}>
        <div style={styles.headerInner}>
          <div className="headerBrand" style={styles.headerBrand}>
            <div style={styles.smallLogo}><Users size={24}/></div>
            <div><strong>Gestion Scolaire RDC</strong><span style={{display:'block',fontSize:12,opacity:.8}}>Espace parent / responsable</span></div>
          </div>
          <UserProfileControl profile={profile} onLogout={onLogout} />
        </div>
      </header>
      <div style={styles.adminContent}>
        <section className="mrpen-hero-banner mrpen-role-hero">
          <div className="mrpen-hero-school-mark">{schoolLogoUrl ? <img src={schoolLogoUrl} alt={`Logo de ${schoolName || 'l’établissement'}`}/> : <div className="mrpen-hero-logo-placeholder"><Users size={34}/></div>}</div>
          <div className="mrpen-hero-copy"><span className="mrpen-hero-eyebrow">ESPACE FAMILLE</span><h1>Bienvenue {profile.full_name || 'Parent'}</h1><strong className="mrpen-hero-school-name">{schoolName || 'Votre établissement'}</strong><p>Suivi scolaire de vos enfants · Communication avec la direction</p></div>
          <div className="mrpen-hero-flag" aria-label="Drapeau de la RDC"><span>★</span></div>
        </section>
        {parentNotifications.length > 0 && <section style={{...styles.panel,marginBottom:18}}>
          <div style={styles.panelTitle}><div><h2>Notifications et actualités</h2><p>Dernières informations publiées concernant vos enfants.</p></div><span style={styles.duration}>{parentNotifications.length} activité(s)</span></div>
          <div style={{display:'grid',gap:8}}>
            {parentNotifications.map((item,index)=>{const child=children.find(row=>String(row.id)===String(item.studentId));return <article key={item.kind+'-'+item.studentId+'-'+index} style={{display:'flex',alignItems:'flex-start',gap:10,padding:11,border:'1px solid #e2eaf3',borderRadius:10,background:'#fbfdff'}}>
              <span style={{width:34,height:34,display:'grid',placeItems:'center',borderRadius:9,background:'#eaf2fb',color:'#174f88'}}>{item.kind==='Convocation'?'🔔':item.kind==='Paiement confirmé'?'₣':'📘'}</span>
              <div style={{flex:1,minWidth:0}}><strong style={{fontSize:13,color:'#123b70'}}>{item.kind}</strong><p style={{margin:'3px 0',fontSize:12,color:'#475569'}}>{child?childName(child):'Votre enfant'} · {item.detail}</p><small style={{color:'#64748b'}}>{item.date?formatPaymentDate(item.date):'Date non précisée'}</small></div>
            </article>;})}
          </div>
        </section>}
        {unreadConvocations > 0 && <section role="alert" aria-live="assertive" style={{background:'linear-gradient(120deg,#fff1f2,#ffe4e6)',border:'2px solid #e11d48',borderLeft:'7px solid #be123c',borderRadius:15,padding:'17px 18px',marginBottom:18,boxShadow:'0 7px 22px rgba(190,18,60,.16)'}}>
          <div style={{display:'flex',alignItems:'center',gap:11}}>
            <div style={{width:44,height:44,flexShrink:0,borderRadius:12,background:'#be123c',color:'#fff',display:'grid',placeItems:'center',fontSize:24}}>🔔</div>
            <div style={{flex:1}}>
              <strong style={{display:'block',color:'#9f1239',fontSize:16}}>Nouvelle convocation de l’établissement</strong>
              <span style={{display:'block',color:'#881337',fontSize:13,marginTop:4}}>Vous avez {unreadConvocations} convocation(s) à consulter concernant votre/vos enfant(s). Merci d’ouvrir cette alerte.</span>
            </div>
            <span style={{background:'#be123c',color:'#fff',borderRadius:20,padding:'5px 9px',fontWeight:800,fontSize:13}}>{unreadConvocations}</span>
          </div>
          <button type="button" onClick={()=>document.getElementById('parent-convocations')?.scrollIntoView({behavior:'smooth',block:'start'})} style={{marginTop:13,width:'100%',minHeight:42,border:0,borderRadius:9,background:'#9f1239',color:'#fff',fontWeight:800,cursor:'pointer'}}>Voir la convocation maintenant →</button>
        </section>}
        <section id="parent-dashboard" aria-label="Aperçu de la situation familiale" style={{...styles.panel,marginBottom:18,display:parentNavActive === "dashboard" ? "block" : "none"}}>
          <div style={styles.panelTitle}>
            <div><h2>Vue d’ensemble familiale</h2><p>Résumé des informations disponibles pour les enfants rattachés à votre compte.</p></div>
            <span style={styles.duration}>Actualisé à l’ouverture</span>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:12}}>
            <article style={{...styles.planCard,margin:0}}>
              <div style={{fontSize:25,fontWeight:850,color:'#123b70'}}>{parentOverview.children}</div>
              <strong style={{fontSize:12,color:'#64748b'}}>ENFANT(S) RATTACHÉ(S)</strong>
            </article>
            <article style={{...styles.planCard,margin:0}}>
              <div style={{fontSize:25,fontWeight:850,color:'#123b70'}}>{parentOverview.results}</div>
              <strong style={{fontSize:12,color:'#64748b'}}>RÉSULTAT(S) PUBLIÉ(S)</strong>
            </article>
            <article style={{...styles.planCard,margin:0}}>
              <div style={{fontSize:25,fontWeight:850,color:unreadConvocations?'#be123c':'#123b70'}}>{unreadConvocations}</div>
              <strong style={{fontSize:12,color:'#64748b'}}>CONVOCATION(S) À LIRE</strong>
            </article>
          </div>
          <div style={{marginTop:14}}>
            <h3 style={{fontSize:14,color:'#123b70',margin:'0 0 9px'}}>Situation des frais scolaires</h3>
            {parentOverview.balances.length ? <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:430}}><thead><tr>{['Devise','Montant attendu','Montant payé','Solde restant'].map(label=><th key={label} style={{textAlign:'right',padding:'9px 7px',borderBottom:'2px solid #dbe3ee',color:'#475569'}}>{label}</th>)}</tr></thead><tbody>{parentOverview.balances.map(item=><tr key={item.currency}><td style={{padding:9,borderBottom:'1px solid #edf1f6',fontWeight:800,color:'#123b70'}}>{item.currency}</td><td style={{padding:9,textAlign:'right',borderBottom:'1px solid #edf1f6'}}>{item.due.toLocaleString('fr-FR')}</td><td style={{padding:9,textAlign:'right',borderBottom:'1px solid #edf1f6'}}>{item.paid.toLocaleString('fr-FR')}</td><td style={{padding:9,textAlign:'right',borderBottom:'1px solid #edf1f6',fontWeight:800,color:item.remaining>0?'#b45309':'#087a4a'}}>{item.remaining.toLocaleString('fr-FR')}</td></tr>)}</tbody></table></div> : <div style={styles.empty}>Aucun frais scolaire n’est encore disponible pour vos enfants.</div>}
          </div>
          <div style={{marginTop:16,padding:14,border:'1px solid #dbe6f2',borderRadius:12,background:'#f8fbff'}}>
            <h3 style={{fontSize:14,color:'#123b70',margin:'0 0 12px'}}>Graphique des frais familiaux</h3>
            {parentOverview.balances.length ? <div style={{display:'grid',gap:12}}>
              {parentOverview.balances.map(item=>{const max=Math.max(item.due,item.paid,1);return <div key={item.currency}>
                <div style={{display:'flex',justifyContent:'space-between',gap:8,fontSize:12,marginBottom:5}}><strong>{item.currency}</strong><span style={{color:'#64748b'}}>Montants payés / attendus</span></div>
                <div style={{height:12,background:'#e5edf7',borderRadius:20,overflow:'hidden'}}><div title={'Payé : '+item.paid+' '+item.currency} style={{height:'100%',width:(item.paid/max*100)+'%',background:'#16865b',borderRadius:20}}/></div>
                <div style={{display:'flex',justifyContent:'space-between',gap:8,fontSize:11,color:'#475569',marginTop:4}}><span>Payé : {item.paid.toLocaleString('fr-FR')}</span><span>Attendu : {item.due.toLocaleString('fr-FR')}</span></div>
              </div>})}
            </div> : <p style={styles.planDescription}>Le graphique apparaîtra dès que les frais ou paiements seront enregistrés.</p>}
          </div><p style={{...styles.muted,fontSize:11,marginTop:10}}>Les montants affichés concernent uniquement les frais et paiements chargés dans les dossiers rattachés. Seuls les paiements confirmés sont comptabilisés.</p>
          <div style={{marginTop:20,display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(230px,1fr))',gap:12}}>
            <article style={{...styles.planCard,margin:0}}>
              <div style={styles.panelTitle}><div><h3 style={{margin:0,color:'#123b70'}}>Présence des enfants</h3><p style={styles.planDescription}>Enregistrements des 30 derniers jours</p></div><ClipboardList size={20}/></div>
              {(() => { const rows=[{label:'Présences',value:parentOverview.attendanceSummary.present,color:'#16865b'},{label:'Absences',value:parentOverview.attendanceSummary.absent,color:'#dc4545'},{label:'Retards',value:parentOverview.attendanceSummary.late,color:'#e59a20'},{label:'Absences justifiées',value:parentOverview.attendanceSummary.excused,color:'#3978bd'}]; const max=Math.max(1,...rows.map(row=>row.value)); return rows.map(row=><div key={row.label} style={{marginTop:11}}>
                <div style={{display:'flex',justifyContent:'space-between',fontSize:12,color:'#475569',marginBottom:5}}><span>{row.label}</span><strong>{row.value}</strong></div>
                <div style={{height:9,background:'#e8eef6',borderRadius:20,overflow:'hidden'}}><div style={{height:'100%',width:(row.value/max*100)+'%',background:row.color,borderRadius:20}}/></div>
              </div>); })()}
              <p style={{...styles.muted,fontSize:11,marginTop:12}}>Graphique établi uniquement à partir des présences enregistrées et chargées.</p>
            </article>
            <article style={{...styles.planCard,margin:0}}>
              <div style={styles.panelTitle}><div><h3 style={{margin:0,color:'#123b70'}}>Résultats scolaires</h3><p style={styles.planDescription}>Notes officiellement publiées</p></div><BookOpen size={20}/></div>
              <div style={{fontSize:30,fontWeight:850,color:'#123b70',marginTop:12}}>{parentOverview.resultsSummary.average===null?'—':parentOverview.resultsSummary.average.toLocaleString('fr-FR',{maximumFractionDigits:1})+' %'}</div>
              <div style={{height:12,background:'#e8eef6',borderRadius:20,overflow:'hidden',marginTop:8}}><div style={{height:'100%',width:(parentOverview.resultsSummary.average===null?0:Math.max(0,Math.min(100,parentOverview.resultsSummary.average)))+'%',background:'#3978bd',borderRadius:20}}/></div>
              <div style={{display:'flex',justifyContent:'space-between',gap:8,fontSize:11,color:'#64748b',marginTop:7}}><span>{parentOverview.resultsSummary.count} résultat(s) publié(s)</span><span>Moyenne calculable</span></div>
              <p style={{...styles.muted,fontSize:11,marginTop:12}}>Moyenne calculée sur les notes publiées disposant d’un score et d’un maximum connus. Elle ne remplace pas la moyenne officielle du bulletin.</p>
            </article>
          </div>
          <div style={{marginTop:18}}>
            <div style={styles.panelTitle}><div><h3>Historique des paiements confirmés</h3><p>Les reçus correspondent uniquement aux versements validés par l’établissement.</p></div></div>
            {paymentReceiptError && <p role="alert" style={styles.error}>{paymentReceiptError}</p>}
            <div style={{display:'flex',gap:9,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',marginBottom:10}}>
              <input aria-label="Rechercher un paiement" value={parentPaymentSearch} onChange={event=>{setParentPaymentSearch(event.target.value);setParentPaymentPage(1);}} placeholder="Rechercher un élève, une date, une référence..." style={{...styles.textInput,maxWidth:380,height:40}}/>
              <small style={{color:'#64748b'}}>{filteredParentPayments.length} paiement(s) confirmé(s)</small>
            </div>
            {visibleParentPayments.length ? <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:620}}><thead><tr>{['Élève','Date','Montant','Mode / référence','Statut','Reçu'].map(label=><th key={label} style={{textAlign:'left',padding:'9px 7px',borderBottom:'2px solid #dbe3ee',color:'#475569'}}>{label}</th>)}</tr></thead><tbody>{visibleParentPayments.map(({student,payment})=><tr key={payment.id}><td style={{padding:9,borderBottom:'1px solid #edf1f6',fontWeight:700,color:'#123b70'}}>{student?childName(student):'Élève rattaché'}</td><td style={{padding:9,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{formatPaymentDate(payment.payment_date)}</td><td style={{padding:9,borderBottom:'1px solid #edf1f6',fontWeight:800}}>{Number(payment.amount_paid||0).toLocaleString('fr-FR')} {payment.currency||'CDF'}</td><td style={{padding:9,borderBottom:'1px solid #edf1f6'}}>{payment.payment_method||'—'}{payment.transaction_reference?' · '+payment.transaction_reference:''}</td><td style={{padding:9,borderBottom:'1px solid #edf1f6',color:'#087a4a',fontWeight:700}}>Confirmé</td><td style={{padding:9,borderBottom:'1px solid #edf1f6'}}><button type="button" style={styles.secondaryButton} onClick={()=>student&&printPaymentReceipt(payment,student)} disabled={!student}>Imprimer</button></td></tr>)}</tbody></table></div> : <div style={styles.empty}>{parentPaymentRows.length?'Aucun paiement ne correspond à votre recherche.':'Aucun paiement confirmé n’est encore disponible.'}</div>}
            {filteredParentPayments.length>parentPaymentPageSize&&<div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap',marginTop:12}}><small style={{color:'#64748b'}}>Page {Math.min(parentPaymentPage,parentPaymentPageCount)} / {parentPaymentPageCount}</small><div style={{display:'flex',gap:7}}><button type="button" style={styles.secondaryButton} disabled={parentPaymentPage<=1} onClick={()=>setParentPaymentPage(p=>Math.max(1,p-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={parentPaymentPage>=parentPaymentPageCount} onClick={()=>setParentPaymentPage(p=>Math.min(parentPaymentPageCount,p+1))}>Suivant</button></div></div>}
          </div>
          <div style={{marginTop:20}}>
            <h3 style={{fontSize:15,color:'#123b70',margin:'0 0 10px'}}>Accès rapide à tous les services</h3>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(155px,1fr))',gap:10}}>
              {[
                {id:'children',title:'Dossiers de mes enfants',Icon:Users,desc:'Identité et classe'},
                {id:'results',title:'Résultats scolaires',Icon:BookOpen,desc:'Notes publiées et bulletins'},
                {id:'attendance',title:'Présences et absences',Icon:ClipboardList,desc:'Suivi de fréquentation'},
                {id:'finances',title:'Frais scolaires',Icon:Wallet,desc:'Paiements et soldes'},
                {id:'documents',title:'Bulletins et documents',Icon:BookOpen,desc:'Documents disponibles'},
                {id:'calendar',title:'Calendrier scolaire',Icon:CalendarDays,desc:'Dates et événements'},
                {id:'convocations',title:'Convocations',Icon:Bell,desc:'Rendez-vous avec la direction'},
                {id:'meeting',title:'Demander un rendez-vous',Icon:CalendarDays,desc:'Écrire à la direction'},
                {id:'communication',title:'Écrire à la direction',Icon:Mail,desc:'Messagerie confidentielle'},
                {id:'profile',title:'Mon profil',Icon:Users,desc:'Photo et compte personnel'}
              ].map(item=><button key={item.id} type="button" onClick={()=>navigateParent(item.id)} style={{...styles.planCard,margin:0,minHeight:104,textAlign:'left',cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'flex-start',gap:7}}>
                <span style={{width:34,height:34,borderRadius:9,background:'#eaf2fb',color:'#174f88',display:'grid',placeItems:'center'}}><item.Icon size={19}/></span>
                <strong style={{fontSize:13,color:'#123b70'}}>{item.title}</strong>
                <span style={{fontSize:11,color:'#64748b'}}>{item.desc}</span>
              </button>)}
            </div>
          </div>
          <div style={{marginTop:20}}>
            <h3 style={{fontSize:15,color:'#123b70',margin:'0 0 10px'}}>Aperçu individuel des enfants</h3>
            <div style={{display:'flex',gap:9,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',marginBottom:10}}>
              <input aria-label="Rechercher un enfant" value={parentChildSearch} onChange={event=>{setParentChildSearch(event.target.value);setParentChildPage(1);}} placeholder="Rechercher par nom ou matricule..." style={{...styles.textInput,maxWidth:360,height:40}}/>
              <small style={{color:'#64748b'}}>{filteredParentChildren.length} enfant(s) rattaché(s)</small>
            </div>
            {visibleParentChildren.length ? <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:650}}><thead><tr>{['Élève','Matricule','Résultats publiés','Situation des frais','Convocations à lire','Dossier'].map(label=><th key={label} style={{textAlign:'left',padding:'9px 7px',borderBottom:'2px solid #dbe3ee',color:'#475569'}}>{label}</th>)}</tr></thead><tbody>{visibleParentChildren.map(child=>{
              const childMarks=marksByStudent[child.id]||[];
              const childFees=feesByStudent[child.id]||[];
              const childPayments=paymentsByStudent[child.id]||[];
              const currencies=[...new Set([...childFees.map(row=>row.currency||'CDF'),...childPayments.map(row=>row.currency||'CDF')])];
              const financialLines=currencies.map(currency=>{
                const due=childFees.filter(row=>(row.currency||'CDF')===currency).reduce((sum,row)=>sum+Number(row.amount_due||0),0);
                const paid=childPayments.filter(row=>(row.currency||'CDF')===currency).reduce((sum,row)=>sum+Number(row.amount_paid||0),0);
                return {currency,due,paid,remaining:Math.max(0,due-paid)};
              });
              const pending=parentConvocations.filter(row=>String(row.student_id)===String(child.id)&&!convocationAcks[row.id]?.confirmed_at).length;
              return <tr key={child.id}>
                <td style={{padding:9,borderBottom:'1px solid #edf1f6',fontWeight:800,color:'#123b70'}}>{childName(child)||'Élève'}</td>
                <td style={{padding:9,borderBottom:'1px solid #edf1f6'}}>{child.matricule||'Non attribué'}</td>
                <td style={{padding:9,borderBottom:'1px solid #edf1f6'}}>{childMarks.length}</td>
                <td style={{padding:9,borderBottom:'1px solid #edf1f6'}}>{financialLines.length?financialLines.map(line=><div key={line.currency} style={{whiteSpace:'nowrap'}}>{line.currency} · Solde : <strong>{line.remaining.toLocaleString('fr-FR')}</strong></div>):'Aucun frais enregistré'}</td>
                <td style={{padding:9,borderBottom:'1px solid #edf1f6',fontWeight:800,color:pending?'#be123c':'#087a4a'}}>{pending}</td>
                <td style={{padding:9,borderBottom:'1px solid #edf1f6'}}><button type="button" onClick={()=>{setSelectedChildId(child.id);setParentRequestedTab('overview');setParentNavActive('children');document.getElementById('parent-children')?.scrollIntoView({behavior:'smooth',block:'start'});}} style={styles.secondaryButton}>Ouvrir</button></td>
              </tr>;
            })}</tbody></table></div> : <div style={styles.empty}>{children.length?'Aucun enfant ne correspond à votre recherche.':'Les aperçus individuels apparaîtront dès qu’un enfant sera rattaché à votre compte.'}</div>}
            {filteredParentChildren.length>parentChildPageSize&&<div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap',marginTop:12}}><small style={{color:'#64748b'}}>Page {Math.min(parentChildPage,parentChildPageCount)} / {parentChildPageCount}</small><div style={{display:'flex',gap:7}}><button type="button" style={styles.secondaryButton} disabled={parentChildPage<=1} onClick={()=>setParentChildPage(p=>Math.max(1,p-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={parentChildPage>=parentChildPageCount} onClick={()=>setParentChildPage(p=>Math.min(parentChildPageCount,p+1))}>Suivant</button></div></div>}
          </div>
        </section>
        <section id="parent-children" style={{...styles.panel,display:["children","results","attendance","finances","documents"].includes(parentNavActive) ? "block" : "none"}}>
          <div style={styles.panelTitle}>
            <div><h2>Mes enfants</h2><p>Seuls les élèves rattachés à votre compte sont affichés.</p></div><button type="button" onClick={()=>{setParentNavActive('dashboard');document.getElementById('parent-dashboard')?.scrollIntoView({behavior:'smooth',block:'start'});}} style={styles.secondaryButton}><ArrowLeft size={15}/> Retour au menu</button>
            <button type="button" onClick={() => window.location.reload()} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button>
          </div>
          {loading ? <p style={styles.muted}>Chargement des dossiers...</p>
            : error ? <p style={styles.error}>{error}</p>
            : children.length === 0 ? <div style={styles.empty}>Aucun enfant n’est encore rattaché à ce compte. Veuillez contacter la direction de l’établissement pour faire vérifier le rattachement.</div>
            : selectedChildId ? <div>
              {children.filter(child => String(child.id) === String(selectedChildId)).map(child => (
                <StudentDashboard key={child.id} profile={profile} studentId={child.id} schoolUuid={child.school_uuid}
                  viewerLabel="parent" initialTab={parentRequestedTab} onLogout={onLogout} onBack={() => { setSelectedChildId(null); setParentRequestedTab("overview"); setParentNavActive("children"); }} />
              ))}
            </div>
            : <>
              <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',margin:'10px 0'}}>
                <input type="search" aria-label="Rechercher un enfant rattaché" style={{...styles.textInput,flex:'1 1 240px'}} value={parentChildSearch} onChange={e=>{setParentChildSearch(e.target.value);setParentChildPage(1);}} placeholder="Rechercher par nom ou matricule…"/>
                <small style={styles.planDescription}>{filteredParentChildren.length} enfant(s)</small>
              </div>
              {!filteredParentChildren.length?<div style={styles.empty}>Aucun enfant ne correspond à cette recherche.</div>:<>
                <div style={{overflowX:'auto',border:'1px solid #dbe5ef',borderRadius:10}}>
                  <table style={{width:'100%',minWidth:480,borderCollapse:'collapse',fontSize:12}}>
                    <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Élève','Matricule','Dossier'].map(h=><th key={h} style={{padding:9,borderBottom:'1px solid #cbd8e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
                    <tbody>{visibleParentChildren.map(child=><tr key={child.id}>
                      <td style={{padding:9,borderBottom:'1px solid #edf1f6',fontWeight:700}}>{childName(child)||'Élève'}</td>
                      <td style={{padding:9,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{child.matricule||'—'}</td>
                      <td style={{padding:9,borderBottom:'1px solid #edf1f6'}}><button type="button" onClick={()=>setSelectedChildId(child.id)} style={styles.secondaryButton}>Ouvrir le dossier</button></td>
                    </tr>)}</tbody>
                  </table>
                </div>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}>
                  <small style={styles.planDescription}>Page {Math.min(parentChildPage,parentChildPageCount)} / {parentChildPageCount} · 15 enfants par page</small>
                  <div style={{display:'flex',gap:7}}>
                    <button type="button" style={styles.secondaryButton} disabled={parentChildPage<=1} onClick={()=>setParentChildPage(p=>Math.max(1,p-1))}>Précédent</button>
                    <button type="button" style={styles.secondaryButton} disabled={parentChildPage>=parentChildPageCount} onClick={()=>setParentChildPage(p=>Math.min(parentChildPageCount,p+1))}>Suivant</button>
                  </div>
                </div>
              </>}
            </>}
          {notice && <p style={styles.notice}>{notice}</p>}
        </section>

      <section id="parent-calendar" style={{...styles.panel,display:parentNavActive === "calendar" ? "block" : "none"}}>
          <div style={styles.panelTitle}><div><h2>Calendrier scolaire</h2><p>Dates et événements communiqués par l’établissement et calendrier général.</p></div><button type="button" onClick={()=>{setParentNavActive('dashboard');document.getElementById('parent-dashboard')?.scrollIntoView({behavior:'smooth',block:'start'});}} style={styles.secondaryButton}><ArrowLeft size={15}/> Retour au menu</button><span style={styles.duration}>{calendarEvents.length} événement(s)</span></div>
          {calendarEvents.length ? <>
            <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginTop:12}}>
              <input type="search" aria-label="Rechercher un événement du calendrier" style={{...styles.textInput,flex:'1 1 240px'}} value={calendarSearch} onChange={e=>{setCalendarSearch(e.target.value);setCalendarPage(1);}} placeholder="Rechercher un événement, une date ou une catégorie…"/>
              <small style={styles.planDescription}>{filteredCalendarEvents.length} événement(s)</small>
            </div>
            {!filteredCalendarEvents.length?<div style={styles.empty}>Aucun événement ne correspond à cette recherche.</div>:<>
              <div style={{overflowX:'auto',border:'1px solid #dbe5ef',borderRadius:10,marginTop:10}}>
                <table style={{width:'100%',minWidth:600,borderCollapse:'collapse',fontSize:12}}>
                  <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Événement','Date','Catégorie / source','Information'].map(h=><th key={h} style={{padding:9,borderBottom:'1px solid #cbd8e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
                  <tbody>{visibleCalendarEvents.map(event=><tr key={event.id}>
                    <td style={{padding:9,borderBottom:'1px solid #edf1f6',fontWeight:700}}>{event.title}</td>
                    <td style={{padding:9,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{event.start_date?new Date(event.start_date+'T00:00:00').toLocaleDateString('fr-FR'):'—'}{event.end_date&&event.end_date!==event.start_date?' au '+new Date(event.end_date+'T00:00:00').toLocaleDateString('fr-FR'):''}</td>
                    <td style={{padding:9,borderBottom:'1px solid #edf1f6'}}>{event.event_type||'—'}{event.source_label?' · '+event.source_label:''}</td>
                    <td style={{padding:9,borderBottom:'1px solid #edf1f6'}}><span style={event.verified?styles.activeBadge:styles.pendingBadge}>{event.verified?'Vérifié':'Information'}</span></td>
                  </tr>)}</tbody>
                </table>
              </div>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}>
                <small style={styles.planDescription}>Page {safeCalendarPage} / {calendarPageCount} · 15 événements par page</small>
                <div style={{display:'flex',gap:7}}>
                  <button type="button" style={styles.secondaryButton} disabled={safeCalendarPage<=1} onClick={()=>setCalendarPage(p=>Math.max(1,p-1))}>Précédent</button>
                  <button type="button" style={styles.secondaryButton} disabled={safeCalendarPage>=calendarPageCount} onClick={()=>setCalendarPage(p=>Math.min(calendarPageCount,p+1))}>Suivant</button>
                </div>
              </div>
            </>}
          </> : <div style={styles.empty}>Aucun événement futur n’est actuellement publié dans le calendrier.</div>}
        </section>

      <section id="parent-convocations" style={{...styles.panel,display:parentNavActive === "convocations" ? "block" : "none"}}>
          <div style={styles.panelTitle}>
            <div><h2>🔔 Convocations de l’établissement</h2><p>Invitations adressées aux parents des enfants rattachés à votre compte.</p></div><button type="button" onClick={()=>{setParentNavActive('dashboard');document.getElementById('parent-dashboard')?.scrollIntoView({behavior:'smooth',block:'start'});}} style={styles.secondaryButton}><ArrowLeft size={15}/> Retour au menu</button>
            <span style={unreadConvocations?styles.pendingBadge:styles.duration}>{unreadConvocations?unreadConvocations+' nouvelle(s)':parentConvocations.length+' invitation(s)'}</span>
          </div>
          {parentConvocations.length===0 ? <div style={styles.empty}>Aucune convocation disponible pour le moment.</div> : <>
            <div style={{...styles.field,marginTop:12}}>
              <label style={styles.label}>Rechercher une convocation, un enfant, une date ou un motif</label>
              <input type="search" style={styles.textInput} value={convocationSearch} onChange={e=>{setConvocationSearch(e.target.value);setConvocationPage(1);}} placeholder="Nom, matricule, motif, date, lieu..."/>
            </div>
            <div style={{overflowX:'auto',border:'1px solid #dbe5ef',borderRadius:10}}>
              <table style={{width:'100%',minWidth:700,borderCollapse:'collapse',fontSize:12}}>
                <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Enfant','Motif','Date','Heure','Lieu','Statut','Détail'].map(h=><th key={h} style={{padding:9,borderBottom:'1px solid #cbd8e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
                <tbody>{visibleParentConvocations.map(item=>{
              const child=children.find(student=>String(student.id)===String(item.student_id));
              const ack=convocationAcks[item.id];
              return <tr key={item.id}>
                <td style={{padding:8,borderBottom:'1px solid #e8edf3'}}>{child?childName(child):'Votre enfant'}{child?.matricule&&<small style={{display:'block',color:'#64748b'}}>Matricule : {child.matricule}</small>}</td>
                <td style={{padding:8,borderBottom:'1px solid #e8edf3'}}>{item.description}</td>
                <td style={{padding:8,borderBottom:'1px solid #e8edf3',whiteSpace:'nowrap'}}>{item.convocation_date?new Date(item.convocation_date+'T00:00:00').toLocaleDateString('fr-FR'):'À convenir'}</td>
                <td style={{padding:8,borderBottom:'1px solid #e8edf3',whiteSpace:'nowrap'}}>{item.convocation_time?String(item.convocation_time).slice(0,5):'—'}</td>
                <td style={{padding:8,borderBottom:'1px solid #e8edf3'}}>{item.convocation_location||'À préciser'}</td>
                <td style={{padding:8,borderBottom:'1px solid #e8edf3'}}><span style={ack?.confirmed_at?styles.activeBadge:styles.pendingBadge}>{ack?.confirmed_at?'Prise en compte':'À consulter'}</span></td>
                <td style={{padding:8,borderBottom:'1px solid #e8edf3',minWidth:185}}>{!ack?.confirmed_at&&<button type="button" disabled={!!ackSaving[item.id]} style={styles.primaryButton} onClick={async()=>{
                  setAckSaving(old=>({...old,[item.id]:true}));
                  const {error:saveAckError}=await supabase.from('parent_convocation_acknowledgements').upsert({
                    school_uuid:item.school_uuid,incident_id:item.id,parent_profile_id:profile.id,
                    viewed_at:ack?.viewed_at||new Date().toISOString(),confirmed_at:new Date().toISOString()
                  },{onConflict:'incident_id,parent_profile_id'});
                  if(saveAckError)setError('Confirmation impossible : '+saveAckError.message);
                  else setConvocationAcks(old=>({...old,[item.id]:{viewed_at:ack?.viewed_at||new Date().toISOString(),confirmed_at:new Date().toISOString()}}));
                  setAckSaving(old=>({...old,[item.id]:false}));
                }}>{ackSaving[item.id]?'Confirmation...':'Confirmer la prise de connaissance'}</button>}{ack?.confirmed_at&&<span style={{color:'#64748b'}}>Confirmée</span>}</td>
              </tr>;
            })}
            {!visibleParentConvocations.length&&<tr><td colSpan="7" style={{padding:16,textAlign:'center'}}>Aucune convocation ne correspond à cette recherche.</td></tr>}
            </tbody></table></div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}>
              <small style={styles.planDescription}>{filteredParentConvocations.length} convocation(s) · Page {safeConvocationPage}/{convocationPageCount} · {convocationPageSize} par page</small>
              <div style={{display:'flex',gap:7}}>
                <button type="button" style={styles.secondaryButton} disabled={safeConvocationPage<=1} onClick={()=>setConvocationPage(p=>Math.max(1,p-1))}>Précédent</button>
                <button type="button" style={styles.secondaryButton} disabled={safeConvocationPage>=convocationPageCount} onClick={()=>setConvocationPage(p=>Math.min(convocationPageCount,p+1))}>Suivant</button>
              </div>
            </div>
          </>}
        </section>
      </div>
    </main>
  );
}



function SchoolFinanceWorkspace({ profile }) {
  const canCreateCharges = ['chef_etablissement','prefet_etudes'].includes(profile.role);
  const canProposeInstallments = profile.role === 'comptable';
  const canRecordPayments = profile.role === 'percepteur';
  const canApprove = ['chef_etablissement','prefet_etudes','comptable'].includes(profile.role);
  const [school,setSchool]=useState(null);
  const [years,setYears]=useState([]);
  const [classes,setClasses]=useState([]);
  const [students,setStudents]=useState([]);
  const [charges,setCharges]=useState([]);
  const [payments,setPayments]=useState([]);
  const [installmentSchedules,setInstallmentSchedules]=useState([]);
  const [annualFeeProposals,setAnnualFeeProposals]=useState([]);
  const [scheduleClassId,setScheduleClassId]=useState('');
  const [scheduleNumber,setScheduleNumber]=useState('1');
  const [scheduleTitle,setScheduleTitle]=useState('Frais scolaires');
  const [scheduleAmount,setScheduleAmount]=useState('');
  const [scheduleDueDate,setScheduleDueDate]=useState('');
  const [remittances,setRemittances]=useState([]);
  const [remittanceActions,setRemittanceActions]=useState([]);
  const [remittanceStaff,setRemittanceStaff]=useState([]);
  const [remittanceAmount,setRemittanceAmount]=useState('');
  const [remittancePeriodFrom,setRemittancePeriodFrom]=useState(new Date().toISOString().slice(0,10));
  const [remittancePeriodTo,setRemittancePeriodTo]=useState(new Date().toISOString().slice(0,10));
  const [remittanceNote,setRemittanceNote]=useState('');
  const [receivedAmounts,setReceivedAmounts]=useState({});
  const [selectedYear,setSelectedYear]=useState('');
  const [selectedClass,setSelectedClass]=useState('');
  const [selectedStudent,setSelectedStudent]=useState('');
  const [feeTitle,setFeeTitle]=useState('Minerval');
  const [feeCategory,setFeeCategory]=useState('Frais scolaires');
  const [feeAmount,setFeeAmount]=useState('');
  const [feeDueDate,setFeeDueDate]=useState('');
  const [feeNote,setFeeNote]=useState('');
  const [paymentSearchMode,setPaymentSearchMode]=useState('individual');
  const [paymentStudentSearch,setPaymentStudentSearch]=useState('');
  const [paymentClassId,setPaymentClassId]=useState('');
  const [paymentStudentId,setPaymentStudentId]=useState('');
  const [selectedCharge,setSelectedCharge]=useState('');
  const [paymentAmount,setPaymentAmount]=useState('');
  const [paymentMethod,setPaymentMethod]=useState('cash');
  const [paymentReference,setPaymentReference]=useState('');
  const [paymentNote,setPaymentNote]=useState('');
  const [dateFrom,setDateFrom]=useState(new Date(new Date().getFullYear(),new Date().getMonth(),1).toISOString().slice(0,10));
  const [dateTo,setDateTo]=useState(new Date().toISOString().slice(0,10));
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [overdueSearch,setOverdueSearch]=useState('');
  const [overduePage,setOverduePage]=useState(1);
  const [pendingSearch,setPendingSearch]=useState('');
  const [pendingPage,setPendingPage]=useState(1);
  const [remittanceSearch,setRemittanceSearch]=useState('');
  const [remittancePage,setRemittancePage]=useState(1);
  const [studentFeeSearch,setStudentFeeSearch]=useState('');
  const [studentFeePage,setStudentFeePage]=useState(1);
  const [scheduleSearch,setScheduleSearch]=useState('');
  const [schedulePage,setSchedulePage]=useState(1);
  const financePageSize=15;

  const money = value => Number(value||0).toLocaleString('fr-FR',{maximumFractionDigits:2})+' CDF';
  const fullName = s => [s?.nom,s?.post_nom,s?.prenom].filter(Boolean).join(' ');
  const studentById = id => students.find(s=>String(s.id)===String(id));
  const chargeById = id => charges.find(x=>x.id===id);
  const classById = id => classes.find(x=>String(x.id)===String(id));
  const visibleSchedules=installmentSchedules.filter(x=>String(x.school_year_id)===String(selectedYear)&&(profile.role!=='percepteur'||x.status==='approved')).filter(x=>{
    const cl=classById(x.class_id),q=scheduleSearch.trim().toLocaleLowerCase('fr');
    return !q||[cl?.name,cl?.option,x.title,x.installment_no,x.status].some(v=>String(v||'').toLocaleLowerCase('fr').includes(q));
  });
  const schedulePages=Math.max(1,Math.ceil(visibleSchedules.length/financePageSize));
  const pagedSchedules=visibleSchedules.slice((schedulePage-1)*financePageSize,schedulePage*financePageSize);
  const remittanceActorName = id => { const person=remittanceStaff.find(x=>String(x.profile_id)===String(id)); return person?[person.nom,person.post_nom,person.prenom].filter(Boolean).join(' ')||person.fonction||'Personnel de l’établissement':'Compte utilisateur'; };

  async function loadFinance(){
    if(!profile.school_id)return;
    setLoading(true);setError('');setNotice('');
    const [schoolResult,yearResult,classResult,enrollmentResult,chargeResult,paymentResult,remittanceResult,remittanceActionResult,scheduleResult,proposalResult]=await Promise.all([
      supabase.from('schools').select('name,logo_url').eq('school_uuid',profile.school_id).maybeSingle(),
      supabase.from('school_years').select('id,name,is_current').eq('school_uuid',profile.school_id).order('start_date',{ascending:false}),
      supabase.from('classes').select('id,name,school_year_id,option').eq('school_uuid',profile.school_id).order('name'),
      supabase.from('enrollments').select('student_id,class_id,school_year_id,status').eq('school_uuid',profile.school_id).eq('status','inscrit'),
      supabase.from('student_fee_charges').select('id,student_id,school_year_id,fee_title,category,amount_due,currency,due_date,notes,created_at,installment_schedule_id').eq('school_uuid',profile.school_id).order('created_at',{ascending:false}),
      supabase.from('student_fee_payments').select('id,charge_id,student_id,amount_paid,currency,payment_method,transaction_reference,payment_date,status,received_by,head_approved_by,head_approved_at,accountant_approved_by,accountant_approved_at,note').eq('school_uuid',profile.school_id).order('payment_date',{ascending:false}),
      supabase.from('cash_remittances').select('id,school_uuid,submitted_by,amount_declared,currency,period_from,period_to,note,created_at').eq('school_uuid',profile.school_id).order('created_at',{ascending:false}),
      supabase.from('cash_remittance_actions').select('id,school_uuid,remittance_id,action_type,action_by,amount_received,note,created_at').eq('school_uuid',profile.school_id).order('created_at',{ascending:false}),
      supabase.from('school_fee_installments').select('id,proposal_id,school_year_id,class_id,installment_no,title,amount,due_date,status,proposed_by,approved_by,approved_at').eq('school_uuid',profile.school_id).order('installment_no'),
      supabase.from('school_fee_proposals').select('id,school_year_id,status,proposed_by,approved_by,approved_at,created_at,updated_at').eq('school_uuid',profile.school_id)
    ]);
    const failed=[yearResult,classResult,enrollmentResult,chargeResult,paymentResult,remittanceResult,remittanceActionResult,scheduleResult,proposalResult].find(x=>x.error);
    if(failed){setError('Chargement de la comptabilité impossible : '+failed.error.message);setLoading(false);return;}
    const staffDirectoryResult = await supabase.from('staff').select('profile_id,nom,post_nom,prenom,fonction').eq('school_uuid',profile.school_id);
    setRemittanceStaff(staffDirectoryResult.error?[]:(staffDirectoryResult.data||[]));
    const enrolledIds=[...new Set((enrollmentResult.data||[]).map(x=>x.student_id))];
    const studentResult=enrolledIds.length
      ? await supabase.from('students').select('id,matricule,nom,post_nom,prenom').eq('school_uuid',profile.school_id).in('id',enrolledIds).order('nom')
      : {data:[],error:null};
    if(studentResult.error){setError('Liste des élèves : '+studentResult.error.message);setLoading(false);return;}
    const enrollmentMap=new Map((enrollmentResult.data||[]).map(x=>[String(x.student_id),x]));
    const roster=(studentResult.data||[]).map(s=>({...s,class_id:enrollmentMap.get(String(s.id))?.class_id,school_year_id:enrollmentMap.get(String(s.id))?.school_year_id}));
    setSchool(schoolResult.data||null);setYears(yearResult.data||[]);setClasses(classResult.data||[]);
    setStudents(roster);setCharges(chargeResult.data||[]);setPayments(paymentResult.data||[]);setInstallmentSchedules(scheduleResult.data||[]);setAnnualFeeProposals(proposalResult.data||[]);setRemittances(remittanceResult.data||[]);setRemittanceActions(remittanceActionResult.data||[]);
    const currentYear=(yearResult.data||[]).find(y=>y.is_current)||(yearResult.data||[])[0];
    setSelectedYear(v=>v||String(currentYear?.id||''));
    setLoading(false);
  }

  useEffect(()=>{loadFinance();},[profile.id,profile.school_id]);

  const yearClasses=classes.filter(c=>!selectedYear||String(c.school_year_id)===String(selectedYear));
  const classStudents=students.filter(s=>(!selectedYear||String(s.school_year_id)===String(selectedYear))&&(!selectedClass||String(s.class_id)===String(selectedClass)));
  const yearCharges=charges.filter(c=>!selectedYear||String(c.school_year_id)===String(selectedYear));
  const visibleCharges=yearCharges.filter(c=>!selectedClass||String(studentById(c.student_id)?.class_id)===String(selectedClass));
  const paymentStudentCandidates=students.filter(st=>{
    if(String(st.school_year_id)!==String(selectedYear))return false;
    if(paymentSearchMode==='class'&&String(st.class_id)!==String(paymentClassId))return false;
    if(paymentSearchMode==='individual'){
      const q=paymentStudentSearch.trim().toLocaleLowerCase('fr');
      if(!q)return false;
      return [fullName(st),st.matricule].filter(Boolean).some(v=>String(v).toLocaleLowerCase('fr').includes(q));
    }
    return true;
  });
  useEffect(()=>{
    if(paymentSearchMode==='individual'&&paymentStudentSearch.trim()&&paymentStudentCandidates.length===1){
      const matchId=String(paymentStudentCandidates[0].id);
      setPaymentStudentId(current=>current===matchId?current:matchId);
      setSelectedCharge('');
      setPaymentAmount('');
    }
  },[paymentSearchMode,paymentStudentSearch,paymentStudentCandidates.length,paymentStudentCandidates[0]?.id]);
  const confirmedPayments=payments.filter(p=>p.status==='confirmed');
  const paidByCharge=new Map();
  confirmedPayments.forEach(p=>paidByCharge.set(p.charge_id,(paidByCharge.get(p.charge_id)||0)+Number(p.amount_paid||0)));
  const paymentStudentCharges=yearCharges.filter(c=>String(c.student_id)===String(paymentStudentId)&&
    Number(c.amount_due)-(paidByCharge.get(c.id)||0)>0);
  const totalDue=visibleCharges.reduce((sum,c)=>sum+Number(c.amount_due||0),0);
  const totalPaid=visibleCharges.reduce((sum,c)=>sum+(paidByCharge.get(c.id)||0),0);
  const todayKey=new Date().toISOString().slice(0,10);
  const overdueCharges=visibleCharges.filter(c=>c.due_date&&c.due_date<todayKey&&Math.max(0,Number(c.amount_due||0)-(paidByCharge.get(c.id)||0))>0);
  const pendingPayments=payments.filter(p=>p.status==='pending'&&visibleCharges.some(c=>c.id===p.charge_id)&&(profile.role!=='percepteur'||p.received_by===profile.id));
  const filteredOverdue=overdueCharges.filter(c=>{
    const student=studentById(c.student_id);
    const q=overdueSearch.trim().toLocaleLowerCase('fr');
    return !q||[fullName(student),student?.matricule,c.fee_title,classById(student?.class_id)?.name].some(v=>String(v||'').toLocaleLowerCase('fr').includes(q));
  });
  const overduePages=Math.max(1,Math.ceil(filteredOverdue.length/financePageSize));
  const visibleOverdue=filteredOverdue.slice((overduePage-1)*financePageSize,overduePage*financePageSize);
  const filteredPending=pendingPayments.filter(p=>{
    const student=studentById(p.student_id),charge=charges.find(c=>c.id===p.charge_id);
    const q=pendingSearch.trim().toLocaleLowerCase('fr');
    return !q||[fullName(student),student?.matricule,charge?.fee_title,p.transaction_reference,p.payment_method].some(v=>String(v||'').toLocaleLowerCase('fr').includes(q));
  });
  const pendingPages=Math.max(1,Math.ceil(filteredPending.length/financePageSize));
  const visiblePending=filteredPending.slice((pendingPage-1)*financePageSize,pendingPage*financePageSize);
  const filteredRemittances=remittances.filter(r=>{
    const q=remittanceSearch.trim().toLocaleLowerCase('fr');
    return !q||[r.id,r.note,remittanceActorName(r.submitted_by),String(r.amount_declared),r.period_from,r.period_to].some(v=>String(v||'').toLocaleLowerCase('fr').includes(q));
  });
  const remittancePages=Math.max(1,Math.ceil(filteredRemittances.length/financePageSize));
  const visibleRemittances=filteredRemittances.slice((remittancePage-1)*financePageSize,remittancePage*financePageSize);
  const studentFeeRows=classStudents.map(student=>{
    const studentCharges=visibleCharges.filter(c=>String(c.student_id)===String(student.id));
    const due=studentCharges.reduce((sum,c)=>sum+Number(c.amount_due||0),0);
    const paid=studentCharges.reduce((sum,c)=>sum+(paidByCharge.get(c.id)||0),0);
    return {student,studentCharges,due,paid,balance:Math.max(0,due-paid)};
  }).filter(row=>{
    const q=studentFeeSearch.trim().toLocaleLowerCase('fr');
    return !q||[fullName(row.student),row.student.matricule,classById(row.student.class_id)?.name].some(v=>String(v||'').toLocaleLowerCase('fr').includes(q));
  });
  const studentFeePages=Math.max(1,Math.ceil(studentFeeRows.length/financePageSize));
  const visibleStudentFeeRows=studentFeeRows.slice((studentFeePage-1)*financePageSize,studentFeePage*financePageSize);
  const reportPayments=confirmedPayments.filter(p=>{
    const day=String(p.payment_date||'').slice(0,10);
    const charge=charges.find(c=>c.id===p.charge_id);
    return day>=dateFrom&&day<=dateTo&&charge&&(!selectedYear||String(charge.school_year_id)===String(selectedYear))&&(!selectedClass||String(studentById(p.student_id)?.class_id)===String(selectedClass))&&(profile.role!=='percepteur'||p.received_by===profile.id);
  });

  async function createCharge(e){
    e.preventDefault();
    if(!canCreateCharges||!selectedStudent||!feeTitle.trim()||Number(feeAmount)<=0){setError('Choisissez un élève, un intitulé et un montant valide.');return;}
    setSaving(true);setError('');setNotice('');
    const student=studentById(selectedStudent);
    const {error:saveError}=await supabase.from('student_fee_charges').insert({
      school_uuid:profile.school_id,student_id:Number(selectedStudent),school_year_id:Number(selectedYear)||student?.school_year_id||null,
      fee_title:feeTitle.trim(),category:feeCategory.trim()||'Frais scolaires',amount_due:Number(feeAmount),currency:'CDF',
      due_date:feeDueDate||null,notes:feeNote.trim()||null,created_by:profile.id
    });
    if(saveError)setError('Création des frais impossible : '+saveError.message);
    else{setNotice('Frais scolaire enregistré pour '+fullName(student)+'.');setFeeAmount('');setFeeNote('');await loadFinance();}
    setSaving(false);
  }

  async function proposeInstallment(e){
    e.preventDefault();
    if(profile.role!=='comptable'||!scheduleClassId||!selectedYear||!scheduleTitle.trim()||Number(scheduleAmount)<=0||!scheduleDueDate){
      setError('Choisissez une classe, un numéro de tranche, un intitulé, un montant et une échéance valide.');return;
    }
    const chosenClass=classes.find(c=>String(c.id)===String(scheduleClassId)&&String(c.school_year_id)===String(selectedYear));
    if(!chosenClass){setError('La classe choisie ne correspond pas à cette année scolaire.');return;}
    setSaving(true);setError('');setNotice('');
    const {error:headerError}=await supabase.from('school_fee_proposals').upsert({
      school_uuid:profile.school_id,school_year_id:Number(selectedYear),status:'pending',proposed_by:profile.id
    },{onConflict:'school_uuid,school_year_id',ignoreDuplicates:true});
    if(headerError){setError('Ouverture du dossier annuel impossible : '+headerError.message);setSaving(false);return;}
    const {data:proposal,error:readError}=await supabase.from('school_fee_proposals').select('id,status,proposed_by').eq('school_uuid',profile.school_id).eq('school_year_id',Number(selectedYear)).maybeSingle();
    if(readError||!proposal){setError('Lecture du dossier annuel impossible : '+(readError?.message||'dossier introuvable'));setSaving(false);return;}
    if(proposal.status!=='pending'||proposal.proposed_by!==profile.id){
      setError(proposal.status==='approved'?'Le dossier annuel est déjà validé. Une modification doit être autorisée par le préfet ou le chef d’établissement.':'Ce dossier annuel a été proposé par un autre responsable et ne peut pas être modifié depuis ce compte.');
      setSaving(false);return;
    }
    const {data:existing,error:existingError}=await supabase.from('school_fee_installments').select('id').eq('school_uuid',profile.school_id).eq('school_year_id',Number(selectedYear)).eq('class_id',Number(scheduleClassId)).eq('installment_no',Number(scheduleNumber)).maybeSingle();
    if(existingError){setError('Vérification de la tranche impossible : '+existingError.message);setSaving(false);return;}
    const line={school_uuid:profile.school_id,school_year_id:Number(selectedYear),class_id:Number(scheduleClassId),
      installment_no:Number(scheduleNumber),title:scheduleTitle.trim(),amount:Number(scheduleAmount),due_date:scheduleDueDate,
      status:'pending',proposed_by:profile.id,proposal_id:proposal.id};
    const saveResult=existing
      ? await supabase.from('school_fee_installments').update({title:line.title,amount:line.amount,due_date:line.due_date}).eq('id',existing.id).eq('status','pending')
      : await supabase.from('school_fee_installments').insert(line);
    if(saveResult.error)setError('Enregistrement de la tranche impossible : '+saveResult.error.message);
    else{setNotice(existing?'La tranche existante a été modifiée dans le dossier annuel.':'La tranche a été ajoutée au dossier annuel existant. Vous pouvez continuer à compléter ou corriger ce même dossier.');await loadFinance();}
    setSaving(false);
  }

  function editAnnualFeeLine(schedule){
    if(profile.role!=='comptable'||schedule.status!=='pending')return;
    setScheduleClassId(String(schedule.class_id));
    setScheduleNumber(String(schedule.installment_no));
    setScheduleTitle(schedule.title||'');
    setScheduleAmount(String(schedule.amount||''));
    setScheduleDueDate(schedule.due_date||'');
    setNotice('Tranche chargée dans le formulaire. Modifiez les informations puis enregistrez dans le même dossier annuel.');
    setError('');
  }

  async function approveAnnualFeeProposal(){
    if(!['chef_etablissement','prefet_etudes'].includes(profile.role)||!selectedYear)return;
    setSaving(true);setError('');setNotice('');
    const {data:proposal,error:proposalError}=await supabase.from('school_fee_proposals').select('id,status').eq('school_uuid',profile.school_id).eq('school_year_id',Number(selectedYear)).maybeSingle();
    if(proposalError||!proposal||proposal.status!=='pending'){
      setError('Aucun dossier annuel en attente de validation pour cette année.');setSaving(false);return;
    }
    const pending=installmentSchedules.filter(x=>String(x.school_year_id)===String(selectedYear)&&x.status==='pending');
    if(!pending.length){setError('Le dossier annuel ne contient aucune tranche à valider.');setSaving(false);return;}
    const rows=[];
    for(const schedule of pending){
      const roster=students.filter(s=>String(s.class_id)===String(schedule.class_id)&&String(s.school_year_id)===String(schedule.school_year_id));
      if(!roster.length){setError('Aucun élève inscrit pour la classe '+(classById(schedule.class_id)?.name||schedule.class_id)+'. Vérifiez le dossier avant validation.');setSaving(false);return;}
      roster.forEach(student=>rows.push({
        school_uuid:profile.school_id,student_id:student.id,school_year_id:schedule.school_year_id,
        fee_title:schedule.title+' — tranche '+schedule.installment_no,category:'Frais scolaires',
        amount_due:schedule.amount,currency:'CDF',due_date:schedule.due_date,
        notes:'Échéancier annuel approuvé par le préfet ou le chef d’établissement.',
        created_by:profile.id,installment_schedule_id:schedule.id
      }));
    }
    const {error:chargeError}=await supabase.from('student_fee_charges').upsert(rows,{onConflict:'installment_schedule_id,student_id',ignoreDuplicates:true});
    if(chargeError){setError('Application des frais aux élèves impossible : '+chargeError.message);setSaving(false);return;}
    const now=new Date().toISOString();
    const {error:linesError}=await supabase.from('school_fee_installments').update({status:'approved',approved_by:profile.id,approved_at:now}).eq('proposal_id',proposal.id).eq('status','pending');
    if(linesError){setError('Les frais ont été créés, mais les tranches n’ont pas toutes été marquées comme approuvées : '+linesError.message);setSaving(false);return;}
    const {error:approveError}=await supabase.from('school_fee_proposals').update({status:'approved',approved_by:profile.id,approved_at:now,updated_at:now}).eq('id',proposal.id).eq('status','pending');
    if(approveError){setError('Les tranches ont été traitées, mais le dossier annuel n’a pas pu être validé : '+approveError.message);setSaving(false);return;}
    setNotice('Dossier annuel validé et appliqué à '+rows.length+' élève(s), toutes classes et tranches confondues.');
    await loadFinance();setSaving(false);
  }

  async function recordPayment(e){
    e.preventDefault();
    const charge=chargeById(selectedCharge);
    const amount=Number(paymentAmount);
    if(!canRecordPayments||!charge||!Number.isFinite(amount)||amount<=0){setError('Choisissez une créance et un montant de versement valide.');return;}
    const balance=Number(charge.amount_due)-(paidByCharge.get(charge.id)||0);
    if(amount>balance){setError('Le versement dépasse le solde restant ('+money(balance)+').');return;}
    setSaving(true);setError('');setNotice('');
    const {data:savedPayment,error:saveError}=await supabase.from('student_fee_payments').insert({
      school_uuid:profile.school_id,charge_id:charge.id,student_id:charge.student_id,amount_paid:amount,currency:'CDF',
      payment_method:paymentMethod,transaction_reference:paymentReference.trim()||null,status:profile.role==='percepteur'?'confirmed':'pending',
      received_by:profile.id,note:paymentNote.trim()||null
    }).select('id,charge_id,student_id,amount_paid,currency,payment_method,transaction_reference,payment_date,status,received_by').single();
    if(saveError)setError('Enregistrement du versement impossible : '+saveError.message);
    else{setNotice(profile.role==='percepteur'?'Paiement reçu et validé. Le reçu va être imprimé.':'Versement enregistré en attente des validations du comptable et du préfet.');if(profile.role==='percepteur'&&savedPayment)printReceipt(savedPayment);setPaymentAmount('');setPaymentReference('');setPaymentNote('');await loadFinance();}
    setSaving(false);
  }

  async function submitCashRemittance(e){
    e.preventDefault();
    const amount=Number(remittanceAmount);
    if(profile.role!=='percepteur'||!Number.isFinite(amount)||amount<=0||!remittancePeriodFrom||!remittancePeriodTo||remittancePeriodTo<remittancePeriodFrom){setError('Saisissez un montant valide et une période de remise cohérente.');return;}
    setSaving(true);setError('');setNotice('');
    const {error:saveError}=await supabase.from('cash_remittances').insert({school_uuid:profile.school_id,submitted_by:profile.id,amount_declared:amount,currency:'CDF',period_from:remittancePeriodFrom,period_to:remittancePeriodTo,note:remittanceNote.trim()||null});
    if(saveError)setError('Création du bordereau impossible : '+saveError.message);
    else{setNotice('Bordereau de remise transmis au comptable pour la période du '+new Date(remittancePeriodFrom+'T00:00:00').toLocaleDateString('fr-FR')+' au '+new Date(remittancePeriodTo+'T00:00:00').toLocaleDateString('fr-FR')+'.');setRemittanceAmount('');setRemittanceNote('');await loadFinance();}
    setSaving(false);
  }

  async function recordRemittanceAction(remittance,actionType){
    const allowed=(actionType==='received'&&profile.role==='comptable')||(actionType==='validated'&&profile.role==='chef_etablissement');
    if(!allowed)return;
    const received=remittanceActions.find(a=>a.remittance_id===remittance.id&&a.action_type==='received');
    if(actionType==='validated'&&!received){setError('Le comptable doit d’abord confirmer la réception des fonds.');return;}
    setSaving(true);setError('');setNotice('');
    const payload={school_uuid:profile.school_id,remittance_id:remittance.id,action_type:actionType,action_by:profile.id};
    if(actionType==='received'){
      const actual=Number(receivedAmounts[remittance.id]??remittance.amount_declared);
      if(!Number.isFinite(actual)||actual<0){setError('Saisissez le montant réellement reçu par le comptable.');setSaving(false);return;}
      payload.amount_received=actual;
    }
    const {error:saveError}=await supabase.from('cash_remittance_actions').insert(payload);
    if(saveError)setError('Validation de la remise impossible : '+saveError.message);
    else{setNotice(actionType==='received'?'Réception des fonds confirmée.':'Remise validée par le chef d’établissement.');await loadFinance();}
    setSaving(false);
  }

  async function approvePayment(payment){
    if(!canApprove||payment.status!=='pending')return;
    if(payment.received_by===profile.id){setError('La personne qui a encaissé ce versement ne peut pas le valider.');return;}
    const field=profile.role==='comptable'?'accountant_approved_by':'head_approved_by';
    setSaving(true);setError('');setNotice('');
    const {error:approvalError}=await supabase.from('student_fee_payments').update({[field]:profile.id}).eq('id',payment.id).eq('school_uuid',profile.school_id);
    if(approvalError)setError('Validation impossible : '+approvalError.message);
    else{setNotice('Votre validation a été enregistrée. Le versement ne sera confirmé qu’après la validation de l’autre responsable.');await loadFinance();}
    setSaving(false);
  }

  function printReceipt(payment){
    const charge=charges.find(c=>c.id===payment.charge_id);
    const student=studentById(payment.student_id);
    const alreadyPaid=confirmedPayments.filter(p=>p.charge_id===payment.charge_id&&p.id!==payment.id).reduce((s,p)=>s+Number(p.amount_paid),0);
    printWorkspaceReport({schoolName:school?.name||'Établissement scolaire',logoUrl:school?.logo_url||'',title:payment.status==='confirmed'?'REÇU DE VERSEMENT — VALIDÉ':'REÇU DE VERSEMENT — EN ATTENTE DE VALIDATION',
      subtitle:'Référence : '+payment.id+' · '+new Date(payment.payment_date).toLocaleString('fr-FR'),
      headers:['Élève','Matricule','Frais concernés','Montant reçu','Mode','Référence transaction','Statut'],
      rows:[[fullName(student),student?.matricule||'—',charge?.fee_title||'Frais scolaires',money(payment.amount_paid),payment.payment_method,payment.transaction_reference||'—',payment.status==='confirmed'?'Validé par le percepteur':'En attente de double validation']],
      signatureBlocks:['Le percepteur','Le payeur']});
  }

  function printFinancialReport(){
    const rows=reportPayments.map((p,i)=>{const s=studentById(p.student_id);const ch=charges.find(c=>c.id===p.charge_id);return [i+1,new Date(p.payment_date).toLocaleDateString('fr-FR'),fullName(s),s?.matricule||'—',ch?.fee_title||'—',money(p.amount_paid),p.payment_method,p.transaction_reference||'—'];});
    printWorkspaceReport({schoolName:school?.name||'Établissement scolaire',logoUrl:school?.logo_url||'',title:'RAPPORT DES RECETTES SCOLAIRES',
      subtitle:'Période du '+new Date(dateFrom+'T00:00:00').toLocaleDateString('fr-FR')+' au '+new Date(dateTo+'T00:00:00').toLocaleDateString('fr-FR')+' · '+(yearClasses.find(c=>String(c.id)===String(selectedClass))?.name||'Toutes les classes'),
      headers:['N°','Date','Élève','Matricule','Motif','Montant','Mode','Référence'],rows,
      signatureBlocks:['Le comptable','Le Chef d’établissement']});
  }

  function printStudentFeeStatement(){
    const rows=[];
    let totalDuePrint=0,totalPaidPrint=0,totalBalancePrint=0;
    classStudents.forEach((student,index)=>{
      const studentCharges=visibleCharges.filter(c=>String(c.student_id)===String(student.id));
      if(!studentCharges.length){rows.push([index+1,fullName(student),student.matricule||'—',classById(student.class_id)?.name||'—','Aucun frais','—','0 CDF','0 CDF','0 CDF','—']);return;}
      studentCharges.forEach((charge,chargeIndex)=>{
        const paid=paidByCharge.get(charge.id)||0,due=Number(charge.amount_due||0),balance=Math.max(0,due-paid);
        const history=confirmedPayments.filter(p=>p.charge_id===charge.id).map(p=>formatPaymentDate(p.payment_date)+' : '+money(p.amount_paid)+(p.transaction_reference?' ('+p.transaction_reference+')':'')).join(' ; ')||'Aucun versement confirmé';
        totalDuePrint+=due;totalPaidPrint+=paid;totalBalancePrint+=balance;
        rows.push([chargeIndex===0?index+1:'',chargeIndex===0?fullName(student):'',chargeIndex===0?(student.matricule||'—'):'',chargeIndex===0?(classById(student.class_id)?.name||'—'):'',charge.fee_title,charge.due_date?new Date(charge.due_date+'T00:00:00').toLocaleDateString('fr-FR'):'—',money(due),money(paid),money(balance),history]);
      });
    });
    rows.push(['','','','','TOTAL','','',money(totalDuePrint),money(totalPaidPrint),money(totalBalancePrint)]);
    printWorkspaceReport({schoolName:school?.name||'Établissement scolaire',logoUrl:school?.logo_url||'',title:'ÉTAT DES FRAIS SCOLAIRES PAR ÉLÈVE',
      subtitle:'Année scolaire : '+(years.find(y=>String(y.id)===String(selectedYear))?.name||'Toutes les années')+' · '+(selectedClass?classById(selectedClass)?.name||'Classe sélectionnée':'Toutes les classes')+' · Édité le '+new Date().toLocaleString('fr-FR'),
      headers:['N°','Élève','Matricule','Classe','Frais / tranche','Échéance','Dû','Payé','Reste','Historique des versements confirmés'],rows,orientation:'landscape',signatureBlocks:['Le Comptable','Le Chef d’établissement']});
  }

  const statusLabel=p=>p.status==='confirmed'?'Confirmé':p.status==='rejected'?'Rejeté':'En attente';
  return <section style={styles.panel}>
    <div style={styles.panelTitle}><div><h2>Comptabilité scolaire</h2><p>Frais par élève, encaissements, double validation et rapports des recettes.</p></div>
      <button type="button" onClick={loadFinance} disabled={loading} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
    {error&&<p style={styles.error}>{error}</p>}{notice&&<p style={styles.notice}><CheckCircle2 size={17}/> {notice}</p>}
    {loading?<p style={styles.muted}>Chargement des données financières...</p>:<>
      <div style={styles.formGrid}>
        <div style={styles.field}><label style={styles.label}>Année scolaire</label><select style={styles.textInput} value={selectedYear} onChange={e=>{setSelectedYear(e.target.value);setSelectedClass('');setSelectedStudent('');}}><option value="">Toutes les années</option>{years.map(y=><option key={y.id} value={y.id}>{y.name}{y.is_current?' (en cours)':''}</option>)}</select></div>
        <div style={styles.field}><label style={styles.label}>Classe</label><select style={styles.textInput} value={selectedClass} onChange={e=>{setSelectedClass(e.target.value);setSelectedStudent('');}}><option value="">Toutes les classes</option>{yearClasses.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(135px,1fr))',gap:10,margin:'14px 0'}}>
        <article style={{...styles.planCard,background:'#101827',color:'#fff'}}><span style={{fontSize:11,opacity:.8}}>Frais enregistrés</span><strong style={{fontSize:19}}>{money(totalDue)}</strong></article>
        <article style={{...styles.planCard,background:'#101827',color:'#fff'}}><span style={{fontSize:11,opacity:.8}}>Versements confirmés</span><strong style={{fontSize:19}}>{money(totalPaid)}</strong></article>
        <article style={{...styles.planCard,background:'#101827',color:'#fff'}}><span style={{fontSize:11,opacity:.8}}>Solde restant</span><strong style={{fontSize:19}}>{money(Math.max(0,totalDue-totalPaid))}</strong></article>
{profile.role!=='percepteur'&&        <article style={{...styles.planCard,background:'#101827',color:'#fff'}}><span style={{fontSize:11,opacity:.8}}>Versements à valider</span><strong style={{fontSize:19}}>{pendingPayments.length}</strong></article>}
      </div>

      {profile.role==='percepteur'&&<article style={{...styles.planCard,border:'1px solid #fecaca'}}>
        <h3 style={{marginTop:0}}>Alertes des tranches en retard ({overdueCharges.length})</h3>
        {!overdueCharges.length?<p style={styles.planDescription}>Aucune échéance impayée n’est en retard pour les filtres choisis.</p>:<>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',marginBottom:10}}>
            <input type="search" value={overdueSearch} onChange={e=>{setOverdueSearch(e.target.value);setOverduePage(1);}} placeholder="Rechercher élève, matricule, classe ou frais..." style={{...styles.textInput,flex:'1 1 230px'}}/>
            <span style={styles.planDescription}>{filteredOverdue.length} résultat(s)</span>
          </div>
          <div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:720,borderCollapse:'collapse',fontSize:12}}>
            <thead><tr>{['Élève','Classe','Frais','Échéance','Attendu','Payé','Reste'].map(h=><th key={h} style={{textAlign:'left',padding:8,borderBottom:'2px solid #fee2e2',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
            <tbody>{visibleOverdue.map(c=>{const student=studentById(c.student_id);const paid=paidByCharge.get(c.id)||0;const balance=Math.max(0,Number(c.amount_due||0)-paid);return <tr key={c.id}>
              <td style={{padding:8,borderBottom:'1px solid #fee2e2'}}>{fullName(student)}<small style={{display:'block',color:'#64748b'}}>{student?.matricule||'Sans matricule'}</small></td>
              <td style={{padding:8,borderBottom:'1px solid #fee2e2'}}>{classById(student?.class_id)?.name||'—'}</td>
              <td style={{padding:8,borderBottom:'1px solid #fee2e2'}}>{c.fee_title}</td>
              <td style={{padding:8,borderBottom:'1px solid #fee2e2',whiteSpace:'nowrap'}}>{new Date(c.due_date+'T00:00:00').toLocaleDateString('fr-FR')}</td>
              <td style={{padding:8,borderBottom:'1px solid #fee2e2',whiteSpace:'nowrap'}}>{money(c.amount_due)}</td>
              <td style={{padding:8,borderBottom:'1px solid #fee2e2',whiteSpace:'nowrap'}}>{money(paid)}</td>
              <td style={{padding:8,borderBottom:'1px solid #fee2e2',whiteSpace:'nowrap',fontWeight:800,color:'#991b1b'}}>{money(balance)}</td>
            </tr>;})}</tbody>
          </table></div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,marginTop:10}}>
            <span style={styles.planDescription}>Page {Math.min(overduePage,overduePages)} / {overduePages}</span>
            <div style={{display:'flex',gap:6}}><button type="button" disabled={overduePage<=1} onClick={()=>setOverduePage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type="button" disabled={overduePage>=overduePages} onClick={()=>setOverduePage(p=>Math.min(overduePages,p+1))} style={styles.secondaryButton}>Suivant</button></div>
          </div>
        </>}
      </article>}

      <details style={{border:'1px solid #dbe3ee',borderRadius:12,margin:'10px 0',background:'#fff',overflow:'hidden'}}>
        <summary style={{cursor:'pointer',padding:'14px 16px',fontWeight:700,color:'#123b70',background:'#f8fafc',listStyle:'none'}}>1. Calendrier des tranches par classe et option <span style={{float:'right'}}>⌄</span></summary>
        <div style={{padding:14}}>{(canProposeInstallments||profile.role==='chef_etablissement')&&<article style={styles.planCard}>
        
        <p style={styles.planDescription}>Un seul dossier annuel est autorisé par établissement et par année scolaire. Le comptable peut y ajouter ou modifier les tranches de toutes les classes et options tant que le dossier reste en attente. Le préfet des études ou le Chef d’établissement valide l’ensemble du dossier.</p>
        {(()=>{const dossier=annualFeeProposals.find(p=>String(p.school_year_id)===String(selectedYear));return <div style={styles.planCard}><strong>Dossier annuel — {years.find(y=>String(y.id)===String(selectedYear))?.name||'Année sélectionnée'}</strong><p style={styles.planDescription}>{dossier?(dossier.status==='approved'?'Dossier validé':dossier.status==='rejected'?'Dossier rejeté':'Dossier en attente de validation'):'Aucun dossier créé pour cette année.'}</p></div>;})()}
        {canProposeInstallments&&<form onSubmit={proposeInstallment}>
          <div style={styles.formGrid}>
            <div style={styles.field}><label style={styles.label}>Classe / option</label><select required style={styles.textInput} value={scheduleClassId} onChange={e=>setScheduleClassId(e.target.value)}><option value="">Choisir une classe</option>{yearClasses.map(cl=><option key={cl.id} value={cl.id}>{cl.name}{cl.option?' · '+cl.option:''}</option>)}</select></div>
            <div style={styles.field}><label style={styles.label}>Numéro de tranche</label><select style={styles.textInput} value={scheduleNumber} onChange={e=>setScheduleNumber(e.target.value)}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n}{n===1?'re':'e'} tranche</option>)}</select></div>
            <div style={styles.field}><label style={styles.label}>Intitulé</label><input required style={styles.textInput} value={scheduleTitle} onChange={e=>setScheduleTitle(e.target.value)}/></div>
            <div style={styles.field}><label style={styles.label}>Montant par élève (CDF)</label><input required type="number" min="1" step="0.01" style={styles.textInput} value={scheduleAmount} onChange={e=>setScheduleAmount(e.target.value)}/></div>
            <div style={styles.field}><label style={styles.label}>Date limite</label><input required type="date" style={styles.textInput} value={scheduleDueDate} onChange={e=>setScheduleDueDate(e.target.value)}/></div>
          </div>
          <button type="submit" disabled={saving||!!(annualFeeProposals.find(p=>String(p.school_year_id)===String(selectedYear))&&annualFeeProposals.find(p=>String(p.school_year_id)===String(selectedYear)).status!=='pending')} style={styles.primaryButton}>{installmentSchedules.some(x=>String(x.school_year_id)===String(selectedYear))?'Ajouter / modifier dans le dossier annuel':'Créer le dossier annuel et ajouter la tranche'}</button>
        </form>}
        {['chef_etablissement','prefet_etudes'].includes(profile.role)&&annualFeeProposals.some(p=>String(p.school_year_id)===String(selectedYear)&&p.status==='pending')&&<button type="button" disabled={saving} onClick={approveAnnualFeeProposal} style={styles.primaryButton}>Valider et appliquer le dossier annuel aux élèves</button>}
        {profile.role==='percepteur'&&<p style={styles.planDescription}>Consultation uniquement : les tranches approuvées sont visibles sans possibilité de création ni de modification.</p>}
        {visibleSchedules.length>0&&<div style={{marginTop:12}}>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',marginBottom:10}}>
            <input type="search" value={scheduleSearch} onChange={e=>{setScheduleSearch(e.target.value);setSchedulePage(1);}} placeholder="Rechercher classe, option, intitulé ou statut..." style={{...styles.textInput,flex:'1 1 240px'}}/>
            <span style={styles.planDescription}>{visibleSchedules.length} tranche(s)</span>
          </div>
          <div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:680,borderCollapse:'collapse',fontSize:12}}>
            <thead><tr>{['Classe / option','Tranche','Intitulé','Montant / élève','Échéance','État',...(canProposeInstallments?['Action']:[])].map(h=><th key={h} style={{textAlign:'left',padding:8,borderBottom:'2px solid #dbe3ee',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
            <tbody>{pagedSchedules.map(schedule=>{const cl=classById(schedule.class_id);return <tr key={schedule.id}>
              <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{cl?.name||'Classe'}{cl?.option?' · '+cl.option:''}</td>
              <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{schedule.installment_no}{schedule.installment_no===1?'re':'e'}</td>
              <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{schedule.title}</td>
              <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{money(schedule.amount)}</td>
              <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{new Date(schedule.due_date+'T00:00:00').toLocaleDateString('fr-FR')}</td>
              <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}><span style={schedule.status==='approved'?styles.activeBadge:schedule.status==='rejected'?styles.inactiveBadge:styles.pendingBadge}>{schedule.status==='approved'?'Approuvée':schedule.status==='rejected'?'Rejetée':'En attente du préfet'}</span></td>
              {canProposeInstallments&&<td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{schedule.status==='pending'?<button type="button" onClick={()=>editAnnualFeeLine(schedule)} style={styles.secondaryButton}>Modifier</button>:'—'}</td>}
            </tr>;})}</tbody>
          </table></div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,marginTop:10}}>
            <span style={styles.planDescription}>Page {Math.min(schedulePage,schedulePages)} / {schedulePages}</span>
            <div style={{display:'flex',gap:6}}><button type="button" disabled={schedulePage<=1} onClick={()=>setSchedulePage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type="button" disabled={schedulePage>=schedulePages} onClick={()=>setSchedulePage(p=>Math.min(schedulePages,p+1))} style={styles.secondaryButton}>Suivant</button></div>
          </div>
        </div>}
        {visibleSchedules.length===0&&<p style={styles.planDescription}>{scheduleSearch?'Aucune tranche ne correspond à la recherche.':'Aucune tranche '+(profile.role==='percepteur'?'approuvée':'enregistrée')+' pour cette année scolaire.'}</p>}
        </article>}</div>
      </details>
      {['chef_etablissement','prefet_etudes'].includes(profile.role)&&<details style={{border:'1px solid #dbe3ee',borderRadius:12,margin:'10px 0',background:'#fff',overflow:'hidden'}}>
        <summary style={{cursor:'pointer',padding:'14px 16px',fontWeight:700,color:'#123b70',background:'#f8fafc',listStyle:'none'}}>2. Fixer des frais particuliers pour un élève <span style={{float:'right'}}>⌄</span></summary>
        <div style={{padding:14}}>{canCreateCharges?<article style={styles.planCard}>
        <p style={styles.planDescription}>Cet espace permet au Préfet des études ou au Chef d’établissement de fixer des frais particuliers pour un élève. Le comptable peut proposer les frais et contrôler les montants. Le percepteur consulte uniquement les frais approuvés et enregistre les paiements réellement reçus.</p>
        <form onSubmit={createCharge}>
          <div style={styles.field}><label style={styles.label}>Élève</label><select required style={styles.textInput} value={selectedStudent} onChange={e=>setSelectedStudent(e.target.value)}><option value="">Choisir un élève</option>{classStudents.map(s=><option key={s.id} value={s.id}>{fullName(s)} — {s.matricule||'Sans matricule'}{classById(s.class_id)?.name?' · '+classById(s.class_id).name:''}</option>)}</select></div>
          <div style={styles.formGrid}>
            <div style={styles.field}><label style={styles.label}>Intitulé des frais</label><input style={styles.textInput} value={feeTitle} onChange={e=>setFeeTitle(e.target.value)} required placeholder="Minerval, inscription..."/></div>
            <div style={styles.field}><label style={styles.label}>Catégorie</label><input style={styles.textInput} value={feeCategory} onChange={e=>setFeeCategory(e.target.value)} placeholder="Frais scolaires"/></div>
            <div style={styles.field}><label style={styles.label}>Montant (CDF)</label><input type="number" min="1" step="0.01" style={styles.textInput} value={feeAmount} onChange={e=>setFeeAmount(e.target.value)} required/></div>
            <div style={styles.field}><label style={styles.label}>Date limite (facultative)</label><input type="date" style={styles.textInput} value={feeDueDate} onChange={e=>setFeeDueDate(e.target.value)}/></div>
          </div>
          <div style={styles.field}><label style={styles.label}>Observation</label><input style={styles.textInput} value={feeNote} onChange={e=>setFeeNote(e.target.value)} placeholder="Précision facultative"/></div>
          <button type="submit" disabled={saving||!selectedStudent} style={styles.primaryButton}><Plus size={16}/> Valider la fixation des frais</button>
        </form>
      </article>:<p style={styles.planDescription}>La fixation des frais particuliers est réservée à la direction. Le percepteur ne fixe pas les frais : il enregistre uniquement les paiements reçus.</p>}</div>
      </details>}
      {profile.role==='percepteur'&&<details style={{border:'1px solid #dbe3ee',borderRadius:12,margin:'10px 0',background:'#fff',overflow:'hidden'}}>
        <summary style={{cursor:'pointer',padding:'14px 16px',fontWeight:700,color:'#123b70',background:'#f8fafc',listStyle:'none'}}>3. Enregistrer un versement <span style={{float:'right'}}>⌄</span></summary>
        <div style={{padding:14}}>{canRecordPayments&&<article style={styles.planCard}>
        
        <form onSubmit={recordPayment}>
          <div style={styles.field}>
            <label style={styles.label}>Comment rechercher l’élève ?</label>
            <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:8}}>
              <button type="button" onClick={()=>{setPaymentSearchMode('individual');setPaymentStudentSearch('');setPaymentClassId('');setPaymentStudentId('');setSelectedCharge('');setPaymentAmount('');}}
                style={paymentSearchMode==='individual'?styles.primaryButton:styles.secondaryButton}>Recherche individuelle</button>
              <button type="button" onClick={()=>{setPaymentSearchMode('class');setPaymentStudentSearch('');setPaymentClassId('');setPaymentStudentId('');setSelectedCharge('');setPaymentAmount('');}}
                style={paymentSearchMode==='class'?styles.primaryButton:styles.secondaryButton}>Par classe et option</button>
            </div>
          </div>
          {paymentSearchMode==='individual'?<>
            <div style={styles.field}><label style={styles.label}>Nom, post-nom, prénom ou matricule</label>
              <input style={styles.textInput} value={paymentStudentSearch} onChange={e=>{
                const query=e.target.value;
                const normalizedQuery=query.trim().toLocaleLowerCase('fr');
                const matches=students.filter(st=>String(st.school_year_id)===String(selectedYear)&&normalizedQuery&&[fullName(st),st.matricule].filter(Boolean).some(v=>String(v).toLocaleLowerCase('fr').includes(normalizedQuery)));
                setPaymentStudentSearch(query);
                setPaymentStudentId(matches.length===1?String(matches[0].id):'');
                setSelectedCharge('');
                setPaymentAmount('');
              }}
                placeholder="Saisir le nom ou le matricule de l’élève"/></div>
            {paymentStudentSearch.trim()&&<div style={styles.field}><label style={styles.label}>Résultats de recherche</label>
              <select style={styles.textInput} value={paymentStudentId} onChange={e=>{setPaymentStudentId(e.target.value);setSelectedCharge('');setPaymentAmount('');}}>
                <option value="">Choisir l’élève</option>{paymentStudentCandidates.map(st=><option key={st.id} value={st.id}>{fullName(st)} · {st.matricule||'Sans matricule'} · {classById(st.class_id)?.name||'Classe non précisée'}</option>)}
              </select>
              {!paymentStudentCandidates.length&&<p style={styles.muted}>Aucun élève inscrit ne correspond à cette recherche pour l’année scolaire sélectionnée.</p>}
            </div>}
          </>:<>
            <div style={styles.field}><label style={styles.label}>Classe et option</label>
              <select style={styles.textInput} value={paymentClassId} onChange={e=>{setPaymentClassId(e.target.value);setPaymentStudentId('');setSelectedCharge('');setPaymentAmount('');}}>
                <option value="">Choisir une classe / option</option>{yearClasses.map(cl=><option key={cl.id} value={cl.id}>{cl.name}{cl.option?' · '+cl.option:''}</option>)}
              </select>
            </div>
            {paymentClassId&&<div style={styles.field}><label style={styles.label}>Élève de cette classe</label>
              <select style={styles.textInput} value={paymentStudentId} onChange={e=>{setPaymentStudentId(e.target.value);setSelectedCharge('');setPaymentAmount('');}}>
                <option value="">Choisir un élève</option>{paymentStudentCandidates.map(st=><option key={st.id} value={st.id}>{fullName(st)} · {st.matricule||'Sans matricule'}</option>)}
              </select>
              {!paymentStudentCandidates.length&&<p style={styles.muted}>Aucun élève inscrit dans cette classe pour l’année sélectionnée.</p>}
            </div>}
          </>}
          {paymentStudentId&&<div style={styles.planCard}>
            {(()=>{const st=studentById(paymentStudentId);return <><strong>{fullName(st)}</strong><p style={styles.planDescription}>Matricule : {st?.matricule||'—'} · Classe : {classById(st?.class_id)?.name||'Non précisée'}</p></>;})()}
            <label style={styles.label}>Frais à payer</label>
            <select style={styles.textInput} required value={selectedCharge} onChange={e=>{setSelectedCharge(e.target.value);setPaymentAmount('');}}>
              <option value="">Choisir une créance</option>{paymentStudentCharges.map(c=><option key={c.id} value={c.id}>{c.fee_title} · Dû {money(c.amount_due)} · Payé {money(paidByCharge.get(c.id)||0)} · Solde {money(Number(c.amount_due)-(paidByCharge.get(c.id)||0))}</option>)}
            </select>
            {!paymentStudentCharges.length&&<p style={styles.muted}>Aucune créance impayée n’est enregistrée pour cet élève. Le percepteur ne peut pas enregistrer un paiement sans frais préalablement établis.</p>}
          </div>}
          <div style={styles.formGrid}>
            <div style={styles.field}><label style={styles.label}>Montant reçu (CDF)</label><input type="number" min="1" step="0.01" style={styles.textInput} value={paymentAmount} onChange={e=>setPaymentAmount(e.target.value)} required/></div>
            <div style={styles.field}><label style={styles.label}>Mode de paiement</label><select style={styles.textInput} value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}><option value="cash">Espèces</option><option value="mpesa">M-Pesa</option><option value="airtel_money">Airtel Money</option><option value="orange_money">Orange Money</option><option value="bank">Banque</option><option value="other">Autre</option></select></div>
          </div>
          <div style={styles.field}><label style={styles.label}>Référence de transaction (facultative)</label><input style={styles.textInput} value={paymentReference} onChange={e=>setPaymentReference(e.target.value)} placeholder="Code de transaction mobile money"/></div>
          <div style={styles.field}><label style={styles.label}>Note</label><input style={styles.textInput} value={paymentNote} onChange={e=>setPaymentNote(e.target.value)} placeholder="Observation facultative"/></div>
          <button type="submit" disabled={saving||!selectedCharge||!paymentStudentId} style={styles.primaryButton}>Enregistrer le versement</button>
        </form>
        <p style={styles.planDescription}>{profile.role==='percepteur'?'Le percepteur valide immédiatement chaque somme effectivement reçue. Le reçu est disponible après enregistrement.':'Les versements enregistrés par le comptable ou le préfet restent en attente des validations requises.'}</p>
      </article>}</div>
      </details>}
      {profile.role!=='percepteur'&&<details style={{border:'1px solid #dbe3ee',borderRadius:12,margin:'10px 0',background:'#fff',overflow:'hidden'}}>
        <summary style={{cursor:'pointer',padding:'14px 16px',fontWeight:700,color:'#123b70',background:'#f8fafc',listStyle:'none'}}>4. Validation des versements <span style={{float:'right'}}>⌄</span></summary>
        <div style={{padding:14}}><article style={styles.planCard}>
        
        {!canApprove?<p style={styles.planDescription}>La validation est réservée au chef d’établissement et au comptable.</p>:pendingPayments.length===0?<div style={styles.empty}>Aucun versement en attente pour les filtres choisis.</div>:<>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',marginBottom:10}}>
            <input type="search" value={pendingSearch} onChange={e=>{setPendingSearch(e.target.value);setPendingPage(1);}} placeholder="Rechercher élève, frais, matricule ou référence..." style={{...styles.textInput,flex:'1 1 230px'}}/>
            <span style={styles.planDescription}>{filteredPending.length} versement(s)</span>
          </div>
          <div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:900,borderCollapse:'collapse',fontSize:12}}>
            <thead><tr>{['Élève / frais','Date','Montant','Mode','Référence','Chef','Comptable','Actions'].map(h=><th key={h} style={{textAlign:'left',padding:8,borderBottom:'2px solid #dbe3ee',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
            <tbody>{visiblePending.map(p=>{const student=studentById(p.student_id);const charge=charges.find(c=>c.id===p.charge_id);const isDirection=['chef_etablissement','prefet_etudes'].includes(profile.role);const mine=isDirection?p.head_approved_by:p.accountant_approved_by;const other=isDirection?p.accountant_approved_by:p.head_approved_by;return <tr key={p.id}>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}><strong>{fullName(student)}</strong><small style={{display:'block',color:'#64748b'}}>{charge?.fee_title||'Frais scolaires'} · {student?.matricule||'Sans matricule'}</small></td>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap'}}>{new Date(p.payment_date).toLocaleString('fr-FR')}</td>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap',fontWeight:700}}>{money(p.amount_paid)}</td>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{({cash:'Espèces',mpesa:'M-Pesa',airtel_money:'Airtel Money',orange_money:'Orange Money',bank:'Banque',other:'Autre',salary_deduction:'Retenue sur salaire'})[p.payment_method]||p.payment_method}</td>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{p.transaction_reference||'—'}</td>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{p.head_approved_by?'Validé':'En attente'}</td>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{p.accountant_approved_by?'Validé':'En attente'}</td>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0',minWidth:190}}>
                {mine?<span style={styles.activeBadge}>Votre validation est déjà enregistrée</span>:!other&&p.received_by===profile.id?<span style={{...styles.error,display:'block'}}>Une autre personne doit valider.</span>:<button type="button" disabled={saving||!!mine} onClick={()=>approvePayment(p)} style={styles.primaryButton}>Valider</button>}
                <button type="button" onClick={()=>printReceipt(p)} style={{...styles.secondaryButton,marginTop:5}}>Imprimer le reçu provisoire</button>
              </td>
            </tr>;})}</tbody>
          </table></div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,marginTop:10}}>
            <span style={styles.planDescription}>Page {Math.min(pendingPage,pendingPages)} / {pendingPages}</span>
            <div style={{display:'flex',gap:6}}><button type="button" disabled={pendingPage<=1} onClick={()=>setPendingPage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type="button" disabled={pendingPage>=pendingPages} onClick={()=>setPendingPage(p=>Math.min(pendingPages,p+1))} style={styles.secondaryButton}>Suivant</button></div>
          </div>
        </>}
      </article></div>
      </details>}
      {profile.role==='percepteur'&&<details style={{border:'1px solid #dbe3ee',borderRadius:12,margin:'10px 0',background:'#fff',overflow:'hidden'}}>
        <summary style={{cursor:'pointer',padding:'14px 16px',fontWeight:700,color:'#123b70',background:'#f8fafc',listStyle:'none'}}>5. Bordereau de remise des fonds <span style={{float:'right'}}>⌄</span></summary>
        <div style={{padding:14}}>{profile.role==='percepteur'&&<article style={styles.planCard}>
        
        <p style={styles.planDescription}>Déclarez la totalité des fonds encaissés et indiquez la période concernée : fin de journée, après 2 ou 3 jours, ou fin de semaine selon l’organisation de l’école. Le comptable confirme le montant réellement reçu, puis le préfet supervise et valide la remise.</p>
        <form onSubmit={submitCashRemittance}>
          <div style={styles.formGrid}><div style={styles.field}><label style={styles.label}>Période des encaissements — du</label><input type="date" required style={styles.textInput} value={remittancePeriodFrom} onChange={e=>setRemittancePeriodFrom(e.target.value)}/></div><div style={styles.field}><label style={styles.label}>Au</label><input type="date" required min={remittancePeriodFrom} style={styles.textInput} value={remittancePeriodTo} onChange={e=>setRemittancePeriodTo(e.target.value)}/></div></div>
          <div style={styles.field}><label style={styles.label}>Montant total à remettre (CDF)</label><input type="number" min="1" step="0.01" required style={styles.textInput} value={remittanceAmount} onChange={e=>setRemittanceAmount(e.target.value)}/></div>
          <div style={styles.field}><label style={styles.label}>Observation</label><input style={styles.textInput} value={remittanceNote} onChange={e=>setRemittanceNote(e.target.value)} placeholder="Référence ou précision facultative"/></div>
          <button type="submit" disabled={saving||!remittanceAmount} style={styles.primaryButton}>Transmettre le bordereau</button>
        </form>
      </article>}</div>
      </details>}
      <details style={{border:'1px solid #dbe3ee',borderRadius:12,margin:'10px 0',background:'#fff',overflow:'hidden'}}>
        <summary style={{cursor:'pointer',padding:'14px 16px',fontWeight:700,color:'#123b70',background:'#f8fafc',listStyle:'none'}}>6. Suivi des remises de fonds <span style={{float:'right'}}>⌄</span></summary>
        <div style={{padding:14}}>{(profile.role==='comptable'||profile.role==='chef_etablissement'||profile.role==='percepteur')&&<article style={styles.planCard}>
        
        {!remittances.length?<div style={styles.empty}>Aucun bordereau de remise enregistré.</div>:<>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',marginBottom:10}}>
            <input type="search" value={remittanceSearch} onChange={e=>{setRemittanceSearch(e.target.value);setRemittancePage(1);}} placeholder="Rechercher bordereau, percepteur, montant ou observation..." style={{...styles.textInput,flex:'1 1 250px'}}/>
            <span style={styles.planDescription}>{filteredRemittances.length} bordereau(x)</span>
          </div>
          <div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:980,borderCollapse:'collapse',fontSize:12}}>
            <thead><tr>{['Bordereau / période','Transmis par','Déclaré','Reçu confirmé','Écart','État','Actions / détails'].map(h=><th key={h} style={{textAlign:'left',padding:8,borderBottom:'2px solid #dbe3ee',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
            <tbody>{visibleRemittances.map(r=>{
              const received=remittanceActions.find(a=>a.remittance_id===r.id&&a.action_type==='received');
              const validated=remittanceActions.find(a=>a.remittance_id===r.id&&a.action_type==='validated');
              const difference=received?Number(received.amount_received)-Number(r.amount_declared):null;
              return <tr key={r.id}>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap'}}><strong>{r.id.slice(0,8)}</strong><small style={{display:'block',color:'#64748b'}}>Du {r.period_from?new Date(r.period_from+'T00:00:00').toLocaleDateString('fr-FR'):'—'} au {r.period_to?new Date(r.period_to+'T00:00:00').toLocaleDateString('fr-FR'):'—'}</small><small style={{display:'block',color:'#64748b'}}>Transmis le {new Date(r.created_at).toLocaleString('fr-FR')}</small></td>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{remittanceActorName(r.submitted_by)}</td>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap',fontWeight:700}}>{money(r.amount_declared)}</td>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap'}}>{received?money(received.amount_received):'En attente'}</td>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap',fontWeight:700,color:difference===null?'#64748b':difference===0?'#15803d':'#b45309'}}>{difference===null?'—':money(difference)}</td>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}><span style={validated?styles.activeBadge:styles.pendingBadge}>{validated?'Validée':received?'Contrôlée':'En attente'}</span></td>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0',minWidth:260}}>
                  {profile.role==='comptable'&&!received&&<div style={{minWidth:210}}><label style={{display:'block',fontSize:11,marginBottom:4}}>Montant réellement reçu (CDF)</label><input type="number" min="0" step="0.01" style={styles.textInput} value={receivedAmounts[r.id]??String(r.amount_declared)} onChange={e=>setReceivedAmounts(v=>({...v,[r.id]:e.target.value}))}/><button type="button" disabled={saving} onClick={()=>recordRemittanceAction(r,'received')} style={{...styles.primaryButton,marginTop:5}}>Confirmer les fonds</button></div>}
                  {profile.role==='chef_etablissement'&&received&&!validated&&<button type="button" disabled={saving} onClick={()=>recordRemittanceAction(r,'validated')} style={styles.primaryButton}>Valider définitivement</button>}
                  <details style={{marginTop:6}}><summary style={{cursor:'pointer',color:'#24558a',fontWeight:700}}>Détails et contrôles</summary>
                    <div style={{padding:'7px 0'}}>
                      <p style={styles.planDescription}>Observation : {r.note||'Aucune'}</p>
                      <p style={styles.planDescription}>Percepteur : <strong>{remittanceActorName(r.submitted_by)}</strong></p>
                      {received&&<><p style={styles.planDescription}>Comptable : <strong>{remittanceActorName(received.action_by)}</strong> · Contrôle du {new Date(received.created_at).toLocaleString('fr-FR')}</p><p style={styles.planDescription}>Montant déclaré : {money(r.amount_declared)} · Fonds reçus : {money(received.amount_received)}</p><p style={{...styles.planDescription,color:difference===0?'#15803d':'#b45309'}}>Écart : {money(difference)}{difference!==0?' — À examiner par le Chef d’établissement.':' — Aucun écart.'}</p></>}
                      {validated&&<p style={styles.planDescription}>Validation du Chef d’établissement : <strong>{remittanceActorName(validated.action_by)}</strong> · {new Date(validated.created_at).toLocaleString('fr-FR')}</p>}
                      {profile.role==='percepteur'&&<p style={styles.planDescription}>{received?'Fonds confirmés par le comptable.':'En attente du contrôle comptable.'} {validated?'Remise validée définitivement.':''}</p>}
                    </div>
                  </details>
                </td>
              </tr>;
            })}</tbody>
          </table></div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,marginTop:10}}>
            <span style={styles.planDescription}>Page {Math.min(remittancePage,remittancePages)} / {remittancePages}</span>
            <div style={{display:'flex',gap:6}}><button type="button" disabled={remittancePage<=1} onClick={()=>setRemittancePage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type="button" disabled={remittancePage>=remittancePages} onClick={()=>setRemittancePage(p=>Math.min(remittancePages,p+1))} style={styles.secondaryButton}>Suivant</button></div>
          </div>
        </>}
      </article>}</div>
      </details>
      <details style={{border:'1px solid #dbe3ee',borderRadius:12,margin:'10px 0',background:'#fff',overflow:'hidden'}}>
        <summary style={{cursor:'pointer',padding:'14px 16px',fontWeight:700,color:'#123b70',background:'#f8fafc',listStyle:'none'}}>7. Rapport des recettes <span style={{float:'right'}}>⌄</span></summary>
        <div style={{padding:14}}><article style={styles.planCard}>
        
        <div style={styles.formGrid}>
          <div style={styles.field}><label style={styles.label}>Du</label><input type="date" style={styles.textInput} value={dateFrom} onChange={e=>setDateFrom(e.target.value)}/></div>
          <div style={styles.field}><label style={styles.label}>Au</label><input type="date" style={styles.textInput} value={dateTo} onChange={e=>setDateTo(e.target.value)}/></div>
        </div>
        <p style={styles.planDescription}>{reportPayments.length} versement(s) confirmé(s) · Total : {money(reportPayments.reduce((sum,p)=>sum+Number(p.amount_paid||0),0))}</p>
        <button type="button" onClick={printFinancialReport} style={styles.primaryButton}>Imprimer le rapport des recettes</button>
      </article></div>
      </details>
      {profile.role!=='comptable'&&<details style={{border:'1px solid #dbe3ee',borderRadius:12,margin:'10px 0',background:'#fff',overflow:'hidden'}}>
        <summary style={{cursor:'pointer',padding:'14px 16px',fontWeight:700,color:'#123b70',background:'#f8fafc',listStyle:'none'}}>8. État des frais par élève <span style={{float:'right'}}>⌄</span></summary>
        <div style={{padding:14}}><div style={{display:"flex",justifyContent:"flex-end",marginBottom:10}}><button type="button" onClick={printStudentFeeStatement} disabled={!classStudents.length} style={styles.primaryButton}>Imprimer l’état des frais par élève</button></div><article style={styles.planCard}>
          {!classStudents.length?<div style={styles.empty}>Aucun élève inscrit pour les filtres choisis.</div>:<>
            <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',marginBottom:10}}>
              <input type="search" value={studentFeeSearch} onChange={e=>{setStudentFeeSearch(e.target.value);setStudentFeePage(1);}} placeholder="Rechercher élève, matricule ou classe..." style={{...styles.textInput,flex:'1 1 230px'}}/>
              <span style={styles.planDescription}>{studentFeeRows.length} élève(s)</span>
            </div>
            <div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:760,borderCollapse:'collapse',fontSize:12}}>
              <thead><tr>{['Élève / matricule','Classe','Frais','Total dû','Total payé','Reste','Situation'].map(h=><th key={h} style={{textAlign:'left',padding:8,borderBottom:'2px solid #dbe3ee',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
              <tbody>{visibleStudentFeeRows.map(({student,studentCharges,due,paid,balance})=><tr key={student.id}>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}><strong>{fullName(student)}</strong><small style={{display:'block',color:'#64748b'}}>{student.matricule||'Sans matricule'}</small></td>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{classById(student.class_id)?.name||'—'}</td>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0',textAlign:'center'}}>{studentCharges.length}</td>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap'}}>{money(due)}</td>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap'}}>{money(paid)}</td>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap',fontWeight:800}}>{money(balance)}</td>
                <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}><span style={studentCharges.length?(balance===0?styles.activeBadge:styles.pendingBadge):styles.pendingBadge}>{studentCharges.length?(balance===0?'Soldé':'Solde dû'):'Aucun frais'}</span>
                  <details style={{marginTop:5}}><summary style={{cursor:'pointer',color:'#24558a',fontWeight:700}}>Détail des frais</summary>
                    {!studentCharges.length?<p style={styles.planDescription}>Aucun frais approuvé n’est enregistré pour cet élève. Aucun paiement ne peut être encaissé sans frais approuvés.</p>:
                    <div style={{minWidth:240,padding:'6px 0'}}>{studentCharges.map(c=>{
                      const chargePaid=paidByCharge.get(c.id)||0;
                      const chargeBalance=Math.max(0,Number(c.amount_due||0)-chargePaid);
                      const history=confirmedPayments.filter(p=>p.charge_id===c.id);
                      return <div key={c.id} style={{borderTop:'1px solid #e2e8f0',paddingTop:7,marginTop:7}}>
                        <strong>{c.fee_title}</strong>
                        <p style={styles.planDescription}>Échéance : {c.due_date?new Date(c.due_date+'T00:00:00').toLocaleDateString('fr-FR'):'—'} · Dû : {money(c.amount_due)} · Payé : {money(chargePaid)} · Solde : <strong>{money(chargeBalance)}</strong></p>
                        <p style={styles.planDescription}>Versements confirmés :</p>
                        {!history.length?<p style={styles.planDescription}>Aucun versement confirmé.</p>:history.map(p=><p key={p.id} style={styles.planDescription}>{formatPaymentDate(p.payment_date)} — {money(p.amount_paid)} — {p.payment_method||'Mode non précisé'}{p.transaction_reference?' · Réf. '+p.transaction_reference:''}</p>)}
                      </div>;
                    })}</div>}
                  </details>
                </td>
              </tr>)}</tbody>
            </table></div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,marginTop:10}}>
              <span style={styles.planDescription}>Page {Math.min(studentFeePage,studentFeePages)} / {studentFeePages}</span>
              <div style={{display:'flex',gap:6}}><button type="button" disabled={studentFeePage<=1} onClick={()=>setStudentFeePage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type="button" disabled={studentFeePage>=studentFeePages} onClick={()=>setStudentFeePage(p=>Math.min(studentFeePages,p+1))} style={styles.secondaryButton}>Suivant</button></div>
            </div>
          </>}
        </article></div>
      </details>}    </>}
  </section>;
}

function DashboardMetricGrid({ title, metrics }) {
  const palette=['#1687df','#12a76a','#7550d8','#ef9412','#0d9488'];
  const numeric=metrics.map(item=>{
    const raw=String(item.value??0).replace(/[^0-9,.-]/g,'').replace(',','.');
    const value=Number.parseFloat(raw);
    return Number.isFinite(value)?Math.max(0,value):0;
  });
  const maxValue=Math.max(1,...numeric);
  return <section style={{margin:'0 0 22px',padding:'18px 18px 16px',background:'linear-gradient(145deg,#fff 0%,#f7faff 100%)',border:'1px solid #dce7f2',borderRadius:17,boxShadow:'0 5px 18px rgba(27,62,96,.055)',minWidth:0}}>
    {title&&<div style={{display:'flex',alignItems:'center',gap:10,margin:'0 0 17px'}}>
      <span style={{width:5,height:25,borderRadius:8,background:'linear-gradient(180deg,#367bb2,#183f68)',display:'inline-block'}}/>
      <h3 style={{margin:0,color:'#183f68',fontSize:18,fontWeight:800,letterSpacing:'-.02em'}}>{title}</h3>
    </div>}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,230px),1fr))',gap:'15px 22px'}}>
      {metrics.map((item,index)=>{
        const tone=item.tone||palette[index%palette.length];
        const width=numeric[index]>0?Math.max(3,Math.min(100,numeric[index]/maxValue*100)):0;
        return <article key={item.label||index} style={{minWidth:0}}>
          <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:10,marginBottom:8}}>
            <span style={{fontSize:12,color:'#526b83',fontWeight:750,lineHeight:1.4}}>{item.label}</span>
            <strong style={{fontSize:'clamp(18px,2.5vw,24px)',lineHeight:1.2,color:'#102d59',fontWeight:900,fontVariantNumeric:'tabular-nums',textAlign:'right',overflowWrap:'anywhere'}}>{item.value}</strong>
          </div>
          <div role="img" aria-label={item.label+': '+item.value} style={{height:12,background:'#e8eff6',borderRadius:999,overflow:'hidden'}}>
            <span style={{display:'block',height:'100%',width:width+'%',background:tone,borderRadius:999,transition:'width .35s ease'}}/>
          </div>
          {item.description&&<span style={{display:'block',fontSize:11,color:'#64748b',marginTop:6,lineHeight:1.4}}>{item.description}</span>}
        </article>;
      })}
    </div>
    <div style={{display:'flex',alignItems:'center',gap:7,marginTop:15,color:'#718399',fontSize:11}}>
      <span style={{width:8,height:8,borderRadius:9,background:'#367bb2'}}/> Comparaison visuelle des indicateurs
    </div>
  </section>;
}


function RoleHomeDashboard({profile}) {
  const [stats,setStats]=useState({year:'',students:0,staff:0,classes:0,incidents:0,absences:0,assigned:0});
  const [busy,setBusy]=useState(true),[error,setError]=useState('');
  async function load(){
    setBusy(true);setError('');
    const sid=profile.school_id, today=new Date().toISOString().slice(0,10);
    const year=await supabase.from('school_years').select('id,name').eq('school_uuid',sid).eq('is_current',true).limit(1).maybeSingle();
    if(year.error){setError(year.error.message);setBusy(false);return;}
    const [students,staff,classes]=await Promise.all([
      supabase.from('enrollments').select('student_id',{count:'exact',head:true}).eq('school_uuid',sid).eq('school_year_id',year.data?.id||-1).eq('status','inscrit'),
      supabase.from('staff').select('id',{count:'exact',head:true}).eq('school_uuid',sid),
      supabase.from('classes').select('id',{count:'exact',head:true}).eq('school_uuid',sid).eq('school_year_id',year.data?.id||-1)
    ]);
    const bad=[students,staff,classes].find(x=>x.error);
    if(bad){setError(bad.error.message);setBusy(false);return;}
    let incidentsCount=0,absencesCount=0;
    if(profile.role==='charge_discipline'){
      const [inc,abs]=await Promise.all([
        supabase.from('discipline_incidents').select('id',{count:'exact',head:true}).eq('school_uuid',sid),
        supabase.from('student_attendance_records').select('student_id',{count:'exact',head:true}).eq('school_uuid',sid).eq('attendance_date',today).eq('status','absent')
      ]);
      if(inc.error||abs.error){setError((inc.error||abs.error).message);setBusy(false);return;}
      incidentsCount=inc.count||0;absencesCount=abs.count||0;
    }
    let assigned=0;
    if(profile.role==='enseignant'){
      const st=await teacherStaffQuery(profile,'id');
      if(!st.error&&st.data?.length===1){
        const a=await supabase.from('teacher_assignments').select('class_id',{count:'exact',head:true}).eq('school_uuid',sid).eq('staff_id',st.data[0].id).eq('is_active',true);
        if(!a.error)assigned=a.count||0;
      }
    }
    setStats({year:year.data?.name||'Année courante',students:students.count||0,staff:staff.count||0,classes:classes.count||0,incidents:incidentsCount,absences:absencesCount,assigned});
    setBusy(false);
  }
  useEffect(()=>{load();},[profile.id,profile.school_id,profile.role]);
  const title=({directeur_etudes:'Tableau de bord pédagogique',prefet_etudes:'Tableau de bord du préfet des études',enseignant:'Tableau de bord de l’enseignant',charge_discipline:'Tableau de bord de discipline',secretaire:'Tableau de bord du secrétariat',eleve:'Mon tableau de bord',parent:'Tableau de bord parent'})[profile.role]||'Tableau de bord';
  let metrics=[];
  if(profile.role==='directeur_etudes'||profile.role==='prefet_etudes')metrics=[{label:'Élèves actifs',value:stats.students,icon:Users},{label:'Enseignants et personnel',value:stats.staff,icon:GraduationCap},{label:'Classes',value:stats.classes,icon:School}];
  else if(profile.role==='enseignant')metrics=[{label:'Classes attribuées',value:stats.assigned,icon:School},{label:'Élèves actifs de l’école',value:stats.students,icon:Users}];
  else if(profile.role==='charge_discipline')metrics=[{label:'Incidents enregistrés',value:stats.incidents,icon:ClipboardList},{label:'Absences aujourd’hui',value:stats.absences,icon:Clock},{label:'Classes de l’établissement',value:stats.classes,icon:School}];
  else if(profile.role==='secretaire')metrics=[{label:'Élèves actifs',value:stats.students,icon:Users},{label:'Dossiers du personnel',value:stats.staff,icon:GraduationCap},{label:'Classes',value:stats.classes,icon:School}];
  else metrics=[{label:'Élèves actifs',value:stats.students,icon:Users},{label:'Classes',value:stats.classes,icon:School}];
  const maxMetric=Math.max(1,...metrics.map(m=>Number(m.value)||0));
  const palette=['#1687df','#12a76a','#7550d8','#ef9412'];
  return <section style={styles.panel}><div style={styles.panelTitle}><div><h2>{title}</h2><p>Année scolaire {stats.year} · Informations de votre établissement selon vos attributions.</p></div><button type="button" style={styles.secondaryButton} onClick={load} disabled={busy}><RefreshCw size={16}/> Actualiser</button></div>
    {error&&<p style={styles.error}>{error}</p>}
    {busy?<p style={styles.muted}>Chargement des indicateurs...</p>:<section className="mrpen-overview-charts" aria-label="Graphiques du tableau de bord">
      <article className="mrpen-overview-chart-card">
        <div className="mrpen-overview-chart-heading"><div><h3>Vue graphique d’ensemble</h3><p>Indicateurs correspondant à votre fonction</p></div><BarChart3 size={20}/></div>
        {metrics.map((m,i)=><div key={m.label} style={{marginTop:16}}>
          <div className="mrpen-overview-bar-row"><span>{m.label}</span><strong>{Number(m.value||0).toLocaleString('fr-FR')}</strong></div>
          <div className="mrpen-overview-bar-track"><span style={{display:'block',height:'100%',width:`${Math.max(Number(m.value)>0?3:0,Math.min(100,(Number(m.value||0)/maxMetric)*100))}%`,background:palette[i%palette.length],borderRadius:999,transition:'width .35s ease'}}/></div>
        </div>)}
        <div className="mrpen-overview-chart-foot">Les barres comparent les volumes des indicateurs affichés.</div>
      </article>
      <article className="mrpen-overview-chart-card">
        <div className="mrpen-overview-chart-heading"><div><h3>Repères clés</h3><p>Chiffres exacts de votre espace</p></div><Activity size={20}/></div>
        <div className="mrpen-overview-mini-stats">{metrics.map((m,i)=><div key={m.label}><strong>{Number(m.value||0).toLocaleString('fr-FR')}</strong><span>{m.label}</span></div>)}</div>
        <div className="mrpen-overview-chart-foot">Données de l’année scolaire {stats.year||'courante'}.</div>
      </article>
    </section>}
    <p style={styles.planDescription}>Les opérations et modifications restent accessibles uniquement depuis les rubriques autorisées du menu contextuel.</p>
  </section>;
}

function SchoolCalendarWorkspace({profile}) {
  const [events,setEvents]=useState([]),[title,setTitle]=useState(''),[type,setType]=useState('vacation');
  const [calendarDocument,setCalendarDocument]=useState(null);
  const [from,setFrom]=useState(''),[to,setTo]=useState(''),[busy,setBusy]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [eventSearch,setEventSearch]=useState(''),[eventPage,setEventPage]=useState(1);
  const eventPageSize=20;
  async function load(){
    setBusy(true);setError('');
    const [national,local]=await Promise.all([
      supabase.from('school_calendar_events').select('id,title,event_type,start_date,end_date,school_uuid,source_label,verified').is('school_uuid',null).order('start_date'),
      supabase.from('school_calendar_events').select('id,title,event_type,start_date,end_date,school_uuid,source_label,verified').eq('school_uuid',profile.school_id).order('start_date')
    ]);
    if(national.error||local.error)setError((national.error||local.error).message);
    else setEvents([...(national.data||[]),...(local.data||[])].sort((a,b)=>a.start_date.localeCompare(b.start_date)));
    setBusy(false);
  }
  useEffect(()=>{load();fetch('/calendriers/latest.json').then(r=>r.ok?r.json():null).then(setCalendarDocument).catch(()=>{});},[profile.school_id]);
  async function addEvent(e){
    e.preventDefault();setError('');setNotice('');
    if(!title.trim()||!from||!to||to<from){setError('Vérifiez le titre et les dates.');return;}
    setSaving(true);
    const {error}=await supabase.from('school_calendar_events').insert({school_uuid:profile.school_id,title:title.trim(),event_type:type,start_date:from,end_date:to,source_label:'Ajout par la direction',verified:true});
    if(error)setError(error.message);else{setNotice('Période ajoutée au calendrier de l’établissement.');setTitle('');setFrom('');setTo('');await load();}
    setSaving(false);
  }
  async function removeEvent(item){
    if(!item.school_uuid)return;
    if(!window.confirm('Supprimer cette période propre à votre établissement ?'))return;
    const {error}=await supabase.from('school_calendar_events').delete().eq('id',item.id).eq('school_uuid',profile.school_id);
    if(error)setError(error.message);else await load();
  }
  const typeLabel=t=>({holiday:'Jour férié national',vacation:'Vacances / congé',school_closure:'Fermeture exceptionnelle',school_day:'Jour de cours',other:'Autre événement'}[t]||t);
  const filteredEvents=events.filter(item=>[item.title,typeLabel(item.event_type),item.source_label,item.school_uuid?'École':'National',item.start_date,item.end_date].filter(Boolean).join(' ').toLowerCase().includes(eventSearch.trim().toLowerCase()));
  const eventPageCount=Math.max(1,Math.ceil(filteredEvents.length/eventPageSize));
  const safeEventPage=Math.min(eventPage,eventPageCount);
  const visibleEvents=filteredEvents.slice((safeEventPage-1)*eventPageSize,safeEventPage*eventPageSize);
  return <section style={styles.panel}>
    <div style={styles.panelTitle}><div><h2>Calendrier scolaire de la RDC</h2><p>Jours fériés nationaux, vacances et fermetures de votre établissement.</p></div><button type="button" style={styles.secondaryButton} onClick={load} disabled={busy}><RefreshCw size={16}/> Actualiser</button></div>
    <div style={styles.note}>Le calendrier national 2026-2027 est préchargé. Le système vérifie chaque mois de juin à septembre la page officielle et télécharge le nouveau PDF lorsqu’il est publié. La direction doit valider les dates de la nouvelle édition avant leur prise en compte dans le registre d’appel. Les événements nationaux validés ne peuvent pas être modifiés par l’école ; la direction peut ajouter les fermetures propres à l’établissement.</div>
    <p style={styles.planDescription}>Document de référence : <a href={calendarDocument?.download_url||'https://edu-nc.gouv.cd/calendrier-scolaire'} target="_blank" rel="noreferrer">Télécharger le calendrier officiel {calendarDocument?.school_year||'publié par le ministère'}</a>. Source : <a href="https://edu-nc.gouv.cd/calendrier-scolaire" target="_blank" rel="noreferrer">Ministère de l’Éducation nationale et Nouvelle Citoyenneté</a>.</p>
    <form onSubmit={addEvent} style={{...styles.formGrid,marginTop:16}}>
      <div style={styles.field}><label style={styles.label}>Nouvelle période locale</label><input style={styles.textInput} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex. Fermeture exceptionnelle" required/></div>
      <div style={styles.field}><label style={styles.label}>Type</label><select style={styles.textInput} value={type} onChange={e=>setType(e.target.value)}><option value="vacation">Vacances / congé</option><option value="school_closure">Fermeture exceptionnelle</option><option value="school_day">Jour de cours exceptionnel</option><option value="other">Autre événement</option></select></div>
      <div style={styles.field}><label style={styles.label}>Du</label><input type="date" style={styles.textInput} value={from} onChange={e=>setFrom(e.target.value)} required/></div>
      <div style={styles.field}><label style={styles.label}>Au</label><input type="date" style={styles.textInput} value={to} onChange={e=>setTo(e.target.value)} min={from||undefined} required/></div>
      <div><button type="submit" style={styles.primaryButton} disabled={saving}>{saving?'Enregistrement...':'Ajouter au calendrier'}</button></div>
    </form>
    {error&&<p style={styles.error}>{error}</p>}{notice&&<p style={styles.notice}>{notice}</p>}
    <h3>Événements enregistrés</h3>
    {busy?<p style={styles.muted}>Chargement...</p>:<>
      <div style={styles.field}><label style={styles.label}>Rechercher un événement</label><input style={styles.textInput} value={eventSearch} onChange={e=>{setEventSearch(e.target.value);setEventPage(1);}} placeholder="Titre, type, origine ou date..."/></div>
      {filteredEvents.length===0?<div style={styles.empty}>Aucun événement ne correspond à cette recherche.</div>:<>
        <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10,marginTop:10}}>
          <table style={{width:'100%',minWidth:680,borderCollapse:'collapse',fontSize:12}}>
            <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Événement','Type','Début','Fin','Origine','Action'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
            <tbody>{visibleEvents.map(item=><tr key={(item.school_uuid||'national')+'-'+item.id}>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',fontWeight:650}}>{item.title}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{typeLabel(item.event_type)}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{new Date(item.start_date+'T00:00:00').toLocaleDateString('fr-FR')}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{new Date(item.end_date+'T00:00:00').toLocaleDateString('fr-FR')}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{item.school_uuid?'Établissement':'National'}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{item.school_uuid?<button type="button" style={styles.secondaryButton} onClick={()=>removeEvent(item)}>Supprimer</button>:'—'}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}>
          <small style={styles.planDescription}>{filteredEvents.length} événement(s) · Page {safeEventPage}/{eventPageCount} · {eventPageSize} par page</small>
          <div style={{display:'flex',gap:7}}><button type="button" style={styles.secondaryButton} disabled={safeEventPage<=1} onClick={()=>setEventPage(p=>Math.max(1,p-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={safeEventPage>=eventPageCount} onClick={()=>setEventPage(p=>Math.min(eventPageCount,p+1))}>Suivant</button></div>
        </div>
      </>}
    </>}
  </section>;
}

function ChefEstablishmentDashboard({profile}) {
  const [v,setV]=useState({year:'',school:'',active:0,abandoned:0,staff:0,classes:0,options:0,due:0,paid:0,pending:0});
  const [busy,setBusy]=useState(true),[error,setError]=useState('');
  async function load(){
    setBusy(true);setError('');
    const sid=profile.school_id;
    const [school,year,staff]=await Promise.all([
      supabase.from('schools').select('name').eq('school_uuid',sid).maybeSingle(),
      supabase.from('school_years').select('id,name').eq('school_uuid',sid).eq('is_current',true).order('start_date',{ascending:false}).limit(1).maybeSingle(),
      supabase.from('staff').select('id',{count:'exact',head:true}).eq('school_uuid',sid)
    ]);
    const bad=[school,year,staff].find(x=>x.error);
    if(bad){setError(bad.error.message);setBusy(false);return;}
    if(!year.data){setError('Aucune année scolaire courante définie.');setBusy(false);return;}
    const y=year.data.id;
    const [classes,enrollments,charges]=await Promise.all([
      supabase.from('classes').select('id,option').eq('school_uuid',sid).eq('school_year_id',y),
      supabase.from('enrollments').select('status').eq('school_uuid',sid).eq('school_year_id',y).in('status',['inscrit','abandon']),
      supabase.from('student_fee_charges').select('id,amount_due').eq('school_uuid',sid).eq('school_year_id',y)
    ]);
    const bad2=[classes,enrollments,charges].find(x=>x.error);
    if(bad2){setError(bad2.error.message);setBusy(false);return;}
    const ch=charges.data||[], ids=ch.map(x=>x.id); let payments=[];
    if(ids.length){const p=await supabase.from('student_fee_payments').select('amount_paid,status').eq('school_uuid',sid).in('charge_id',ids);if(p.error){setError(p.error.message);setBusy(false);return;}payments=p.data||[];}
    const e=enrollments.data||[], active=e.filter(x=>x.status==='inscrit').length, abandoned=e.filter(x=>x.status==='abandon').length;
    setV({year:year.data.name,school:school.data?.name||'Établissement',active,abandoned,staff:staff.count||0,classes:(classes.data||[]).length,
      options:new Set((classes.data||[]).map(x=>(x.option||'').trim()).filter(Boolean)).size,
      due:ch.reduce((s,x)=>s+Number(x.amount_due||0),0),
      paid:payments.filter(x=>x.status==='confirmed').reduce((s,x)=>s+Number(x.amount_paid||0),0),
      pending:payments.filter(x=>x.status==='pending').length});
    setBusy(false);
  }
  useEffect(()=>{load();},[profile.id,profile.school_id]);
  const money=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:0})+' CDF';
  const total=v.active+v.abandoned, balance=Math.max(0,v.due-v.paid);
  const bar=(n,max,color)=><div className="mrpen-overview-bar-track"><span style={{width:`${max?Math.min(100,n/max*100):0}%`,background:color}}/></div>;
  return <section style={styles.panel}>
    <div style={styles.panelTitle}><div><h2>Tableau de bord du chef d’établissement</h2><p>{v.school} · Année scolaire {v.year||'courante'} · Consultation uniquement</p></div><button type="button" onClick={load} disabled={busy} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
    {error&&<p style={styles.error}>{error}</p>}
    {busy?<p style={styles.muted}>Chargement des indicateurs...</p>:<>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,300px),1fr))',gap:16,margin:'8px 0 20px'}}>
        <article className="mrpen-overview-chart-card" style={{padding:18}}>
          <div className="mrpen-overview-chart-heading"><div><h3>Répartition des élèves</h3><p>Effectif de l’année scolaire</p></div><Users size={20}/></div>
          <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:22,flexWrap:'wrap',padding:'12px 0'}}>
            <div style={{width:154,height:154,borderRadius:'50%',background:`conic-gradient(#1687df 0% ${total?v.active/total*100:0}%, #d9485f ${total?v.active/total*100:0}% 100%)`,display:'grid',placeItems:'center',position:'relative'}}>
              <div style={{width:104,height:104,borderRadius:'50%',background:'#fff',display:'grid',placeItems:'center',alignContent:'center',boxShadow:'inset 0 0 0 1px #e5edf5'}}>
                <strong style={{fontSize:29,color:'#123b70',lineHeight:1.1}}>{total}</strong><span style={{fontSize:10,color:'#64748b'}}>ÉLÈVES</span>
              </div>
            </div>
            <div style={{display:'grid',gap:13,minWidth:130}}>
              <div><span style={{display:'inline-block',width:10,height:10,borderRadius:3,background:'#1687df',marginRight:7}}/><strong>{v.active}</strong><div style={{fontSize:12,color:'#64748b'}}>Actifs</div></div>
              <div><span style={{display:'inline-block',width:10,height:10,borderRadius:3,background:'#d9485f',marginRight:7}}/><strong>{v.abandoned}</strong><div style={{fontSize:12,color:'#64748b'}}>Abandons déclarés</div></div>
            </div>
          </div>
          <small>Les transferts ne sont pas comptés comme abandons. Les signalements non confirmés restent distincts.</small>
        </article>
        <article className="mrpen-overview-chart-card" style={{padding:18}}>
          <div className="mrpen-overview-chart-heading"><div><h3>Indicateurs de l’établissement</h3><p>Comparaison des volumes enregistrés</p></div><School size={20}/></div>
          <div style={{height:190,display:'flex',alignItems:'end',justifyContent:'space-around',gap:10,padding:'18px 4px 0',borderBottom:'1px solid #dbe5ef'}}>
            {[{label:'Personnel',value:v.staff,color:'#7550d8'},{label:'Classes',value:v.classes,color:'#ef9412'},{label:'Options',value:v.options,color:'#0f9caa'}].map(item=><div key={item.label} style={{height:'100%',flex:1,display:'flex',flexDirection:'column',justifyContent:'end',alignItems:'center',gap:7}}>
              <strong style={{fontSize:15,color:'#173b63'}}>{item.value}</strong><div style={{width:'min(48px,70%)',height:`${Math.max(4,item.value/Math.max(1,v.staff,v.classes,v.options)*125)}px`,background:item.color,borderRadius:'8px 8px 2px 2px'}}/><span style={{fontSize:11,color:'#64748b',textAlign:'center'}}>{item.label}</span>
            </div>)}
          </div>
        </article>
        <article className="mrpen-overview-chart-card" style={{padding:18}}>
          <div className="mrpen-overview-chart-heading"><div><h3>Recouvrement des frais</h3><p>Comparaison des montants en CDF</p></div><Wallet size={20}/></div>
          <div style={{display:'flex',alignItems:'center',gap:20,flexWrap:'wrap',padding:'16px 0'}}>
            <div style={{width:142,height:142,borderRadius:'50%',background:`conic-gradient(#12a76a 0% ${v.due?Math.min(100,v.paid/v.due*100):0}%, #f0a12e ${v.due?Math.min(100,v.paid/v.due*100):0}% 100%)`,display:'grid',placeItems:'center',flexShrink:0}}>
              <div style={{width:96,height:96,borderRadius:'50%',background:'#fff',display:'grid',placeItems:'center',alignContent:'center'}}>
                <strong style={{fontSize:22,color:'#123b70'}}>{v.due?(v.paid/v.due*100).toLocaleString('fr-FR',{maximumFractionDigits:1}):'0'}%</strong><span style={{fontSize:10,color:'#64748b'}}>RECOUVRÉ</span>
              </div>
            </div>
            <div style={{flex:1,minWidth:145,display:'grid',gap:12}}>
              <div><strong style={{color:'#087b52'}}>{money(v.paid)}</strong><div style={{fontSize:12,color:'#64748b'}}>Paiements confirmés</div></div>
              <div><strong style={{color:'#b66a08'}}>{money(balance)}</strong><div style={{fontSize:12,color:'#64748b'}}>Reste à payer</div></div>
              <div><strong>{money(v.due)}</strong><div style={{fontSize:12,color:'#64748b'}}>Frais attendus</div></div>
            </div>
          </div>
          <div style={{fontSize:12,color:'#64748b',borderTop:'1px solid #e8eef5',paddingTop:10}}>Versements en attente de validation : <strong style={{color:'#173b63'}}>{v.pending}</strong></div>
        </article>
      </div>
      <p style={styles.planDescription}>Tableau de bord sans modification de données. Pour toute opération, utilisez le menu contextuel et les rubriques autorisées.</p>
    </>}
  </section>;
}

function PromoterOverviewWorkspace({ profile, onNavigate }) {
  const [school,setSchool]=useState(null);
  const [stats,setStats]=useState({students:0,staff:0,classes:0,enrolled:0,due:0,paid:0,balance:0,pending:0});
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');

  async function loadOverview(){
    setLoading(true);setError('');
    const schoolId=profile.school_id;
    const [schoolResult,studentResult,staffResult,classResult,enrollmentResult,chargeResult,paymentResult]=await Promise.all([
      supabase.from('schools').select('name,logo_url').eq('school_uuid',schoolId).maybeSingle(),
      supabase.from('students').select('id',{count:'exact',head:true}).eq('school_uuid',schoolId),
      supabase.from('staff').select('id',{count:'exact',head:true}).eq('school_uuid',schoolId),
      supabase.from('classes').select('id',{count:'exact',head:true}).eq('school_uuid',schoolId),
      supabase.from('enrollments').select('student_id',{count:'exact',head:true}).eq('school_uuid',schoolId).eq('status','inscrit'),
      supabase.from('student_fee_charges').select('amount_due').eq('school_uuid',schoolId),
      supabase.from('student_fee_payments').select('amount_paid,status').eq('school_uuid',schoolId)
    ]);
    const failed=[schoolResult,studentResult,staffResult,classResult,enrollmentResult,chargeResult,paymentResult].find(x=>x.error);
    if(failed){setError('Chargement du tableau de bord impossible : '+failed.error.message);setLoading(false);return;}
    const payments=paymentResult.data||[];
    setSchool(schoolResult.data||null);
    setStats({
      students:studentResult.count||0,staff:staffResult.count||0,classes:classResult.count||0,
      enrolled:enrollmentResult.count||0,
      due:(chargeResult.data||[]).reduce((sum,x)=>sum+Number(x.amount_due||0),0),
      paid:payments.filter(x=>x.status==='confirmed').reduce((sum,x)=>sum+Number(x.amount_paid||0),0),
      balance:Math.max(0,(chargeResult.data||[]).reduce((sum,x)=>sum+Number(x.amount_due||0),0)-payments.filter(x=>x.status==='confirmed').reduce((sum,x)=>sum+Number(x.amount_paid||0),0)),
      pending:payments.filter(x=>x.status==='pending').length
    });
    setLoading(false);
  }
  useEffect(()=>{loadOverview();},[profile.id,profile.school_id]);
  const money=value=>Number(value||0).toLocaleString('fr-FR',{maximumFractionDigits:2})+' CDF';
  function printPromoterReport(){
    printWorkspaceReport({
      schoolName:school?.name||'Établissement scolaire',logoUrl:school?.logo_url||'',
      title:profile.role==='promoteur'?'RAPPORT DE SUPERVISION DU PROMOTEUR':'APERÇU GÉNÉRAL DES FRAIS SCOLAIRES',
      subtitle:'Édité le '+new Date().toLocaleString('fr-FR')+' · Document de consultation',
      headers:['Indicateur','Situation'],
      rows:[
        ['Élèves inscrits',stats.enrolled],['Dossiers élèves',stats.students],
        ['Personnel enregistré',stats.staff],['Classes enregistrées',stats.classes],
        ['Frais scolaires enregistrés',money(stats.due)],
        ['Recettes confirmées',money(stats.paid)],
        ['Reste total à payer',money(stats.balance)],
        ['Versements en attente de validation',stats.pending]
      ],
      signatureBlocks:[profile.role==='promoteur'?'Le Promoteur / Propriétaire':profile.role==='chef_etablissement'?'Le Chef d’établissement':profile.role==='percepteur'?'Le Percepteur':'Le Comptable']
    });
  }
  return <section style={styles.panel}>
    <div style={styles.panelTitle}><div><h2>{profile.role==='promoteur'?'Vue générale de votre établissement':'Aperçu général des frais scolaires'}</h2><p>Effectifs et situation financière globale en consultation uniquement.</p></div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        <button type="button" onClick={printPromoterReport} disabled={loading||!school} style={styles.secondaryButton}><ClipboardList size={16}/> Imprimer le rapport</button>
        <button type="button" onClick={loadOverview} disabled={loading} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button>
      </div></div>
    {error&&<p style={styles.error}>{error}</p>}
    {loading?<p style={styles.muted}>Chargement des indicateurs...</p>:<>
      <section className="mrpen-hero-banner mrpen-overview-hero">
        <div className="mrpen-hero-school-mark">
          {school?.logo_url ? <img src={school.logo_url} alt={`Logo de ${school.name||'l’établissement'}`}/> : <div className="mrpen-hero-logo-placeholder"><School size={38}/></div>}
        </div>
        <div className="mrpen-hero-copy">
          <span className="mrpen-hero-eyebrow">VUE GÉNÉRALE DE L’ÉTABLISSEMENT</span>
          <h1>Bienvenue dans votre espace d’établissement !</h1>
          <strong className="mrpen-hero-school-name">{school?.name||'Votre établissement'}</strong>
          <p>Ensemble pour une éducation de qualité</p>
        </div>
        <div className="mrpen-hero-flag" aria-label="Drapeau de la République démocratique du Congo"><span>★</span></div>
      </section>

      <section className="mrpen-overview-charts">
        <article className="mrpen-overview-chart-card">
          <div className="mrpen-overview-chart-heading"><div><h3>Répartition des effectifs</h3><p>Situation actuelle de l’établissement</p></div><Users size={20}/></div>
          <div className="mrpen-overview-bar-row"><span>Élèves inscrits</span><strong>{stats.enrolled}</strong></div>
          <div className="mrpen-overview-bar-track"><span style={{width:`${stats.students ? Math.min(100,stats.enrolled/stats.students*100) : 0}%`,background:'#1687df'}}/></div>
          <div className="mrpen-overview-chart-foot">{stats.students} dossier(s) élève(s) enregistré(s)</div>
          <div className="mrpen-overview-mini-stats"><div><strong>{stats.staff}</strong><span>Personnel</span></div><div><strong>{stats.classes}</strong><span>Classes</span></div></div>
        </article>
        <article className="mrpen-overview-chart-card">
          <div className="mrpen-overview-chart-heading"><div><h3>Situation des frais scolaires</h3><p>Frais enregistrés et paiements confirmés</p></div><Wallet size={20}/></div>
          <div className="mrpen-overview-finance-line"><span><i style={{background:'#12a76a'}}/>Payé</span><strong>{money(stats.paid)}</strong></div>
          <div className="mrpen-overview-bar-track mrpen-finance-track"><span style={{width:`${stats.due ? Math.min(100,stats.paid/stats.due*100) : 0}%`,background:'#12a76a'}}/></div>
          <div className="mrpen-overview-finance-line"><span><i style={{background:'#ef9412'}}/>Reste à payer</span><strong>{money(stats.balance)}</strong></div>
          <div className="mrpen-overview-bar-track mrpen-finance-track"><span style={{width:`${stats.due ? Math.min(100,stats.balance/stats.due*100) : 0}%`,background:'#ef9412'}}/></div>
          <div className="mrpen-overview-chart-foot">Taux de recouvrement : {stats.due ? (stats.paid/stats.due*100).toLocaleString('fr-FR',{maximumFractionDigits:1}) : '0'} %</div>
        </article>
      </section>
      <section className="mrpen-overview-bottom">
        <article className="mrpen-overview-quick-card">
          <div className="mrpen-overview-chart-heading"><div><h3>Raccourcis rapides</h3><p>Accès aux rubriques autorisées</p></div><LayoutGrid size={20}/></div>
          <div className="mrpen-overview-quick-grid">
            {[
              {id:'students',label:'Gestion des élèves',icon:Users,roles:['chef_etablissement','directeur_etudes','prefet_etudes']},
              {id:'personnel',label:'Personnel',icon:ClipboardList,roles:['chef_etablissement','directeur_etudes','prefet_etudes']},
              {id:'school_finance',label:'Comptabilité scolaire',icon:Wallet,roles:['chef_etablissement','comptable','percepteur','prefet_etudes']},
              {id:'payroll',label:'Gestion de la paie',icon:Calculator,roles:['chef_etablissement','comptable','prefet_etudes']},
              {id:'academics',label:'Classes et années',icon:School,roles:['chef_etablissement','directeur_etudes','prefet_etudes']},
              {id:'parents',label:'Parents et responsables',icon:Users,roles:['chef_etablissement','directeur_etudes','prefet_etudes']}
            ].filter(item=>item.roles.includes(profile.role)).map(item=>{const Icon=item.icon;return <button key={item.id} type="button" onClick={()=>onNavigate?.(item.id)}><Icon size={21}/><span>{item.label}</span><ArrowLeft size={14}/></button>;})}
          </div>
        </article>
        <article className="mrpen-overview-alert-card">
          <div className="mrpen-overview-chart-heading"><div><h3>Points à suivre</h3><p>Indicateurs nécessitant une attention</p></div><Bell size={20}/></div>
          <div className="mrpen-overview-alert-row"><span className="mrpen-alert-dot amber"/><div><strong>{stats.pending} versement(s) en attente</strong><small>À vérifier dans l’espace financier autorisé.</small></div></div>
          <div className="mrpen-overview-alert-row"><span className="mrpen-alert-dot blue"/><div><strong>{money(stats.balance)} de frais restant à payer</strong><small>Montant calculé sur les frais enregistrés et paiements confirmés.</small></div></div>
          <div className="mrpen-overview-alert-row"><span className="mrpen-alert-dot green"/><div><strong>{stats.enrolled} élève(s) inscrit(s)</strong><small>Effectif actuel enregistré dans l’établissement.</small></div></div>
        </article>
      </section>
      <p style={styles.planDescription}>Les recettes affichées correspondent uniquement aux versements confirmés. Le reste à payer est calculé sur les frais enregistrés moins les paiements confirmés. Les versements en attente ne sont pas comptabilisés comme argent reçu. Cet aperçu ne permet pas d’enregistrer les encaissements.</p>
      <button type="button" onClick={loadOverview} style={styles.secondaryButton}>Actualiser les indicateurs</button>
    </>}
  </section>;
}


function PayrollWorkspace({ profile }) {
  const canManage = ['chef_etablissement','prefet_etudes'].includes(profile.role);
  const canApprovePayroll = ['chef_etablissement','comptable'].includes(profile.role);
  const [month,setMonth]=useState(new Date().toISOString().slice(0,7)+'-01');
  const [staff,setStaff]=useState([]);
  const [schoolIdentity,setSchoolIdentity]=useState({name:'Établissement scolaire',logo_url:''});
  const [settings,setSettings]=useState({});
  const [gradeRates,setGradeRates]=useState([]);
  const [rateGrade,setRateGrade]=useState('');
  const [rateAmount,setRateAmount]=useState('');
  const [rules,setRules]=useState([]);
  const [primes,setPrimes]=useState([]);
  const [staffDeductions,setStaffDeductions]=useState([]);
  const [newStaffDeduction,setNewStaffDeduction]=useState({staff_id:'',category:'pret',label:'',amount:'',note:''});
  const [hours,setHours]=useState({});
  const [absenceCounts,setAbsenceCounts]=useState({});
  const [children,setChildren]=useState({});
  const [dependents,setDependents]=useState([]);
  const [dependentAmounts,setDependentAmounts]=useState({});
  const [enrolledStudents,setEnrolledStudents]=useState([]);
  const [studentFeeCharges,setStudentFeeCharges]=useState([]);
  const [studentFeePayments,setStudentFeePayments]=useState([]);
  const [currentSchoolYearId,setCurrentSchoolYearId]=useState(null);
  const [newDependent,setNewDependent]=useState({staff_id:'',student_id:'',monthly_amount_cdf:''});
  const [dependentStudentSearch,setDependentStudentSearch]=useState({});
  const [dependentStudentPage,setDependentStudentPage]=useState({});
  const [dependentStaffSearch,setDependentStaffSearch]=useState('');
  const [dependentStaffPage,setDependentStaffPage]=useState(1);
  const [selectedDependentStaffId,setSelectedDependentStaffId]=useState('');
  const [newRule,setNewRule]=useState({label:'',rule_type:'fixed',amount:'',percentage:'',calculation_base:'gross'});
  const [newPrime,setNewPrime]=useState({staff_id:'',label:'Prime',amount:'',reason:''});
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [preview,setPreview]=useState([]);
  const [payrollSearch,setPayrollSearch]=useState('');
  const [payrollPage,setPayrollPage]=useState(1);
  const [deductionSearch,setDeductionSearch]=useState('');
  const [deductionPage,setDeductionPage]=useState(1);
  const [generalRulePage,setGeneralRulePage]=useState(1);
  const [primeSearch,setPrimeSearch]=useState('');
  const [primePage,setPrimePage]=useState(1);
  const [activeTab,setActiveTab]=useState('pay');
  const [settingsSection,setSettingsSection]=useState('');
  const [rateSearch,setRateSearch]=useState('');
  const [ratePage,setRatePage]=useState(1);
  const [staffPaySearch,setStaffPaySearch]=useState('');
  const [staffPayPage,setStaffPayPage]=useState(1);
  const [dependentListSearch,setDependentListSearch]=useState('');
  const [dependentListPage,setDependentListPage]=useState(1);
  const [payrollRun,setPayrollRun]=useState(null);

  const money=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:2});
  const monthEnd=()=>{
    const d=new Date(month+'T00:00:00');d.setMonth(d.getMonth()+1);return d.toISOString().slice(0,10);
  };
  async function load(){
    setLoading(true);setError('');setNotice('');
    const [sr,pr,rr,primeR,ar,gr,schoolR]=await Promise.all([
      supabase.from('staff').select('id,profile_id,matricule,nom,post_nom,prenom,fonction,academic_grade,statut').eq('school_uuid',profile.school_id).eq('statut','actif').order('nom'),
      supabase.from('staff_pay_settings').select('*').eq('school_uuid',profile.school_id),
      supabase.from('payroll_deduction_rules').select('*').eq('school_uuid',profile.school_id).order('created_at'),
      supabase.from('payroll_primes').select('*').eq('school_uuid',profile.school_id).eq('payroll_month',month),
      supabase.from('teacher_assignments').select('id,staff_id').eq('school_uuid',profile.school_id).eq('is_active',true),
      supabase.from('teacher_grade_rates').select('academic_grade,hourly_rate_cdf,is_active').eq('school_uuid',profile.school_id).eq('is_active',true),
      supabase.from('schools').select('name,logo_url').eq('school_uuid',profile.school_id).maybeSingle()
    ]);
    const failed=[sr,pr,rr,primeR,ar,gr,schoolR].find(x=>x.error);
    if(failed){setError('Chargement du module de paie impossible : '+failed.error.message);setLoading(false);return;}
    setSchoolIdentity({name:schoolR.data?.name||'Établissement scolaire',logo_url:schoolR.data?.logo_url||''});
    const people=sr.data||[];setStaff(people);
    const sm={};(pr.data||[]).forEach(x=>sm[String(x.staff_id)]=x);setSettings(sm);
    setGradeRates(gr.data||[]);setRules(rr.data||[]);setPrimes(primeR.data||[]);
    const {data:personalDeductions,error:personalDeductionError}=await supabase.from('payroll_staff_deductions').select('*')
      .eq('school_uuid',profile.school_id).eq('payroll_month',month);
    if(personalDeductionError){setError('Lecture des prêts et avances impossible : '+personalDeductionError.message);setLoading(false);return;}
    setStaffDeductions(personalDeductions||[]);
    const assignmentIds=(ar.data||[]).map(x=>x.id);
    const staffByAssignment=new Map((ar.data||[]).map(x=>[x.id,String(x.staff_id)]));
    let h={};
    if(assignmentIds.length){
      const {data:daily,error:de}=await supabase.from('teacher_daily_services').select('assignment_id,hours_worked,attendance_date,status')
        .eq('school_uuid',profile.school_id).gte('attendance_date',month).lt('attendance_date',monthEnd()).in('assignment_id',assignmentIds);
      if(de){setError('Lecture des heures et absences impossible : '+de.message);setLoading(false);return;}
      const abs={};
      (daily||[]).forEach(x=>{const id=staffByAssignment.get(x.assignment_id);if(!id)return;
        if(x.status==='present')h[id]=(h[id]||0)+Number(x.hours_worked||0);
        if(x.status==='absent')abs[id]=(abs[id]||0)+1;
      });
      setAbsenceCounts(abs);
    } else setAbsenceCounts({});
    setHours(h);
    const {data:dependentRows,error:dependentError}=await supabase.from('staff_dependents')
      .select('id,school_uuid,staff_id,student_id,monthly_amount_cdf,is_active')
      .eq('school_uuid',profile.school_id).eq('is_active',true).order('created_at');
    if(dependentError){setError('Lecture des enfants en charge impossible : '+dependentError.message);setLoading(false);return;}
    setDependents(dependentRows||[]);
    const amountDrafts={};(dependentRows||[]).forEach(x=>amountDrafts[String(x.id)]=x.monthly_amount_cdf===null?'':String(x.monthly_amount_cdf));setDependentAmounts(amountDrafts);
    const countByStaff={};people.forEach(x=>countByStaff[String(x.id)]=0);
    (dependentRows||[]).filter(x=>x.student_id!==null).forEach(x=>countByStaff[String(x.staff_id)]=(countByStaff[String(x.staff_id)]||0)+1);
    setChildren(countByStaff);
    const {data:currentYear,error:yearError}=await supabase.from('school_years').select('id').eq('school_uuid',profile.school_id).eq('is_current',true).maybeSingle();
    if(yearError){setError('Lecture de l’année scolaire courante impossible : '+yearError.message);setLoading(false);return;}
    setCurrentSchoolYearId(currentYear?.id||null);
    let enrolled=[];
    if(currentYear?.id){
      const {data:enrollments,error:enrollmentError}=await supabase.from('enrollments')
        .select('student_id,class_id').eq('school_uuid',profile.school_id).eq('school_year_id',currentYear.id).eq('status','inscrit');
      if(enrollmentError){setError('Lecture des inscriptions des élèves impossible : '+enrollmentError.message);setLoading(false);return;}
      const studentIds=[...new Set((enrollments||[]).map(x=>x.student_id))];
      const classIds=[...new Set((enrollments||[]).map(x=>x.class_id))];
      if(studentIds.length){
        const [{data:studentRows,error:studentsError},{data:classRows,error:classesError}]=await Promise.all([
          supabase.from('students').select('id,matricule,nom,post_nom,prenom').eq('school_uuid',profile.school_id).in('id',studentIds).order('nom'),
          supabase.from('classes').select('id,name').eq('school_uuid',profile.school_id).in('id',classIds)
        ]);
        if(studentsError||classesError){setError('Lecture de la liste des élèves inscrits impossible : '+(studentsError||classesError).message);setLoading(false);return;}
        const classMap=new Map((classRows||[]).map(x=>[String(x.id),x.name]));
        const enrollmentMap=new Map((enrollments||[]).map(x=>[String(x.student_id),classMap.get(String(x.class_id))||'Classe non précisée']));
        enrolled=(studentRows||[]).map(x=>({...x,display_name:[x.nom,x.post_nom,x.prenom].filter(Boolean).join(' '),class_name:enrollmentMap.get(String(x.id))||'Classe non précisée'}));
        const {data:chargeRows,error:chargesError}=await supabase.from('student_fee_charges')
          .select('id,student_id,school_year_id,fee_title,amount_due,currency,created_at')
          .eq('school_uuid',profile.school_id).in('student_id',studentIds).order('created_at',{ascending:true});
        if(chargesError){setError('Lecture des frais annuels des élèves impossible : '+chargesError.message);setLoading(false);return;}
        const applicableCharges=(chargeRows||[]).filter(x=>x.school_year_id===null||String(x.school_year_id)===String(currentYear.id));
        setStudentFeeCharges(applicableCharges);
        const chargeIds=applicableCharges.map(x=>x.id);
        if(chargeIds.length){
          const {data:paymentRows,error:paymentsError}=await supabase.from('student_fee_payments')
            .select('id,charge_id,amount_paid,status,payment_method')
            .eq('school_uuid',profile.school_id).in('status',['confirmed','pending']).in('charge_id',chargeIds);
          if(paymentsError){setError('Lecture des paiements scolaires confirmés impossible : '+paymentsError.message);setLoading(false);return;}
          setStudentFeePayments(paymentRows||[]);
        } else setStudentFeePayments([]);
      } else {setStudentFeeCharges([]);setStudentFeePayments([]);}
    } else {setStudentFeeCharges([]);setStudentFeePayments([]);}
    setEnrolledStudents(enrolled);
    const {data:runRow,error:runError}=await supabase.from('payroll_runs')
      .select('id,status,accountant_approved_by,accountant_approved_at,head_approved_by,head_approved_at')
      .eq('school_uuid',profile.school_id).eq('payroll_month',month).maybeSingle();
    if(runError){setError('Lecture de l’état des approbations de paie impossible : '+runError.message);setLoading(false);return;}
    setPayrollRun(runRow||null);
    setLoading(false);
  }
  useEffect(()=>{load();},[month,profile.school_id]);

  function payBase(person){
    const cfg=settings[String(person.id)]||{};
    const type=cfg.pay_type||'hourly';
    const hrs=Number(hours[String(person.id)]||0);
    const gradeRate=gradeRates.find(r=>r.is_active!==false && normalizeAcademicGrade(r.academic_grade)===normalizeAcademicGrade(person.academic_grade));
    const rate=Number(type==='fixed'?cfg.monthly_salary:(gradeRate?.hourly_rate_cdf??cfg.hourly_rate))||0;
    const salary=type==='fixed'?rate:hrs*rate;
    const prime=primes.filter(x=>String(x.staff_id)===String(person.id)).reduce((s,x)=>s+Number(x.amount||0),0);
    return {type,hrs,rate,salary,prime,gross:salary+prime};
  }
  function compute(){
    const rows=staff.map(person=>{
      const base=payBase(person);const count=children[String(person.id)]||0;const details=[];const childDeductions=[];
      rules.filter(x=>x.is_active).forEach(rule=>{
        let amount=0;
        if(rule.rule_type==='fixed')amount=Number(rule.amount||0);
        if(rule.rule_type==='percent')amount=(Number(rule.percentage||0)/100)*(rule.calculation_base==='salary'?base.salary:base.gross);
        if(amount>0)details.push({label:rule.label,amount:Number(amount.toFixed(2))});
      });
      staffDeductions.filter(d=>String(d.staff_id)===String(person.id)).forEach(d=>{
        details.push({label:d.label+' ('+(d.category==='pret'?'Prêt':d.category==='avance'?'Avance':'Autre')+')',amount:Number(d.amount||0)});
      });
      dependents.filter(d=>String(d.staff_id)===String(person.id)&&d.student_id).forEach(dependent=>{
        const student=enrolledStudents.find(x=>String(x.id)===String(dependent.student_id));
        if(!student)return;
        const fees=studentFeeCharges.filter(c=>String(c.student_id)===String(student.id));
        const paidByCharge={};
        studentFeePayments.forEach(payment=>{paidByCharge[String(payment.charge_id)]=(paidByCharge[String(payment.charge_id)]||0)+Number(payment.amount_paid||0);});
        let balance=fees.reduce((sum,charge)=>sum+Math.max(0,Number(charge.amount_due||0)-Number(paidByCharge[String(charge.id)]||0)),0);
        const annualFees=fees.reduce((sum,charge)=>sum+Number(charge.amount_due||0),0);
        const monthly=Number(dependent.monthly_amount_cdf||0)>0?Number(dependent.monthly_amount_cdf):annualFees/10;
        let remaining=Math.min(monthly,balance);
        const allocations=[];
        fees.forEach(charge=>{
          if(remaining<=0)return;
          const available=Math.max(0,Number(charge.amount_due||0)-Number(paidByCharge[String(charge.id)]||0));
          const amount=Math.min(remaining,available);
          if(amount>0){allocations.push({charge_id:charge.id,amount:Number(amount.toFixed(2))});remaining-=amount;}
        });
        const retained=allocations.reduce((sum,x)=>sum+x.amount,0);
        if(retained>0){
          const label='Frais scolaires enfant — '+student.display_name;
          details.push({label,amount:retained});
          childDeductions.push({student_id:student.id,student_name:student.display_name,monthly_amount:retained,allocations});
        }
      });
      const total=details.reduce((s,x)=>s+x.amount,0);
      return {staff_id:person.id,staff_name:[person.nom,person.post_nom,person.prenom].filter(Boolean).join(' '),
        qualification:person.academic_grade||'',staff_function:accountRoleLabel(person.fonction),hours_worked:base.hrs,rate:base.rate,
        children_count:count,absence_count:Number(absenceCounts[String(person.id)]||0),child_deductions:childDeductions,
        salary:base.salary,prime:base.prime,gross:base.gross,deductions:details,
        total_deductions:total,net_pay:base.gross-total};
    });
    setPreview(rows);
    setPayrollPage(1);
  }
  const filteredPayrollPreview=preview.filter(row=>
    [row.staff_name,row.qualification,row.staff_function].filter(Boolean)
      .some(value=>String(value).toLocaleLowerCase('fr').includes(payrollSearch.trim().toLocaleLowerCase('fr')))
  );
  const payrollPageSize=20;
  const payrollPageCount=Math.max(1,Math.ceil(filteredPayrollPreview.length/payrollPageSize));
  const visiblePayrollPreview=filteredPayrollPreview.slice((payrollPage-1)*payrollPageSize,payrollPage*payrollPageSize);
  const staffDeductionRows=staffDeductions.filter(d=>{const person=staff.find(p=>String(p.id)===String(d.staff_id));return [person?.nom,person?.post_nom,person?.prenom,d.label,d.category,d.note].filter(Boolean).some(v=>String(v).toLocaleLowerCase('fr').includes(deductionSearch.trim().toLocaleLowerCase('fr')));});
  const deductionPageCount=Math.max(1,Math.ceil(staffDeductionRows.length/20));
  const visibleStaffDeductions=staffDeductionRows.slice((deductionPage-1)*20,deductionPage*20);
  const generalRuleRows=rules.filter(rule=>[rule.label,rule.rule_type,rule.calculation_base].filter(Boolean).some(v=>String(v).toLocaleLowerCase('fr').includes(deductionSearch.trim().toLocaleLowerCase('fr'))));
  const generalRulePageCount=Math.max(1,Math.ceil(generalRuleRows.length/20));
  const visibleGeneralRules=generalRuleRows.slice((generalRulePage-1)*20,generalRulePage*20);
  const primeRows=primes.filter(prime=>{const person=staff.find(p=>String(p.id)===String(prime.staff_id));return [person?.nom,person?.post_nom,person?.prenom,prime.label,prime.reason].filter(Boolean).some(v=>String(v).toLocaleLowerCase('fr').includes(primeSearch.trim().toLocaleLowerCase('fr')));});
  const primePageCount=Math.max(1,Math.ceil(primeRows.length/20));
  const visiblePrimes=primeRows.slice((primePage-1)*20,primePage*20);
  async function saveSettings(){
    if(!canManage)return;
    setSaving(true);setError('');setNotice('');
    const rows=staff.map(p=>{const x=settings[String(p.id)]||{};return {
      school_uuid:profile.school_id,staff_id:p.id,pay_type:x.pay_type||'hourly',
      hourly_rate:Number(x.hourly_rate||0),monthly_salary:Number(x.monthly_salary||0),
      updated_by:profile.id,updated_at:new Date().toISOString()
    };});
    const {error:e}=await supabase.from('staff_pay_settings').upsert(rows,{onConflict:'school_uuid,staff_id'});
    if(e)setError('Enregistrement des paramètres salariaux impossible : '+e.message);
    else setNotice('Paramètres salariaux enregistrés pour cet établissement.');
    setSaving(false);await load();
  }
  async function savePayrollGradeRate(e){
    e.preventDefault();if(!canManage)return;
    const grade=rateGrade.trim(),amount=Number(rateAmount);
    if(!grade||!Number.isFinite(amount)||amount<=0){setError('Indiquez un grade académique et un tarif horaire positif.');return;}
    setSaving(true);setError('');setNotice('');
    const matches=gradeRates.filter(r=>normalizeAcademicGrade(r.academic_grade)===normalizeAcademicGrade(grade));
    let e2=null;
    if(matches.length){
      const primary=matches[0];
      const result=await supabase.from('teacher_grade_rates').update({
        academic_grade:grade,hourly_rate_cdf:amount,is_active:true,updated_at:new Date().toISOString()
      }).eq('id',primary.id).eq('school_uuid',profile.school_id);
      e2=result.error;
      if(!e2 && matches.length>1){
        const duplicateIds=matches.slice(1).map(r=>r.id);
        const cleanup=await supabase.from('teacher_grade_rates').update({is_active:false,updated_at:new Date().toISOString()})
          .eq('school_uuid',profile.school_id).in('id',duplicateIds);
        e2=cleanup.error;
      }
    } else {
      const result=await supabase.from('teacher_grade_rates').insert({
        school_uuid:profile.school_id,academic_grade:grade,hourly_rate_cdf:amount,is_active:true
      });
      e2=result.error;
    }
    if(e2)setError('Enregistrement du tarif horaire impossible : '+e2.message);
    else{setNotice('Tarif horaire enregistré et associé au grade '+grade+'.');setRateGrade('');setRateAmount('');await load();}
    setSaving(false);
  }

  async function addRule(e){
    e.preventDefault();if(!canManage)return;
    if(!newRule.label.trim()){setError('Donnez un nom à la rubrique.');return;}
    setSaving(true);setError('');setNotice('');
    const payload={school_uuid:profile.school_id,label:newRule.label.trim(),rule_type:newRule.rule_type,
      amount:Number(newRule.amount||0),percentage:Number(newRule.percentage||0),
      calculation_base:newRule.calculation_base,is_active:true,created_by:profile.id};
    const {error:e2}=await supabase.from('payroll_deduction_rules').insert(payload);
    if(e2)setError('Ajout de la rubrique impossible : '+e2.message);
    else{setNewRule({label:'',rule_type:'fixed',amount:'',percentage:'',calculation_base:'gross'});setNotice('Rubrique ajoutée à la politique de retenues de votre école.');}
    setSaving(false);await load();
  }
  async function toggleRule(rule){
    if(!canManage)return;
    const {error:e}=await supabase.from('payroll_deduction_rules').update({is_active:!rule.is_active,updated_at:new Date().toISOString()})
      .eq('id',rule.id).eq('school_uuid',profile.school_id);
    if(e)setError('Modification impossible : '+e.message);else await load();
  }
  async function addStaffDeduction(e){
    e.preventDefault();if(!canManage)return;
    if(!newStaffDeduction.staff_id||!newStaffDeduction.label.trim()||Number(newStaffDeduction.amount)<=0){setError('Choisissez un membre du personnel, une rubrique et un montant valide.');return;}
    setSaving(true);setError('');setNotice('');
    const {error:e2}=await supabase.from('payroll_staff_deductions').insert({
      school_uuid:profile.school_id,staff_id:Number(newStaffDeduction.staff_id),payroll_month:month,
      category:newStaffDeduction.category,label:newStaffDeduction.label.trim(),amount:Number(newStaffDeduction.amount),
      note:newStaffDeduction.note.trim()||null,created_by:profile.id
    });
    if(e2)setError('Enregistrement de la retenue individuelle impossible : '+e2.message);
    else{setNewStaffDeduction({staff_id:'',category:'pret',label:'',amount:'',note:''});setNotice('Retenue individuelle enregistrée pour le membre du personnel et le mois sélectionné.');}
    setSaving(false);await load();
  }
  async function removeStaffDeduction(item){
    if(!canManage)return;
    const {error:e}=await supabase.from('payroll_staff_deductions').delete().eq('id',item.id).eq('school_uuid',profile.school_id);
    if(e)setError('Suppression de la retenue impossible : '+e.message);else{setNotice('Retenue individuelle supprimée.');await load();}
  }
  async function addStaffDependent(e, staffId){
    e.preventDefault();if(!canManage)return;
    if(!newDependent.student_id){setError('Sélectionnez un élève inscrit dans la liste de l’établissement.');return;}
    const amount=newDependent.monthly_amount_cdf===''?null:Number(newDependent.monthly_amount_cdf);
    if(amount!==null&&(!Number.isFinite(amount)||amount<=0)){setError('Le montant mensuel doit être supérieur à zéro ou laissé vide pour le calcul automatique.');return;}
    setSaving(true);setError('');setNotice('');
    const {error:e2}=await supabase.from('staff_dependents').insert({
      school_uuid:profile.school_id,staff_id:Number(staffId),student_id:Number(newDependent.student_id),
      monthly_amount_cdf:amount,created_by:profile.id
    });
    if(e2)setError('Association de l’élève au membre du personnel impossible : '+e2.message);
    else{setNewDependent({staff_id:'',student_id:'',monthly_amount_cdf:''});setNotice('Élève rattaché. La retenue mensuelle sera calculée à partir des frais annuels ou du montant fixé par la direction.');}
    setSaving(false);await load();
  }
  async function removeStaffDependent(item){
    if(!canManage)return;
    const {error:e}=await supabase.from('staff_dependents').delete().eq('id',item.id).eq('school_uuid',profile.school_id);
    if(e)setError('Suppression de l’enfant impossible : '+e.message);
    else{setNotice('Association de l’élève retirée pour les prochaines paies. Les retenues déjà enregistrées restent dans l’historique.');await load();}
  }
  async function saveDependentAmount(item){
    if(!canManage)return;
    const raw=dependentAmounts[String(item.id)]??'';
    const amount=raw===''?null:Number(raw);
    if(amount!==null&&(!Number.isFinite(amount)||amount<=0)){setError('Le montant mensuel doit être positif ou vide pour le calcul automatique.');return;}
    setSaving(true);setError('');setNotice('');
    const {error:e}=await supabase.from('staff_dependents').update({monthly_amount_cdf:amount,updated_at:new Date().toISOString()})
      .eq('id',item.id).eq('school_uuid',profile.school_id);
    if(e)setError('Modification du montant mensuel impossible : '+e.message);
    else{setNotice('Montant mensuel de retenue mis à jour.');await load();}
    setSaving(false);
  }
  async function addPrime(e){
    e.preventDefault();if(!canManage)return;
    if(!newPrime.staff_id||Number(newPrime.amount)<=0){setError('Choisissez un bénéficiaire et un montant de prime valide.');return;}
    setSaving(true);setError('');setNotice('');
    const {error:e2}=await supabase.from('payroll_primes').insert({school_uuid:profile.school_id,
      staff_id:Number(newPrime.staff_id),payroll_month:month,label:newPrime.label.trim()||'Prime',
      amount:Number(newPrime.amount),reason:newPrime.reason.trim()||null,decided_by:profile.id});
    if(e2)setError('Enregistrement de la prime impossible : '+e2.message);
    else{setNewPrime({staff_id:'',label:'Prime',amount:'',reason:''});setNotice('Prime décidée et enregistrée par le chef d’établissement.');}
    setSaving(false);await load();
  }
  async function savePayroll(){
    if(!preview.length){setError('Calculez d’abord la paie.');return null;}
    const invalidRows=preview.filter(x=>Number(x.net_pay)<0 || Number(x.total_deductions)>Number(x.gross));
    if(invalidRows.length){setError('Enregistrement bloqué : les retenues dépassent le salaire brut pour '+invalidRows.map(x=>x.staff_name).join(', ')+'. Corrigez les retenues ou le salaire avant de continuer.');return null;}
    setSaving(true);setError('');setNotice('');
    const {data:existingRun,error:checkError}=await supabase.from('payroll_runs').select('id,status')
      .eq('school_uuid',profile.school_id).eq('payroll_month',month).maybeSingle();
    if(checkError){setError('Vérification de la paie existante impossible : '+checkError.message);setSaving(false);return null;}
    if(existingRun?.status==='validated'){setError('Cette paie a déjà reçu les deux approbations et ne peut plus être remplacée.');setSaving(false);return null;}
    if(existingRun?.status && !['draft','pending_approval'].includes(existingRun.status)){setError('État de paie non reconnu : modification bloquée par sécurité.');setSaving(false);return null;}
    let run=existingRun;
    if(!run){
      const {data:created,error:createError}=await supabase.from('payroll_runs').insert({
        school_uuid:profile.school_id,payroll_month:month,status:'draft',created_by:profile.id
      }).select('id,status').single();
      if(createError){setError('Création de la paie impossible : '+createError.message);setSaving(false);return null;}
      run=created;
    }
    if(run.status!=='pending_approval'){
      const rows=preview.map(x=>({...x,school_uuid:profile.school_id,payroll_run_id:run.id}));
      const {error:itemError}=await supabase.from('payroll_items').upsert(rows,{onConflict:'payroll_run_id,staff_id'});
      if(itemError){setError('Enregistrement des fiches de paie impossible : '+itemError.message);setSaving(false);return null;}
    }
    setNotice('Brouillon de paie enregistré. Les montants sont conservés pour ce mois.');
    setSaving(false);
    return run.id;
  }
  async function validatePayroll(){
    if(!canApprovePayroll){setError('Seuls le comptable et le chef d’établissement peuvent approuver la paie.');return;}
    const runId=await savePayroll();
    if(!runId)return;
    const deductions=preview.flatMap(row=>(row.child_deductions||[]).flatMap(child=>(child.allocations||[]).map(allocation=>({
      staff_id:row.staff_id,student_id:child.student_id,charge_id:allocation.charge_id,amount:allocation.amount
    }))));
    setSaving(true);setError('');setNotice('');
    const {error:validationError}=await supabase.rpc('validate_payroll_with_student_deductions',{
      p_payroll_run_id:runId,p_deductions:deductions
    });
    if(validationError)setError('Approbation de la paie impossible : '+validationError.message);
    else{
      await load();
      const {data:updatedRun}=await supabase.from('payroll_runs')
        .select('id,status,accountant_approved_by,accountant_approved_at,head_approved_by,head_approved_at')
        .eq('id',runId).maybeSingle();
      setPayrollRun(updatedRun||null);
      setNotice(updatedRun?.status==='validated'
        ? 'Paie définitivement approuvée par le comptable et le chef d’établissement. Les retenues scolaires sont enregistrées en attente de leur validation comptable et directionnelle.'
        : 'Votre approbation est enregistrée. La paie reste en attente de l’approbation de l’autre responsable. Les retenues scolaires ne sont pas encore comptabilisées.');
    }
    setSaving(false);
  }
  function deductionBreakdown(row){
    const result={advance:0,children:0,mutuality:0,party:0,absence:0,ipr:0,other:0};
    row.deductions.forEach(d=>{
      const label=String(d.label||'').toLowerCase();
      if(/avance/.test(label))result.advance+=Number(d.amount||0);
      else if(/enfant|child/.test(label))result.children+=Number(d.amount||0);
      else if(/mutual|mutuelle/.test(label))result.mutuality+=Number(d.amount||0);
      else if(/fête|fete/.test(label))result.party+=Number(d.amount||0);
      else if(/absence/.test(label))result.absence+=Number(d.amount||0);
      else if(/\bipr\b|impôt professionnel/.test(label))result.ipr+=Number(d.amount||0);
      else result.other+=Number(d.amount||0);
    });
    return result;
  }
  function payrollColumns(row,index){
    const d=deductionBreakdown(row);
    return [index+1,row.staff_name,row.qualification,row.staff_function,row.hours_worked,money(row.rate),money(row.salary),money(row.prime),money(row.gross),
      money(d.advance),row.children_count||0,money(d.children),money(d.mutuality),money(d.party),row.absence_count||0,money(d.ipr),money(d.other),money(row.total_deductions),money(row.net_pay),'',''];
  }
  function payrollHeaders(){return ['N°','Nom et post-nom','QUAL','FONCTION','H/MOIS','TAUX','SALAIRE','PRIME','TOT','AVANCE','EN CH','FRAIS SCOL.','MUTUALITÉ','FÊTE','AB','IPR','AUTRES','TOT/RET','NET À PAYER','SIGN.','OBS.'];}
  function printPayroll(){
    if(!preview.length){setError('Calculez la paie avant impression.');return;}
    if(!filteredPayrollPreview.length){setError('Aucun agent ne correspond à la recherche pour l’impression.');return;}
    const selectedRows=filteredPayrollPreview;
    const totalGross=selectedRows.reduce((sum,row)=>sum+Number(row.gross||0),0);
    const totalDeductions=selectedRows.reduce((sum,row)=>sum+Number(row.total_deductions||0),0);
    const totalNet=selectedRows.reduce((sum,row)=>sum+Number(row.net_pay||0),0);
    const searchLabel=payrollSearch.trim()?(' · Recherche : '+payrollSearch.trim()):'';
    const printableRows=selectedRows.map((x,i)=>payrollColumns(x,i));
    const totalRow=Array(21).fill('');
    totalRow[1]='TOTAUX ('+selectedRows.length+' AGENT(S))';
    totalRow[8]=money(totalGross);
    totalRow[17]=money(totalDeductions);
    totalRow[18]=money(totalNet);
    printableRows.push(totalRow);
    printWorkspaceReport({schoolName:schoolIdentity.name,logoUrl:schoolIdentity.logo_url,title:'FICHE DE PAIE COLLECTIVE',
      subtitle:'Mois : '+new Date(month+'T00:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'})+' · '+selectedRows.length+' agent(s) · Montants en CDF'+searchLabel,
      headers:payrollHeaders(),rows:printableRows,
      orientation:'landscape',signatureBlocks:['Le Comptable','Le Chef d’établissement']});
    setNotice('Impression préparée pour '+selectedRows.length+' agent(s). Totaux : brut '+money(totalGross)+' CDF, retenues '+money(totalDeductions)+' CDF, net '+money(totalNet)+' CDF.');
  }
  function printIndividualPayroll(row){
    const monthLabel=new Date(month+'T00:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
    const baseDetail=row.hours_worked>0
      ?String(row.hours_worked)+' heure(s) × '+money(row.rate)+' CDF'
      :'Rémunération mensuelle fixe';
    const rows=[
      ['Salaire de base',baseDetail,money(row.salary)],
      ['Primes',String(primes.filter(x=>String(x.staff_id)===String(row.staff_id)).length)+' prime(s) attribuée(s)',money(row.prime)]
    ];
    rows.push(['TOTAL BRUT','',money(row.gross)]);
    if(row.deductions?.length){
      row.deductions.forEach(item=>rows.push([item.label,'Retenue individuelle',money(item.amount)]));
    }else{
      rows.push(['Aucune retenue','','0']);
    }
    rows.push(['TOTAL DES RETENUES','',money(row.total_deductions)]);
    rows.push(['NET À PAYER','',money(row.net_pay)]);
    const qualification=row.qualification?' · '+row.qualification:'';
    const fonction=row.staff_function?' · '+row.staff_function:'';
    printWorkspaceReport({schoolName:schoolIdentity.name,logoUrl:schoolIdentity.logo_url,title:'FICHE INDIVIDUELLE DE PAIE',
      subtitle:row.staff_name+qualification+fonction+' · '+monthLabel+' · Montants en CDF',
      headers:['Rubrique','Base / détail','Montant (CDF)'],rows,orientation:'portrait',
      signatureBlocks:['L’Agent','Le Comptable','Le Chef d’établissement']});
  }
  return <section style={styles.panel}>
    <div style={styles.panelTitle}><div><h2>Gestion de la paie</h2><p>Les données de personnel et les heures sont récupérées automatiquement. Les retenues et les primes suivent les décisions de votre établissement.</p></div>
      <button type="button" onClick={load} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
    <div style={styles.field}><label style={styles.label}>Mois de paie</label><input type="month" style={styles.textInput} value={month.slice(0,7)} onChange={e=>{setMonth(e.target.value+'-01');setPreview([]);}}/></div>
    {error&&<p style={styles.error}>{error}</p>}{notice&&<p style={styles.notice}><CheckCircle2 size={17}/> {notice}</p>}
    <div style={{display:'flex',gap:8,flexWrap:'wrap',margin:'14px 0'}}>
      <button type="button" onClick={()=>setActiveTab('pay')} style={activeTab==='pay'?styles.primaryButton:styles.secondaryButton}>Fiche collective</button>
      <button type="button" onClick={()=>setActiveTab('settings')} style={activeTab==='settings'?styles.primaryButton:styles.secondaryButton}>Paramètres salariaux</button>
      <button type="button" onClick={()=>setActiveTab('deductions')} style={activeTab==='deductions'?styles.primaryButton:styles.secondaryButton}>Retenues de l’école</button>
      <button type="button" onClick={()=>setActiveTab('primes')} style={activeTab==='primes'?styles.primaryButton:styles.secondaryButton}>Primes</button>
    </div>
    {loading?<p style={styles.muted}>Chargement des données de paie...</p>:<>
    {activeTab==='settings'&&<div>
      {!settingsSection?<div>
        <p style={styles.planDescription}>Choisissez une rubrique pour ouvrir ses paramètres. Les autres rubriques restent fermées afin de garder une page courte.</p>
        <div style={styles.schoolMenuGrid}>
          {[
            ['rates','Barème des taux horaires','Définir le tarif par grade académique'],
            ['dependents','Enfants en charge','Rattacher les élèves inscrits et régler la retenue mensuelle'],
            ['remuneration','Rémunération du personnel','Choisir le mode horaire ou le salaire mensuel fixe']
          ].map(([key,label,description])=><button key={key} type="button" onClick={()=>setSettingsSection(key)}
            style={{...styles.schoolMenuCard,minHeight:88,flexDirection:'column',alignItems:'flex-start',gap:5,padding:13}}>
            <strong>{label}</strong><span style={{fontSize:12,color:'#64748b',lineHeight:1.35}}>{description}</span>
          </button>)}
        </div>
      </div>:<>
        <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:15,flexWrap:'wrap'}}>
          <button type="button" style={styles.secondaryButton} onClick={()=>setSettingsSection('')}><ArrowLeft size={16}/> Retour aux rubriques</button>
          <strong>{settingsSection==='rates'?'Barème des taux horaires':settingsSection==='dependents'?'Enfants en charge': 'Rémunération du personnel'}</strong>
        </div>
        {settingsSection==='rates'&&<div><h3>Barème des taux horaires par grade académique</h3>
      <p style={styles.planDescription}>Le chef d’établissement définit ici le tarif applicable dans son école pour chaque grade. Le barème est propre à cet établissement et sert au calcul des salaires horaires.</p>
      {canManage&&<form onSubmit={savePayrollGradeRate} style={styles.planCard}><div style={styles.formGrid}>
        <div style={styles.field}><label style={styles.label}>Grade académique</label><input style={styles.textInput} value={rateGrade} onChange={e=>setRateGrade(e.target.value)} placeholder="Ex. Licencié, Gradué, Diplômé d’État" required/></div>
        <div style={styles.field}><label style={styles.label}>Tarif par heure (CDF)</label><input type="number" min="1" step="1" style={styles.textInput} value={rateAmount} onChange={e=>setRateAmount(e.target.value)} placeholder="Ex. 3400" required/></div>
      </div><button type="submit" disabled={saving} style={styles.primaryButton}>Enregistrer le tarif du grade</button></form>}
      {gradeRates.length===0?<div style={styles.empty}>Aucun taux horaire configuré pour le moment.</div>:(()=>{
        const unique=gradeRates.filter((rate,index,all)=>all.findIndex(x=>normalizeAcademicGrade(x.academic_grade)===normalizeAcademicGrade(rate.academic_grade))===index);
        const q=rateSearch.trim().toLocaleLowerCase('fr');
        const filtered=unique.filter(rate=>String(rate.academic_grade||'').toLocaleLowerCase('fr').includes(q));
        const pages=Math.max(1,Math.ceil(filtered.length/20));
        const rows=filtered.slice((ratePage-1)*20,ratePage*20);
        return <div style={{display:'grid',gap:9,marginTop:12}}>
          <input type="search" style={styles.textInput} value={rateSearch} onChange={e=>{setRateSearch(e.target.value);setRatePage(1);}} placeholder="Rechercher un grade académique…"/>
          <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:canManage?440:320}}>
            <thead><tr>{['Grade académique','Tarif horaire','Action'].map(h=><th key={h} style={{textAlign:'left',padding:9,borderBottom:'1px solid #cbd5e1',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
            <tbody>{rows.map(rate=><tr key={rate.id}><td style={{padding:9,borderBottom:'1px solid #e2e8f0'}}>{rate.academic_grade}</td><td style={{padding:9,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap'}}>{money(rate.hourly_rate_cdf)} CDF</td><td style={{padding:9,borderBottom:'1px solid #e2e8f0'}}>{canManage&&<button type="button" style={styles.secondaryButton} onClick={()=>{setRateGrade(rate.academic_grade);setRateAmount(String(rate.hourly_rate_cdf));}}>Modifier</button>}</td></tr>)}</tbody>
          </table></div>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}><small style={styles.planDescription}>{filtered.length} grade(s) · Page {ratePage} / {pages}</small><div style={{display:'flex',gap:6}}><button type="button" disabled={ratePage<=1} style={styles.secondaryButton} onClick={()=>setRatePage(v=>Math.max(1,v-1))}>Précédent</button><button type="button" disabled={ratePage>=pages} style={styles.secondaryButton} onClick={()=>setRatePage(v=>Math.min(pages,v+1))}>Suivant</button></div></div>
        </div>;
      })()}
      </div>}
        {settingsSection==='dependents'&&<div><h3>Enfants en charge scolarisés dans l’établissement</h3>
      <p style={styles.planDescription}>Recherchez un enseignant par son nom, puis ouvrez sa fiche pour rattacher les élèves actuellement inscrits. La retenue mensuelle est calculée à 1/10 des frais annuels, sauf montant particulier fixé par la direction, et reste plafonnée au solde dû.</p>
      {!selectedDependentStaffId?<div style={{display:'grid',gap:10}}>
        <label style={styles.label}>Rechercher un enseignant</label>
        <input type="search" autoComplete="off" style={styles.textInput} value={dependentStaffSearch}
          onChange={e=>{setDependentStaffSearch(e.target.value);setDependentStaffPage(1);}} placeholder="Nom, post-nom ou prénom de l’enseignant…"/>
        {(()=>{
          const teachers=staff.filter(p=>/enseign|professeur/i.test(String(p.fonction||'')));
          const query=dependentStaffSearch.trim().toLocaleLowerCase('fr');
          const filteredTeachers=teachers.filter(p=>!query||[p.nom,p.post_nom,p.prenom,p.matricule,p.academic_grade]
            .filter(Boolean).some(v=>String(v).toLocaleLowerCase('fr').includes(query)));
          const teacherPageSize=20;
          const teacherPageCount=Math.max(1,Math.ceil(filteredTeachers.length/teacherPageSize));
          const visibleTeachers=filteredTeachers.slice((dependentStaffPage-1)*teacherPageSize,dependentStaffPage*teacherPageSize);
          return <>
            <p style={styles.planDescription}>{filteredTeachers.length} résultat(s) sur ${teachers.length} enseignant(s) · Page {dependentStaffPage} / {teacherPageCount}</p>
            {visibleTeachers.length?<div style={{display:'grid',gap:7}}>
              {visibleTeachers.map(p=>{
                const count=dependents.filter(d=>String(d.staff_id)===String(p.id)).length;
                return <button key={p.id} type="button" onClick={()=>setSelectedDependentStaffId(String(p.id))}
                  style={{...styles.planCard,textAlign:'left',display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,cursor:'pointer'}}>
                  <span><strong>{[p.nom,p.post_nom,p.prenom].filter(Boolean).join(' ')}</strong>
                    <small style={{display:'block',color:'#64748b',marginTop:4}}>{p.academic_grade||'Grade non précisé'} · {count} enfant(s) rattaché(s)</small></span>
                  <span style={styles.secondaryButton}>Ouvrir</span>
                </button>;
              })}
            </div>:<div style={styles.empty}>{teachers.length?'Aucun enseignant ne correspond à cette recherche.':'Aucun enseignant actif trouvé dans cet établissement.'}</div>}
            {filteredTeachers.length>teacherPageSize&&<div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
              <small style={styles.planDescription}>{filteredTeachers.length} enseignant(s) trouvé(s)</small>
              <div style={{display:'flex',gap:6}}>
                <button type="button" disabled={dependentStaffPage<=1} style={styles.secondaryButton} onClick={()=>setDependentStaffPage(v=>Math.max(1,v-1))}>Précédent</button>
                <button type="button" disabled={dependentStaffPage>=teacherPageCount} style={styles.secondaryButton} onClick={()=>setDependentStaffPage(v=>Math.min(teacherPageCount,v+1))}>Suivant</button>
              </div>
            </div>}
          </>;
        })()}
      </div>:(()=>{
        const p=staff.find(x=>String(x.id)===String(selectedDependentStaffId));
        if(!p)return <div><button type="button" style={styles.secondaryButton} onClick={()=>setSelectedDependentStaffId('')}>Retour à la liste</button><p style={styles.empty}>Enseignant introuvable.</p></div>;
        const personDependents=dependents.filter(d=>String(d.staff_id)===String(p.id));
        return <div style={{display:'grid',gap:12}}>
          <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap'}}>
            <button type="button" style={styles.secondaryButton} onClick={()=>setSelectedDependentStaffId('')}><ArrowLeft size={16}/> Retour à la liste des enseignants</button>
          </div>
          <article style={styles.planCard}>
            <strong>{[p.nom,p.post_nom,p.prenom].filter(Boolean).join(' ')}</strong>
            <p style={styles.planDescription}>{p.academic_grade||'Grade non précisé'} · {personDependents.length} enfant(s) rattaché(s)</p>
            {personDependents.length>0?<div style={{display:'grid',gap:8,margin:'8px 0'}}>
              <input type="search" style={styles.textInput} value={dependentListSearch} onChange={e=>{setDependentListSearch(e.target.value);setDependentListPage(1);}} placeholder="Rechercher un élève rattaché…"/>
              {(()=>{
                const q=dependentListSearch.trim().toLocaleLowerCase('fr');
                const filtered=personDependents.filter(d=>{
                  const student=enrolledStudents.find(x=>String(x.id)===String(d.student_id));
                  return !q||[student?.display_name,student?.matricule,student?.class_name].filter(Boolean).some(v=>String(v).toLocaleLowerCase('fr').includes(q));
                });
                const pages=Math.max(1,Math.ceil(filtered.length/20));
                const rows=filtered.slice((dependentListPage-1)*20,dependentListPage*20);
                return <>
                  <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:650}}>
                    <thead><tr>{['Élève / matricule','Classe','Frais annuels','Retenue mensuelle','Solde dû','Action'].map(h=><th key={h} style={{textAlign:'left',padding:8,borderBottom:'1px solid #cbd5e1',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
                    <tbody>{rows.map(d=>{
                      const student=enrolledStudents.find(x=>String(x.id)===String(d.student_id));
                      const annual=studentFeeCharges.filter(c=>String(c.student_id)===String(d.student_id)).reduce((sum,c)=>sum+Number(c.amount_due||0),0);
                      const paid=studentFeePayments.filter(payment=>payment.status==='confirmed'&&studentFeeCharges.some(c=>String(c.id)===String(payment.charge_id)&&String(c.student_id)===String(d.student_id))).reduce((sum,payment)=>sum+Number(payment.amount_paid||0),0);
                      const monthly=Number(d.monthly_amount_cdf||0)>0?Number(d.monthly_amount_cdf):annual/10;
                      return <tr key={d.id}>
                        <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}><strong>{student?.display_name||'Élève non trouvé'}</strong><small style={{display:'block',color:'#64748b'}}>{student?.matricule||'Sans matricule'}</small></td>
                        <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{student?.class_name||'Classe non précisée'}</td>
                        <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap'}}>{money(annual)} CDF</td>
                        <td style={{padding:8,borderBottom:'1px solid #e2e8f0',minWidth:175}}><strong>{money(monthly)} CDF</strong>{canManage&&<div style={{display:'flex',gap:5,marginTop:5}}><input type="number" min="1" step="1" style={{...styles.textInput,minWidth:110}} value={dependentAmounts[String(d.id)]??''} onChange={e=>setDependentAmounts(v=>({...v,[String(d.id)]:e.target.value}))} placeholder="Montant personnalisé"/><button type="button" disabled={saving} onClick={()=>saveDependentAmount(d)} style={styles.secondaryButton}>OK</button></div>}</td>
                        <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap'}}>{money(Math.max(0,annual-paid))} CDF</td>
                        <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{canManage&&<button type="button" disabled={saving} onClick={()=>removeStaffDependent(d)} style={styles.secondaryButton}>Retirer</button>}</td>
                      </tr>;
                    })}</tbody>
                  </table></div>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}><small style={styles.planDescription}>{filtered.length} élève(s) rattaché(s) · Page {dependentListPage} / {pages}</small><div style={{display:'flex',gap:6}}><button type="button" disabled={dependentListPage<=1} style={styles.secondaryButton} onClick={()=>setDependentListPage(v=>Math.max(1,v-1))}>Précédent</button><button type="button" disabled={dependentListPage>=pages} style={styles.secondaryButton} onClick={()=>setDependentListPage(v=>Math.min(pages,v+1))}>Suivant</button></div></div>
                </>;
              })()}
            </div>:<p style={styles.planDescription}>Aucun élève rattaché.</p>}
            {canManage&&<form onSubmit={e=>addStaffDependent(e,p.id)} style={{display:'grid',gap:8,marginTop:10}}>
              <label style={styles.label}>Rechercher l’élève par nom ou matricule</label>
              <input type="search" autoComplete="off" style={styles.textInput}
                value={dependentStudentSearch[String(p.id)]||''}
                onChange={e=>{
                  setDependentStudentSearch(v=>({...v,[String(p.id)]:e.target.value}));
                  setDependentStudentPage(v=>({...v,[String(p.id)]:1}));
                  setNewDependent(v=>v.staff_id===String(p.id)?{...v,student_id:''}:v);
                }}
                placeholder="Tapez le nom, post-nom, prénom ou matricule…"/>
              {newDependent.staff_id===String(p.id)&&newDependent.student_id&&(()=>{
                const selected=enrolledStudents.find(student=>String(student.id)===String(newDependent.student_id));
                return selected?<div style={{padding:10,borderRadius:8,background:'#eff6ff',border:'1px solid #bfdbfe'}}>
                  <strong>Élève sélectionné : {selected.display_name}</strong>
                  <p style={styles.planDescription}>{selected.matricule||'Sans matricule'} · {selected.class_name}</p>
                  <button type="button" style={styles.secondaryButton} onClick={()=>setNewDependent(v=>({...v,student_id:''}))}>Changer d’élève</button>
                </div>:null;
              })()}
              {(()=>{
                const query=String(dependentStudentSearch[String(p.id)]||'').trim().toLocaleLowerCase('fr');
                if(!query)return <p style={styles.planDescription}>Commencez à saisir un nom ou un matricule pour afficher les élèves inscrits.</p>;
                const matches=enrolledStudents.filter(student=>
                  !dependents.some(d=>String(d.student_id)===String(student.id)) &&
                  [student.nom,student.post_nom,student.prenom,student.matricule,student.display_name]
                    .filter(Boolean).some(value=>String(value).toLocaleLowerCase('fr').includes(query))
                );
                const pageSize=20;
                const page=Math.min(dependentStudentPage[String(p.id)]||1,Math.max(1,Math.ceil(matches.length/pageSize)));
                const pageCount=Math.max(1,Math.ceil(matches.length/pageSize));
                const visibleMatches=matches.slice((page-1)*pageSize,page*pageSize);
                return <div style={{display:'grid',gap:5,maxHeight:360,overflowY:'auto'}}>
                  <small style={styles.planDescription}>{matches.length} élève(s) correspondant(s) · Page {page} / {pageCount}</small>
                  {matches.length?visibleMatches.map(student=><button key={student.id} type="button"
                    onClick={()=>{
                      setNewDependent(v=>({staff_id:String(p.id),student_id:String(student.id),monthly_amount_cdf:v.staff_id===String(p.id)?v.monthly_amount_cdf:''}));
                      setDependentStudentSearch(v=>({...v,[String(p.id)]:student.display_name}));
                    }}
                    style={{...styles.secondaryButton,textAlign:'left',justifyContent:'flex-start',padding:10}}>
                    <strong>{student.display_name}</strong><span style={{fontSize:12,opacity:.8}}>{student.matricule||'Sans matricule'} · {student.class_name}</span>
                  </button>):<p style={styles.planDescription}>Aucun élève inscrit correspondant. Vérifiez l’orthographe ou le matricule.</p>}
                  {matches.length>pageSize&&<div style={{display:'flex',justifyContent:'space-between',gap:8,alignItems:'center'}}>
                    <button type="button" disabled={page<=1} style={styles.secondaryButton} onClick={()=>setDependentStudentPage(v=>({...v,[String(p.id)]:Math.max(1,page-1)}))}>Précédent</button>
                    <button type="button" disabled={page>=pageCount} style={styles.secondaryButton} onClick={()=>setDependentStudentPage(v=>({...v,[String(p.id)]:Math.min(pageCount,page+1)}))}>Suivant</button>
                  </div>}
                </div>;
              })()}
              <input type="number" min="1" step="1" style={styles.textInput}
                value={newDependent.staff_id===String(p.id)?newDependent.monthly_amount_cdf:''}
                onChange={e=>setNewDependent(v=>({...v,staff_id:String(p.id),monthly_amount_cdf:e.target.value}))}
                placeholder="Montant mensuel fixé par la direction (laisser vide = frais annuels ÷ 10)"/>
              <button type="submit" disabled={saving||!enrolledStudents.length} style={styles.secondaryButton}>Rattacher cet élève et configurer sa retenue</button>
            </form>}
          </article>
        </div>;
      })()}
      </div>}
        {settingsSection==='remuneration'&&<div><h3>Rémunération du personnel</h3><p style={styles.planDescription}>Pour les paiements à l’heure, le taux est automatiquement repris du barème défini par l’établissement selon le grade académique. Le salaire mensuel fixe reste configurable agent par agent.</p>
      {(()=>{
        const q=staffPaySearch.trim().toLocaleLowerCase('fr');
        const filtered=staff.filter(p=>!q||[p.nom,p.post_nom,p.prenom,p.matricule,p.fonction,p.academic_grade].filter(Boolean).some(v=>String(v).toLocaleLowerCase('fr').includes(q)));
        const pages=Math.max(1,Math.ceil(filtered.length/20));
        const rows=filtered.slice((staffPayPage-1)*20,staffPayPage*20);
        return <div style={{display:'grid',gap:9,marginTop:12}}>
          <input type="search" style={styles.textInput} value={staffPaySearch} onChange={e=>{setStaffPaySearch(e.target.value);setStaffPayPage(1);}} placeholder="Rechercher un agent, matricule, grade ou fonction…"/>
          <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:760}}>
            <thead><tr>{['Agent / matricule','Grade / fonction','Heures du mois','Mode','Taux horaire / salaire fixe',''].map(h=><th key={h} style={{textAlign:'left',padding:8,borderBottom:'1px solid #cbd5e1',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
            <tbody>{rows.map(p=>{const x=settings[String(p.id)]||{};const hourly=(x.pay_type||'hourly')==='hourly';const rate=gradeRates.find(r=>r.is_active!==false&&normalizeAcademicGrade(r.academic_grade)===normalizeAcademicGrade(p.academic_grade));return <tr key={p.id}>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap'}}><strong>{[p.nom,p.post_nom,p.prenom].filter(Boolean).join(' ')}</strong><small style={{display:'block',color:'#64748b'}}>{p.matricule||'Sans matricule'}</small></td>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{p.academic_grade||p.fonction||'Personnel'}</td>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0',whiteSpace:'nowrap'}}>{money(hours[String(p.id)]||0)} h</td>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}><select disabled={!canManage} style={{...styles.textInput,minWidth:130}} value={x.pay_type||'hourly'} onChange={e=>setSettings(v=>({...v,[String(p.id)]:{...v[String(p.id)],pay_type:e.target.value}}))}><option value="hourly">À l’heure</option><option value="fixed">Salaire fixe</option></select></td>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0',minWidth:190}}>{hourly?<><strong>{rate?money(rate.hourly_rate_cdf)+' CDF/h':'Tarif non défini'}</strong><small style={{display:'block',color:'#64748b'}}>{rate?'Barème de l’établissement':'Configurer le grade dans les taux horaires'}</small></>:<input disabled={!canManage} type="number" min="0" style={{...styles.textInput,minWidth:150}} value={x.monthly_salary??''} onChange={e=>setSettings(v=>({...v,[String(p.id)]:{...v[String(p.id)],monthly_salary:e.target.value}}))} placeholder="Montant en CDF"/>}</td>
              <td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}></td>
            </tr>;})}</tbody>
          </table></div>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}><small style={styles.planDescription}>{filtered.length} agent(s) · Page {staffPayPage} / {pages}</small><div style={{display:'flex',gap:6}}><button type="button" disabled={staffPayPage<=1} style={styles.secondaryButton} onClick={()=>setStaffPayPage(v=>Math.max(1,v-1))}>Précédent</button><button type="button" disabled={staffPayPage>=pages} style={styles.secondaryButton} onClick={()=>setStaffPayPage(v=>Math.min(pages,v+1))}>Suivant</button></div></div>
        </div>;
      })()}
      {canManage&&<button type="button" disabled={saving} onClick={saveSettings} style={styles.primaryButton}>Enregistrer les rémunérations</button>}
      {!canManage&&<p style={styles.note}>Consultation uniquement. Seul le chef d’établissement modifie les paramètres salariaux.</p>}
      </div>}
      </>}
    </div>}{activeTab==='deductions'&&<div><h3>Rubriques de retenues propres à l’établissement</h3><p style={styles.planDescription}>Aucun montant ni taux n’est imposé par Mr-pen. Chaque école crée ses propres rubriques et leurs règles de calcul.</p>
      {canManage&&<form onSubmit={addRule} style={styles.planCard}><div style={styles.formGrid}>
        <div style={styles.field}><label style={styles.label}>Nom de la rubrique</label><input style={styles.textInput} value={newRule.label} onChange={e=>setNewRule(v=>({...v,label:e.target.value}))} placeholder="Ex. Mutualité, IPR, Fête..." required/></div>
        <div style={styles.field}><label style={styles.label}>Mode de calcul</label><select style={styles.textInput} value={newRule.rule_type} onChange={e=>setNewRule(v=>({...v,rule_type:e.target.value}))}><option value="fixed">Montant fixe mensuel</option><option value="percent">Pourcentage</option></select></div>
        {newRule.rule_type!=='percent'?<div style={styles.field}><label style={styles.label}>Montant (CDF)</label><input type="number" min="0" step="0.01" style={styles.textInput} value={newRule.amount} onChange={e=>setNewRule(v=>({...v,amount:e.target.value}))} required/></div>:<><div style={styles.field}><label style={styles.label}>Pourcentage (%)</label><input type="number" min="0" step="0.0001" style={styles.textInput} value={newRule.percentage} onChange={e=>setNewRule(v=>({...v,percentage:e.target.value}))} required/></div><div style={styles.field}><label style={styles.label}>Base de calcul</label><select style={styles.textInput} value={newRule.calculation_base} onChange={e=>setNewRule(v=>({...v,calculation_base:e.target.value}))}><option value="gross">Total brut</option><option value="salary">Salaire hors prime</option></select></div></>}
      </div><button disabled={saving} style={styles.primaryButton}>Ajouter cette retenue</button></form>}
      <h3 style={{marginTop:24}}>Prêts, avances et autres retenues individuelles</h3>
      <p style={styles.planDescription}>Ces retenues sont ajoutées uniquement au membre du personnel concerné et au mois sélectionné. Elles ne sont jamais appliquées à toute l’équipe.</p>
      {canManage&&<form onSubmit={addStaffDeduction} style={styles.planCard}><div style={styles.formGrid}>
        <div style={styles.field}><label style={styles.label}>Membre du personnel</label><select required style={styles.textInput} value={newStaffDeduction.staff_id} onChange={e=>setNewStaffDeduction(v=>({...v,staff_id:e.target.value}))}><option value="">Choisir un agent</option>{staff.map(p=><option key={p.id} value={p.id}>{[p.nom,p.post_nom,p.prenom].filter(Boolean).join(' ')}</option>)}</select></div>
        <div style={styles.field}><label style={styles.label}>Type de retenue</label><select style={styles.textInput} value={newStaffDeduction.category} onChange={e=>setNewStaffDeduction(v=>({...v,category:e.target.value,label:e.target.value==='pret'?'Remboursement prêt':e.target.value==='avance'?'Remboursement avance':''}))}><option value="pret">Prêt</option><option value="avance">Avance</option><option value="autre">Autre</option></select></div>
        <div style={styles.field}><label style={styles.label}>Libellé</label><input required style={styles.textInput} value={newStaffDeduction.label} onChange={e=>setNewStaffDeduction(v=>({...v,label:e.target.value}))} placeholder="Ex. Avance de décembre"/></div>
        <div style={styles.field}><label style={styles.label}>Montant à retenir ce mois (CDF)</label><input required type="number" min="1" step="0.01" style={styles.textInput} value={newStaffDeduction.amount} onChange={e=>setNewStaffDeduction(v=>({...v,amount:e.target.value}))}/></div>
        <div style={styles.field}><label style={styles.label}>Observation</label><input style={styles.textInput} value={newStaffDeduction.note} onChange={e=>setNewStaffDeduction(v=>({...v,note:e.target.value}))} placeholder="Détail facultatif"/></div>
      </div><button disabled={saving} style={styles.primaryButton}>Ajouter cette retenue au mois choisi</button></form>}
      {staffDeductions.length===0?<div style={styles.empty}>Aucun prêt, avance ou autre retenue individuelle pour ce mois.</div>:<div style={{display:'grid',gap:8}}><input type='search' value={deductionSearch} onChange={e=>{setDeductionSearch(e.target.value);setDeductionPage(1);}} placeholder='Rechercher un agent, libellé ou type…' style={styles.textInput}/><div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:680}}><thead><tr>{['Agent','Type','Libellé','Montant (CDF)','Observation',...(canManage?['Action']:[])].map(h=><th key={h} style={{padding:8,textAlign:'left',borderBottom:'2px solid #cbd5e1',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{visibleStaffDeductions.map(d=><tr key={d.id}>{[staff.find(p=>String(p.id)===String(d.staff_id))?.nom||'Agent',d.category==='pret'?'Prêt':d.category==='avance'?'Avance':'Autre',d.label,money(d.amount),d.note||'—'].map((v,i)=><td key={i} style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{v}</td>)}{canManage&&<td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}><button type='button' onClick={()=>removeStaffDeduction(d)} style={styles.secondaryButton}>Supprimer</button></td>}</tr>)}</tbody></table></div><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}><span style={styles.planDescription}>{staffDeductionRows.length} résultat(s) · Page {Math.min(deductionPage,deductionPageCount)}/{deductionPageCount}</span><div style={{display:'flex',gap:6}}><button type='button' disabled={deductionPage<=1} onClick={()=>setDeductionPage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type='button' disabled={deductionPage>=deductionPageCount} onClick={()=>setDeductionPage(p=>Math.min(deductionPageCount,p+1))} style={styles.secondaryButton}>Suivant</button></div></div></div>}
      <h3 style={{marginTop:24}}>Retenues générales de l’établissement</h3>
      <div style={{display:'grid',gap:8}}><div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}><input type='search' value={deductionSearch} onChange={e=>{setDeductionSearch(e.target.value);setDeductionPage(1);setGeneralRulePage(1);}} placeholder='Rechercher une rubrique…' style={{...styles.textInput,flex:'1 1 220px'}}/><span style={styles.planDescription}>{generalRuleRows.length} rubrique(s)</span></div><div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:600}}><thead><tr>{['Rubrique','Règle de calcul','Statut',...(canManage?['Action']:[])].map(h=><th key={h} style={{padding:8,textAlign:'left',borderBottom:'2px solid #cbd5e1',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{visibleGeneralRules.map(rule=><tr key={rule.id}><td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{rule.label}</td><td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{rule.rule_type==='fixed'?'Montant fixe : '+money(rule.amount)+' CDF':rule.rule_type==='per_child'?'Ancienne règle par enfant — non appliquée':'Pourcentage : '+rule.percentage+' % sur '+(rule.calculation_base==='salary'?'le salaire':'le total brut')}</td><td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{rule.is_active?'Active':'Désactivée'}</td>{canManage&&<td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}><button type='button' onClick={()=>toggleRule(rule)} style={styles.secondaryButton}>{rule.is_active?'Désactiver':'Réactiver'}</button></td>}</tr>)}</tbody></table></div><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}><span style={styles.planDescription}>{generalRuleRows.length} rubrique(s) · Page {Math.min(generalRulePage,generalRulePageCount)}/{generalRulePageCount}</span><div style={{display:'flex',gap:6}}><button type='button' disabled={generalRulePage<=1} onClick={()=>setGeneralRulePage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type='button' disabled={generalRulePage>=generalRulePageCount} onClick={()=>setGeneralRulePage(p=>Math.min(generalRulePageCount,p+1))} style={styles.secondaryButton}>Suivant</button></div></div></div>
    </div>}
    {activeTab==='primes'&&<div><h3>Primes décidées par le chef d’établissement</h3><p style={styles.planDescription}>Les primes ne sont jamais attribuées automatiquement. Le chef d’établissement choisit le bénéficiaire, le montant et le motif pour le mois choisi.</p>
      {canManage&&<form onSubmit={addPrime} style={styles.planCard}><div style={styles.formGrid}>
        <div style={styles.field}><label style={styles.label}>Bénéficiaire</label><select required style={styles.textInput} value={newPrime.staff_id} onChange={e=>setNewPrime(v=>({...v,staff_id:e.target.value}))}><option value="">Choisir un agent</option>{staff.map(p=><option key={p.id} value={p.id}>{[p.nom,p.post_nom,p.prenom].filter(Boolean).join(' ')}</option>)}</select></div>
        <div style={styles.field}><label style={styles.label}>Nom de la prime</label><input style={styles.textInput} value={newPrime.label} onChange={e=>setNewPrime(v=>({...v,label:e.target.value}))}/></div>
        <div style={styles.field}><label style={styles.label}>Montant (CDF)</label><input type="number" min="1" style={styles.textInput} value={newPrime.amount} onChange={e=>setNewPrime(v=>({...v,amount:e.target.value}))} required/></div>
        <div style={styles.field}><label style={styles.label}>Motif</label><input style={styles.textInput} value={newPrime.reason} onChange={e=>setNewPrime(v=>({...v,reason:e.target.value}))} placeholder="Motif facultatif"/></div>
      </div><button disabled={saving} style={styles.primaryButton}>Enregistrer la prime décidée</button></form>}
      {primes.length===0?<div style={styles.empty}>Aucune prime enregistrée pour ce mois.</div>:<div style={{display:'grid',gap:8}}><input type='search' value={primeSearch} onChange={e=>{setPrimeSearch(e.target.value);setPrimePage(1);}} placeholder='Rechercher un bénéficiaire ou une prime…' style={styles.textInput}/><div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:540}}><thead><tr>{['Bénéficiaire','Prime','Montant (CDF)','Motif'].map(h=><th key={h} style={{padding:8,textAlign:'left',borderBottom:'2px solid #cbd5e1',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{visiblePrimes.map(p=><tr key={p.id}><td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{staff.find(x=>String(x.id)===String(p.staff_id))?.nom||'Agent'}</td><td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{p.label}</td><td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{money(p.amount)}</td><td style={{padding:8,borderBottom:'1px solid #e2e8f0'}}>{p.reason||'—'}</td></tr>)}</tbody></table></div><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}><span style={styles.planDescription}>{primeRows.length} résultat(s) · Page {Math.min(primePage,primePageCount)}/{primePageCount}</span><div style={{display:'flex',gap:6}}><button type='button' disabled={primePage<=1} onClick={()=>setPrimePage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type='button' disabled={primePage>=primePageCount} onClick={()=>setPrimePage(p=>Math.min(primePageCount,p+1))} style={styles.secondaryButton}>Suivant</button></div></div></div>}
      {!canManage&&<p style={styles.note}>Consultation uniquement : seul le chef d’établissement décide des primes.</p>}
    </div>}
    {activeTab==='pay'&&<div>{payrollRun&&<div style={{...styles.planCard,marginBottom:12}}><strong>État de validation : {payrollRun.status==='validated'?'Validée par les deux responsables':payrollRun.status==='pending_approval'?'En attente de la deuxième approbation':'Brouillon'}</strong><p style={styles.planDescription}>Comptable : {payrollRun.accountant_approved_at?'Approbation enregistrée':'En attente'} · Chef d’établissement : {payrollRun.head_approved_at?'Approbation enregistrée':'En attente'}</p></div>}<div style={styles.formGrid}><article style={styles.planCard}><strong>{staff.length}</strong><p style={styles.planDescription}>Personnel actif</p></article><article style={styles.planCard}><strong>{money(Object.values(hours).reduce((a,b)=>a+b,0))} h</strong><p style={styles.planDescription}>Heures prestées</p></article><article style={styles.planCard}><strong>{money(preview.reduce((s,x)=>s+x.gross,0))} CDF</strong><p style={styles.planDescription}>Total brut calculé</p></article><article style={styles.planCard}><strong>{money(preview.reduce((s,x)=>s+x.net_pay,0))} CDF</strong><p style={styles.planDescription}>Net total à payer</p></article></div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',margin:'12px 0'}}><button type="button" onClick={compute} style={styles.primaryButton}>Calculer la paie</button><button type="button" disabled={!preview.length||saving} onClick={savePayroll} style={styles.secondaryButton}>Enregistrer le brouillon</button>{canApprovePayroll&&<button type="button" disabled={!preview.length||saving||payrollRun?.status==='validated'} onClick={validatePayroll} style={styles.primaryButton}>Approuver la paie</button>}<button type="button" disabled={!preview.length} onClick={printPayroll} style={styles.secondaryButton}>Imprimer la fiche collective</button></div>
      {preview.length>0&&<div style={{display:'grid',gap:9}}><div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}><input type='search' value={payrollSearch} onChange={e=>{setPayrollSearch(e.target.value);setPayrollPage(1);}} placeholder='Rechercher un agent, grade ou fonction…' style={{...styles.textInput,flex:'1 1 240px',minWidth:180}}/><span style={styles.planDescription}>{filteredPayrollPreview.length} résultat(s) · {preview.length} agent(s)</span></div><div style={styles.formGrid}><article style={styles.planCard}><strong>{money(filteredPayrollPreview.reduce((sum,row)=>sum+Number(row.gross||0),0))} CDF</strong><p style={styles.planDescription}>Brut des agents affichés par la recherche</p></article><article style={styles.planCard}><strong>{money(filteredPayrollPreview.reduce((sum,row)=>sum+Number(row.total_deductions||0),0))} CDF</strong><p style={styles.planDescription}>Retenues des agents affichés</p></article><article style={styles.planCard}><strong>{money(filteredPayrollPreview.reduce((sum,row)=>sum+Number(row.net_pay||0),0))} CDF</strong><p style={styles.planDescription}>Net à payer des agents affichés</p></article></div><div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:11,minWidth:1450}}><thead><tr>{payrollHeaders().map(x=><th key={x} style={{padding:7,borderBottom:'2px solid #cbd5e1',textAlign:'left',whiteSpace:'nowrap'}}>{x}</th>)}<th style={{padding:7,borderBottom:'2px solid #cbd5e1'}}>FICHE</th></tr></thead><tbody>{visiblePayrollPreview.map(x=>{const i=preview.findIndex(row=>String(row.staff_id)===String(x.staff_id));return <tr key={x.staff_id}>{payrollColumns(x,i).map((v,j)=><td key={j} style={{padding:7,borderBottom:'1px solid #e2e8f0',whiteSpace:j===1?'nowrap':'normal'}}>{v}</td>)}<td style={{padding:7,borderBottom:'1px solid #e2e8f0'}}><button type='button' onClick={()=>printIndividualPayroll(x)} style={styles.secondaryButton}>Imprimer</button></td></tr>;})}</tbody></table></div><div style={{display:'flex',gap:8,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'}}><span style={styles.planDescription}>Page {Math.min(payrollPage,payrollPageCount)} / {payrollPageCount} · 20 lignes par page</span><div style={{display:'flex',gap:6}}><button type='button' disabled={payrollPage<=1} onClick={()=>setPayrollPage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type='button' disabled={payrollPage>=payrollPageCount} onClick={()=>setPayrollPage(p=>Math.min(payrollPageCount,p+1))} style={styles.secondaryButton}>Suivant</button></div></div></div>}
      <p style={styles.note}>EN CH = nombre d’enfants officiellement rattachés et inscrits. AB = nombre de prestations marquées « Absent » dans le cahier mensuel. Les retenues pour frais scolaires des enfants rattachés sont incluses dans EN CH et attendent la double validation comptable et direction avant d’être comptabilisées comme paiements confirmés. Les prêts et autres retenues sont regroupés dans AUTRES, sauf les avances. Les montants sont en CDF. Vérifiez les libellés de vos rubriques pour leur classement automatique.</p>
    </div>}
    </>}
  </section>;
}

function SchoolDashboard({ profile, onLogout, onSwitchSchool, restrictedAccess = false, accessReason = '', subscriptionOnly = false }) {
  const [plans, setPlans] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [subscriptionListSearch,setSubscriptionListSearch] = useState('');
  const [subscriptionListPage,setSubscriptionListPage] = useState(1);
  const subscriptionListMatches = subscriptions.filter(x => [x.status,x.starts_at,x.ends_at,x.trial_ends_at].filter(Boolean).join(' ').toLocaleLowerCase('fr').includes(subscriptionListSearch.trim().toLocaleLowerCase('fr')));
  const subscriptionListPageCount = Math.max(1,Math.ceil(subscriptionListMatches.length/15));
  const visibleSubscriptionList = subscriptionListMatches.slice((Math.min(subscriptionListPage,subscriptionListPageCount)-1)*15,Math.min(subscriptionListPage,subscriptionListPageCount)*15);
  const [payments, setPayments] = useState([]);
  const [subscriptionPaymentSearch,setSubscriptionPaymentSearch] = useState('');
  const [subscriptionPaymentPage,setSubscriptionPaymentPage] = useState(1);
  const subscriptionPaymentMatches = payments.filter(p => [p.amount,p.currency,p.payment_method,p.status,p.transaction_reference].filter(Boolean).join(' ').toLocaleLowerCase('fr').includes(subscriptionPaymentSearch.trim().toLocaleLowerCase('fr')));
  const subscriptionPaymentPageSize = 15;
  const subscriptionPaymentPageCount = Math.max(1,Math.ceil(subscriptionPaymentMatches.length/subscriptionPaymentPageSize));
  const visibleSubscriptionPayments = subscriptionPaymentMatches.slice((Math.min(subscriptionPaymentPage,subscriptionPaymentPageCount)-1)*subscriptionPaymentPageSize,Math.min(subscriptionPaymentPage,subscriptionPaymentPageCount)*subscriptionPaymentPageSize);
  const [planId, setPlanId] = useState('');
  const [currency, setCurrency] = useState('CDF');
  const [method, setMethod] = useState('mpesa');
  const [reference, setReference] = useState('');
  const [payerName, setPayerName] = useState(profile.full_name || '');
  const [payerPhone, setPayerPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeSection, setActiveSection] = useState(restrictedAccess ? 'plans' : 'menu');
  const [planView, setPlanView] = useState('offers');
  const [schoolName, setSchoolName] = useState('');
  const [schoolLogoUrl, setSchoolLogoUrl] = useState('');
  const canPay = restrictedAccess || ['chef_etablissement', 'comptable', 'percepteur'].includes(profile.role);
  const canViewSchoolFinance = ['chef_etablissement', 'prefet_etudes', 'comptable', 'percepteur', 'promoteur', 'institution_account'].includes(profile.role);
  const canViewSubscription = ['chef_etablissement', 'comptable', 'percepteur'].includes(profile.role);
  const roleWorkspace = {
    enseignant: { title: 'Espace enseignant', description: 'Votre espace professionnel est réservé à vos cours, vos classes, votre emploi du temps et au suivi de vos prestations.' },
    eleve: { title: 'Espace élève', description: 'Votre espace personnel est réservé à votre classe, votre emploi du temps, vos résultats et vos documents scolaires.' },
    secretaire: { title: 'Espace secrétariat', description: 'Votre espace professionnel est réservé aux tâches administratives et aux dossiers scolaires autorisés par la direction.' },
    percepteur: { title: 'Espace perception', description: 'Votre espace est consacré aux opérations de perception autorisées par votre établissement.' },
    comptable: { title: 'Espace comptabilité', description: 'Votre espace est consacré au suivi comptable et aux opérations financières autorisées.' },
    charge_discipline: { title: 'Espace discipline', description: 'Votre espace est consacré au suivi de la discipline et aux dossiers autorisés par la direction.' },
    directeur_etudes: { title: 'Espace direction des études', description: 'Votre espace est consacré au suivi pédagogique et à l’organisation des enseignements.' },
    prefet_etudes: { title: 'Espace préfet des études', description: 'Vous supervisez la direction, la paie et les validations de votre établissement secondaire.' },
    chef_etablissement: { title: 'Espace chef d’établissement', description: 'Vous disposez des fonctions de direction et de supervision de votre établissement.' },
    promoteur: { title: 'Espace du promoteur', description: 'Vous suivez les activités et les résultats de votre établissement en consultation, sans remplacer les responsables opérationnels.' }, institution_account: { title: 'Compte institutionnel', description: 'Compte officiel de l’établissement : consultation des informations scolaires et financières, sans opérations de gestion.' }
  }[profile.role] || { title: 'Espace établissement', description: 'Accès limité aux fonctions autorisées pour votre compte.' };
  const canManageTeam = profile.role === 'chef_etablissement';
  const canViewPayroll = ['chef_etablissement','prefet_etudes','comptable'].includes(profile.role);
  const canViewPersonnel = ['chef_etablissement', 'prefet_etudes', 'directeur_etudes'].includes(profile.role);
  const canManageAcademics = ['chef_etablissement', 'prefet_etudes', 'directeur_etudes'].includes(profile.role);
  const canViewServiceBook = ['chef_etablissement', 'prefet_etudes', 'directeur_etudes'].includes(profile.role);
  const canReviewPedagogicalDocs = ['chef_etablissement','directeur_etudes'].includes(profile.role);
  const canViewParents = ['chef_etablissement', 'prefet_etudes', 'directeur_etudes', 'charge_discipline'].includes(profile.role);
  const canViewDiscipline = ['chef_etablissement','prefet_etudes','directeur_etudes','charge_discipline','enseignant'].includes(profile.role);
  const schoolSections = [
    ...(['promoteur','institution_account','comptable','percepteur'].includes(profile.role) ? [{ id: 'promoter_overview', title: ['promoteur','institution_account'].includes(profile.role) ? 'Vue générale de l’établissement' : 'Aperçu général des frais scolaires', description: ['promoteur','institution_account'].includes(profile.role) ? 'Consulter les effectifs, le personnel, les classes et les indicateurs financiers' : 'Consulter les effectifs, les frais attendus, les paiements reçus et les soldes restant dus, sans enregistrer de versement depuis cet aperçu', icon: LayoutGrid }] : []),
    ...(profile.role === 'chef_etablissement' ? [{ id: 'calendar', title: 'Calendrier scolaire', description: 'Consulter les jours fériés, vacances et fermetures', icon: CalendarDays }] : []),
    ...(canViewParents ? [{ id: 'parents', title: 'Parents et responsables d’élèves', description: 'Consulter les parents et les enfants rattachés', icon: Users }] : []),
    ...(canViewDiscipline ? [{ id: 'discipline', title: profile.role === 'enseignant' ? 'Discipline de ma classe' : 'Discipline scolaire', description: profile.role === 'enseignant' ? 'Signaler et suivre les incidents de votre classe au primaire' : 'Enregistrer les incidents, suivre les dossiers et transmettre les cas graves à la direction', icon: ClipboardList }] : []),
    ...(canManageAcademics ? [{ id: 'academics', title: 'Classes et années scolaires', description: 'Créer les classes, options et sections', icon: School }] : []),
    ...(canManageAcademics ? [{ id: 'students', title: 'Gestion des élèves', description: 'Inscrire, rechercher et suivre les élèves', icon: Users }] : []),
    ...(canViewPersonnel ? [{ id: 'personnel', title: profile.role === 'directeur_etudes' ? 'Demande de recrutement' : 'Gestion des enseignants et du personnel', description: profile.role === 'directeur_etudes' ? 'Signaler un besoin de recrutement au Chef d’établissement' : 'Gérer le personnel et traiter les demandes de recrutement', icon: Users }] : []),
    ...(canManageAcademics ? [{ id: 'assignments', title: 'Affectation des enseignants', description: 'Affecter les enseignants aux classes et aux cours', icon: GraduationCap }] : []),
    ...(canManageAcademics ? [{ id: 'timetable', title: 'Emploi du temps', description: 'Construire les horaires par classe et éviter les conflits', icon: CalendarDays }] : []),
    ...(['directeur_etudes','chef_etablissement'].includes(profile.role) ? [{ id: 'grades', title: 'Évaluations, notes et visa des fiches de cotation', description: profile.role === 'directeur_etudes' ? 'Vérifier les notes transmises, apposer le visa et publier les résultats du secondaire' : 'Vérifier les notes transmises, apposer le visa et publier les résultats du primaire', icon: BookOpen }] : []),
    ...(['directeur_etudes','chef_etablissement'].includes(profile.role) ? [{ id: 'bulletins', title: 'Bulletins et moyennes', description: profile.role === 'directeur_etudes' ? 'Vérifier et publier les bulletins officiels par période' : 'Consulter les résultats officiels publiés par la direction', icon: ClipboardList }] : []),
    ...(canViewServiceBook ? [{ id: 'service_book', title: 'Cahier de suivi des prestations', description: 'Enregistrer les présences et les heures réellement prestées', icon: ClipboardList }] : []),
    ...(canReviewPedagogicalDocs ? [{ id: 'pedagogical_docs', title: 'Documents pédagogiques', description: 'Vérifier les documents physiques présentés par les enseignants et enregistrer les validations', icon: BookOpen }] : []),
    ...(canViewSchoolFinance ? [{ id: 'school_finance', title: profile.role === 'percepteur' ? 'Espace perception' : profile.role === 'comptable' ? 'Comptabilité et contrôle des remises' : 'Comptabilité scolaire', description: profile.role === 'percepteur' ? 'Encaisser les frais, imprimer les reçus et transmettre les fonds au comptable' : profile.role === 'comptable' ? 'Contrôler les recettes, confirmer les remises et imprimer les rapports financiers' : 'Superviser les recettes, les validations et les rapports financiers', icon: Wallet }] : []),
    ...(canViewPayroll ? [{ id: 'payroll', title: 'Gestion de la paie', description: 'Calculer les salaires, configurer les retenues et gérer les primes', icon: Wallet }] : []),
    ...(canManageTeam ? [{ id: 'school_settings', title: 'Profil de l’établissement', description: 'Choisir et modifier le type d’école', icon: Building2 }] : []),
    ...(['chef_etablissement','directeur_etudes','percepteur','comptable'].includes(profile.role) ? [{ id: 'school_articles', title: 'Articles scolaires et ventes', description: 'Ventes, stocks et caisse indépendante des frais scolaires', icon: ClipboardList }] : []),
    ...(canViewSubscription ? [{ id: 'subscription', title: 'Mon abonnement', description: 'Consulter la période d’essai et l’accès', icon: CreditCard }] : []),
    ...(canPay ? [{ id: 'plans', title: 'Forfaits et paiement', description: 'Voir les tarifs et déclarer un paiement', icon: Wallet }] : []),
    ...(canViewSubscription ? [{ id: 'history', title: 'Historique des paiements', description: 'Suivre les déclarations transmises', icon: RefreshCw }] : []),
    ...(canManageTeam ? [{ id: 'team', title: 'Gestion de l’équipe', description: 'Créer les comptes du personnel', icon: Users }] : [])
  ];
  const selectedPlan = plans.find(p => p.id === planId);
  const visibleSchoolSections = restrictedAccess
    ? [{ id: 'plans', title: 'Réabonnement', description: 'Choisir un forfait et rétablir l’accès de l’établissement', icon: CreditCard }]
    : schoolSections;
  const currentSectionTitle = activeSection === 'menu'
    ? 'Tableau de bord'
    : (schoolSections.find(item => item.id === activeSection)?.title || 'Espace établissement');

  async function loadData() {
    setLoading(true);
    setError('');
    const [p, s, h] = await Promise.all([
      supabase.from('subscription_plans').select('id,name,description,duration_months,price_cdf,price_usd').eq('is_active', true).order('duration_months'),
      supabase.from('school_subscriptions').select('id,status,starts_at,ends_at,trial_ends_at,created_at').eq('school_uuid', profile.school_id).order('created_at', { ascending: false }),
      supabase.from('subscription_payments').select('id,amount,currency,payment_method,status,transaction_reference,created_at').eq('school_uuid', profile.school_id).order('created_at', { ascending: false })
    ]);
    if (p.error) setError('Forfaits : ' + p.error.message);
    else {
      setPlans(p.data || []);
      if (!planId && p.data?.length) setPlanId(p.data[0].id);
    }
    if (s.error) setError('Abonnement : ' + s.error.message);
    else setSubscriptions(s.data || []);
    if (h.error) setError('Historique : ' + h.error.message);
    else setPayments(h.data || []);
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);
  useEffect(() => {
    supabase.from('schools').select('name,logo_url').eq('school_uuid', profile.school_id).maybeSingle()
      .then(({ data }) => { if (data?.name) setSchoolName(data.name); setSchoolLogoUrl(data?.logo_url || ''); });
  }, [profile.school_id]);

  async function submitPayment(e) {
    e.preventDefault();
    if (!canPay || !selectedPlan || !profile.school_id) return;
    if (method !== 'manual' && !reference.trim()) { setError('Le code de transaction est obligatoire pour un paiement Mobile Money.'); return; }
    const amount = Number(currency === 'CDF' ? selectedPlan.price_cdf : selectedPlan.price_usd);
    if (!Number.isFinite(amount) || amount <= 0) { setError('Tarif invalide pour cette devise.'); return; }
    setSaving(true); setError(''); setNotice('');
    const { error: insertError } = await supabase.from('subscription_payments').insert({
      school_uuid: profile.school_id,
      requested_plan_id: selectedPlan.id,
      amount,
      currency,
      payment_method: method,
      status: 'pending',
      transaction_reference: method === 'manual' ? null : (reference.trim() || null),
      payer_name: profile.full_name || null,
      paid_at: new Date().toISOString()
    });
    if (insertError) setError('Transmission impossible : ' + insertError.message);
    else {
      setNotice('Paiement transmis. Il reste en attente de vérification par l’administration Mr-pen.');
      setReference('');
      await loadData();
    }
    setSaving(false);
  }

  const label = s => ({ pending:'En attente', trial:'Période d’essai', active:'Actif', expired:'Expiré', suspended:'Suspendu', cancelled:'Annulé', confirmed:'Confirmé', rejected:'Rejeté' }[s] || s);
  return (
    <main className="mrpen-workspace-layout" style={styles.adminPage}>
      <WorkspaceSidebar profile={profile} sections={visibleSchoolSections} active={activeSection} onSelect={setActiveSection} label={restrictedAccess ? 'ACCÈS RESTREINT' : 'NAVIGATION ÉCOLE'} />
      <header style={styles.adminHeader}><div style={styles.headerInner}>
        <div style={styles.headerBrand}><div style={styles.smallLogo}><GraduationCap size={25} /></div><div><strong>Gestion Scolaire RDC</strong><span>Espace établissement · Mr-pen</span></div><EducationEmblem compact /></div>
        <UserProfileControl profile={profile} onLogout={onLogout} />
      </div></header>
      <div className="adminContent" style={styles.adminContent}>
        <section className="mrpen-hero-banner">
          <div className="mrpen-hero-school-mark">
            {schoolLogoUrl ? <img src={schoolLogoUrl} alt={`Logo de ${schoolName || 'l’établissement'}`} /> : <div className="mrpen-hero-logo-placeholder"><School size={36}/></div>}
          </div>
          <div className="mrpen-hero-copy">
            <span className="mrpen-hero-eyebrow">ESPACE DE L’ÉTABLISSEMENT</span>
            <h1>{currentSectionTitle === 'Tableau de bord' ? 'Bienvenue dans votre espace d’établissement !' : currentSectionTitle}</h1>
            <strong className="mrpen-hero-school-name">{schoolName || 'Votre établissement'}</strong>
            <p>Ensemble pour une éducation de qualité</p>
            {profile.role === 'promoteur' && availableWorkspaces.length > 1 && <label className="mrpen-hero-switch">Structure active<select value={profile.school_id} onChange={event => { onSwitchSchool(event.target.value); setActiveSection('menu'); setError(''); setNotice('Espace de travail changé.'); }}>{availableWorkspaces.map(item => <option key={item.school_uuid} value={item.school_uuid}>{item.name} · {item.school_type}</option>)}</select></label>}
            <span className="mrpen-hero-user">Connecté : {profile.full_name || profile.email}</span>
          </div>
          <div className="mrpen-hero-flag" aria-label="Drapeau de la République démocratique du Congo"><span>★</span></div>
        </section>
        {error && <p style={styles.error}>{error}</p>}
        {notice && <p style={styles.notice}><CheckCircle2 size={17} /> {notice}</p>}
        {restrictedAccess ? <>
          <section style={{...styles.panel,border:'1px solid #f59e0b',background:'#fffbeb'}}>
            <div className={styles.panelTitle}><div><h2>Accès à l’établissement limité</h2><p>{accessReason || 'L’accès aux services de l’établissement est actuellement limité.'}</p></div></div>
            <p style={styles.note}>{subscriptionOnly ? 'Vous pouvez uniquement effectuer le réabonnement. Les autres rubriques resteront indisponibles jusqu’à la confirmation du paiement.' : 'Cette limitation est administrative. Contactez l’administration Mr-pen pour connaître les démarches. Aucun paiement ne peut lever cette suspension.'}</p>
          </section>

          {subscriptionOnly ? <>
          <div style={styles.sectionToolbar}><span style={styles.sectionVisualIcon}><CreditCard size={27}/></span><strong>Réabonnement de l’établissement</strong></div>
          {activeSection === 'plans' ? <>
            <section style={styles.panel}>
              <div className={styles.panelTitle}><div><h2>Choisir un forfait</h2><p>Le paiement sera soumis à vérification par l’administration Mr-pen.</p></div></div>
              {loading ? <p style={styles.muted}>Chargement des forfaits...</p> : plans.length === 0 ? <div style={styles.empty}>Aucun forfait disponible actuellement. Contactez l’administration Mr-pen.</div> :
                <div style={styles.planList}>{plans.map(p=><article key={p.id} onClick={()=>setPlanId(p.id)} style={{...styles.planCard,cursor:'pointer',border:planId===p.id?'2px solid #2563eb':'1px solid #e2e8f0'}}>
                  <div style={styles.planTop}><h3>{p.name}</h3><span style={styles.duration}>{({1:'Mensuel',3:'Trimestriel',6:'Semestriel',12:'Annuel'})[p.duration_months] || p.duration_months+' mois'}</span></div>
                  {p.description && <p style={styles.planDescription}>{p.description}</p>}
                  <div style={styles.prices}><div><strong>{Number(p.price_cdf).toLocaleString('fr-FR')} CDF</strong><span>Francs congolais</span></div><div><strong>{Number(p.price_usd).toLocaleString('en-US')} USD</strong><span>Dollars américains</span></div></div>
                  <strong style={{fontSize:13,color:planId===p.id?'#1d4ed8':'#64748b'}}>{planId===p.id?'Forfait sélectionné ✓':'Sélectionner'}</strong>
                </article>)}</div>}
            </section>
            <section style={styles.panel}>
              <div style={styles.panelTitle}><div><h2>Déclarer le paiement de réabonnement</h2><p>Choisissez M-Pesa, Airtel Money ou Cash. Les paiements sont vérifiés manuellement par l’administration Mr-pen ; l’accès ne sera rétabli qu’après confirmation.</p></div></div>
              <form onSubmit={submitPayment}>
                <div style={styles.formGrid}>
                  <div style={styles.field}><label style={styles.label}>Devise</label><select style={styles.textInput} value={currency} onChange={e=>setCurrency(e.target.value)}><option value="CDF">Franc congolais (CDF)</option><option value="USD">Dollar américain (USD)</option></select></div>
                  <div style={styles.field}><label style={styles.label}>Moyen de paiement</label><select style={styles.textInput} value={method} onChange={e=>setMethod(e.target.value)}><option value="mpesa">M-Pesa</option><option value="airtel_money">Airtel Money</option><option value="manual">Cash (espèces)</option></select></div>
                  <div style={{...styles.field,gridColumn:'1 / -1',padding:14,border:'1px solid #bfdbfe',borderRadius:10,background:'#eff6ff'}}>
                    {method==='manual' ? <><strong>Paiement en espèces (Cash)</strong><p style={{margin:'8px 0 4px'}}>Remettez le montant directement à l’administration Mr-pen et demandez un reçu. Votre déclaration sera vérifiée manuellement avant toute activation de l’abonnement.</p><p style={{margin:'4px 0'}}>Bénéficiaire : <strong>Patrick NGUMO EPENDO</strong></p></> : <><strong>Destinataire du versement</strong><p style={{margin:'8px 0 4px'}}>Nom du bénéficiaire : <strong>Patrick NGUMO EPENDO</strong></p><p style={{margin:'4px 0'}}>Numéro {method==='mpesa'?'M-Pesa':'Airtel Money'} : <strong>{method==='mpesa'?'+243 820 666 191':'+243 975 402 532'}</strong></p><p style={{margin:'8px 0 0',fontSize:13,color:'#1e40af'}}>Effectuez le transfert dans votre application {method==='mpesa'?'M-Pesa':'Airtel Money'} ou via le menu USSD, puis revenez avec le code de transaction.</p></>}
                  </div>
                  {method!=='manual' && <div style={{...styles.field,gridColumn:'1 / -1'}}><label style={styles.label}>Code de transaction</label><input style={styles.textInput} value={reference} onChange={e=>setReference(e.target.value)} placeholder="Code reçu après le transfert" required /></div>}
                </div>
                {selectedPlan && <p style={styles.note}>Montant : <strong>{Number(currency==='CDF'?selectedPlan.price_cdf:selectedPlan.price_usd).toLocaleString(currency==='CDF'?'fr-FR':'en-US')} {currency}</strong> — forfait {selectedPlan.name}.</p>}
                <button type="submit" disabled={saving || loading || !selectedPlan} style={styles.primaryButton}>{saving?<LoaderCircle size={18}/>:<CreditCard size={18}/>} {saving?'Transmission...':'Envoyer la demande de réabonnement'}</button>
              </form>
            </section>
          </> : null}
          <section style={styles.panel}>
            <div className={styles.panelTitle}><div><h2>Suivi du réabonnement</h2><p>État des paiements transmis.</p></div><button onClick={loadData} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
            {loading ? <p style={styles.muted}>Chargement...</p> : payments.length===0 ? <div style={styles.empty}>Aucun paiement transmis.</div> :
              <div style={{display:'grid',gap:9}}>
                <div style={{display:'flex',gap:8,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'}}>
                  <input type="search" aria-label="Rechercher un paiement de réabonnement" value={subscriptionPaymentSearch} onChange={e=>{setSubscriptionPaymentSearch(e.target.value);setSubscriptionPaymentPage(1);}} placeholder="Rechercher montant, mode, statut ou référence…" style={{...styles.textInput,flex:'1 1 240px',minWidth:180}}/>
                  <small style={styles.planDescription}>{subscriptionPaymentMatches.length} paiement(s)</small>
                </div>
                {!subscriptionPaymentMatches.length?<div style={styles.empty}>Aucun paiement ne correspond à cette recherche.</div>:<>
                  <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
                    <table style={{width:'100%',minWidth:680,borderCollapse:'collapse',fontSize:12}}>
                      <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Date','Montant','Mode','Référence','Statut'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
                      <tbody>{visibleSubscriptionPayments.map(p=><tr key={p.id}>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{new Date(p.created_at).toLocaleString('fr-FR')}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700,whiteSpace:'nowrap'}}>{Number(p.amount).toLocaleString('fr-FR')} {p.currency}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{p.payment_method}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{p.transaction_reference||'—'}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700}}><span style={p.status==='confirmed'?styles.activeBadge:p.status==='pending'?styles.pendingBadge:styles.inactiveBadge}>{label(p.status)}</span></td>
                      </tr>)}</tbody>
                    </table>
                  </div>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                    <small style={styles.planDescription}>Page {Math.min(subscriptionPaymentPage,subscriptionPaymentPageCount)} / {subscriptionPaymentPageCount}</small>
                    <div style={{display:'flex',gap:6}}>
                      <button type="button" style={styles.secondaryButton} disabled={subscriptionPaymentPage<=1} onClick={()=>setSubscriptionPaymentPage(p=>Math.max(1,p-1))}>Précédent</button>
                      <button type="button" style={styles.secondaryButton} disabled={subscriptionPaymentPage>=subscriptionPaymentPageCount} onClick={()=>setSubscriptionPaymentPage(p=>Math.min(subscriptionPaymentPageCount,p+1))}>Suivant</button>
                    </div>
                  </div>
                </>}
              </div>}
          </section>
</> : <section style={styles.panel}>
            <div className={styles.panelTitle}><div><h2>Contacter l’administration Mr-pen</h2><p>Veuillez contacter Mr-pen pour obtenir des précisions sur cette suspension administrative et les démarches à suivre.</p></div></div>
          </section>}
        </> : <>
        {activeSection === 'menu' ? <>{profile.role === 'chef_etablissement' && <ChefEstablishmentDashboard profile={profile} />}{['directeur_etudes','prefet_etudes','enseignant','charge_discipline','secretaire'].includes(profile.role) && <RoleHomeDashboard profile={profile} />}{['comptable','percepteur','promoteur','institution_account'].includes(profile.role) && <PromoterOverviewWorkspace profile={profile} onNavigate={setActiveSection} />}<section style={styles.panel}>
          <div style={styles.panelTitle}><div><h2>{roleWorkspace.title}</h2><p>{roleWorkspace.description}</p></div></div>
          {schoolSections.length === 0 ? <div style={styles.empty}>Aucune rubrique n’est encore activée pour votre fonction. Les accès seront ajoutés selon les responsabilités définies par la direction. Vous ne pouvez pas consulter les fonctions financières ou administratives réservées aux autres rôles.</div> : null}
          <p style={{...styles.muted,marginTop:12}}>Utilisez le menu contextuel pour ouvrir les rubriques autorisées à votre fonction.</p>
        </section></> : <>
        <div style={styles.sectionToolbar}><button type="button" onClick={() => setActiveSection('menu')} style={styles.secondaryButton}><ArrowLeft size={16} /> Retour au menu</button><span style={styles.sectionVisualIcon}>{React.createElement(schoolSections.find(item => item.id === activeSection)?.icon || School, {size:27, strokeWidth:2})}</span><strong>{schoolSections.find(item => item.id === activeSection)?.title}</strong><button type="button" onClick={()=>printVisibleWorkspaceReport({schoolName,title:schoolSections.find(item=>item.id===activeSection)?.title||'Rapport de travail',sourceSelector:activeSection==='school_articles'?'.mrpen-article-sales-report':null,signatureBlocks:activeSection==='school_finance'?['Le Percepteur','Le Comptable','Le Chef d’établissement']:activeSection==='payroll'?['Le Comptable','Le Chef d’établissement']:activeSection==='discipline'?['Le Chargé de discipline','Le Chef d’établissement']:activeSection==='academics'||activeSection==='students'||activeSection==='assignments'||activeSection==='timetable'||activeSection==='grades'||activeSection==='bulletins'||activeSection==='service_book'||activeSection==='pedagogical_docs'?['Le Directeur des études','Le Chef d’établissement']:['Le responsable de la rubrique','Le Chef d’établissement']})} style={styles.secondaryButton}>Imprimer le rapport</button></div>
        {activeSection === 'subscription' && <section style={styles.panel}>
          <div className={styles.panelTitle}><div><h2>Votre abonnement</h2><p>État de l’accès aux services.</p></div><button onClick={loadData} style={styles.secondaryButton}><RefreshCw size={16} /> Actualiser</button></div>
          {loading ? <p style={styles.muted}>Chargement...</p> : subscriptions.length === 0 ? <div style={styles.empty}>Aucun abonnement enregistré pour cette école.</div> :
            <><div style={{display:'flex',gap:9,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',marginBottom:10}}><input type="search" aria-label="Rechercher un abonnement" value={subscriptionListSearch} onChange={e=>{setSubscriptionListSearch(e.target.value);setSubscriptionListPage(1);}} placeholder="Rechercher par statut ou date…" style={{...styles.textInput,flex:'1 1 230px',minWidth:180}}/><span style={styles.planDescription}>{subscriptionListMatches.length} résultat(s)</span></div>
            {!subscriptionListMatches.length?<div style={styles.empty}>Aucun abonnement ne correspond à cette recherche.</div>:<><div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}><table style={{width:'100%',minWidth:520,borderCollapse:'collapse',fontSize:12}}><thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Statut','Date de début','Date de fin'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{visibleSubscriptionList.map(s=><tr key={s.id}><td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}><span style={s.status==='active'||s.status==='trial'?styles.activeBadge:styles.pendingBadge}>{label(s.status)}</span></td><td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{s.starts_at?new Date(s.starts_at).toLocaleDateString('fr-FR'):'Non défini'}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{s.ends_at?new Date(s.ends_at).toLocaleDateString('fr-FR'):s.trial_ends_at?new Date(s.trial_ends_at).toLocaleDateString('fr-FR'):'Non définie'}</td></tr>)}</tbody></table></div><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}><small style={styles.planDescription}>Page {Math.min(subscriptionListPage,subscriptionListPageCount)}/{subscriptionListPageCount} · 15 abonnements par page</small><div style={{display:'flex',gap:7}}><button type="button" style={styles.secondaryButton} disabled={subscriptionListPage<=1} onClick={()=>setSubscriptionListPage(p=>Math.max(1,p-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={subscriptionListPage>=subscriptionListPageCount} onClick={()=>setSubscriptionListPage(p=>Math.min(subscriptionListPageCount,p+1))}>Suivant</button></div></div></>}</>}
        </section>}
        {activeSection === 'plans' && <>
        <section style={styles.panel}>
          <div style={styles.panelTitle}><div><h2>Forfaits et paiement</h2><p>Gérez votre formule et vos déclarations en trois étapes.</p></div></div>
          <div style={styles.adminMenuGrid}>
            <button type="button" onClick={() => setPlanView('offers')} style={{...styles.adminMenuCard,border:planView==='offers'?'2px solid #2563eb':'1px solid #e2e8f0'}}><span style={styles.adminMenuIcon}><Wallet size={22}/></span><strong>1. Choisir un forfait</strong><span style={styles.planDescription}>Comparer les durées et les tarifs.</span></button>
            <button type="button" onClick={() => setPlanView('payment')} style={{...styles.adminMenuCard,border:planView==='payment'?'2px solid #2563eb':'1px solid #e2e8f0'}}><span style={styles.adminMenuIcon}><CreditCard size={22}/></span><strong>2. Déclarer un paiement</strong><span style={styles.planDescription}>Payer par M-Pesa, Airtel Money ou Cash et transmettre la déclaration.</span></button>
            <button type="button" onClick={() => setActiveSection('history')} style={styles.adminMenuCard}><span style={styles.adminMenuIcon}><RefreshCw size={22}/></span><strong>3. Suivre les paiements</strong><span style={styles.planDescription}>Consulter les déclarations et leur statut.</span></button>
          </div>
        </section>
        {planView === 'offers' && <>
        <section style={styles.panel}>
          <div style={styles.panelTitle}><div><h2>Forfaits disponibles</h2><p>Tarifs fixés par l’administration Mr-pen.</p></div></div>
          {loading ? <p style={styles.muted}>Chargement des forfaits...</p> : plans.length === 0 ? <div style={styles.empty}>Aucun forfait disponible actuellement.</div> :
            <div style={styles.planList}>{plans.map(p => <article key={p.id} onClick={() => setPlanId(p.id)} style={{...styles.planCard,cursor:'pointer',border:planId===p.id?'2px solid #2563eb':'1px solid #e2e8f0'}}>
              <div style={styles.planTop}><h3>{p.name}</h3><span style={styles.duration}>{({1:'Mensuel',3:'Trimestriel',6:'Semestriel',12:'Annuel'})[p.duration_months] || p.duration_months+' mois'}</span></div>
              {p.description && <p style={styles.planDescription}>{p.description}</p>}
              <div style={styles.prices}><div><strong>{Number(p.price_cdf).toLocaleString('fr-FR')} CDF</strong><span>Francs congolais</span></div><div><strong>{Number(p.price_usd).toLocaleString('en-US')} USD</strong><span>Dollars américains</span></div></div>
              <strong style={{fontSize:13,color:planId===p.id?'#1d4ed8':'#64748b'}}>{planId===p.id?'Forfait sélectionné ✓':'Sélectionner'}</strong>
            </article>)}</div>}
        </section>
        </>}
        {planView === 'payment' && <section style={styles.panel}>
          <div style={styles.panelTitle}><div><h2>Déclarer un paiement</h2><p>Le paiement sera vérifié par l’administration.</p></div></div>
          {!canPay ? <div style={styles.empty}>Votre rôle ({profile.role}) permet de consulter les abonnements. Pour payer, adressez-vous au chef d’établissement, au comptable ou au percepteur.</div> :
          <form onSubmit={submitPayment}>
            <div style={styles.formGrid}>
              <div style={styles.field}><label style={styles.label}>Devise</label><select style={styles.textInput} value={currency} onChange={e=>setCurrency(e.target.value)}><option value="CDF">Franc congolais (CDF)</option><option value="USD">Dollar américain (USD)</option></select></div>
              <div style={styles.field}><label style={styles.label}>Moyen de paiement</label><select style={styles.textInput} value={method} onChange={e=>setMethod(e.target.value)}><option value="mpesa">M-Pesa</option><option value="airtel_money">Airtel Money</option><option value="manual">Cash (espèces)</option></select></div>
              {method === 'manual' ? <div style={{...styles.field,gridColumn:'1 / -1',padding:'14px',border:'1px solid #bfdbfe',borderRadius:10,background:'#eff6ff'}}>
                <strong>Paiement en espèces (Cash)</strong>
                <p style={{margin:'8px 0 4px'}}>Remettez le montant directement à l’administration Mr-pen et demandez un reçu. La déclaration sera vérifiée manuellement avant toute activation de l’abonnement.</p>
                <p style={{margin:'4px 0'}}>Bénéficiaire : <strong>Patrick NGUMO EPENDO</strong></p>
              </div> : <>
                <div style={{...styles.field,gridColumn:'1 / -1',padding:'14px',border:'1px solid #bfdbfe',borderRadius:10,background:'#eff6ff'}}>
                  <strong>Destinataire du versement</strong>
                  <p style={{margin:'8px 0 4px'}}>Nom du bénéficiaire : <strong>Patrick NGUMO EPENDO</strong></p>
                  <p style={{margin:'4px 0'}}>Numéro {method==='mpesa'?'M-Pesa':'Airtel Money'} : <strong>{method==='mpesa'?'+243 820 666 191':'+243 975 402 532'}</strong></p>
                  <p style={{margin:'8px 0 0',fontSize:13,color:'#1e40af'}}>Effectuez le transfert dans votre application {method==='mpesa'?'M-Pesa':'Airtel Money'} ou via le menu USSD, puis revenez avec le code de transaction.</p>
                </div>
                <div style={{...styles.field,gridColumn:'1 / -1'}}><label style={styles.label}>Code de transaction</label><input style={styles.textInput} value={reference} onChange={e=>setReference(e.target.value)} placeholder="Saisissez uniquement le code reçu après le transfert" required /></div>
              </>}
            </div>
            {selectedPlan && <div style={styles.note}>Montant à verser : <strong>{Number(currency==='CDF'?selectedPlan.price_cdf:selectedPlan.price_usd).toLocaleString(currency==='CDF'?'fr-FR':'en-US')} {currency}</strong> — forfait {selectedPlan.name}. {method==='manual'?'Remettez les espèces directement à l’administration Mr-pen. La déclaration restera en attente jusqu’à la vérification manuelle de la réception.':'Bénéficiaire : Patrick NGUMO EPENDO. Après transmission du code, l’administration vérifiera la réception effective des fonds avant d’activer l’abonnement.'}</div>}
            <button type="submit" disabled={saving || loading || !selectedPlan} style={styles.primaryButton}>{saving?<LoaderCircle size={18}/>:<CreditCard size={18}/>} {saving?'Transmission...':method==='manual'?'Déclarer le paiement en espèces':'Envoyer le code de transaction'}</button>
          </form>}
        </section>}
        </>}
        {activeSection === 'history' && <section style={styles.panel}><div style={styles.panelTitle}><div><h2>Historique des paiements</h2><p>Déclarations envoyées par votre établissement.</p></div></div>
          {loading ? <p style={styles.muted}>Chargement...</p> : payments.length===0 ? <div style={styles.empty}>Aucun paiement transmis.</div> :
          <><div style={{display:'flex',gap:9,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',marginBottom:10}}><input type="search" aria-label="Rechercher dans les paiements" value={subscriptionPaymentSearch} onChange={e=>{setSubscriptionPaymentSearch(e.target.value);setSubscriptionPaymentPage(1);}} placeholder="Rechercher montant, mode, statut ou référence…" style={{...styles.textInput,flex:'1 1 240px',minWidth:180}}/><span style={styles.planDescription}>{subscriptionPaymentMatches.length} résultat(s)</span></div>
          {!subscriptionPaymentMatches.length?<div style={styles.empty}>Aucun paiement ne correspond à cette recherche.</div>:<><div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}><table style={{width:'100%',minWidth:680,borderCollapse:'collapse',fontSize:12}}><thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Date','Montant','Mode','Référence','Statut'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{visibleSubscriptionPayments.map(p=><tr key={p.id}><td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{new Date(p.created_at).toLocaleString('fr-FR')}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700,whiteSpace:'nowrap'}}>{Number(p.amount).toLocaleString('fr-FR')} {p.currency}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{p.payment_method}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{p.transaction_reference||'Non fournie'}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}><span style={p.status==='confirmed'?styles.activeBadge:p.status==='pending'?styles.pendingBadge:styles.inactiveBadge}>{label(p.status)}</span></td></tr>)}</tbody></table></div><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}><small style={styles.planDescription}>Page {Math.min(subscriptionPaymentPage,subscriptionPaymentPageCount)}/{subscriptionPaymentPageCount} · 15 paiements par page</small><div style={{display:'flex',gap:7}}><button type="button" style={styles.secondaryButton} disabled={subscriptionPaymentPage<=1} onClick={()=>setSubscriptionPaymentPage(p=>Math.max(1,p-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={subscriptionPaymentPage>=subscriptionPaymentPageCount} onClick={()=>setSubscriptionPaymentPage(p=>Math.min(subscriptionPaymentPageCount,p+1))}>Suivant</button></div></div></>}</>}
          </section>}
        {activeSection === 'calendar' && profile.role === 'chef_etablissement' && <SchoolCalendarWorkspace profile={profile} />}
        {activeSection === 'parents' && canViewParents && <ParentsManagement profile={profile} />}
        {activeSection === 'discipline' && canViewDiscipline && <DisciplineWorkspace profile={profile} />}
        {activeSection === 'team' && canManageTeam && <UserManagement profile={profile} />}
        {activeSection === 'academics' && canManageAcademics && <AcademicManagement profile={profile} />}
        {activeSection === 'students' && canManageAcademics && <StudentManagement profile={profile} />}
        {activeSection === 'personnel' && canViewPersonnel && (profile.role === 'directeur_etudes' ? <TeacherRecruitmentRequests profile={profile} /> : <><StaffManagement profile={profile} /><RecruitmentRequestReview profile={profile} /></>)}
        {activeSection === 'assignments' && canManageAcademics && <TeacherAssignments profile={profile} />}
        {activeSection === 'timetable' && canManageAcademics && <ClassTimetable profile={profile} />}
        {activeSection === 'grades' && ['directeur_etudes','chef_etablissement'].includes(profile.role) && <AssessmentWorkspace profile={profile} />}
        {activeSection === 'bulletins' && ['directeur_etudes','chef_etablissement'].includes(profile.role) && <BulletinWorkspace profile={profile} />}
        {activeSection === 'service_book' && canViewServiceBook && <TeacherServiceBook profile={profile} />}
        {activeSection === 'pedagogical_docs' && canReviewPedagogicalDocs && <PedagogicalDocumentsWorkspace profile={profile} />}
        {activeSection === 'promoter_overview' && ['promoteur','chef_etablissement','percepteur','comptable','institution_account'].includes(profile.role) && <PromoterOverviewWorkspace profile={profile} onNavigate={setActiveSection} />}
        {activeSection === 'school_finance' && canViewSchoolFinance && <SchoolFinanceWorkspace profile={profile} />}
        {activeSection === 'payroll' && canViewPayroll && <PayrollWorkspace profile={profile} />}
        {activeSection === 'school_settings' && canManageTeam && <SchoolTypeSettings profile={profile} />}
        {activeSection === 'school_articles' && ['chef_etablissement','directeur_etudes','percepteur','comptable'].includes(profile.role) && <><SchoolArticleSettings profile={profile} /><SchoolArticleSalesWorkspace profile={profile} /></>}
        </>}
        </>}
        <p style={styles.footer}>© 2026 Mr-pen · Gestion Scolaire RDC</p>
      </div>
    </main>
  );
}


function SchoolArticleSettings({ profile }) {
  const canManage = ['chef_etablissement','directeur_etudes'].includes(profile.role);
  const [settings,setSettings] = useState({
    uniform_enabled:false,
    sportswear_enabled:false,
    communication_notebook_enabled:false,
    communication_notebook_responsible:'percepteur'
  });
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');

  async function loadSettings() {
    setLoading(true); setError(''); setNotice('');
    const {data,error:loadError} = await supabase.from('school_article_settings')
      .select('uniform_enabled,sportswear_enabled,communication_notebook_enabled,communication_notebook_responsible')
      .eq('school_uuid',profile.school_id).maybeSingle();
    if(loadError) setError('Chargement de la configuration impossible : '+loadError.message);
    else if(data) setSettings(data);
    setLoading(false);
  }
  useEffect(()=>{loadSettings();},[profile.school_id]);

  async function saveSettings(e) {
    e.preventDefault();
    if(!canManage) return;
    setSaving(true); setError(''); setNotice('');
    const payload = {...settings,school_uuid:profile.school_id,updated_by:profile.id,updated_at:new Date().toISOString()};
    const {data:savedSettings,error:saveError} = await supabase.from('school_article_settings')
      .upsert(payload,{onConflict:'school_uuid'})
      .select('uniform_enabled,sportswear_enabled,communication_notebook_enabled,communication_notebook_responsible').single();
    if(saveError) setError('Enregistrement impossible : '+saveError.message);
    else { setSettings(savedSettings); setNotice('Les choix de vente ont été enregistrés et vérifiés.'); }
    setSaving(false);
    if(!saveError) await loadSettings();
  }

  const articleRows = [
    {key:'uniform_enabled',title:'Uniforme scolaire',description:'L’établissement propose la vente de son uniforme aux élèves inscrits.'},
    {key:'sportswear_enabled',title:'Tenue de sport (vareuse)',description:'L’établissement propose la vente de la tenue de sport aux élèves inscrits.'},
    {key:'communication_notebook_enabled',title:'Cahier de communication',description:'L’établissement décide librement de vendre ou non le cahier de communication.'}
  ];
  return <section style={styles.panel}>
    <div style={styles.panelTitle}>
      <div><h2>Articles scolaires et ventes</h2><p>Choisissez librement les articles proposés par votre établissement.</p></div>
      <button type="button" onClick={loadSettings} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button>
    </div>
    {error&&<p style={styles.error}>{error}</p>}
    {notice&&<p style={styles.notice}><CheckCircle2 size={17}/>{notice}</p>}
    {loading?<p style={styles.muted}>Chargement de la configuration...</p>:<>
      <div style={styles.note}>Aucun article n’est obligatoire. Vous pouvez activer les trois, seulement certains, ou désactiver les trois. Cela ne bloque jamais l’inscription d’un élève et ne crée aucun frais automatiquement. Les changements ne deviennent actifs qu’après avoir appuyé sur « Enregistrer les choix de l’école ».</div>
      <form onSubmit={saveSettings} style={{display:'grid',gap:12,marginTop:14}}>
        {articleRows.map(item=><label key={item.key} style={{display:'flex',alignItems:'flex-start',gap:12,padding:13,border:'1px solid #dbe5f0',borderRadius:11,background:settings[item.key]?'#f0f7ff':'#fff',cursor:canManage?'pointer':'default'}}>
          <input type="checkbox" checked={!!settings[item.key]} disabled={!canManage}
            onChange={e=>setSettings(prev=>({...prev,[item.key]:e.target.checked}))}
            style={{width:20,height:20,marginTop:2,flexShrink:0}}/>
          <span><strong style={{display:'block',color:'#123b70'}}>{item.title}</strong><small style={{display:'block',color:'#64748b',lineHeight:1.5,marginTop:3}}>{item.description}</small><small style={{display:'block',marginTop:5,fontWeight:700,color:settings[item.key]?'#087a4a':'#64748b'}}>{settings[item.key]?'Vente activée':'Vente désactivée'}</small></span>
        </label>)}
        {settings.communication_notebook_enabled&&<div style={{...styles.planCard,margin:0}}>
          <label style={styles.label}>Responsable de la vente du cahier de communication</label>
          <select style={styles.textInput} value={settings.communication_notebook_responsible}
            disabled={!canManage} onChange={e=>setSettings(prev=>({...prev,communication_notebook_responsible:e.target.value}))}>
            <option value="directeur_etudes">Directeur des études</option>
            <option value="percepteur">Percepteur</option>
          </select>
          <p style={styles.planDescription}>L’établissement choisit qui attribue et enregistre la vente du cahier.</p>
        </div>}
        {canManage?<button type="submit" disabled={saving} style={styles.primaryButton}>{saving?'Enregistrement...':'Enregistrer les choix de l’école'}</button>
          :<p style={styles.planDescription}>Consultation uniquement. Seul le Chef d’établissement ou le Directeur des études peut modifier ces choix.</p>}
      </form>
    </>}
  </section>;
}

function SchoolArticleSalesWorkspace({ profile }) {
  const isLeader=['chef_etablissement','directeur_etudes'].includes(profile.role);
  const canReport=['chef_etablissement','directeur_etudes','comptable','percepteur'].includes(profile.role);
  const [tab,setTab]=useState(['chef_etablissement','directeur_etudes'].includes(profile.role)?'overview':'sales');
  const [settings,setSettings]=useState({uniform_enabled:false,sportswear_enabled:false,communication_notebook_enabled:false,communication_notebook_responsible:'percepteur'});
  const [articles,setArticles]=useState([]);
  const [students,setStudents]=useState([]);
  const [sales,setSales]=useState([]);
  const [payments,setPayments]=useState([]);
  const [stockEntries,setStockEntries]=useState([]);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [articleForm,setArticleForm]=useState({category:'uniforme',name:'',detail:'',unit_price:'',initial_stock:'0'});
  const [stockForm,setStockForm]=useState({article_id:'',quantity:'',note:''});
  const [saleForm,setSaleForm]=useState({student_id:'',article_id:'',quantity:'1',amount_paid:'',payment_method:'cash',reference:''});
  const [paymentForm,setPaymentForm]=useState({sale_id:'',amount:'',payment_method:'cash',reference:''});
  const [lastReceipt,setLastReceipt]=useState(null);
  const [salesSearch,setSalesSearch]=useState(''); const [paymentsSearch,setPaymentsSearch]=useState(''); const [stockSearch,setStockSearch]=useState('');
  const [salesPage,setSalesPage]=useState(1); const [paymentsPage,setPaymentsPage]=useState(1); const [stockPage,setStockPage]=useState(1);
  const [overviewArticleSearch,setOverviewArticleSearch]=useState(''); const [overviewArticlePage,setOverviewArticlePage]=useState(1); const [availableArticleSearch,setAvailableArticleSearch]=useState(''); const [availableArticlePage,setAvailableArticlePage]=useState(1);
  const [catalogSearch,setCatalogSearch]=useState(''); const [catalogPage,setCatalogPage]=useState(1); const [stockOverviewSearch,setStockOverviewSearch]=useState(''); const [stockOverviewPage,setStockOverviewPage]=useState(1);

  async function loadWorkspace() {
    setLoading(true); setError('');
    const [cfg,cat,year]=await Promise.all([
      supabase.from('school_article_settings').select('uniform_enabled,sportswear_enabled,communication_notebook_enabled,communication_notebook_responsible').eq('school_uuid',profile.school_id).maybeSingle(),
      supabase.from('school_article_stock').select('id,category,name,detail,unit_price,is_active,stock_available').eq('school_uuid',profile.school_id).order('category').order('name'),
      supabase.from('school_years').select('id').eq('school_uuid',profile.school_id).eq('is_current',true).maybeSingle()
    ]);
    if(cfg.error) setError('Configuration : '+cfg.error.message);
    else if(cfg.data) setSettings(cfg.data);
    if(cat.error) setError('Articles : '+cat.error.message); else setArticles(cat.data||[]);
    if(year.error) setError('Année scolaire : '+year.error.message);
    else if(year.data?.id) {
      const st=await supabase.from('students')
        .select('id,matricule,nom,post_nom,prenom,enrollments!inner(status,school_year_id)')
        .eq('school_uuid',profile.school_id).eq('enrollments.status','inscrit')
        .eq('enrollments.school_year_id',year.data.id).order('nom');
      if(st.error) setError('Élèves inscrits : '+st.error.message);
      else setStudents(st.data||[]);
    } else setStudents([]);
    if(canReport) {
      const [sa,pa,se]=await Promise.all([
        supabase.from('school_article_sales_summary').select('id,student_id,article_id,quantity,unit_price,total_amount,amount_paid,balance,sale_number,sold_at').eq('school_uuid',profile.school_id).order('sold_at',{ascending:false}),
        supabase.from('school_article_sale_payments').select('id,sale_id,amount,payment_method,receipt_number,transaction_reference,paid_at').eq('school_uuid',profile.school_id).order('paid_at',{ascending:false}),
        isLeader ? supabase.from('school_article_stock_entries').select('id,article_id,quantity,note,created_by,created_at').eq('school_uuid',profile.school_id).order('created_at',{ascending:false}) : Promise.resolve({data:[],error:null})
      ]);
      if(sa.error) setError('Journal des ventes : '+sa.error.message); else setSales(sa.data||[]);
      if(pa.error) setError('Journal des encaissements : '+pa.error.message); else setPayments(pa.data||[]);
      if(se.error) setError('Historique des entrées de stock : '+se.error.message); else setStockEntries(se.data||[]);
    }
    setLoading(false);
  }
  useEffect(()=>{loadWorkspace();},[profile.school_id]);

  const categoryLabel=cat=>({uniforme:'Uniforme scolaire',vareuse:'Tenue de sport (vareuse)',cahier_communication:'Cahier de communication'}[cat]||cat);
  const articleById=id=>articles.find(a=>String(a.id)===String(id));
  const studentById=id=>students.find(s=>String(s.id)===String(id));
  const studentLabel=s=>s?[s.nom,s.post_nom,s.prenom].filter(Boolean).join(' ')+' · '+(s.matricule||'Sans matricule'):'Élève';
  const canSellCategory=cat=>cat==='cahier_communication'
    ? settings.communication_notebook_enabled && profile.role===settings.communication_notebook_responsible
    : cat==='uniforme' ? settings.uniform_enabled && profile.role==='percepteur'
    : cat==='vareuse' ? settings.sportswear_enabled && profile.role==='percepteur' : false;
  const sellableArticles=articles.filter(a=>a.is_active&&canSellCategory(a.category)&&Number(a.stock_available)>0);
  const totalSales=sales.reduce((n,s)=>n+Number(s.total_amount||0),0);
  const totalCollected=payments.reduce((n,p)=>n+Number(p.amount||0),0);
  const totalBalance=sales.reduce((n,s)=>n+Number(s.balance||0),0);
  const totalQuantitySold=sales.reduce((n,s)=>n+Number(s.quantity||0),0);
  const totalStock=articles.reduce((n,a)=>n+Number(a.stock_available||0),0);
  const salesByArticle=articles.map(a=>({...a,quantitySold:sales.filter(s=>Number(s.article_id)===Number(a.id)).reduce((n,s)=>n+Number(s.quantity||0),0),salesValue:sales.filter(s=>Number(s.article_id)===Number(a.id)).reduce((n,s)=>n+Number(s.total_amount||0),0),collected:sales.filter(s=>Number(s.article_id)===Number(a.id)).reduce((n,s)=>n+Number(s.amount_paid||0),0),balance:sales.filter(s=>Number(s.article_id)===Number(a.id)).reduce((n,s)=>n+Number(s.balance||0),0)}));
  const recentDays=Array.from({length:7},(_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(6-i));const key=d.toLocaleDateString('fr-CA');return {key,label:d.toLocaleDateString('fr-FR',{weekday:'short'}),value:sales.filter(s=>new Date(s.sold_at).toLocaleDateString('fr-CA')===key).reduce((n,s)=>n+Number(s.total_amount||0),0)};});
  const maxDailySales=Math.max(1,...recentDays.map(d=>d.value));

  async function saveArticle(e) {
    e.preventDefault();
    if(!isLeader) return;
    const price=Number(articleForm.unit_price),stock=Number(articleForm.initial_stock);
    if(!articleForm.name.trim()||!Number.isFinite(price)||price<=0||!Number.isInteger(stock)||stock<0) {setError('Vérifiez le nom, le prix et le stock initial.');return;}
    setSaving(true);setError('');setNotice('');
    const {error:saveError}=await supabase.from('school_article_catalog').insert({
      school_uuid:profile.school_id,category:articleForm.category,name:articleForm.name.trim(),
      detail:articleForm.detail.trim()||null,unit_price:price,initial_stock:stock,created_by:profile.id
    });
    if(saveError) setError('Création de l’article impossible : '+saveError.message);
    else {setNotice('Article ajouté au catalogue indépendant des frais scolaires.');setArticleForm({category:'uniforme',name:'',detail:'',unit_price:'',initial_stock:'0'});await loadWorkspace();}
    setSaving(false);
  }

  async function addStock(e) {
    e.preventDefault(); if(!isLeader)return;
    const qty=Number(stockForm.quantity);
    if(!stockForm.article_id||!Number.isInteger(qty)||qty<=0){setError('Choisissez un article et une quantité valide.');return;}
    setSaving(true);setError('');setNotice('');
    const {error:saveError}=await supabase.from('school_article_stock_entries').insert({
      school_uuid:profile.school_id,article_id:Number(stockForm.article_id),quantity:qty,
      note:stockForm.note.trim()||null,created_by:profile.id
    });
    if(saveError)setError('Entrée de stock impossible : '+saveError.message);
    else{setNotice('Entrée de stock enregistrée.');setStockForm({article_id:'',quantity:'',note:''});await loadWorkspace();}
    setSaving(false);
  }

  async function createSale(e) {
    e.preventDefault();
    const article=articleById(saleForm.article_id),student=studentById(saleForm.student_id);
    const qty=Number(saleForm.quantity),paid=Number(saleForm.amount_paid||0);
    if(!article||!student||!Number.isInteger(qty)||qty<=0||!Number.isFinite(paid)||paid<0){setError('Complétez correctement l’élève, l’article, la quantité et le paiement.');return;}
    setSaving(true);setError('');setNotice('');setLastReceipt(null);
    const {data,error:saveError}=await supabase.rpc('record_school_article_sale',{
      p_school_uuid:profile.school_id,p_student_id:Number(student.id),p_article_id:Number(article.id),
      p_quantity:qty,p_amount_paid:paid,p_payment_method:saleForm.payment_method,p_reference:saleForm.reference.trim()||null
    });
    if(saveError)setError('Vente non enregistrée : '+saveError.message);
    else{
      setLastReceipt({...data,student_name:studentLabel(student),payment_method:saleForm.payment_method});
      setNotice('Vente enregistrée dans le journal autonome des articles scolaires. Aucun frais scolaire n’a été modifié.');
      setSaleForm({student_id:'',article_id:'',quantity:'1',amount_paid:'',payment_method:'cash',reference:''});
      await loadWorkspace();
    }
    setSaving(false);
  }

  async function collectBalance(e) {
    e.preventDefault();
    const amount=Number(paymentForm.amount);
    if(!paymentForm.sale_id||!Number.isFinite(amount)||amount<=0){setError('Sélectionnez une vente et saisissez un montant valide.');return;}
    setSaving(true);setError('');setNotice('');
    const {data,error:saveError}=await supabase.rpc('record_school_article_sale_payment',{
      p_school_uuid:profile.school_id,p_sale_id:Number(paymentForm.sale_id),p_amount:amount,
      p_payment_method:paymentForm.payment_method,p_reference:paymentForm.reference.trim()||null
    });
    if(saveError)setError('Encaissement non enregistré : '+saveError.message);
    else{setNotice('Versement enregistré. Reçu '+data.receipt_number+' · Solde restant : '+Number(data.balance).toLocaleString('fr-FR')+' CDF.');setPaymentForm({sale_id:'',amount:'',payment_method:'cash',reference:''});await loadWorkspace();}
    setSaving(false);
  }

  const money=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:2})+' CDF';
  const journalPageSize=20;
  const filteredSales=sales.filter(s=>{const a=articleById(s.article_id),st=studentById(s.student_id);return [s.sale_number,a?.name,st?.matricule,st?studentLabel(st):'Élève #'+s.student_id,s.balance>0?'à recouvrer':'payé',new Date(s.sold_at).toLocaleDateString('fr-FR')].join(' ').toLowerCase().includes(salesSearch.trim().toLowerCase());});
  const filteredPayments=payments.filter(p=>[p.receipt_number,p.payment_method,p.transaction_reference,new Date(p.paid_at).toLocaleDateString('fr-FR')].join(' ').toLowerCase().includes(paymentsSearch.trim().toLowerCase()));
  const filteredStockEntries=stockEntries.filter(e=>[articleById(e.article_id)?.name,e.note,new Date(e.created_at).toLocaleDateString('fr-FR')].join(' ').toLowerCase().includes(stockSearch.trim().toLowerCase()));
  const filteredCatalog=articles.filter(a=>[a.name,a.detail,categoryLabel(a.category),a.is_active?'actif':'désactivé'].join(' ').toLowerCase().includes(catalogSearch.trim().toLowerCase()));
  const filteredStockOverview=articles.filter(a=>[a.name,a.detail,categoryLabel(a.category)].join(' ').toLowerCase().includes(stockOverviewSearch.trim().toLowerCase()));
  const filteredOverviewArticles=salesByArticle.filter(a=>[a.name,a.detail,categoryLabel(a.category)].join(' ').toLowerCase().includes(overviewArticleSearch.trim().toLowerCase()));
  const availableArticles=articles.filter(a=>a.is_active&&Number(a.stock_available)>0&&((a.category==='uniforme'&&settings.uniform_enabled)||(a.category==='vareuse'&&settings.sportswear_enabled)||(a.category==='cahier_communication'&&settings.communication_notebook_enabled)));
  const filteredAvailableArticles=availableArticles.filter(a=>[a.name,a.detail,categoryLabel(a.category)].join(' ').toLowerCase().includes(availableArticleSearch.trim().toLowerCase()));
  const pageRows=(rows,page)=>rows.slice((page-1)*journalPageSize,page*journalPageSize);
  const pageCount=rows=>Math.max(1,Math.ceil(rows.length/journalPageSize));
  const pager=(rows,page,setPage)=><div className="no-print" style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,margin:'10px 0 18px',flexWrap:'wrap'}}><span style={styles.planDescription}>Page {Math.min(page,pageCount(rows))}/{pageCount(rows)} · {rows.length} ligne(s)</span><div style={{display:'flex',gap:6}}><button type="button" style={styles.secondaryButton} disabled={page<=1} onClick={()=>setPage(v=>Math.max(1,v-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={page>=pageCount(rows)} onClick={()=>setPage(v=>Math.min(pageCount(rows),v+1))}>Suivant</button></div></div>;
  const journalCell={padding:'7px 6px',borderBottom:'1px solid #dbe3ed',textAlign:'left',verticalAlign:'top'};
  return <section className="mrpen-article-sales-report" data-print-report="school-article-sales" style={styles.panel}>
    <div style={styles.panelTitle}><div><h2>Ventes des articles scolaires</h2><p>Journal commercial séparé de la caisse des frais scolaires.</p></div><button type="button" onClick={loadWorkspace} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
    <div style={{...styles.note,border:'1px solid #93c5fd',background:'#eff6ff',color:'#1e3a8a',fontWeight:700}}>CAISSE INDÉPENDANTE — Aucune vente, recette, dette ou quittance d’article n’est ajoutée aux frais scolaires. Les deux comptabilités restent séparées.</div>
    {error&&<p style={styles.error}>{error}</p>}{notice&&<p style={styles.notice}><CheckCircle2 size={17}/>{notice}</p>}
    <div style={{display:'flex',flexWrap:'wrap',gap:8,margin:'14px 0'}}>
      {isLeader&&<button type="button" onClick={()=>setTab('overview')} style={{...styles.secondaryButton,border:tab==='overview'?'2px solid #2563eb':undefined}}>Vue générale</button>}
      {profile.role==='percepteur'||(profile.role==='directeur_etudes'&&settings.communication_notebook_responsible==='directeur_etudes')?<button type="button" onClick={()=>setTab('sales')} style={{...styles.secondaryButton,border:tab==='sales'?'2px solid #2563eb':undefined}}>Nouvelle vente</button>:null}
      <button type="button" onClick={()=>setTab('info')} style={{...styles.secondaryButton,border:tab==='info'?'2px solid #2563eb':undefined}}>Articles en vente</button>
      {isLeader&&<button type="button" onClick={()=>setTab('catalog')} style={{...styles.secondaryButton,border:tab==='catalog'?'2px solid #2563eb':undefined}}>Catalogue et prix</button>}
      {isLeader&&<button type="button" onClick={()=>setTab('stock')} style={{...styles.secondaryButton,border:tab==='stock'?'2px solid #2563eb':undefined}}>Entrées de stock</button>}
      {canReport&&<button type="button" onClick={()=>setTab('history')} style={{...styles.secondaryButton,border:tab==='history'?'2px solid #2563eb':undefined}}>Journal et rapports</button>}
    </div>
    {loading?<p style={styles.muted}>Chargement du module de vente...</p>:<>
      {tab==='overview'&&isLeader&&<>
        <h3>Supervision commerciale — sans détail des acheteurs</h3>
        <p style={styles.planDescription}>Indicateurs globaux de l’établissement. Les ventes d’articles restent séparées des frais scolaires.</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:10,marginBottom:16}}>
          <div style={styles.planCard}><span style={styles.planDescription}>Stock restant (unités)</span><strong style={{fontSize:22,color:'#123b70'}}>{totalStock.toLocaleString('fr-FR')}</strong></div>
          <div style={styles.planCard}><span style={styles.planDescription}>Articles vendus (unités)</span><strong style={{fontSize:22,color:'#123b70'}}>{totalQuantitySold.toLocaleString('fr-FR')}</strong></div>
          <div style={styles.planCard}><span style={styles.planDescription}>Valeur totale des ventes</span><strong style={{fontSize:19,color:'#123b70'}}>{money(totalSales)}</strong></div>
          <div style={styles.planCard}><span style={styles.planDescription}>Argent effectivement encaissé</span><strong style={{fontSize:19,color:'#087a4a'}}>{money(totalCollected)}</strong></div>
          <div style={styles.planCard}><span style={styles.planDescription}>Montants restant dus</span><strong style={{fontSize:19,color:'#b45309'}}>{money(totalBalance)}</strong></div>
        </div>
        <h3>Évolution des ventes — 7 derniers jours</h3>
        <div style={{display:'grid',gridTemplateColumns:'repeat(7,minmax(0,1fr))',gap:7,alignItems:'end',minHeight:135,padding:'10px 4px',borderBottom:'1px solid #dbe5ef'}}>
          {recentDays.map(d=><div key={d.key} style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'end',gap:5,height:125}}><small style={{fontSize:9,color:'#64748b',textAlign:'center'}}>{d.value?Math.round(d.value).toLocaleString('fr-FR'):'0'}</small><div title={money(d.value)} style={{width:'70%',height:Math.max(4,d.value/maxDailySales*82),background:'#3b82c4',borderRadius:'5px 5px 0 0'}}/><small style={{fontSize:10,color:'#475569'}}>{d.label}</small></div>)}
        </div>
        <h3 style={{marginTop:18}}>Stock et ventes par article</h3>
        {salesByArticle.length===0?<div style={styles.empty}>Aucun article au catalogue.</div>:<><input className="no-print" type="search" value={overviewArticleSearch} onChange={e=>{setOverviewArticleSearch(e.target.value);setOverviewArticlePage(1);}} placeholder="Rechercher un article ou une catégorie..." style={{...styles.textInput,width:'100%',marginBottom:10}}/><div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:760,borderCollapse:'collapse',fontSize:12}}><thead><tr>{['Article','Catégorie','Stock restant','Quantité vendue','Valeur des ventes','Encaissé','Reste dû'].map(h=><th key={h} style={{...journalCell,background:'#eaf1fb',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{pageRows(filteredOverviewArticles,overviewArticlePage).map(a=><tr key={a.id}><td style={journalCell}><strong>{a.name}</strong></td><td style={journalCell}>{categoryLabel(a.category)}</td><td style={journalCell}>{Number(a.stock_available||0).toLocaleString('fr-FR')}</td><td style={journalCell}>{a.quantitySold.toLocaleString('fr-FR')}</td><td style={journalCell}>{money(a.salesValue)}</td><td style={journalCell}>{money(a.collected)}</td><td style={journalCell}>{money(a.balance)}</td></tr>)}</tbody></table></div>{pager(filteredOverviewArticles,overviewArticlePage,setOverviewArticlePage)}</>}
      </>}
      {tab==='info'&&<>
        <h3>Articles actuellement proposés aux élèves</h3>
        <p style={styles.planDescription}>Consultation uniquement : les prix et articles sont définis par la direction. Aucun droit de modification n’est accordé ici.</p>
        {availableArticles.length===0?<div style={styles.empty}>Aucun article n’est actuellement disponible à la vente.</div>:<><input className="no-print" type="search" value={availableArticleSearch} onChange={e=>{setAvailableArticleSearch(e.target.value);setAvailableArticlePage(1);}} placeholder="Rechercher un article ou une catégorie..." style={{...styles.textInput,width:'100%',marginBottom:10}}/><div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:460,borderCollapse:'collapse',fontSize:12}}><thead><tr>{['Article','Catégorie','Prix unitaire','Stock disponible'].map(h=><th key={h} style={{...journalCell,background:'#eaf1fb'}}>{h}</th>)}</tr></thead><tbody>{pageRows(filteredAvailableArticles,availableArticlePage).map(a=><tr key={a.id}><td style={journalCell}><strong>{a.name}</strong>{a.detail&&<div style={styles.planDescription}>{a.detail}</div>}</td><td style={journalCell}>{categoryLabel(a.category)}</td><td style={journalCell}>{money(a.unit_price)}</td><td style={journalCell}>{Number(a.stock_available||0).toLocaleString('fr-FR')}</td></tr>)}</tbody></table></div>{pager(filteredAvailableArticles,availableArticlePage,setAvailableArticlePage)}</>}
      </>}
      {tab==='sales'&&<>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:10,marginBottom:14}}>
          <div style={styles.planCard}><span style={styles.planDescription}>Articles disponibles</span><strong style={{fontSize:22,color:'#123b70'}}>{sellableArticles.length}</strong></div>
          <div style={styles.planCard}><span style={styles.planDescription}>Élèves inscrits</span><strong style={{fontSize:22,color:'#123b70'}}>{students.length}</strong></div>
        </div>
        {sellableArticles.length===0?<div style={styles.empty}>Aucun article disponible à la vente pour votre fonction. Vérifiez les choix de l’établissement, le responsable désigné et le stock.</div>:
        <form onSubmit={createSale}>
          <div style={styles.formGrid}>
            <div style={{...styles.field,gridColumn:'1 / -1'}}><label style={styles.label}>Élève inscrit dans cet établissement</label><select style={styles.textInput} value={saleForm.student_id} onChange={e=>setSaleForm(v=>({...v,student_id:e.target.value}))} required><option value="">Choisir l’élève</option>{students.map(s=><option key={s.id} value={s.id}>{studentLabel(s)}</option>)}</select></div>
            <div style={{...styles.field,gridColumn:'1 / -1'}}><label style={styles.label}>Article acheté</label><select style={styles.textInput} value={saleForm.article_id} onChange={e=>setSaleForm(v=>({...v,article_id:e.target.value}))} required><option value="">Choisir uniforme, vareuse ou cahier activé</option>{sellableArticles.map(a=><option key={a.id} value={a.id}>{categoryLabel(a.category)} — {a.name} · {money(a.unit_price)} · Stock : {a.stock_available}</option>)}</select></div>
            <div style={styles.field}><label style={styles.label}>Quantité</label><input style={styles.textInput} type="number" min="1" step="1" value={saleForm.quantity} onChange={e=>setSaleForm(v=>({...v,quantity:e.target.value}))} required/></div>
            <div style={styles.field}><label style={styles.label}>Montant encaissé maintenant (CDF)</label><input style={styles.textInput} type="number" min="0" step="0.01" value={saleForm.amount_paid} onChange={e=>setSaleForm(v=>({...v,amount_paid:e.target.value}))} placeholder="0 si vente à crédit"/></div>
            <div style={styles.field}><label style={styles.label}>Mode de paiement</label><select style={styles.textInput} value={saleForm.payment_method} onChange={e=>setSaleForm(v=>({...v,payment_method:e.target.value}))}><option value="cash">Espèces (Cash)</option><option value="mpesa">M-Pesa</option><option value="airtel_money">Airtel Money</option><option value="bank">Banque</option></select></div>
            <div style={styles.field}><label style={styles.label}>Référence de transaction (facultative)</label><input style={styles.textInput} value={saleForm.reference} onChange={e=>setSaleForm(v=>({...v,reference:e.target.value}))} placeholder="Référence du paiement"/></div>
          </div>
          {saleForm.article_id&&<p style={styles.note}>Total estimé : <strong>{money(Number(articleById(saleForm.article_id)?.unit_price||0)*Number(saleForm.quantity||0))}</strong>. Le stock sera diminué par la vente. Le reçu sera numéroté séparément des reçus de frais scolaires.</p>}
          <button type="submit" disabled={saving||!saleForm.student_id||!saleForm.article_id} style={styles.primaryButton}>{saving?'Enregistrement...':'Enregistrer la vente indépendante'}</button>
        </form>}
        {lastReceipt&&<div style={{...styles.planCard,marginTop:16,border:'2px solid #93c5fd'}}>
          <h3 style={{marginTop:0,color:'#123b70'}}>Ticket de vente · {lastReceipt.sale_number}</h3>
          <p style={styles.planDescription}>Élève : {lastReceipt.student_name}</p><p style={styles.planDescription}>Article : {lastReceipt.article_name}</p>
          <p style={styles.planDescription}>Total : <strong>{money(lastReceipt.total_amount)}</strong> · Payé : <strong>{money(lastReceipt.amount_paid)}</strong> · Solde : <strong>{money(lastReceipt.balance)}</strong></p>
          {lastReceipt.receipt_number&&<p style={styles.planDescription}>Reçu de paiement : <strong>{lastReceipt.receipt_number}</strong></p>}
          <p style={{...styles.planDescription,fontWeight:700}}>RECETTE ARTICLES SCOLAIRES — NE FAIT PAS PARTIE DES FRAIS SCOLAIRES.</p>
          <button type="button" onClick={()=>printWorkspaceReport({schoolName:schoolName||'Établissement scolaire',title:'TICKET DE VENTE — ARTICLES SCOLAIRES',subtitle:'Référence : '+(lastReceipt.receipt_number||'—')+' · Élève : '+lastReceipt.student_name,headers:['Article','Total','Montant payé','Solde'],rows:[[lastReceipt.article_name,money(lastReceipt.total_amount),money(lastReceipt.amount_paid),money(lastReceipt.balance)]],signatureBlocks:['Le Percepteur','Le bénéficiaire']})} style={styles.secondaryButton}>Imprimer le ticket</button>
        </div>}
      </>}
      {tab==='catalog'&&isLeader&&<>
        <form onSubmit={saveArticle} style={{marginBottom:18}}>
          <h3>Ajouter un article au catalogue</h3><div style={styles.formGrid}>
            <div style={styles.field}><label style={styles.label}>Catégorie</label><select style={styles.textInput} value={articleForm.category} onChange={e=>setArticleForm(v=>({...v,category:e.target.value}))}><option value="uniforme">Uniforme scolaire</option><option value="vareuse">Tenue de sport (vareuse)</option><option value="cahier_communication">Cahier de communication</option></select></div>
            <div style={styles.field}><label style={styles.label}>Nom / variante</label><input style={styles.textInput} value={articleForm.name} onChange={e=>setArticleForm(v=>({...v,name:e.target.value}))} placeholder="Ex. Chemise blanche taille 12" required/></div>
            <div style={styles.field}><label style={styles.label}>Détail (facultatif)</label><input style={styles.textInput} value={articleForm.detail} onChange={e=>setArticleForm(v=>({...v,detail:e.target.value}))} placeholder="Taille, couleur, modèle..."/></div>
            <div style={styles.field}><label style={styles.label}>Prix unitaire (CDF)</label><input style={styles.textInput} type="number" min="1" step="0.01" value={articleForm.unit_price} onChange={e=>setArticleForm(v=>({...v,unit_price:e.target.value}))} required/></div>
            <div style={styles.field}><label style={styles.label}>Stock initial</label><input style={styles.textInput} type="number" min="0" step="1" value={articleForm.initial_stock} onChange={e=>setArticleForm(v=>({...v,initial_stock:e.target.value}))} required/></div>
          </div><button type="submit" disabled={saving} style={styles.primaryButton}>{saving?'Enregistrement...':'Ajouter l’article'}</button>
        </form>
        <h3>Catalogue de l’établissement</h3>
        {articles.length===0?<div style={styles.empty}>Aucun article enregistré.</div>:<><input className="no-print" type="search" value={catalogSearch} onChange={e=>{setCatalogSearch(e.target.value);setCatalogPage(1);}} placeholder="Rechercher un article, une catégorie ou un statut..." style={{...styles.textInput,width:'100%',marginBottom:10}}/><div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:650,borderCollapse:'collapse',fontSize:12}}><thead><tr>{['Article / variante','Catégorie','Prix unitaire','Stock disponible','Statut','Action'].map(h=><th key={h} style={{...journalCell,background:'#eaf1fb',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{pageRows(filteredCatalog,catalogPage).map(a=><tr key={a.id}><td style={journalCell}><strong>{a.name}</strong>{a.detail&&<div style={styles.planDescription}>{a.detail}</div>}</td><td style={journalCell}>{categoryLabel(a.category)}</td><td style={journalCell}>{money(a.unit_price)}</td><td style={journalCell}>{Number(a.stock_available||0).toLocaleString('fr-FR')}</td><td style={journalCell}><span style={a.is_active?styles.activeBadge:styles.inactiveBadge}>{a.is_active?'Actif':'Désactivé'}</span></td><td style={journalCell}><button type="button" style={styles.secondaryButton} onClick={async()=>{const {error:e}=await supabase.from('school_article_catalog').update({is_active:!a.is_active,updated_at:new Date().toISOString()}).eq('id',a.id).eq('school_uuid',profile.school_id);if(e)setError(e.message);else await loadWorkspace();}}>{a.is_active?'Désactiver':'Réactiver'}</button></td></tr>)}</tbody></table></div>{pager(filteredCatalog,catalogPage,setCatalogPage)}</>}
      </>}
      {tab==='stock'&&isLeader&&<>
        <form onSubmit={addStock}>
          <h3>Enregistrer une entrée de stock</h3><div style={styles.formGrid}>
            <div style={{...styles.field,gridColumn:'1 / -1'}}><label style={styles.label}>Article</label><select style={styles.textInput} value={stockForm.article_id} onChange={e=>setStockForm(v=>({...v,article_id:e.target.value}))} required><option value="">Choisir l’article</option>{articles.map(a=><option key={a.id} value={a.id}>{a.name} · Stock actuel : {a.stock_available}</option>)}</select></div>
            <div style={styles.field}><label style={styles.label}>Quantité reçue</label><input style={styles.textInput} type="number" min="1" step="1" value={stockForm.quantity} onChange={e=>setStockForm(v=>({...v,quantity:e.target.value}))} required/></div>
            <div style={styles.field}><label style={styles.label}>Note / provenance</label><input style={styles.textInput} value={stockForm.note} onChange={e=>setStockForm(v=>({...v,note:e.target.value}))} placeholder="Fournisseur, livraison..."/></div>
          </div><button type="submit" disabled={saving} style={styles.primaryButton}>{saving?'Enregistrement...':'Enregistrer l’entrée de stock'}</button>
        </form>
        {articles.length===0?<div style={styles.empty}>Aucun article au catalogue.</div>:<><input className="no-print" type="search" value={stockOverviewSearch} onChange={e=>{setStockOverviewSearch(e.target.value);setStockOverviewPage(1);}} placeholder="Rechercher un article ou une catégorie..." style={{...styles.textInput,width:'100%',margin:'12px 0 8px'}}/><div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:460,borderCollapse:'collapse',fontSize:12}}><thead><tr>{['Article','Catégorie','Stock disponible'].map(h=><th key={h} style={{...journalCell,background:'#eaf1fb'}}>{h}</th>)}</tr></thead><tbody>{pageRows(filteredStockOverview,stockOverviewPage).map(a=><tr key={a.id}><td style={journalCell}>{a.name}</td><td style={journalCell}>{categoryLabel(a.category)}</td><td style={journalCell}><strong>{Number(a.stock_available||0).toLocaleString('fr-FR')}</strong></td></tr>)}</tbody></table></div>{pager(filteredStockOverview,stockOverviewPage,setStockOverviewPage)}</>}
      </>}
      {tab==='history'&&canReport&&<>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:10,marginBottom:14}}>
          <div style={styles.planCard}><span style={styles.planDescription}>Valeur des ventes</span><strong style={{fontSize:20,color:'#123b70'}}>{money(totalSales)}</strong></div>
          <div style={styles.planCard}><span style={styles.planDescription}>Encaissements articles</span><strong style={{fontSize:20,color:'#087a4a'}}>{money(totalCollected)}</strong></div>
          <div style={styles.planCard}><span style={styles.planDescription}>Soldes à recouvrer</span><strong style={{fontSize:20,color:'#b45309'}}>{money(totalBalance)}</strong></div>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap',alignItems:'center'}}><h3>Journal des ventes (distinct des frais scolaires)</h3><button type="button" className="no-print" style={styles.secondaryButton} onClick={()=>printWorkspaceReport({schoolName:schoolName||'Établissement scolaire',title:'JOURNAL DES VENTES — ARTICLES SCOLAIRES',subtitle:filteredSales.length+' vente(s) · Valeur : '+money(filteredSales.reduce((n,x)=>n+Number(x.total_amount||0),0))+' · Encaissé : '+money(filteredSales.reduce((n,x)=>n+Number(x.amount_paid||0),0))+' · Solde : '+money(filteredSales.reduce((n,x)=>n+Number(x.balance||0),0)),orientation:'landscape',headers:['N° vente','Date','Élève','Matricule','Article','Qté','Total','Payé','Solde','État'],rows:filteredSales.map(x=>{const a=articleById(x.article_id),st=studentById(x.student_id);return [x.sale_number,new Date(x.sold_at).toLocaleString('fr-FR'),st?studentLabel(st):'Élève #'+x.student_id,st?.matricule||'—',a?.name||'Article',x.quantity,money(x.total_amount),money(x.amount_paid),money(x.balance),Number(x.balance)>0?'À recouvrer':'Payé'];}),signatureBlocks:['Le Percepteur','Le Comptable','Le Chef d’établissement']})}>Imprimer toutes les ventes filtrées</button></div>
        <input className="no-print" value={salesSearch} onChange={e=>{setSalesSearch(e.target.value);setSalesPage(1);}} placeholder="Rechercher une vente, un élève, matricule, article, date..." style={{...styles.textInput,width:'100%',marginBottom:10}}/>
        {filteredSales.length===0?<div style={styles.empty}>Aucune vente trouvée.</div>:<><div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:900,borderCollapse:'collapse',fontSize:12}}><thead><tr>{['N° vente','Date','Élève','Matricule','Article','Qté','Total','Payé','Solde','État','Action'].map(h=><th key={h} style={{...journalCell,background:'#eaf1fb',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{pageRows(filteredSales,salesPage).map(x=>{const a=articleById(x.article_id),st=studentById(x.student_id);return <tr key={x.id}><td style={journalCell}>{x.sale_number}</td><td style={journalCell}>{new Date(x.sold_at).toLocaleDateString('fr-FR')}</td><td style={journalCell}>{st?studentLabel(st):'Élève #'+x.student_id}</td><td style={journalCell}>{st?.matricule||'—'}</td><td style={journalCell}>{a?.name||'Article'}</td><td style={journalCell}>{x.quantity}</td><td style={journalCell}>{money(x.total_amount)}</td><td style={journalCell}>{money(x.amount_paid)}</td><td style={journalCell}>{money(x.balance)}</td><td style={journalCell}>{Number(x.balance)>0?'À recouvrer':'Payé'}</td><td style={journalCell}>{Number(x.balance)>0&&(profile.role==='percepteur'||(profile.role==='directeur_etudes'&&a?.category==='cahier_communication'&&settings.communication_notebook_responsible==='directeur_etudes'))?<button type="button" className="no-print" style={styles.secondaryButton} onClick={()=>{setPaymentForm({sale_id:String(x.id),amount:String(x.balance),payment_method:'cash',reference:''});setTab('collect');}}>Encaisser</button>:'—'}</td></tr>})}</tbody></table></div>{pager(filteredSales,salesPage,setSalesPage)}</>}
        <div style={{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap',alignItems:'center',marginTop:18}}><h3>Journal des reçus d’articles</h3><button type="button" className="no-print" style={styles.secondaryButton} onClick={()=>printWorkspaceReport({schoolName:schoolName||'Établissement scolaire',title:'JOURNAL DES REÇUS — ARTICLES SCOLAIRES',subtitle:filteredPayments.length+' reçu(s) · Total encaissé : '+money(filteredPayments.reduce((n,x)=>n+Number(x.amount||0),0)),orientation:'landscape',headers:['N° reçu','Date','Montant','Mode','Référence'],rows:filteredPayments.map(x=>[x.receipt_number,new Date(x.paid_at).toLocaleString('fr-FR'),money(x.amount),x.payment_method,x.transaction_reference||'—']),signatureBlocks:['Le Percepteur','Le Comptable']})}>Imprimer les reçus filtrés</button></div>
        <input className="no-print" value={paymentsSearch} onChange={e=>{setPaymentsSearch(e.target.value);setPaymentsPage(1);}} placeholder="Rechercher un reçu, mode de paiement, référence ou date..." style={{...styles.textInput,width:'100%',marginBottom:10}}/>
        {filteredPayments.length===0?<div style={styles.empty}>Aucun reçu trouvé.</div>:<><div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:620,borderCollapse:'collapse',fontSize:12}}><thead><tr>{['N° reçu','Date et heure','Montant','Mode de paiement','Référence'].map(h=><th key={h} style={{...journalCell,background:'#eaf1fb'}}>{h}</th>)}</tr></thead><tbody>{pageRows(filteredPayments,paymentsPage).map(x=><tr key={x.id}><td style={journalCell}>{x.receipt_number}</td><td style={journalCell}>{new Date(x.paid_at).toLocaleString('fr-FR')}</td><td style={journalCell}>{money(x.amount)}</td><td style={journalCell}>{x.payment_method}</td><td style={journalCell}>{x.transaction_reference||'—'}</td></tr>)}</tbody></table></div>{pager(filteredPayments,paymentsPage,setPaymentsPage)}</>}
        {isLeader&&<><div style={{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap',alignItems:'center',marginTop:18}}><h3>Historique des entrées de stock</h3><button type="button" className="no-print" style={styles.secondaryButton} onClick={()=>printWorkspaceReport({schoolName:schoolName||'Établissement scolaire',title:'HISTORIQUE DES ENTRÉES DE STOCK',subtitle:filteredStockEntries.length+' mouvement(s)',orientation:'landscape',headers:['Date','Article','Quantité reçue','Provenance / note'],rows:filteredStockEntries.map(x=>[new Date(x.created_at).toLocaleString('fr-FR'),articleById(x.article_id)?.name||'Article supprimé','+'+Number(x.quantity).toLocaleString('fr-FR'),x.note||'—']),signatureBlocks:['Le Gestionnaire du stock','Le Chef d’établissement']})}>Imprimer les mouvements filtrés</button></div>
        <input className="no-print" value={stockSearch} onChange={e=>{setStockSearch(e.target.value);setStockPage(1);}} placeholder="Rechercher un article, une provenance ou une date..." style={{...styles.textInput,width:'100%',marginBottom:10}}/>
        {filteredStockEntries.length===0?<div style={styles.empty}>Aucun mouvement trouvé.</div>:<><div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:600,borderCollapse:'collapse',fontSize:12}}><thead><tr>{['Date et heure','Article','Quantité reçue','Provenance / note'].map(h=><th key={h} style={{...journalCell,background:'#eaf1fb'}}>{h}</th>)}</tr></thead><tbody>{pageRows(filteredStockEntries,stockPage).map(x=><tr key={x.id}><td style={journalCell}>{new Date(x.created_at).toLocaleString('fr-FR')}</td><td style={journalCell}>{articleById(x.article_id)?.name||'Article supprimé du catalogue'}</td><td style={journalCell}>+{Number(x.quantity).toLocaleString('fr-FR')}</td><td style={journalCell}>{x.note||'—'}</td></tr>)}</tbody></table></div>{pager(filteredStockEntries,stockPage,setStockPage)}</>}</>}
      </>}
      {tab==='collect'&&<form onSubmit={collectBalance}><h3>Encaisser un solde de vente</h3><div style={styles.formGrid}><div style={{...styles.field,gridColumn:'1 / -1'}}><label style={styles.label}>Vente concernée</label><select style={styles.textInput} value={paymentForm.sale_id} onChange={e=>setPaymentForm(v=>({...v,sale_id:e.target.value}))} required><option value="">Choisir la vente</option>{sales.filter(s=>Number(s.balance)>0).map(s=><option key={s.id} value={s.id}>{s.sale_number} · Solde {money(s.balance)}</option>)}</select></div><div style={styles.field}><label style={styles.label}>Montant reçu (CDF)</label><input style={styles.textInput} type="number" min="0.01" step="0.01" value={paymentForm.amount} onChange={e=>setPaymentForm(v=>({...v,amount:e.target.value}))} required/></div><div style={styles.field}><label style={styles.label}>Mode de paiement</label><select style={styles.textInput} value={paymentForm.payment_method} onChange={e=>setPaymentForm(v=>({...v,payment_method:e.target.value}))}><option value="cash">Cash</option><option value="mpesa">M-Pesa</option><option value="airtel_money">Airtel Money</option><option value="bank">Banque</option></select></div><div style={{...styles.field,gridColumn:'1 / -1'}}><label style={styles.label}>Référence (facultative)</label><input style={styles.textInput} value={paymentForm.reference} onChange={e=>setPaymentForm(v=>({...v,reference:e.target.value}))}/></div></div><button type="submit" disabled={saving} style={styles.primaryButton}>{saving?'Enregistrement...':'Enregistrer le versement et le reçu séparé'}</button></form>}
    </>}
  </section>;
}

function SchoolTypeSettings({ profile }) {
  const [school, setSchool] = useState(null);
  const [schoolName, setSchoolName] = useState('');
  const [schoolType, setSchoolType] = useState('complexe');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoSaving, setPhotoSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadSchool() {
    setLoading(true); setError(''); setNotice('');
    const { data, error: loadError } = await supabase.from('schools')
      .select('name,school_type,logo_url').eq('school_uuid', profile.school_id).maybeSingle();
    if (loadError) setError('Chargement du profil impossible : ' + loadError.message);
    else if (data) {
      setSchool(data);
      setSchoolName(data.name || '');
      setSchoolType(data.school_type || 'complexe');
      setPhotoPreview(data.logo_url || '');
    }
    setLoading(false);
  }

  useEffect(() => { loadSchool(); }, []);

  async function saveIdentity(e) {
    e.preventDefault();
    const cleanName = schoolName.trim();
    if (!cleanName) { setError('Le nom de l’établissement est obligatoire.'); return; }
    setSaving(true); setError(''); setNotice('');
    const { error: updateError } = await supabase.from('schools')
      .update({ name: cleanName }).eq('school_uuid', profile.school_id);
    if (updateError) setError('Modification du nom impossible : ' + updateError.message);
    else {
      setNotice('Nom de l’établissement modifié avec succès.');
      await loadSchool();
    }
    setSaving(false);
  }

  async function saveSchoolPhoto() {
    if (!photoFile) { setError('Choisissez d’abord une photo de votre établissement.'); return; }
    if (!['image/jpeg','image/png','image/webp'].includes(photoFile.type)) {
      setError('Format accepté : JPG, PNG ou WEBP.'); return;
    }
    if (photoFile.size > 5 * 1024 * 1024) {
      setError('La photo ne doit pas dépasser 5 Mo.'); return;
    }
    setPhotoSaving(true); setError(''); setNotice('');
    const extension = photoFile.type === 'image/png' ? 'png' : photoFile.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${profile.school_id}/school-${Date.now()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from('school-photos').upload(path, photoFile, {
      contentType: photoFile.type, cacheControl: '3600', upsert: false
    });
    if (uploadError) {
      setError('Envoi de la photo impossible : ' + uploadError.message);
      setPhotoSaving(false); return;
    }
    const { data: urlData } = supabase.storage.from('school-photos').getPublicUrl(path);
    const { error: updateError } = await supabase.from('schools')
      .update({ logo_url: urlData.publicUrl }).eq('school_uuid', profile.school_id);
    if (updateError) setError('Photo envoyée, mais enregistrement du profil impossible : ' + updateError.message);
    else {
      setPhotoPreview(urlData.publicUrl); setPhotoFile(null);
      setNotice('Photo de l’établissement enregistrée avec succès.');
      await loadSchool();
    }
    setPhotoSaving(false);
  }

  const tabButton = (id, label) => (
    <button type="button" onClick={() => { setActiveTab(id); setError(''); setNotice(''); }}
      style={{...styles.secondaryButton, minHeight:42, padding:'9px 13px',
        border:activeTab===id?'2px solid #2563eb':'1px solid #cbd5e1',
        background:activeTab===id?'#eff6ff':'#fff',
        color:activeTab===id?'#1d4ed8':'#334155', fontWeight:activeTab===id?'bold':'normal'}}>
      {label}
    </button>
  );

  return <section style={styles.panel}>
    <div style={styles.panelTitle}>
      <div><h2>Profil de l’établissement</h2><p>Gérez l’identité et l’organisation pédagogique de votre école.</p></div>
      <button type="button" onClick={loadSchool} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button>
    </div>
    {error && <p style={styles.error}>{error}</p>}
    {notice && <p style={styles.notice}><CheckCircle2 size={17}/> {notice}</p>}
    {loading ? <p style={styles.muted}>Chargement...</p> : <>
      <div style={{display:'flex',flexWrap:'wrap',gap:9,marginBottom:18}}>
        {tabButton('identity','Identité de l’établissement')}
        {tabButton('organization','Organisation pédagogique')}
      </div>
      {activeTab === 'identity' && <form onSubmit={saveIdentity}>
        <div style={{...styles.planCard,marginBottom:14}}>
          <div style={{marginBottom:18}}>
            <label style={styles.label}>Photo réelle de votre établissement</label>
            <div style={{display:'flex',flexDirection:'column',gap:12,alignItems:'flex-start'}}>
              {photoPreview ? <img src={photoPreview} alt="Photo de l’établissement" style={{width:'100%',maxWidth:420,height:190,objectFit:'cover',borderRadius:14,border:'1px solid #dbe5f2'}} />
                : <div style={{width:'100%',maxWidth:420,minHeight:150,border:'2px dashed #9bb6d4',borderRadius:14,background:'#f4f8fd',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:8,color:'#31577e',padding:18,textAlign:'center'}}>
                    <Building2 size={34}/><strong>Emplacement réservé à la photo de votre école</strong>
                    <span style={{fontSize:12}}>Prenez une photo de la façade ou choisissez une image dans votre téléphone.</span>
                  </div>}
              <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
                onChange={e=>{const file=e.target.files?.[0]; if(file){setPhotoFile(file);setPhotoPreview(URL.createObjectURL(file));setError('');}}}
                style={{...styles.textInput,maxWidth:420,padding:10}} />
              <button type="button" onClick={saveSchoolPhoto} disabled={!photoFile || photoSaving}
                style={styles.primaryButton}>{photoSaving ? 'Envoi de la photo...' : 'Enregistrer la photo de l’école'}</button>
              <span style={{fontSize:12,color:'#64748b'}}>Image JPG, PNG ou WEBP · 5 Mo maximum. La photo sera visible dans l’espace de l’établissement.</span>
            </div>
          </div>
          <p style={{...styles.planDescription,marginTop:0}}>Nom actuellement enregistré</p>
          <h3 style={{margin:'4px 0 14px',color:'#123b70'}}>{school?.name || 'Votre établissement'}</h3>
          <div style={styles.field}>
            <label style={styles.label}>Nouveau nom de l’établissement</label>
            <input style={styles.textInput} value={schoolName}
              onChange={e=>setSchoolName(e.target.value)} maxLength={160}
              placeholder="Saisir le nom officiel de l’établissement" required />
          </div>
        </div>
        <div style={styles.note}>La modification du nom sera appliquée à l’espace de cet établissement. Elle ne supprime ni les élèves, ni les classes, ni les matières, ni les paiements.</div>
        <button type="submit" disabled={saving || !schoolName.trim() || schoolName.trim()===school?.name}
          style={styles.primaryButton}>{saving ? 'Enregistrement...' : 'Enregistrer le nouveau nom'}</button>
      </form>}{activeTab === 'organization' && <div>
        <div style={styles.field}>
          <label style={styles.label}>Type d’établissement enregistré</label>
          <input style={styles.textInput} value={schoolType === 'primaire' ? 'École primaire' : schoolType === 'secondaire' ? 'École secondaire' : 'Complexe scolaire (primaire et secondaire)'} readOnly />
        </div>
        <div style={styles.note}>Le type est fixé lors de la création de l’établissement afin de préserver la cohérence des classes, des niveaux et des fonctions autorisées. Pour toute correction exceptionnelle, contactez l’administrateur Mr-pen.</div>
      </div>}
    </>}
  </section>;
}

function AcademicManagement({ profile }) {
  const [years, setYears] = useState([]);
  const [classes, setClasses] = useState([]);
  const [selectedYear, setSelectedYear] = useState('');
  const [yearName, setYearName] = useState('2026-2027');
  const [yearStart, setYearStart] = useState('2026-09-01');
  const [yearEnd, setYearEnd] = useState('2027-07-31');
  const [levelType, setLevelType] = useState('primaire');
  const [grade, setGrade] = useState('1re primaire');
  const [section, setSection] = useState('');
  const [option, setOption] = useState('');
  const [capacity, setCapacity] = useState('50');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [academicSection, setAcademicSection] = useState('menu');
  const [classSection, setClassSection] = useState('menu');
  const [schoolType, setSchoolType] = useState('complexe');
  const [classSearch, setClassSearch] = useState('');
  const [classPage, setClassPage] = useState(1);
  const classPageSize = 20;
  const [yearSearch, setYearSearch] = useState('');
  const [yearPage, setYearPage] = useState(1);
  const yearPageSize = 20;
  const canManageYears = profile.role === 'chef_etablissement';

  async function loadAcademicData() {
    setLoading(true);
    setError('');
    const [y, c, school] = await Promise.all([
      supabase.from('school_years').select('id,name,start_date,end_date,is_current').eq('school_uuid', profile.school_id).order('name', { ascending: false }),
      supabase.from('classes').select('id,name,level_type,grade,section,option,capacity,school_year_id').eq('school_uuid', profile.school_id).order('name'),
      supabase.from('schools').select('school_type').eq('school_uuid', profile.school_id).maybeSingle()
    ]);
    if (y.error) setError('Années scolaires : ' + y.error.message);
    else {
      setYears(y.data || []);
      const current = (y.data || []).find(item => item.is_current) || (y.data || [])[0];
      if (current) {
        setSelectedYear(String(current.id));
        setYearName(current.name);
        setYearStart(current.start_date || '');
        setYearEnd(current.end_date || '');
      }
    }
    if (c.error) setError('Classes : ' + c.error.message);
    else setClasses(c.data || []);
    if (school.error) setError('Type d’établissement : ' + school.error.message);
    else if (school.data?.school_type) {
      setSchoolType(school.data.school_type);
      if (school.data.school_type === 'secondaire') { setLevelType('secondaire'); setGrade('1re secondaire'); }
      else if (school.data.school_type === 'primaire') { setLevelType('primaire'); setGrade('1re primaire'); }
    }
    setLoading(false);
  }

  useEffect(() => { loadAcademicData(); }, []);

  function prepareNextYear() {
    const latest = [...years].sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''))[0];
    if (!latest) {
      setYearName('2027-2028');
      setYearStart('2027-09-01');
      setYearEnd('2028-07-31');
      return;
    }
    const start = (latest.start_date || '').split('-').map(Number);
    const end = (latest.end_date || '').split('-').map(Number);
    if (start.length !== 3 || end.length !== 3 || !start[0] || !end[0]) {
      setError('Impossible de calculer les dates : vérifiez les dates de la dernière année scolaire.');
      return;
    }
    const nextStartYear = start[0] + 1;
    const nextEndYear = end[0] + 1;
    const labelMatch = String(latest.name || '').match(/^(\\d{4})\\s*[-/]\\s*(\\d{4})$/);
    const nextLabel = labelMatch
      ? nextStartYear + '-' + nextEndYear
      : nextStartYear + '-' + nextEndYear;
    setYearName(nextLabel);
    setYearStart(nextStartYear + '-' + String(start[1]).padStart(2, '0') + '-' + String(start[2]).padStart(2, '0'));
    setYearEnd(nextEndYear + '-' + String(end[1]).padStart(2, '0') + '-' + String(end[2]).padStart(2, '0'));
    setNotice('Année suivante préparée automatiquement. Vérifiez les dates avant de l’enregistrer.');
    setError('');
  }

  async function createYear(e) {
    e.preventDefault();
    if (!canManageYears) return;
    if (!yearName.trim() || !yearStart || !yearEnd || yearStart > yearEnd) {
      setError('Vérifiez le nom et les dates de l’année scolaire.');
      return;
    }
    if (years.some(y => y.name.trim().toLowerCase() === yearName.trim().toLowerCase())) {
      setError('Cette année scolaire existe déjà. Choisissez un autre intitulé.');
      return;
    }
    setSaving(true); setError(''); setNotice('');
    const today = new Date().toISOString().slice(0, 10);
    const shouldActivate = !years.some(y => y.is_current) || yearStart <= today;
    const { data, error: insertError } = await supabase.from('school_years').insert({
      school_uuid: profile.school_id, name: yearName.trim(),
      start_date: yearStart, end_date: yearEnd, is_current: false
    }).select('id').single();
    if (insertError) setError('Création de l’année impossible : ' + insertError.message);
    else {
      let activationError = null;
      if (shouldActivate) {
        const { error: clearError } = await supabase.from('school_years')
          .update({ is_current: false }).eq('school_uuid', profile.school_id);
        if (clearError) activationError = clearError;
        else {
          const { error: setCurrentError } = await supabase.from('school_years')
            .update({ is_current: true }).eq('id', data.id).eq('school_uuid', profile.school_id);
          activationError = setCurrentError;
        }
      }
      if (activationError) setError('Année créée, mais activation impossible : ' + activationError.message);
      else setNotice(shouldActivate
        ? 'Année scolaire créée et définie comme année en cours. Les années précédentes restent dans l’historique.'
        : 'Année scolaire préparée et enregistrée. L’année actuelle reste active jusqu’au début de la nouvelle période.');
      await loadAcademicData();
    }
    setSaving(false);
  }

  async function setCurrentYear(id) {
    if (!canManageYears) return;
    setSaving(true); setError(''); setNotice('');
    const { error: clearError } = await supabase.from('school_years')
      .update({ is_current: false }).eq('school_uuid', profile.school_id);
    const { error: setErrorCurrent } = clearError ? { error: clearError } : await supabase.from('school_years')
      .update({ is_current: true }).eq('id', id).eq('school_uuid', profile.school_id);
    if (setErrorCurrent) setError('Changement impossible : ' + setErrorCurrent.message);
    else setNotice('Année scolaire active mise à jour.');
    await loadAcademicData();
    setSaving(false);
  }

  async function createClass(e) {
    e.preventDefault();
    if (!selectedYear || !grade.trim()) {
      setError('Créez ou sélectionnez d’abord une année scolaire et indiquez le niveau.');
      return;
    }
    const className = [grade.trim(), section.trim(), option.trim()].filter(Boolean).join(' - ');
    const capacityValue = Number(capacity);
    if (!Number.isInteger(capacityValue) || capacityValue < 1) {
      setError('La capacité doit être un nombre entier supérieur à zéro.');
      return;
    }
    setSaving(true); setError(''); setNotice('');
    const { error: insertError } = await supabase.from('classes').insert({
      school_uuid: profile.school_id,
      school_year_id: Number(selectedYear),
      name: className,
      level_type: levelType,
      grade: grade.trim(),
      section: section.trim() || null,
      option: option.trim() || null,
      capacity: capacityValue
    });
    if (insertError) setError('Création de la classe impossible : ' + insertError.message);
    else {
      setNotice('Classe enregistrée avec succès.');
      setSection(''); setOption('');
      await loadAcademicData();
    }
    setSaving(false);
  }

  const yearNameFor = id => years.find(y => String(y.id) === String(id))?.name || 'Année scolaire';
  return (
    <section style={styles.panel}>
      <div style={styles.panelTitle}>
        <div><h2>Organisation pédagogique</h2><p>Chaque établissement définit ses propres années, classes, options et sections.</p></div>
        <button type="button" onClick={loadAcademicData} style={styles.secondaryButton}><RefreshCw size={16} /> Actualiser</button>
      </div>
      {error && <p style={styles.error}>{error}</p>}
      {notice && <p style={styles.notice}><CheckCircle2 size={17} /> {notice}</p>}
      {loading ? <p style={styles.muted}>Chargement des données scolaires...</p> : <>
        {academicSection === 'menu' ? <div style={styles.adminMenuGrid}>
          <button type="button" onClick={() => setAcademicSection('years')} style={{...styles.adminMenuCard,alignItems:'stretch',padding:12}}>
            <MenuPhoto title="Années scolaires" />
            <span style={styles.adminMenuIcon}><CalendarDays size={23} /></span>
            <strong>Années scolaires</strong>
            <span style={styles.planDescription}>Créer et gérer les années scolaires</span>
            <span style={styles.duration}>{years.length} année(s) enregistrée(s)</span>
          </button>
          <button type="button" onClick={() => { setAcademicSection('classes'); setClassSection('menu'); }} style={{...styles.adminMenuCard,alignItems:'stretch',padding:12}}>
            <img src="https://wvusstatic.com/news-and-stories/life-under-tree-celebrating-families-story/assets/ysLrAXtM52/d324-0626-301-2560x1706.jpg" alt="Salle de classe avec tables et tableau" style={{width:'100%',height:125,objectFit:'cover',borderRadius:11,marginBottom:3}} />
            <strong style={{textAlign:'left'}}>Classes</strong>
            <span style={styles.planDescription}>Créer les classes, options et sections</span>
            <span style={styles.duration}>{classes.length} classe(s) enregistrée(s)</span>
          </button>
        </div> : <>
          <div style={styles.sectionToolbar}>
            <button type="button" onClick={() => setAcademicSection('menu')} style={styles.secondaryButton}><ArrowLeft size={16} /> Retour</button>
            <strong>{academicSection === 'years' ? 'Années scolaires' : 'Gestion des classes'}</strong>
          </div>
          {academicSection === 'years' && !canManageYears && <div style={styles.empty}>Seul le chef d’établissement peut créer ou modifier les années scolaires.</div>}
        </>}
        {academicSection === 'years' && <>
        <h3>Années scolaires</h3>
        {years.length === 0 ? <div style={styles.empty}>Aucune année scolaire n’est encore enregistrée pour cet établissement.</div> : <>
          <div style={{...styles.sectionToolbar,justifyContent:'space-between'}}>
            <input style={{...styles.textInput,flex:'1 1 220px',maxWidth:340}} value={yearSearch} onChange={e=>{setYearSearch(e.target.value);setYearPage(1);}} placeholder="Rechercher une année ou un statut..." />
            <span style={styles.duration}>{years.filter(y=>[y.name,y.is_current?'en cours':y.start_date>new Date().toISOString().slice(0,10)?'à venir':'archivée'].join(' ').toLowerCase().includes(yearSearch.trim().toLowerCase())).length} année(s)</span>
          </div>
          {(() => {
            const rows = years.filter(y=>[y.name,y.is_current?'en cours':y.start_date>new Date().toISOString().slice(0,10)?'à venir':'archivée'].join(' ').toLowerCase().includes(yearSearch.trim().toLowerCase()));
            const pages = Math.max(1,Math.ceil(rows.length/yearPageSize));
            const page = Math.min(yearPage,pages);
            const shown = rows.slice((page-1)*yearPageSize,page*yearPageSize);
            return <>
              <div style={{overflowX:'auto',border:'1px solid #dbe4ef',borderRadius:10}}>
                <table style={{width:'100%',borderCollapse:'collapse',minWidth:600,fontSize:13}}>
                  <thead><tr style={{background:'#edf3fa',textAlign:'left'}}>{['Année scolaire','Date de début','Date de fin','Statut','Action'].map(label=><th key={label} style={{padding:'10px',borderBottom:'1px solid #dbe4ef'}}>{label}</th>)}</tr></thead>
                  <tbody>{shown.length ? shown.map(y=><tr key={y.id}>
                    <td style={{padding:'9px 10px',borderBottom:'1px solid #edf1f6',fontWeight:600}}>{y.name}</td>
                    <td style={{padding:'9px 10px',borderBottom:'1px solid #edf1f6'}}>{y.start_date?new Date(y.start_date+'T00:00:00').toLocaleDateString('fr-FR'):'—'}</td>
                    <td style={{padding:'9px 10px',borderBottom:'1px solid #edf1f6'}}>{y.end_date?new Date(y.end_date+'T00:00:00').toLocaleDateString('fr-FR'):'—'}</td>
                    <td style={{padding:'9px 10px',borderBottom:'1px solid #edf1f6'}}><span style={y.is_current?styles.activeBadge:styles.inactiveBadge}>{y.is_current?'En cours':y.start_date>new Date().toISOString().slice(0,10)?'À venir':'Archivée'}</span></td>
                    <td style={{padding:'9px 10px',borderBottom:'1px solid #edf1f6'}}>{!y.is_current&&canManageYears?<button type="button" disabled={saving} onClick={()=>setCurrentYear(y.id)} style={styles.secondaryButton}>Activer</button>:'—'}</td>
                  </tr>) : <tr><td colSpan="5" style={{padding:14,textAlign:'center',color:'#64748b'}}>Aucun résultat.</td></tr>}</tbody>
                </table>
              </div>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap',marginTop:12}}>
                <span style={styles.planDescription}>Page {page} sur {pages} · {rows.length} résultat(s)</span>
                <div style={{display:'flex',gap:8}}>
                  <button type="button" disabled={page<=1} onClick={()=>setYearPage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button>
                  <button type="button" disabled={page>=pages} onClick={()=>setYearPage(p=>Math.min(pages,p+1))} style={styles.secondaryButton}>Suivant</button>
                </div>
              </div>
            </>;
          })()}
        </>}
        {canManageYears && <form onSubmit={createYear} style={{ marginTop: 18 }}>
          <div style={styles.panelTitle}>
            <h3>Ajouter une année scolaire</h3>
            <button type="button" onClick={prepareNextYear} disabled={saving} style={styles.secondaryButton}>
              <CalendarDays size={16} /> Générer l’année suivante
            </button>
          </div>
          <div style={styles.formGrid}>
            <div style={styles.field}><label style={styles.label}>Intitulé</label><input style={styles.textInput} value={yearName} onChange={e=>setYearName(e.target.value)} placeholder="2027-2028" required /></div>
            <div style={styles.field}><label style={styles.label}>Date de début</label><input type="date" style={styles.textInput} value={yearStart} onChange={e=>setYearStart(e.target.value)} required /></div>
            <div style={styles.field}><label style={styles.label}>Date de fin</label><input type="date" style={styles.textInput} value={yearEnd} onChange={e=>setYearEnd(e.target.value)} required /></div>
          </div>
          <button type="submit" disabled={saving} style={styles.primaryButton}><Plus size={17} /> Enregistrer l’année scolaire</button>
        </form>}
        </>}
        {academicSection === 'classes' && <>
        {classSection === 'menu' ? <div style={styles.adminMenuGrid}>
          <button type="button" onClick={() => setClassSection('list')} style={{...styles.adminMenuCard,alignItems:'stretch',padding:12}}>
            <MenuPhoto title="Liste des classes" />
            <span style={styles.adminMenuIcon}><School size={23} /></span>
            <strong>Liste des classes</strong>
            <span style={styles.planDescription}>Consulter les classes et leurs caractéristiques</span>
            <span style={styles.duration}>{classes.filter(c=>!selectedYear || String(c.school_year_id)===String(selectedYear)).length} classe(s) enregistrée(s)</span>
          </button>
          <button type="button" onClick={() => setClassSection('create')} style={{...styles.adminMenuCard,alignItems:'stretch',padding:12}}>
            <MenuPhoto title="Créer une nouvelle classe" />
            <span style={styles.adminMenuIcon}><Plus size={23} /></span>
            <strong>Créer une nouvelle classe</strong>
            <span style={styles.planDescription}>Enregistrer une classe, une section ou une option</span>
          </button>
        </div> : <>
          <div style={styles.sectionToolbar}>
            <button type="button" onClick={() => setClassSection('menu')} style={styles.secondaryButton}><ArrowLeft size={16} /> Retour à Gestion des classes</button>
            <strong>{classSection === 'list' ? 'Liste des classes' : 'Créer une nouvelle classe'}</strong>
          </div>
        </>}
        {classSection === 'create' && <>
        <h3>Créer une classe</h3>
        {years.length === 0 ? <div style={styles.note}>Le chef d’établissement doit d’abord enregistrer une année scolaire.</div> :
          <form onSubmit={createClass}>
            <div style={styles.formGrid}>
              <div style={styles.field}><label style={styles.label}>Année scolaire</label>
                <select style={styles.textInput} value={selectedYear} onChange={e=>setSelectedYear(e.target.value)} required>
                  {years.map(y=><option key={y.id} value={y.id}>{y.name}{y.is_current?' (en cours)':''}</option>)}
                </select></div>
              <div style={styles.field}><label style={styles.label}>Niveau d’enseignement</label>
                <select style={styles.textInput} value={levelType} onChange={e=>{setLevelType(e.target.value);setGrade(e.target.value==='primaire'?'1re primaire':e.target.value==='education_base'?'7e éducation de base':'1re secondaire');}}>
                  {(schoolType === 'primaire' || schoolType === 'complexe') && <option value="primaire">Primaire</option>}{(schoolType === 'secondaire' || schoolType === 'complexe') && <option value="education_base">Éducation de base (7e et 8e)</option>}{(schoolType === 'secondaire' || schoolType === 'complexe') && <option value="secondaire">Secondaire (1re à 4e)</option>}
                </select></div>
              <div style={styles.field}><label style={styles.label}>Classe / grade</label>
                {levelType === 'education_base' ? <select style={styles.textInput} value={grade} onChange={e=>setGrade(e.target.value)} required><option value="7e éducation de base">7e éducation de base</option><option value="8e éducation de base">8e éducation de base</option></select>
                : levelType === 'secondaire' ? <select style={styles.textInput} value={grade} onChange={e=>setGrade(e.target.value)} required><option value="1re secondaire">1re secondaire</option><option value="2e secondaire">2e secondaire</option><option value="3e secondaire">3e secondaire</option><option value="4e secondaire">4e secondaire</option></select>
                : <select style={styles.textInput} value={grade} onChange={e=>setGrade(e.target.value)} required>
                    <option value="1re primaire">1re primaire</option><option value="2e primaire">2e primaire</option>
                    <option value="3e primaire">3e primaire</option><option value="4e primaire">4e primaire</option>
                    <option value="5e primaire">5e primaire</option><option value="6e primaire">6e primaire</option>
                  </select>}</div>
              <div style={styles.field}><label style={styles.label}>Section (facultatif)</label>
                <input style={styles.textInput} value={section} onChange={e=>setSection(e.target.value)} placeholder="A, B ou C" /></div>
              {levelType === 'secondaire' && <div style={styles.field}><label style={styles.label}>Option (facultatif)</label>
                <input style={styles.textInput} value={option} onChange={e=>setOption(e.target.value)} placeholder="Ex. Pédagogie, Scientifique, Commerciale..." /></div>}
              <div style={styles.field}><label style={styles.label}>Capacité maximale</label>
                <input type="number" min="1" step="1" style={styles.textInput} value={capacity} onChange={e=>setCapacity(e.target.value)} required /></div>
            </div>
            <button type="submit" disabled={saving || !selectedYear} style={styles.primaryButton}><Plus size={17} /> Enregistrer la classe</button>
          </form>}
        </>}
        {classSection === 'list' && <>
        <h3>Liste des classes</h3>
        {classes.length === 0 ? <div style={styles.empty}>Aucune classe enregistrée pour cette école.</div> : <>
          <div style={{...styles.sectionToolbar,justifyContent:'space-between'}}>
            <input style={{...styles.textInput,flex:'1 1 230px',maxWidth:360}} value={classSearch} onChange={e=>{setClassSearch(e.target.value);setClassPage(1);}} placeholder="Rechercher une classe, section ou option..." />
            <span style={styles.duration}>{classes.filter(c=>!selectedYear || String(c.school_year_id)===String(selectedYear)).filter(c=>[c.name,c.grade,c.section,c.option,c.level_type].filter(Boolean).join(' ').toLowerCase().includes(classSearch.trim().toLowerCase())).length} classe(s)</span>
          </div>
          {(() => {
            const rows = classes.filter(c=>!selectedYear || String(c.school_year_id)===String(selectedYear)).filter(c=>[c.name,c.grade,c.section,c.option,c.level_type].filter(Boolean).join(' ').toLowerCase().includes(classSearch.trim().toLowerCase()));
            const pages = Math.max(1,Math.ceil(rows.length/classPageSize));
            const page = Math.min(classPage,pages);
            const shown = rows.slice((page-1)*classPageSize,page*classPageSize);
            return <>
              <div style={{overflowX:'auto',border:'1px solid #dbe4ef',borderRadius:10}}>
                <table style={{width:'100%',borderCollapse:'collapse',minWidth:560,fontSize:13}}>
                  <thead><tr style={{background:'#edf3fa',textAlign:'left'}}>{['Classe','Niveau','Année scolaire','Capacité'].map(label=><th key={label} style={{padding:'10px',borderBottom:'1px solid #dbe4ef'}}>{label}</th>)}</tr></thead>
                  <tbody>{shown.length ? shown.map(c=><tr key={c.id}>
                    <td style={{padding:'9px 10px',borderBottom:'1px solid #edf1f6',fontWeight:600}}>{c.name}</td>
                    <td style={{padding:'9px 10px',borderBottom:'1px solid #edf1f6'}}>{c.level_type==='primaire'?'Primaire':c.level_type==='education_base'?'Éducation de base':'Secondaire'}</td>
                    <td style={{padding:'9px 10px',borderBottom:'1px solid #edf1f6'}}>{yearNameFor(c.school_year_id)}</td>
                    <td style={{padding:'9px 10px',borderBottom:'1px solid #edf1f6'}}>{c.capacity} élèves</td>
                  </tr>) : <tr><td colSpan="4" style={{padding:14,textAlign:'center',color:'#64748b'}}>Aucun résultat.</td></tr>}</tbody>
                </table>
              </div>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap',marginTop:12}}>
                <span style={styles.planDescription}>Page {page} sur {pages} · {rows.length} résultat(s)</span>
                <div style={{display:'flex',gap:8}}>
                  <button type="button" disabled={page<=1} onClick={()=>setClassPage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button>
                  <button type="button" disabled={page>=pages} onClick={()=>setClassPage(p=>Math.min(pages,p+1))} style={styles.secondaryButton}>Suivant</button>
                </div>
              </div>
            </>;
          })()}
        </>}
        </>}
        </>}
      </>}
      <div style={styles.note}>Les classes et les années scolaires sont isolées par établissement. Les listes sont propres à chaque école.</div>
    </section>
  );
}

function AdminDashboard({ profile, onLogout }) {
  const [plans, setPlans] = useState([]);
  const [form, setForm] = useState(emptyPlan);
  const [editingId, setEditingId] = useState(null);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [payments, setPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [paymentError, setPaymentError] = useState('');
  const [paymentNotice, setPaymentNotice] = useState('');
  const [processingPayment, setProcessingPayment] = useState(null);
  const [activeSection, setActiveSection] = useState('overview');
  const [exchangeRate, setExchangeRate] = useState(null);
  const [rateInput, setRateInput] = useState('');
  const [rateSource, setRateSource] = useState('Cotations de changeurs et bureaux de change de Kinshasa');
  const [rateSourceCount, setRateSourceCount] = useState('3');
  const [savingRate, setSavingRate] = useState(false);
  const [rateNotice, setRateNotice] = useState('');
  const [rateError, setRateError] = useState('');
  const [planSearch, setPlanSearch] = useState('');
  const [planPage, setPlanPage] = useState(1);
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentPage, setPaymentPage] = useState(1);
  const adminPageSize = 15;

  const adminSections = [
    { id: 'overview', title: 'Vue générale', description: 'Voir les indicateurs de tous les établissements', icon: LayoutGrid },
    { id: 'plans', title: 'Forfaits et tarifs', description: 'Créer, modifier et activer les tarifs', icon: CreditCard },
    { id: 'payments', title: 'Paiements', description: 'Vérifier les paiements des écoles', icon: Wallet },
    { id: 'trials', title: 'Essais gratuits', description: 'Accorder ou prolonger un accès gratuit', icon: Gift },
    { id: 'schools', title: 'Établissements et comptes', description: 'Créer les écoles et leurs utilisateurs', icon: Building2 },
    { id: 'parents', title: 'Parents des établissements', description: 'Consulter les parents et leurs enfants dans toutes les écoles', icon: Users }
  ];
  const adminPageTitle = activeSection === 'menu'
    ? 'Tableau de bord Mr-pen'
    : (adminSections.find(item => item.id === activeSection)?.title || 'Administration');

  const filteredPlans = plans.filter(plan => [plan.name, plan.description, durationLabels[plan.duration_months], plan.is_active ? 'actif' : 'désactivé'].join(' ').toLowerCase().includes(planSearch.trim().toLowerCase()));
  const planPageCount = Math.max(1, Math.ceil(filteredPlans.length / adminPageSize));
  const safePlanPage = Math.min(planPage, planPageCount);
  const visiblePlans = filteredPlans.slice((safePlanPage - 1) * adminPageSize, safePlanPage * adminPageSize);
  const filteredPayments = payments.filter(payment => [payment.school_uuid, payment.amount, payment.currency, payment.payment_method, payment.status, payment.transaction_reference, payment.payer_name, payment.payer_phone].join(' ').toLowerCase().includes(paymentSearch.trim().toLowerCase()));
  const paymentPageCount = Math.max(1, Math.ceil(filteredPayments.length / adminPageSize));
  const safePaymentPage = Math.min(paymentPage, paymentPageCount);
  const visiblePayments = filteredPayments.slice((safePaymentPage - 1) * adminPageSize, safePaymentPage * adminPageSize);

  async function loadPayments() {
    setLoadingPayments(true);
    setPaymentError('');
    const { data, error: loadError } = await supabase
      .from('subscription_payments')
      .select('id, school_uuid, subscription_id, amount, currency, payment_method, status, transaction_reference, payer_name, payer_phone, paid_at, created_at, reviewed_at')
      .order('created_at', { ascending: false });
    if (loadError) setPaymentError('Chargement des paiements impossible : ' + loadError.message);
    else setPayments(data || []);
    setLoadingPayments(false);
  }

  async function reviewPayment(payment, decision) {
    if (payment.status !== 'pending') return;
    setProcessingPayment(payment.id);
    setPaymentError('');
    setPaymentNotice('');
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData?.user) {
      setPaymentError('Votre session administrateur est introuvable. Reconnectez-vous.');
      setProcessingPayment(null);
      return;
    }
    let treatmentError = null;
    if (decision === 'confirmed') {
      const { error: activationError } = await supabase.rpc('confirm_subscription_payment', {
        p_payment_id: payment.id
      });
      treatmentError = activationError;
    } else {
      const { error: rejectionError } = await supabase
        .from('subscription_payments')
        .update({ status: 'rejected', reviewed_at: new Date().toISOString() })
        .eq('id', payment.id)
        .eq('status', 'pending');
      treatmentError = rejectionError;
    }
    if (treatmentError) {
      setPaymentError('Traitement impossible : ' + treatmentError.message);
    } else {
      setPaymentNotice(decision === 'confirmed'
        ? 'Paiement confirmé et abonnement activé ou programmé sans interrompre la période déjà acquise.'
        : 'Paiement rejeté.');
      await loadPayments();
    }
    setProcessingPayment(null);
  }

  async function loadExchangeRate() {
    const { data, error: loadError } = await supabase
      .from('exchange_rates')
      .select('id, rate, market, source, source_count, confidence, observed_at')
      .eq('currency_pair', 'USD/CDF')
      .order('observed_at', { ascending: false })
      .limit(1);
    if (loadError) {
      setRateError('Chargement du taux impossible : ' + loadError.message);
      return;
    }
    const latest = data?.[0] || null;
    setExchangeRate(latest);
    if (latest) setRateInput(String(latest.rate));
  }

  async function saveExchangeRate(e) {
    e.preventDefault();
    const rate = Number(String(rateInput).replace(',', '.'));
    const source = rateSource.trim();
    if (!Number.isFinite(rate) || rate <= 0 || !source) {
      setRateError('Saisissez un taux positif et indiquez sa provenance.');
      return;
    }
    setSavingRate(true);
    setRateError('');
    setRateNotice('');
    const { data, error: insertError } = await supabase
      .from('exchange_rates')
      .insert({
        currency_pair: 'USD/CDF',
        rate,
        market: 'Kinshasa',
        source,
        source_count: rateSourceCount ? Number(rateSourceCount) : null,
        confidence: 'à vérifier',
        observed_at: new Date().toISOString(),
        created_by: profile.id
      })
      .select('id, rate, market, source, source_count, confidence, observed_at')
      .single();
    if (insertError) {
      setRateError('Enregistrement du taux impossible : ' + insertError.message);
      setSavingRate(false);
      return;
    }
    setExchangeRate(data);
    let updateFailure = '';
    for (const plan of plans) {
      const converted = Math.round(Number(plan.price_usd || 0) * rate);
      const { error: updateError } = await supabase
        .from('subscription_plans')
        .update({ price_cdf: converted })
        .eq('id', plan.id);
      if (updateError) updateFailure = updateError.message;
    }
    await loadPlans();
    setRateNotice(updateFailure
      ? 'Taux enregistré. Certains forfaits n’ont pas pu être recalculés : ' + updateFailure
      : 'Taux enregistré. Tous les forfaits ont été recalculés en CDF.');
    setSavingRate(false);
  }

  async function loadPlans() {
    setLoadingPlans(true);
    setError('');
    const { data, error: loadError } = await supabase
      .from('subscription_plans')
      .select('id, name, description, duration_months, price_cdf, price_usd, is_active, created_at')
      .order('duration_months', { ascending: true });
    if (loadError) setError('Chargement des forfaits impossible : ' + loadError.message);
    else setPlans(data || []);
    setLoadingPlans(false);
  }

  useEffect(() => { loadPlans(); loadPayments(); loadExchangeRate(); }, []);

  function startEdit(plan) {
    setEditingId(plan.id);
    setForm({
      name: plan.name || '',
      description: plan.description || '',
      duration_months: Number(plan.duration_months),
      price_cdf: plan.price_cdf ?? '',
      price_usd: plan.price_usd ?? '',
      is_active: Boolean(plan.is_active)
    });
    setNotice('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyPlan);
  }

  async function savePlan(e) {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      duration_months: Number(form.duration_months),
      price_cdf: exchangeRate ? Math.round(Number(form.price_usd) * Number(exchangeRate.rate)) : 0,
      price_usd: Number(form.price_usd),
      is_active: Boolean(form.is_active)
    };

    if (!exchangeRate || !payload.name || ![1, 3, 6, 12].includes(payload.duration_months) ||
        !Number.isFinite(payload.price_usd) || payload.price_usd < 0) {
      setError(!exchangeRate ? 'Enregistrez d’abord un taux USD/CDF dans le panneau de change.' : 'Vérifiez le nom, la durée et le prix en dollars. Le montant doit être positif ou égal à zéro.');
      setSaving(false);
      return;
    }

    const result = editingId
      ? await supabase.from('subscription_plans').update(payload).eq('id', editingId)
      : await supabase.from('subscription_plans').insert(payload);

    if (result.error) {
      setError('Enregistrement impossible : ' + result.error.message);
    } else {
      setNotice(editingId ? 'Forfait modifié avec succès.' : 'Forfait créé avec succès.');
      resetForm();
      await loadPlans();
    }
    setSaving(false);
  }

  async function togglePlan(plan) {
    setNotice('');
    setError('');
    const { error: updateError } = await supabase
      .from('subscription_plans')
      .update({ is_active: !plan.is_active })
      .eq('id', plan.id);
    if (updateError) setError('Modification impossible : ' + updateError.message);
    else {
      setNotice(plan.is_active ? 'Forfait désactivé.' : 'Forfait activé.');
      await loadPlans();
    }
  }

  return (
    <main className="mrpen-workspace-layout" style={styles.adminPage}>
      <WorkspaceSidebar profile={profile} sections={adminSections} active={activeSection} onSelect={setActiveSection} label="ADMINISTRATION" />
      <header style={styles.adminHeader}>
        <div style={styles.headerInner}>
          <div style={styles.headerBrand}>
            <div style={styles.smallLogo}><GraduationCap size={25} /></div>
            <div><strong>Gestion Scolaire RDC</strong><span>Administration Mr-pen</span></div>
            <EducationEmblem compact />
          </div>
          <UserProfileControl profile={profile} onLogout={onLogout} />
        </div>
      </header>

      <div style={styles.adminContent}>
        <section style={styles.welcome}>
          <div>
            <p style={styles.eyebrow}>ESPACE SUPER ADMINISTRATEUR</p>
            <h1 style={styles.pageHeading}>{adminPageTitle}</h1>
            <p>Bienvenue {profile.full_name || profile.email}. Configurez les forfaits proposés aux établissements.</p>
          </div>
          <div style={styles.welcomeIcon}><CreditCard size={30} /></div>
        </section>

        {activeSection === 'menu' ? (
          <section style={styles.panel}>
            <div style={styles.panelTitle}><div><h2>Menu d’administration</h2><p>Choisissez une rubrique pour l’ouvrir.</p></div></div>
            <p style={styles.muted}>Utilisez le menu de navigation pour accéder aux commandes d’administration.</p>
          </section>
        ) : (
          <div style={styles.sectionToolbar}>
            <button type="button" onClick={() => setActiveSection('menu')} style={styles.secondaryButton}><ArrowLeft size={16} /> Retour au menu</button>
            <span style={styles.sectionVisualIcon}>{React.createElement(adminSections.find(item => item.id === activeSection)?.icon || School, {size:27, strokeWidth:2})}</span>
            <strong>{adminSections.find(item => item.id === activeSection)?.title}</strong>
          </div>
        )}

        <div style={{ display: activeSection === 'overview' ? 'block' : 'none' }}>
          <AdminOverview onNavigate={setActiveSection} />
        </div>

        <div style={{ display: activeSection === 'plans' ? 'block' : 'none' }}>
        <section style={styles.panel}>
          <div style={styles.panelTitle}>
            <div><h2>Taux du marché de Kinshasa</h2><p>Référence USD/CDF utilisée pour convertir les forfaits.</p></div>
            <span style={styles.duration}>{exchangeRate?.observed_at ? 'Dernière saisie : ' + new Date(exchangeRate.observed_at).toLocaleString('fr-FR') : 'Aucun taux'}</span>
          </div>
          {exchangeRate && <div style={styles.note}>Taux actuel : <strong>{Number(exchangeRate.rate).toLocaleString('fr-FR')} CDF pour 1 USD</strong> · Source : {exchangeRate.source}{exchangeRate.source_count ? ' · ' + exchangeRate.source_count + ' sources' : ''}</div>}
          <form onSubmit={saveExchangeRate}>
            <div style={styles.formGrid}>
              <div style={styles.field}><label style={styles.label}>Taux du dollar (CDF pour 1 USD)</label><input style={styles.textInput} type="number" min="1" step="0.01" value={rateInput} onChange={e=>setRateInput(e.target.value)} required placeholder="Ex. 2270" /></div>
              <div style={styles.field}><label style={styles.label}>Nombre de cotations consultées</label><input style={styles.textInput} type="number" min="1" step="1" value={rateSourceCount} onChange={e=>setRateSourceCount(e.target.value)} placeholder="Ex. 3" /></div>
              <div style={{...styles.field,gridColumn:'1 / -1'}}><label style={styles.label}>Source / bureaux consultés</label><input style={styles.textInput} value={rateSource} onChange={e=>setRateSource(e.target.value)} required /></div>
            </div>
            <div style={styles.note}>Saisissez le taux moyen ou médian observé auprès de plusieurs changeurs ou bureaux de change de Kinshasa. Chaque saisie est conservée dans l’historique. Le système ne prétend pas relever automatiquement des cotations privées.</div>
            {rateError && <p style={styles.error}>{rateError}</p>}
            {rateNotice && <p style={styles.notice}><CheckCircle2 size={17}/>{rateNotice}</p>}
            <button type="submit" disabled={savingRate} style={styles.primaryButton}>{savingRate ? <LoaderCircle size={18}/> : <RefreshCw size={17}/>} {savingRate ? 'Enregistrement...' : 'Enregistrer le taux et recalculer les forfaits'}</button>
          </form>
        </section>
        <section style={styles.panel}>
          <div style={styles.panelTitle}>
            <div><h2>{editingId ? 'Modifier un forfait' : 'Créer un forfait'}</h2>
              <p>Fixez le prix en dollars ; le montant en CDF est calculé avec le taux de Kinshasa.</p></div>
            {editingId && <button type="button" onClick={resetForm} style={styles.secondaryButton}>Annuler</button>}
          </div>
          <form onSubmit={savePlan}>
            <div style={styles.formGrid}>
              <div style={styles.field}>
                <label style={styles.label}>Nom du forfait</label>
                <input style={styles.textInput} value={form.name} placeholder="Ex. Forfait mensuel"
                  onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Durée</label>
                <select style={styles.textInput} value={form.duration_months}
                  onChange={e => setForm({ ...form, duration_months: Number(e.target.value) })}>
                  <option value={1}>Mensuel (1 mois)</option>
                  <option value={3}>Trimestriel (3 mois)</option>
                  <option value={6}>Semestriel (6 mois)</option>
                  <option value={12}>Annuel (12 mois)</option>
                </select>
              </div>              <div style={styles.field}>
                <label style={styles.label}>Équivalent en CDF (calcul automatique)</label>
                <input style={{...styles.textInput,background:'#f1f5f9'}} type="text" readOnly
                  value={exchangeRate && form.price_usd !== '' ? Math.round(Number(form.price_usd || 0) * Number(exchangeRate.rate)).toLocaleString('fr-FR') + ' CDF' : 'Taux non disponible'} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Prix en USD</label>
                <input style={styles.textInput} type="number" min="0" step="0.01"
                  value={form.price_usd} placeholder="Ex. 20"
                  onChange={e => setForm({ ...form, price_usd: e.target.value })} required />
              </div>
              <div style={{ ...styles.field, ...styles.checkField }}>
                <label><input type="checkbox" checked={form.is_active}
                  onChange={e => setForm({ ...form, is_active: e.target.checked })} /> Forfait actif et visible</label>
              </div>
            </div>
            <div style={styles.note}>Taux utilisé : {exchangeRate ? Number(exchangeRate.rate).toLocaleString('fr-FR') + ' CDF/USD' : 'non défini'}. Une modification de tarif s'applique aux futurs abonnements. Les paiements déjà enregistrés conservent leur montant initial.</div>
            {error && <p style={styles.error}>{error}</p>}
            {notice && <p style={styles.notice}><CheckCircle2 size={17} /> {notice}</p>}
            <button type="submit" disabled={saving} style={styles.primaryButton}>
              {saving ? <LoaderCircle size={18} /> : editingId ? <Pencil size={18} /> : <Plus size={18} />}
              {saving ? 'Enregistrement...' : editingId ? 'Enregistrer les modifications' : 'Ajouter le forfait'}
            </button>
          </form>
        </section>
        </div>


        <div style={{ display: activeSection === 'plans' ? 'block' : 'none' }}>
        <section style={styles.panel}>
          <div style={styles.panelTitle}>
            <div><h2>Forfaits disponibles</h2><p>Tarifs configurés pour les établissements scolaires.</p></div>
            <button onClick={loadPlans} style={styles.secondaryButton}><RefreshCw size={16} /> Actualiser</button>
          </div>
          {loadingPlans ? <p style={styles.muted}><LoaderCircle size={17} /> Chargement des forfaits...</p> :
            plans.length === 0 ? <div style={styles.empty}>Aucun forfait enregistré. Créez votre premier forfait ci-dessus.</div> :
            <>
            <div style={{...styles.field,marginBottom:12}}>
              <label style={styles.label}>Rechercher un forfait</label>
              <input style={styles.textInput} value={planSearch} onChange={e=>{setPlanSearch(e.target.value);setPlanPage(1);}} placeholder="Nom, durée, statut..."/>
            </div>
            <div className="plan-mobile-list">
              {visiblePlans.map(plan=><article key={plan.id} className="plan-mobile-card">
                <div className="plan-mobile-heading">
                  <div><strong>{plan.name}</strong>{plan.description&&<p>{plan.description}</p>}</div>
                  <span className={plan.is_active?'plan-mobile-active':'plan-mobile-inactive'}>{plan.is_active?'Actif':'Désactivé'}</span>
                </div>
                <div className="plan-mobile-details">
                  <span><small>Durée</small><strong>{durationLabels[plan.duration_months] || plan.duration_months+' mois'}</strong></span>
                  <span><small>Prix CDF</small><strong>{Number(plan.price_cdf).toLocaleString('fr-FR')}</strong></span>
                  <span><small>Prix USD</small><strong>{Number(plan.price_usd).toLocaleString('en-US')} $</strong></span>
                </div>
                <div className="plan-mobile-actions">
                  <button onClick={()=>startEdit(plan)} style={styles.secondaryButton}><Pencil size={14}/> Modifier</button>
                  <button onClick={()=>togglePlan(plan)} style={styles.secondaryButton}>{plan.is_active?'Désactiver':'Activer'}</button>
                </div>
              </article>)}
            </div>
            <div className="plan-table-scroll" style={{overflowX:'auto',overflowY:'visible',maxWidth:'100%',border:'1px solid #dbe5f0',borderRadius:10,position:'relative',WebkitOverflowScrolling:'touch',isolation:'isolate'}}>
              <p style={{margin:'0',padding:'6px 10px',fontSize:11,color:'#64748b',background:'#f8fafc'}}>Faites glisser le tableau horizontalement pour consulter toutes les colonnes. La colonne Actions reste visible.</p>
              <table style={{width:'100%',borderCollapse:'separate',borderSpacing:0,minWidth:650,fontSize:13}}>
                <thead><tr style={{background:'#f1f5f9',textAlign:'left'}}>{['Forfait','Durée','Prix CDF','Prix USD','Statut','Actions'].map((label,index)=><th key={label} style={{padding:10,borderBottom:'1px solid #dbe3ed',whiteSpace:'nowrap',...(index===5?{position:'sticky',right:0,zIndex:2,background:'#f1f5f9',boxShadow:'-5px 0 8px rgba(15,23,42,.08)'}:{})}}>{label}</th>)}</tr></thead>
                <tbody>{visiblePlans.map(plan=><tr key={plan.id}>
                  <td style={{padding:10,borderBottom:'1px solid #e5eaf1',background:'#fff'}}><strong>{plan.name}</strong>{plan.description&&<div style={{fontSize:11,color:'#64748b'}}>{plan.description}</div>}</td>
                  <td style={{padding:10,borderBottom:'1px solid #e5eaf1'}}>{durationLabels[plan.duration_months] || plan.duration_months+' mois'}</td>
                  <td style={{padding:10,borderBottom:'1px solid #e5eaf1',whiteSpace:'nowrap'}}>{Number(plan.price_cdf).toLocaleString('fr-FR')}</td>
                  <td style={{padding:10,borderBottom:'1px solid #e5eaf1',whiteSpace:'nowrap'}}>{Number(plan.price_usd).toLocaleString('en-US')}</td>
                  <td style={{padding:10,borderBottom:'1px solid #e5eaf1'}}><span style={plan.is_active?styles.activeBadge:styles.inactiveBadge}>{plan.is_active?'Actif':'Désactivé'}</span></td>
                  <td style={{padding:10,borderBottom:'1px solid #e5eaf1',whiteSpace:'nowrap',position:'sticky',right:0,zIndex:1,background:'#fff',boxShadow:'-5px 0 8px rgba(15,23,42,.06)'}}><button onClick={()=>startEdit(plan)} style={styles.secondaryButton}><Pencil size={14}/> Modifier</button> <button onClick={()=>togglePlan(plan)} style={styles.secondaryButton}>{plan.is_active?'Désactiver':'Activer'}</button></td>
                </tr>)}</tbody>
              </table>
            </div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap',marginTop:12}}>
              <small style={styles.muted}>{filteredPlans.length} forfait(s) · Page {safePlanPage}/{planPageCount}</small>
              <div style={{display:'flex',gap:8}}><button disabled={safePlanPage<=1} onClick={()=>setPlanPage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button disabled={safePlanPage>=planPageCount} onClick={()=>setPlanPage(p=>Math.min(planPageCount,p+1))} style={styles.secondaryButton}>Suivant</button></div>
            </div></>}
        </section>
        </div>
        <div style={{ display: activeSection === 'payments' ? 'block' : 'none' }}>
        <section style={styles.panel}>
          <div style={styles.panelTitle}>
            <div><h2>Paiements des abonnements</h2><p>Consultez les références et vérifiez les paiements transmis par les établissements.</p></div>
            <button onClick={loadPayments} style={styles.secondaryButton}><RefreshCw size={16} /> Actualiser</button>
          </div>
          {paymentError && <p style={styles.error}>{paymentError}</p>}
          {paymentNotice && <p style={styles.notice}><CheckCircle2 size={17} /> {paymentNotice}</p>}
          {loadingPayments ? <p style={styles.muted}><LoaderCircle size={17} /> Chargement des paiements...</p> :
            payments.length === 0 ? <div style={styles.empty}>Aucun paiement transmis pour le moment.</div> :
            <>
            <div style={{...styles.field,marginBottom:12}}>
              <label style={styles.label}>Rechercher un paiement</label>
              <input style={styles.textInput} value={paymentSearch} onChange={e=>{setPaymentSearch(e.target.value);setPaymentPage(1);}} placeholder="École, montant, mode, référence, payeur, statut..."/>
            </div>
            <div style={{overflowX:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse',minWidth:900,fontSize:12}}>
                <thead><tr style={{background:'#f1f5f9',textAlign:'left'}}>{['Date','Établissement (ID)','Montant','Mode / Référence','Payeur / Téléphone','Statut','Décision'].map(label=><th key={label} style={{padding:9,borderBottom:'1px solid #dbe3ed'}}>{label}</th>)}</tr></thead>
                <tbody>{visiblePayments.map(payment=><tr key={payment.id}>
                  <td style={{padding:9,borderBottom:'1px solid #e5eaf1',whiteSpace:'nowrap'}}>{payment.paid_at?new Date(payment.paid_at).toLocaleDateString('fr-FR'):new Date(payment.created_at).toLocaleDateString('fr-FR')}</td>
                  <td style={{padding:9,borderBottom:'1px solid #e5eaf1'}}>{payment.school_uuid}</td>
                  <td style={{padding:9,borderBottom:'1px solid #e5eaf1',whiteSpace:'nowrap'}}><strong>{Number(payment.amount).toLocaleString('fr-FR')} {payment.currency}</strong></td>
                  <td style={{padding:9,borderBottom:'1px solid #e5eaf1'}}>{payment.payment_method||'Non précisé'}<div style={{color:'#64748b'}}>{payment.transaction_reference||'Sans référence'}</div></td>
                  <td style={{padding:9,borderBottom:'1px solid #e5eaf1'}}>{payment.payer_name||'Non précisé'}<div style={{color:'#64748b'}}>{payment.payer_phone||'—'}</div></td>
                  <td style={{padding:9,borderBottom:'1px solid #e5eaf1'}}><span style={payment.status==='confirmed'?styles.activeBadge:payment.status==='pending'?styles.pendingBadge:styles.inactiveBadge}>{payment.status==='confirmed'?'Confirmé':payment.status==='pending'?'En attente':payment.status==='rejected'?'Rejeté':payment.status}</span></td>
                  <td style={{padding:9,borderBottom:'1px solid #e5eaf1',whiteSpace:'nowrap'}}>{payment.status==='pending'?<><button disabled={processingPayment===payment.id} onClick={()=>reviewPayment(payment,'confirmed')} style={styles.primaryButton}>{processingPayment===payment.id?<LoaderCircle size={14}/>:<CheckCircle2 size={14}/>} Confirmer</button> <button disabled={processingPayment===payment.id} onClick={()=>reviewPayment(payment,'rejected')} style={styles.secondaryButton}>Rejeter</button></>:'—'}</td>
                </tr>)}</tbody>
              </table>
            </div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap',marginTop:12}}>
              <small style={styles.muted}>{filteredPayments.length} paiement(s) · Page {safePaymentPage}/{paymentPageCount}</small>
              <div style={{display:'flex',gap:8}}><button disabled={safePaymentPage<=1} onClick={()=>setPaymentPage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button disabled={safePaymentPage>=paymentPageCount} onClick={()=>setPaymentPage(p=>Math.min(paymentPageCount,p+1))} style={styles.secondaryButton}>Suivant</button></div>
            </div></>}
          <div style={styles.note}>La confirmation d’un paiement passe par une procédure serveur sécurisée : l’abonnement est activé ou programmé à la suite de la période déjà acquise. Les paiements en attente ne sont pas comptabilisés comme recettes.</div>
        </section>
        </div>
        
        <div style={{ display: activeSection === 'trials' ? 'block' : 'none' }}><TrialManagement /></div>
        <div style={{ display: activeSection === 'schools' ? 'block' : 'none' }}><UserManagement profile={profile} /></div>
        <div style={{ display: activeSection === 'parents' ? 'block' : 'none' }}><ParentsManagement profile={profile} /></div>
        <p style={styles.footer}>© 2026 Mr-pen · Gestion Scolaire RDC</p>
      </div>
    </main>
  );
}

function AdminOverview({ onNavigate }) {
  const [stats, setStats] = useState({
    schools_total: 0, schools_active: 0, schools_suspended: 0, plans_active: 0,
    subscriptions_active_now: 0, subscriptions_scheduled: 0, subscriptions_trial: 0,
    subscriptions_expired: 0, subscriptions_suspended: 0, payments_pending: 0,
    payments_confirmed: 0, payments_rejected: 0, revenue_cdf: 0, revenue_usd: 0,
    super_admins: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadOverview() {
    setLoading(true);
    setError('');
    const [overviewResult, adminResult] = await Promise.all([
      supabase.rpc('get_admin_dashboard_overview'),
      supabase.from('Profiles').select('id', { count: 'exact', head: true }).eq('role', 'super_admin')
    ]);
    if (overviewResult.error) {
      setError('Chargement des indicateurs impossible : ' + overviewResult.error.message);
    } else {
      setStats(current => ({
        ...current,
        ...(overviewResult.data || {}),
        super_admins: adminResult.count || 0
      }));
    }
    if (adminResult.error && !overviewResult.error) {
      setError('Les autres indicateurs sont chargés, mais le nombre de comptes administrateurs est indisponible : ' + adminResult.error.message);
    }
    setLoading(false);
  }

  useEffect(() => { loadOverview(); }, []);

  const number = value => Number(value || 0).toLocaleString('fr-FR');
  const money = (value, currency) => Number(value || 0).toLocaleString('fr-FR', {
    maximumFractionDigits: currency === 'USD' ? 2 : 0
  }) + ' ' + currency;
  const metrics = [
    { label: 'Établissements inscrits', value: stats.schools_total, detail: number(stats.schools_active) + ' actifs · ' + number(stats.schools_suspended) + ' suspendus', icon: Building2, section: 'schools' },
    { label: 'Abonnements actifs', value: stats.subscriptions_active_now, detail: 'Accès payants valides actuellement', icon: CheckCircle2, section: 'trials' },
    { label: 'Essais gratuits valides', value: stats.subscriptions_trial, detail: 'Périodes d’essai non expirées', icon: Gift, section: 'trials' },
    { label: 'Renouvellements programmés', value: stats.subscriptions_scheduled, detail: 'Démarrent après la période acquise', icon: CalendarDays, section: 'trials' },
    { label: 'Abonnements expirés', value: stats.subscriptions_expired, detail: 'Périodes arrivées à terme', icon: Clock, section: 'trials' },
    { label: 'Abonnements suspendus', value: stats.subscriptions_suspended, detail: 'Accès suspendus', icon: ShieldCheck, section: 'trials' },
    { label: 'Paiements à vérifier', value: stats.payments_pending, detail: 'Non comptabilisés comme recettes', icon: Wallet, section: 'payments' },
    { label: 'Paiements confirmés', value: stats.payments_confirmed, detail: number(stats.payments_rejected) + ' rejetés', icon: CheckCircle2, section: 'payments' },
    { label: 'Forfaits actifs', value: stats.plans_active, detail: 'Tarifs actuellement proposés', icon: CreditCard, section: 'plans' }
  ];

  return (
    <section style={{...styles.panel, background:'#fff', border:'1px solid #e5ecf5', color:'#172b4d'}}>
      <div style={styles.panelTitle}>
        <div><h2 style={{color:'#123b70',fontSize:21,margin:'0 0 5px'}}>Vue générale de Mr-pen</h2>
          <p style={{color:'#64748b',margin:0}}>Indicateurs actualisés depuis les données de la plateforme.</p></div>
        <button type="button" onClick={loadOverview} disabled={loading} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button>
      </div>
      {error && <p style={{color:'#b91c1c',fontSize:13}}>{error}</p>}
      {loading ? <p style={{color:'#64748b'}}>Chargement des indicateurs...</p> : <>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(155px,1fr))',gap:10}}>
          {metrics.map(item => {
            const Icon = item.icon;
            return <button key={item.label} type="button" onClick={() => item.section && onNavigate?.(item.section)}
              style={{background:'#f8fbff',border:'1px solid #dbe6f2',borderRadius:11,padding:13,minWidth:0,textAlign:'left',color:'#173b63',cursor:'pointer',boxShadow:'0 3px 10px rgba(15,40,80,.05)'}}>
              <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10,color:'#41617f'}}><Icon size={19}/><span style={{fontSize:12,fontWeight:700}}>{item.label}</span></div>
              <strong style={{fontSize:28,lineHeight:1.1,color:'#123b70'}}>{number(item.value)}</strong>
              <div style={{fontSize:11,color:'#64748b',marginTop:8,lineHeight:1.4}}>{item.detail}</div>
              <div style={{fontSize:11,color:'#2563a6',marginTop:8,fontWeight:700}}>Ouvrir la rubrique →</div>
            </button>;
          })}
        </div>
        <div style={{marginTop:16,padding:15,borderRadius:11,background:'#f1f6fc',border:'1px solid #dbe6f2'}}>
          <h3 style={{margin:'0 0 10px',fontSize:15,color:'#123b70'}}>Recettes réellement encaissées</h3>
          <p style={{margin:'0 0 12px',fontSize:12,color:'#64748b'}}>Seuls les paiements au statut « confirmé » sont inclus. Les déclarations en attente et les paiements rejetés sont exclus.</p>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:10}}>
            <div style={{background:'#fff',border:'1px solid #dbe6f2',borderRadius:9,padding:12}}>
              <div style={{fontSize:12,color:'#64748b',fontWeight:700}}>Total en francs congolais</div>
              <strong style={{display:'block',fontSize:22,color:'#123b70',marginTop:5}}>{money(stats.revenue_cdf,'CDF')}</strong>
            </div>
            <div style={{background:'#fff',border:'1px solid #dbe6f2',borderRadius:9,padding:12}}>
              <div style={{fontSize:12,color:'#64748b',fontWeight:700}}>Total en dollars américains</div>
              <strong style={{display:'block',fontSize:22,color:'#123b70',marginTop:5}}>{money(stats.revenue_usd,'USD')}</strong>
            </div>
          </div>
          <button type="button" onClick={() => onNavigate?.('payments')} style={{...styles.secondaryButton,marginTop:12}}>Consulter le journal des paiements <ChevronRight size={15}/></button>
        </div>
        <div style={{marginTop:12,fontSize:12,color:'#64748b'}}>Comptes super administrateurs : <strong>{number(stats.super_admins)}</strong>. Les montants CDF et USD sont présentés séparément, sans conversion ni double comptage.</div>
      </>}
      <div style={{marginTop:16,padding:13,borderRadius:10,background:'#f8fafc',border:'1px solid #e2e8f0',color:'#52677e',fontSize:13,lineHeight:1.5}}>
        Cette vue est réservée au super administrateur. Touchez un indicateur pour ouvrir la rubrique correspondante. Les chiffres sont calculés à partir des données enregistrées dans Supabase.
      </div>
    </section>
  );
}

function TrialManagement() {
  const [schools, setSchools] = useState([]);
  const [schoolProfiles, setSchoolProfiles] = useState([]);
  const [expandedSchoolId, setExpandedSchoolId] = useState('');
  const [schoolDirectorySearch, setSchoolDirectorySearch] = useState('');
  const [schoolDirectoryPage, setSchoolDirectoryPage] = useState(1);
  const [schoolSubscriptions, setSchoolSubscriptions] = useState([]);
  const [loadingSchools, setLoadingSchools] = useState(false);
  const [plans, setPlans] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [schoolId, setSchoolId] = useState('');
  const [planId, setPlanId] = useState('');
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [trialSearch, setTrialSearch] = useState('');
  const [trialPage, setTrialPage] = useState(1);
  const trialPageSize = 20;

  async function loadTrials() {
    setLoading(true);
    setError('');
    const [schoolResult, planResult, subResult] = await Promise.all([
      supabase.from('schools').select('school_uuid,name').order('name'),
      supabase.from('subscription_plans').select('id,name,duration_months,is_active').eq('is_active', true).order('duration_months'),
      supabase.from('school_subscriptions').select('id,school_uuid,plan_id,status,starts_at,ends_at,trial_ends_at,created_at').order('created_at', { ascending: false })
    ]);
    if (schoolResult.error) setError('Écoles : ' + schoolResult.error.message);
    else {
      setSchools(schoolResult.data || []);
      if (!schoolId && schoolResult.data?.length) setSchoolId(schoolResult.data[0].school_uuid);
    }
    if (planResult.error) setError('Forfaits : ' + planResult.error.message);
    else {
      setPlans(planResult.data || []);
      if (!planId && planResult.data?.length) setPlanId(planResult.data[0].id);
    }
    if (subResult.error) setError('Abonnements : ' + subResult.error.message);
    else setSubscriptions(subResult.data || []);
    setLoading(false);
  }

  useEffect(() => { loadTrials(); }, []);

  const latestForSchool = subscriptions.find(s => s.school_uuid === schoolId);
  const currentTrial = latestForSchool?.status === 'trial' ? latestForSchool : null;

  async function grantOrExtend(e) {
    e.preventDefault();
    const duration = Number(days);
    if (!schoolId || !planId || !Number.isInteger(duration) || duration < 1 || duration > 365) {
      setError('Choisissez une école, un forfait et une durée entre 1 et 365 jours.');
      return;
    }
    setSaving(true); setError(''); setNotice('');
    const now = new Date();
    const existingEnd = currentTrial?.trial_ends_at ? new Date(currentTrial.trial_ends_at) : null;
    const base = existingEnd && existingEnd > now ? existingEnd : now;
    const end = new Date(base.getTime() + duration * 24 * 60 * 60 * 1000);
    const payload = {
      school_uuid: schoolId,
      plan_id: planId,
      status: 'trial',
      starts_at: currentTrial?.starts_at || now.toISOString(),
      ends_at: null,
      trial_ends_at: end.toISOString()
    };
    const result = currentTrial
      ? await supabase.from('school_subscriptions').update({ trial_ends_at: payload.trial_ends_at, plan_id: planId }).eq('id', currentTrial.id)
      : await supabase.from('school_subscriptions').insert(payload);
    if (result.error) setError('Activation impossible : ' + result.error.message);
    else {
      setNotice(currentTrial
        ? 'Période d’essai prolongée de ' + duration + ' jour(s).'
        : 'Période d’essai accordée pour ' + duration + ' jour(s).');
      await loadTrials();
    }
    setSaving(false);
  }

  async function suspendTrial(subscription) {
    if (subscription.status !== 'trial') return;
    setSaving(true); setError(''); setNotice('');
    const { error: updateError } = await supabase
      .from('school_subscriptions')
      .update({ status: 'suspended' })
      .eq('id', subscription.id)
      .eq('status', 'trial');
    if (updateError) setError('Suspension impossible : ' + updateError.message);
    else {
      setNotice('Période d’essai suspendue.');
      await loadTrials();
    }
    setSaving(false);
  }

  async function reactivateSubscription(subscription) {
    if (subscription.status !== 'suspended') return;
    const now = Date.now();
    const trialEnd = subscription.trial_ends_at ? new Date(subscription.trial_ends_at).getTime() : 0;
    const paidEnd = subscription.ends_at ? new Date(subscription.ends_at).getTime() : 0;
    let restoredStatus = null;
    if (trialEnd > now) restoredStatus = 'trial';
    else if (paidEnd > now) restoredStatus = 'active';

    if (!restoredStatus) {
      setError('Réactivation impossible : la période d’essai ou l’abonnement est déjà arrivé à expiration. Accordez un nouvel essai ou procédez au renouvellement.');
      setNotice('');
      return;
    }

    setSaving(true); setError(''); setNotice('');
    const { error: updateError } = await supabase
      .from('school_subscriptions')
      .update({ status: restoredStatus })
      .eq('id', subscription.id)
      .eq('status', 'suspended');
    if (updateError) setError('Réactivation impossible : ' + updateError.message);
    else {
      setNotice(restoredStatus === 'trial'
        ? 'Essai réactivé. La date de fin initiale a été conservée.'
        : 'Abonnement réactivé. La date de fin initiale a été conservée.');
      await loadTrials();
    }
    setSaving(false);
  }

  const schoolName = id => schools.find(s => s.school_uuid === id)?.name || id;
  const planName = id => plans.find(p => p.id === id)?.name || 'Forfait';
  const statusLabel = status => ({ trial: 'Essai en cours', suspended: 'Suspendu', expired: 'Expiré', active: 'Abonnement actif', pending: 'En attente', cancelled: 'Annulé' }[status] || status);

  const trialRows = schools.map(school => ({school,sub:subscriptions.find(item=>item.school_uuid===school.school_uuid)}));
  const filteredTrialRows = trialRows.filter(({school,sub})=>[school.name,school.school_uuid,sub?planName(sub.plan_id):'aucun forfait',sub?statusLabel(sub.status):'sans abonnement'].join(' ').toLowerCase().includes(trialSearch.trim().toLowerCase()));
  const trialPageCount = Math.max(1,Math.ceil(filteredTrialRows.length/trialPageSize));
  const safeTrialPage = Math.min(trialPage,trialPageCount);
  const visibleTrialRows = filteredTrialRows.slice((safeTrialPage-1)*trialPageSize,safeTrialPage*trialPageSize);

  return (
    <section style={styles.panel}>
      <div style={styles.panelTitle}>
        <div><h2>Gestion des périodes d’essai gratuites</h2>
          <p>Accordez, prolongez ou suspendez l’accès gratuit d’un établissement.</p></div>
        <button type="button" onClick={loadTrials} style={styles.secondaryButton}><RefreshCw size={16} /> Actualiser</button>
      </div>
      {error && <p style={styles.error}>{error}</p>}
      {notice && <p style={styles.notice}><CheckCircle2 size={17} /> {notice}</p>}
      <details style={{...styles.planCard,marginBottom:18}}>
        <summary style={{cursor:'pointer',fontWeight:700,color:'#123b70'}}>＋ Accorder ou prolonger une période d’essai</summary>
        <form onSubmit={grantOrExtend} style={{marginTop:14}}>
        <div style={styles.formGrid}>
          <div style={styles.field}>
            <label style={styles.label}>Établissement</label>
            <select style={styles.textInput} value={schoolId} onChange={e => setSchoolId(e.target.value)} required>
              {schools.map(s => <option key={s.school_uuid} value={s.school_uuid}>{s.name}</option>)}
            </select>
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Forfait de référence</label>
            <select style={styles.textInput} value={planId} onChange={e => setPlanId(e.target.value)} required>
              {plans.map(p => <option key={p.id} value={p.id}>{p.name} ({p.duration_months} mois)</option>)}
            </select>
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Jours gratuits à accorder / ajouter</label>
            <input style={styles.textInput} type="number" min="1" max="365" step="1" value={days}
              onChange={e => setDays(e.target.value)} required />
          </div>
        </div>
        {currentTrial && <div style={styles.note}>Cet établissement a déjà un essai jusqu’au {currentTrial.trial_ends_at ? new Date(currentTrial.trial_ends_at).toLocaleDateString('fr-FR') : 'date inconnue'}. Les jours seront ajoutés à la date de fin si l’essai est encore valide.</div>}
        <button type="submit" disabled={saving || loading || !schools.length || !plans.length} style={styles.primaryButton}>
          {saving ? <LoaderCircle size={18} /> : <CheckCircle2 size={18} />}
          {saving ? 'Traitement...' : currentTrial ? 'Prolonger la période d’essai' : 'Accorder l’essai gratuit'}
        </button>
        </form>
      </details>
      <div style={{ ...styles.panelTitle, marginTop: 24 }}>
        <div><h2>État des établissements</h2><p>Dernière période d’essai ou abonnement enregistré pour chaque école.</p></div>
      </div>
      {loading ? <p style={styles.muted}>Chargement...</p> : schools.length === 0 ? <div style={styles.empty}>Aucun établissement enregistré.</div> :
        <>
<div style={{...styles.field,marginBottom:12}}>
          <label style={styles.label}>Rechercher un établissement</label>
          <input style={styles.textInput} value={trialSearch} onChange={e=>{setTrialSearch(e.target.value);setTrialPage(1);}} placeholder="Nom, identifiant, forfait, statut..."/>
        </div>
        <div style={{overflowX:'auto'}}>
          <table style={{width:'100%',borderCollapse:'collapse',minWidth:780,fontSize:12}}>
            <thead><tr style={{background:'#f1f5f9',textAlign:'left'}}>{['Établissement','Forfait','Statut','Fin de validité','Actions'].map(label=><th key={label} style={{padding:10,borderBottom:'1px solid #dbe3ed'}}>{label}</th>)}</tr></thead>
            <tbody>{visibleTrialRows.map(({school,sub})=><tr key={school.school_uuid}>
              <td style={{padding:10,borderBottom:'1px solid #e5eaf1'}}><strong>{school.name}</strong><div style={{fontSize:10,color:'#64748b'}}>{school.school_uuid}</div></td>
              <td style={{padding:10,borderBottom:'1px solid #e5eaf1'}}>{sub?planName(sub.plan_id):'Aucun forfait'}</td>
              <td style={{padding:10,borderBottom:'1px solid #e5eaf1'}}><span style={sub?.status==='trial'||sub?.status==='active'?styles.activeBadge:sub?styles.pendingBadge:styles.inactiveBadge}>{sub?statusLabel(sub.status):'Sans abonnement'}</span></td>
              <td style={{padding:10,borderBottom:'1px solid #e5eaf1',whiteSpace:'nowrap'}}>{sub?.trial_ends_at?new Date(sub.trial_ends_at).toLocaleDateString('fr-FR'):sub?.ends_at?new Date(sub.ends_at).toLocaleDateString('fr-FR'):'Non définie'}</td>
              <td style={{padding:10,borderBottom:'1px solid #e5eaf1',whiteSpace:'nowrap'}}>
                {sub?.status==='trial'&&<><button type="button" disabled={saving} onClick={()=>{setSchoolId(school.school_uuid);window.scrollTo({top:0,behavior:'smooth'});}} style={styles.secondaryButton}>Gérer</button> <button type="button" disabled={saving} onClick={()=>suspendTrial(sub)} style={styles.secondaryButton}>Suspendre</button></>}
                {sub?.status==='suspended'&&<button type="button" disabled={saving} onClick={()=>reactivateSubscription(sub)} style={styles.primaryButton}>Réactiver</button>}
                {!sub||!['trial','suspended'].includes(sub.status)?'—':null}
              </td>
            </tr>)}</tbody>
          </table>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap',marginTop:12}}>
          <small style={styles.muted}>{filteredTrialRows.length} établissement(s) · Page {safeTrialPage}/{trialPageCount}</small>
          <div style={{display:'flex',gap:8}}><button disabled={safeTrialPage<=1} onClick={()=>setTrialPage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button disabled={safeTrialPage>=trialPageCount} onClick={()=>setTrialPage(p=>Math.min(trialPageCount,p+1))} style={styles.secondaryButton}>Suivant</button></div>
        </div></>}
      <div style={styles.note}>La durée est limitée à 365 jours par opération. La suspension bloque l’essai sans supprimer l’historique.</div>
    </section>
  );
}

function StudentManagement({ profile }) {
  const [years, setYears] = useState([]);
  const [schoolName, setSchoolName] = useState('');
  const [prefectName, setPrefectName] = useState('');
  const [directorName, setDirectorName] = useState('');
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [search, setSearch] = useState('');
  const [nom, setNom] = useState('');
  const [postNom, setPostNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [sexe, setSexe] = useState('');
  const [dateNaissance, setDateNaissance] = useState('');
  const [lieuNaissance, setLieuNaissance] = useState('');
  const [adresse, setAdresse] = useState('');
  const [telephone, setTelephone] = useState('');
  const [responsableNom, setResponsableNom] = useState('');
  const [responsableAdresse, setResponsableAdresse] = useState('');
  const [responsableTelephone, setResponsableTelephone] = useState('');
  const [provenanceType, setProvenanceType] = useState('premiere_inscription');
  const [previousSchoolName, setPreviousSchoolName] = useState('');
  const [previousSchoolProvince, setPreviousSchoolProvince] = useState('');
  const [previousSchoolCity, setPreviousSchoolCity] = useState('');
  const [previousSchoolYear, setPreviousSchoolYear] = useState('');
  const [previousSchoolClass, setPreviousSchoolClass] = useState('');
  const [previousSchoolOption, setPreviousSchoolOption] = useState('');
  const [previousSchoolResult, setPreviousSchoolResult] = useState('');
  const [previousBulletinFile, setPreviousBulletinFile] = useState(null);
  const [previousTransferFile, setPreviousTransferFile] = useState(null);
  const [previousOtherFile, setPreviousOtherFile] = useState(null);
  const [formerStudentId, setFormerStudentId] = useState('');
  const [editingStudent, setEditingStudent] = useState(null);
  const [transferTargets, setTransferTargets] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [studentSection, setStudentSection] = useState('menu');
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [studentClassFilter, setStudentClassFilter] = useState('all');
  const [studentStatusFilter, setStudentStatusFilter] = useState('all');
  const [studentListPage, setStudentListPage] = useState(1);

  async function loadStudents() {
    setLoading(true);
    setError('');
    const [school, y, c, st, en] = await Promise.all([
      supabase.from('schools').select('name,prefect_name,director_name').eq('school_uuid', profile.school_id).maybeSingle(),
      supabase.from('school_years').select('id,name,is_current').eq('school_uuid', profile.school_id).order('name', { ascending: false }),
      supabase.from('classes').select('id,name,grade,section,option,capacity,school_year_id').eq('school_uuid', profile.school_id).order('name'),
      supabase.from('students').select('id,matricule,nom,post_nom,prenom,sexe,date_naissance,lieu_naissance,adresse,telephone,responsable_nom,responsable_adresse,responsable_telephone,provenance_type,previous_school_name,previous_school_province,previous_school_city,previous_school_year,previous_school_class,previous_school_option,previous_school_result,previous_bulletin_path,previous_transfer_certificate_path,previous_other_document_path').eq('school_uuid', profile.school_id).order('nom'),
      supabase.from('enrollments').select('id,student_id,class_id,school_year_id,status,enrollment_date').eq('school_uuid', profile.school_id).order('created_at', { ascending: false })
    ]);
    if (school.error) setError('Établissement : ' + school.error.message);
    else {
      setSchoolName(school.data?.name || 'Établissement scolaire');
      setPrefectName(school.data?.prefect_name || '');
      setDirectorName(school.data?.director_name || '');
    }
    if (y.error) setError('Années scolaires : ' + y.error.message);
    else {
      setYears(y.data || []);
      const current = (y.data || []).find(item => item.is_current) || (y.data || [])[0];
      const selectedStillExists = (y.data || []).some(item => String(item.id) === String(selectedYear));
      if (current && (!selectedYear || !selectedStillExists)) setSelectedYear(String(current.id));
    }
    if (c.error) setError('Classes : ' + c.error.message);
    else setClasses(c.data || []);
    if (st.error) setError('Élèves : ' + st.error.message);
    else setStudents(st.data || []);
    if (en.error) setError('Inscriptions : ' + en.error.message);
    else setEnrollments(en.data || []);
    setLoading(false);
  }

  useEffect(() => { loadStudents(); }, []);

  async function saveOfficials(e) {
    e.preventDefault();
    setSaving(true); setError(''); setNotice('');
    const { error: updateError } = await supabase.from('schools').update({
      prefect_name: prefectName.trim() || null,
      director_name: directorName.trim() || null
    }).eq('school_uuid', profile.school_id);
    if (updateError) setError('Enregistrement des responsables impossible : ' + updateError.message);
    else setNotice('Les noms des responsables ont été enregistrés. Ils apparaîtront automatiquement sur les prochaines fiches imprimées.');
    setSaving(false);
  }

  const yearClasses = classes.filter(item => String(item.school_year_id) === String(selectedYear));
  const visibleEnrollments = enrollments
    .filter(item => String(item.school_year_id) === String(selectedYear))
    .map(item => ({ ...item, student: students.find(st => st.id === item.student_id), schoolClass: classes.find(cl => cl.id === item.class_id) }))
    .filter(item => item.student)
    .filter(item => {
      const full = [item.student.nom, item.student.post_nom, item.student.prenom, item.student.matricule].filter(Boolean).join(' ').toLowerCase();
      return full.includes(search.trim().toLowerCase());
    })
    .filter(item => studentClassFilter === 'all' || String(item.class_id) === String(studentClassFilter))
    .filter(item => studentStatusFilter === 'all' || item.status === studentStatusFilter)
    .sort((a, b) => (a.student.nom || '').localeCompare(b.student.nom || '', 'fr', { sensitivity: 'base' }));
  const studentListPageSize = 25;
  const studentListPageCount = Math.max(1, Math.ceil(visibleEnrollments.length / studentListPageSize));
  const safeStudentListPage = Math.min(studentListPage, studentListPageCount);
  const studentListPageRows = visibleEnrollments.slice((safeStudentListPage - 1) * studentListPageSize, safeStudentListPage * studentListPageSize);

  function changeYear(value) {
    setSelectedYear(value);
    setSelectedClass('');
    setEditingStudent(null);
  }

  function clearForm() {
    setNom(''); setPostNom(''); setPrenom(''); setSexe('');
    setDateNaissance(''); setLieuNaissance(''); setAdresse(''); setTelephone('');
    setResponsableNom(''); setResponsableAdresse(''); setResponsableTelephone('');
    setProvenanceType('premiere_inscription');
    setPreviousSchoolName(''); setPreviousSchoolProvince(''); setPreviousSchoolCity('');
    setPreviousSchoolYear(''); setPreviousSchoolClass(''); setPreviousSchoolOption('');
    setPreviousSchoolResult(''); setPreviousBulletinFile(null); setPreviousTransferFile(null);
    setPreviousOtherFile(null); setFormerStudentId('');
    setEditingStudent(null);
  }

  function startEdit(student) {
    setStudentSection('enroll');
    setEditingStudent(student);
    setNom(student.nom || '');
    setPostNom(student.post_nom || '');
    setPrenom(student.prenom || '');
    setSexe(student.sexe || '');
    setDateNaissance(student.date_naissance || '');
    setLieuNaissance(student.lieu_naissance || '');
    setAdresse(student.adresse || '');
    setTelephone(student.telephone || '');
    setResponsableNom(student.responsable_nom || '');
    setResponsableAdresse(student.responsable_adresse || '');
    setResponsableTelephone(student.responsable_telephone || '');
    setProvenanceType(student.provenance_type || 'premiere_inscription');
    setPreviousSchoolName(student.previous_school_name || '');
    setPreviousSchoolProvince(student.previous_school_province || '');
    setPreviousSchoolCity(student.previous_school_city || '');
    setPreviousSchoolYear(student.previous_school_year || '');
    setPreviousSchoolClass(student.previous_school_class || '');
    setPreviousSchoolOption(student.previous_school_option || '');
    setPreviousSchoolResult(student.previous_school_result || '');
    setPreviousBulletinFile(null); setPreviousTransferFile(null); setPreviousOtherFile(null);
    setFormerStudentId('');
    setError(''); setNotice('');
    document.getElementById('student-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function uploadAdmissionDocuments() {
    const files = [
      ['bulletin', previousBulletinFile],
      ['certificat-transfert', previousTransferFile],
      ['autre-document', previousOtherFile]
    ].filter(([, file]) => file);
    const uploaded = {};
    for (const [key, file] of files) {
      if (!['application/pdf','image/jpeg','image/png','image/webp'].includes(file.type)) {
        throw new Error('Format non accepté pour ' + file.name + '. Utilisez PDF, JPG, PNG ou WEBP.');
      }
      if (file.size > 10 * 1024 * 1024) throw new Error('Chaque document doit faire 10 Mo maximum.');
      const safeName = file.name.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-zA-Z0-9._-]+/g,'-').slice(-90);
      const randomPart = window.crypto?.randomUUID ? window.crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2);
      const path = profile.school_id + '/' + randomPart + '-' + safeName;
      const { error: uploadError } = await supabase.storage.from('student-admission-documents').upload(path, file, { contentType:file.type, upsert:false });
      if (uploadError) {
        if (Object.values(uploaded).length) await supabase.storage.from('student-admission-documents').remove(Object.values(uploaded));
        throw new Error('Téléversement du document impossible : ' + uploadError.message);
      }
      uploaded[key] = path;
    }
    return uploaded;
  }

  async function saveStudent(e) {
    e.preventDefault();
    setSaving(true); setError(''); setNotice('');
    if (editingStudent) {
      let uploaded = {};
      try { uploaded = await uploadAdmissionDocuments(); }
      catch (uploadError) { setError(uploadError.message); setSaving(false); return; }
      const { error: updateError } = await supabase.from('students').update({
        nom: nom.trim(), post_nom: postNom.trim() || null, prenom: prenom.trim() || null,
        sexe: sexe || null, date_naissance: dateNaissance || null,
        lieu_naissance: lieuNaissance.trim() || null, adresse: adresse.trim() || null,
        telephone: telephone.trim() || null,
        responsable_nom: responsableNom.trim() || null,
        responsable_adresse: responsableAdresse.trim() || null,
        responsable_telephone: responsableTelephone.trim() || null,
        provenance_type: provenanceType,
        previous_school_name: provenanceType === 'autre_ecole' ? previousSchoolName.trim() || null : null,
        previous_school_province: provenanceType === 'autre_ecole' ? previousSchoolProvince.trim() || null : null,
        previous_school_city: provenanceType === 'autre_ecole' ? previousSchoolCity.trim() || null : null,
        previous_school_year: provenanceType === 'autre_ecole' ? previousSchoolYear.trim() || null : null,
        previous_school_class: provenanceType === 'autre_ecole' ? previousSchoolClass.trim() || null : null,
        previous_school_option: provenanceType === 'autre_ecole' ? previousSchoolOption.trim() || null : null,
        previous_school_result: provenanceType === 'autre_ecole' ? previousSchoolResult || null : null,
        ...(uploaded.bulletin ? {previous_bulletin_path:uploaded.bulletin} : {}),
        ...(uploaded['certificat-transfert'] ? {previous_transfer_certificate_path:uploaded['certificat-transfert']} : {}),
        ...(uploaded['autre-document'] ? {previous_other_document_path:uploaded['autre-document']} : {})
      }).eq('id', editingStudent.id).eq('school_uuid', profile.school_id);
      if (updateError) setError('Modification impossible : ' + updateError.message);
      else {
        setNotice('Fiche de l’élève modifiée avec succès.');
        clearForm();
        await loadStudents();
      }
      setSaving(false);
      return;
    }

    const schoolClass = classes.find(item => String(item.id) === String(selectedClass));
    const schoolYear = years.find(item => String(item.id) === String(selectedYear));
    if (!schoolClass || !schoolYear) {
      setError('Choisissez une année scolaire et une classe avant l’inscription.');
      setSaving(false);
      return;
    }
    const currentCount = enrollments.filter(item => String(item.class_id) === String(schoolClass.id) && String(item.school_year_id) === String(schoolYear.id) && item.status === 'inscrit').length;
    if (currentCount >= Number(schoolClass.capacity || 50)) {
      setError('Cette classe a atteint sa capacité maximale. Choisissez une autre section.');
      setSaving(false);
      return;
    }
    if (provenanceType === 'ancien_eleve' && !formerStudentId) {
      setError('Sélectionnez le dossier de l’ancien élève.');
      setSaving(false);
      return;
    }
    if (provenanceType === 'ancien_eleve' && enrollments.some(en => String(en.student_id) === String(formerStudentId) && String(en.school_year_id) === String(schoolYear.id) && ['inscrit','active'].includes(en.status))) {
      setError('Cet élève possède déjà une inscription active pour cette année scolaire.');
      setSaving(false);
      return;
    }
    let uploaded = {};
    try { uploaded = await uploadAdmissionDocuments(); }
    catch (uploadError) { setError(uploadError.message); setSaving(false); return; }

    const matricule = 'ELV-' + Date.now().toString().slice(-8);
    let studentId = provenanceType === 'ancien_eleve' ? Number(formerStudentId) : null;
    if (provenanceType !== 'ancien_eleve') {
    const { data: created, error: studentError } = await supabase.from('students').insert({
      school_uuid: profile.school_id, matricule, nom: nom.trim(),
      post_nom: postNom.trim() || null, prenom: prenom.trim() || null,
      sexe: sexe || null, date_naissance: dateNaissance || null,
      lieu_naissance: lieuNaissance.trim() || null, adresse: adresse.trim() || null,
      telephone: telephone.trim() || null,
      responsable_nom: responsableNom.trim() || null,
      responsable_adresse: responsableAdresse.trim() || null,
      responsable_telephone: responsableTelephone.trim() || null,
      provenance_type: provenanceType,
      previous_school_name: provenanceType === 'autre_ecole' ? previousSchoolName.trim() || null : null,
      previous_school_province: provenanceType === 'autre_ecole' ? previousSchoolProvince.trim() || null : null,
      previous_school_city: provenanceType === 'autre_ecole' ? previousSchoolCity.trim() || null : null,
      previous_school_year: provenanceType === 'autre_ecole' ? previousSchoolYear.trim() || null : null,
      previous_school_class: provenanceType === 'autre_ecole' ? previousSchoolClass.trim() || null : null,
      previous_school_option: provenanceType === 'autre_ecole' ? previousSchoolOption.trim() || null : null,
      previous_school_result: provenanceType === 'autre_ecole' ? previousSchoolResult || null : null,
      previous_bulletin_path: uploaded.bulletin || null,
      previous_transfer_certificate_path: uploaded['certificat-transfert'] || null,
      previous_other_document_path: uploaded['autre-document'] || null,
      classe_id: schoolClass.id, annee_scolaire: schoolYear.name
    }).select('id').single();
    if (studentError) {
      if (Object.values(uploaded).length) await supabase.storage.from('student-admission-documents').remove(Object.values(uploaded));
      setError('Enregistrement de l’élève impossible : ' + studentError.message);
      setSaving(false);
      return;
    }
    studentId = created.id;
    }
    const { error: enrollmentError } = await supabase.from('enrollments').insert({
      school_uuid: profile.school_id, student_id: studentId,
      class_id: schoolClass.id, school_year_id: schoolYear.id, status: 'inscrit'
    });
    if (enrollmentError) {
      setNotice(provenanceType === 'ancien_eleve'
        ? 'Le dossier de l’ancien élève est conservé, mais sa nouvelle inscription en classe reste à terminer.'
        : 'La fiche de l’élève a été créée avec le matricule ' + matricule + ', mais son inscription en classe reste à terminer.');
      setError('Inscription en classe impossible : ' + enrollmentError.message);
    } else {
      setNotice(provenanceType === 'ancien_eleve' ? 'Ancien élève réinscrit avec succès. Son matricule et son historique sont conservés.' : 'Élève inscrit avec succès. Matricule : ' + matricule);
      clearForm();
      await loadStudents();
    }
    setSaving(false);
  }

  async function markAbandon(enrollmentId) {
    if (!window.confirm('Confirmer la déclaration officielle de l’abandon de cet élève pour cette année scolaire ? Vérifiez que la famille a été contactée et que le dossier est complet.')) return;
    setError(''); setNotice('');
    const {data:enrollment,error:readError}=await supabase.from('enrollments').select('student_id').eq('id',enrollmentId).eq('school_uuid',profile.school_id).maybeSingle();
    if(readError||!enrollment){setError('Dossier d’inscription introuvable : '+(readError?.message||'aucune inscription correspondante.'));return;}
    const { error: updateError } = await supabase.from('enrollments').update({ status: 'abandon' }).eq('id', enrollmentId).eq('school_uuid', profile.school_id);
    if (updateError) setError('Modification impossible : ' + updateError.message);
    else {
      await supabase.from('student_abandonment_reports').update({status:'declared',reviewed_by:profile.id,reviewed_at:new Date().toISOString(),review_note:'Abandon officiellement déclaré par le responsable des inscriptions.'})
        .eq('school_uuid',profile.school_id).eq('student_id',enrollment.student_id).in('status',['pending','verified']);
      setNotice('Abandon officiellement déclaré. La fiche de l’élève et son historique sont conservés.');
      await loadStudents();
    }
  }

  async function transferStudent(item) {
    const targetId = transferTargets[item.id];
    const targetClass = yearClasses.find(cl => String(cl.id) === String(targetId));
    if (!targetClass) { setError('Choisissez la classe de destination.'); return; }
    if (String(targetClass.id) === String(item.class_id)) { setError('L’élève est déjà dans cette classe.'); return; }
    const count = enrollments.filter(en => String(en.class_id) === String(targetClass.id) && String(en.school_year_id) === String(selectedYear) && en.status === 'inscrit').length;
    if (count >= Number(targetClass.capacity || 50)) { setError('La classe de destination a atteint sa capacité maximale.'); return; }
    if (!window.confirm('Confirmer le transfert de ' + item.student.nom + ' vers ' + (targetClass.grade || targetClass.name) + (targetClass.section ? ' - ' + targetClass.section : '') + ' ?')) return;
    setSaving(true); setError(''); setNotice('');
    const { error: closeError } = await supabase.from('enrollments').update({ status: 'transfere' }).eq('id', item.id).eq('school_uuid', profile.school_id);
    if (closeError) {
      setError('Clôture de l’ancienne inscription impossible : ' + closeError.message);
      setSaving(false);
      return;
    }
    const { error: newError } = await supabase.from('enrollments').insert({
      school_uuid: profile.school_id, student_id: item.student_id,
      class_id: targetClass.id, school_year_id: Number(selectedYear), status: 'inscrit'
    });
    if (newError) {
      await supabase.from('enrollments').update({ status: 'inscrit' }).eq('id', item.id).eq('school_uuid', profile.school_id);
      setError('Transfert non terminé : ' + newError.message + '. L’ancienne inscription a été rétablie.');
    } else {
      setNotice('Transfert effectué. L’ancienne inscription reste conservée dans l’historique.');
      setTransferTargets(prev => ({ ...prev, [item.id]: '' }));
      await loadStudents();
    }
    setSaving(false);
  }


  function printStudentList() {
    const esc = value => String(value || '—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    const year = years.find(y => String(y.id) === String(selectedYear));
    const rows = visibleEnrollments.map((item,index) => {
      const st=item.student, cl=item.schoolClass;
      const full=[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ');
      const sex=st.sexe==='M'?'Masculin':st.sexe==='F'?'Féminin':st.sexe;
      const cls=cl?(cl.grade||cl.name)+(cl.section?' - '+cl.section:''):'';
      return '<tr><td>'+(index+1)+'</td><td>'+esc(st.matricule)+'</td><td>'+esc(full)+'</td><td>'+esc(sex)+'</td><td>'+esc(st.date_naissance)+'</td><td>'+esc(st.lieu_naissance)+'</td><td>'+esc(st.adresse)+'</td><td>'+esc(st.telephone)+'</td><td>'+esc(st.responsable_nom)+'</td><td>'+esc(st.responsable_telephone)+'</td><td>'+esc(cls)+'</td><td>'+esc(item.status)+'</td></tr>';
    }).join('');
    const popup=window.open('','_blank');
    if(!popup){setError('Autorisez les fenêtres contextuelles pour imprimer la liste.');return;}
    popup.document.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Liste des élèves</title><style>@page{size:landscape;margin:10mm}body{font-family:Arial,sans-serif;font-size:10px;color:#172b4d}h1,h2,p{text-align:center}table{width:100%;border-collapse:collapse;margin-top:18px}th,td{border:1px solid #64748b;padding:5px;text-align:left}th{background:#eaf1fb}thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body><header class="document-head">'+(getActiveSchoolPrintLogo()?'<img src="'+esc(getActiveSchoolPrintLogo())+'" style="width:58px;height:58px;object-fit:contain">':'')+'<h1>'+esc(schoolName)+'</h1></header><h2>LISTE DES ÉLÈVES</h2><p>Année scolaire : '+esc(year?.name)+' — Total : '+visibleEnrollments.length+'</p><table><thead><tr><th>N°</th><th>Matricule</th><th>Nom complet</th><th>Sexe</th><th>Date naissance</th><th>Lieu naissance</th><th>Adresse</th><th>Téléphone</th><th>Responsable</th><th>Tél. responsable</th><th>Classe</th><th>Statut</th></tr></thead><tbody>'+rows+'</tbody></table><div class="sign" style="display:flex;justify-content:space-around;margin-top:42px;text-align:center"><div>Le responsable administratif<br><br><br>Nom et signature</div><div>Le Chef d’établissement<br><br><br>Nom, signature et cachet</div></div><script>window.onload=function(){window.print();};</script></body></html>');
    popup.document.close();
  }

  function printStudent(item) {
    const student = item.student;
    const schoolClass = item.schoolClass;
    const year = years.find(y => String(y.id) === String(item.school_year_id));
    const safe = value => String(value || '—').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const popup = window.open('', '_blank');
    if (!popup) { setError('Autorisez les fenêtres contextuelles pour imprimer la fiche.'); return; }
    popup.document.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Fiche d’inscription</title><style>body{font-family:Arial,sans-serif;color:#172b4d;padding:32px}h1{text-align:center;color:#123b70;font-size:22px}h2{font-size:17px;margin-top:30px;border-bottom:1px solid #cbd5e1;padding-bottom:8px}.meta{margin:22px 0;text-align:center;color:#475569}.row{padding:11px;border-bottom:1px solid #e2e8f0}.label{display:inline-block;width:190px;font-weight:bold}.mat{font-size:18px;font-weight:bold;text-align:center;margin:20px}@page{size:A4 portrait;margin:16mm}@media print{button{display:none}}</style></head><body><header style="display:flex;align-items:center;justify-content:center;gap:14px"><img src="'+safe(getActiveSchoolPrintLogo())+'" style="width:58px;height:58px;object-fit:contain;'+(getActiveSchoolPrintLogo()?'':'display:none')+'"><h1>'+safe(schoolName || 'Établissement scolaire')+'</h1></header><div class="meta">FICHE D’INSCRIPTION DE L’ÉLÈVE</div><div class="mat">Matricule : '+safe(student.matricule)+'</div><h2>Identification</h2><div class="row"><span class="label">Nom :</span>'+safe(student.nom)+'</div><div class="row"><span class="label">Post-nom :</span>'+safe(student.post_nom)+'</div><div class="row"><span class="label">Prénom :</span>'+safe(student.prenom)+'</div><div class="row"><span class="label">Sexe :</span>'+safe(student.sexe==='M'?'Masculin':student.sexe==='F'?'Féminin':student.sexe)+'</div><div class="row"><span class="label">Date de naissance :</span>'+safe(student.date_naissance)+'</div><div class="row"><span class="label">Lieu de naissance :</span>'+safe(student.lieu_naissance)+'</div><div class="row"><span class="label">Adresse :</span>'+safe(student.adresse)+'</div><div class="row"><span class="label">Téléphone :</span>'+safe(student.telephone)+'</div><h2>Responsable de l’élève</h2><div class="row"><span class="label">Nom complet :</span>'+safe(student.responsable_nom)+'</div><div class="row"><span class="label">Adresse :</span>'+safe(student.responsable_adresse)+'</div><div class="row"><span class="label">Téléphone :</span>'+safe(student.responsable_telephone)+'</div><h2>Inscription scolaire</h2><div class="row"><span class="label">Année scolaire :</span>'+safe(year?.name)+'</div><div class="row"><span class="label">Classe :</span>'+safe(schoolClass?.grade || schoolClass?.name)+'</div><div class="row"><span class="label">Section :</span>'+safe(schoolClass?.section)+'</div><div class="row"><span class="label">Option :</span>'+safe(schoolClass?.option)+'</div><div class="row"><span class="label">Date d’inscription :</span>'+safe(item.enrollment_date)+'</div><div style="display:flex;justify-content:space-between;gap:35px;margin-top:65px;text-align:center"><div style="flex:1"><strong>Le Directeur des études</strong><p style="margin-top:55px">'+safe(directorName)+'</p><p>Signature</p></div><div style="flex:1"><strong>Le Préfet / Chef d’établissement</strong><p style="margin-top:55px">'+safe(prefectName)+'</p><p>Signature</p></div></div><script>window.onload=function(){window.print();};</script></body></html>');
    popup.document.close();
  }

  return (
    <section style={styles.panel}>
      <div style={styles.panelTitle}>
        <div><h2>Gestion des élèves</h2><p>Inscription, modification, transfert et impression des fiches.</p></div>
        <button type="button" onClick={loadStudents} style={styles.secondaryButton}><RefreshCw size={16} /> Actualiser</button>
      </div>
      {studentSection === 'menu' && <div style={{marginBottom:18,borderTop:'1px solid #e2e8f0'}}>
        {profile.role === 'chef_etablissement' && <button type="button" onClick={()=>setStudentSection('officials')} style={{width:'100%',display:'flex',alignItems:'center',gap:12,padding:'15px 8px',background:'transparent',border:0,borderBottom:'1px solid #e2e8f0',textAlign:'left',cursor:'pointer',color:'#17365d'}}>
          <Users size={21} style={{flexShrink:0}}/><span style={{flex:1,minWidth:0}}><strong style={{display:'block',fontSize:15,lineHeight:1.4,overflowWrap:'anywhere'}}>Responsables</strong><span style={{display:'block',fontSize:13,color:'#64748b',lineHeight:1.45,marginTop:2}}>Définir les noms qui apparaissent sur les fiches d’inscription.</span></span><ChevronRight size={18} style={{flexShrink:0,color:'#64748b'}}/>
        </button>}
        <button type="button" onClick={()=>{clearForm();setStudentSection('enroll');}} style={{width:'100%',display:'flex',alignItems:'center',gap:12,padding:'15px 8px',background:'transparent',border:0,borderBottom:'1px solid #e2e8f0',textAlign:'left',cursor:'pointer',color:'#17365d'}}>
          <Plus size={21} style={{flexShrink:0}}/><span style={{flex:1,minWidth:0}}><strong style={{display:'block',fontSize:15,lineHeight:1.4,overflowWrap:'anywhere'}}>Inscrire un nouvel élève</strong><span style={{display:'block',fontSize:13,color:'#64748b',lineHeight:1.45,marginTop:2}}>Choisir l’année, la classe et remplir la fiche de l’élève.</span></span><ChevronRight size={18} style={{flexShrink:0,color:'#64748b'}}/>
        </button>
        <button type="button" onClick={()=>setStudentSection('list')} style={{width:'100%',display:'flex',alignItems:'center',gap:12,padding:'15px 8px',background:'transparent',border:0,borderBottom:'1px solid #e2e8f0',textAlign:'left',cursor:'pointer',color:'#17365d'}}>
          <Users size={21} style={{flexShrink:0}}/><span style={{flex:1,minWidth:0}}><strong style={{display:'block',fontSize:15,lineHeight:1.4,overflowWrap:'anywhere'}}>Liste des élèves</strong><span style={{display:'block',fontSize:13,color:'#64748b',lineHeight:1.45,marginTop:2}}>Rechercher, consulter et gérer les inscriptions.</span></span><ChevronRight size={18} style={{flexShrink:0,color:'#64748b'}}/>
        </button>
      </div>}
      {studentSection !== 'menu' && <div style={{marginBottom:14}}><button type="button" onClick={()=>{setStudentSection('menu');setEditingStudent(null);}} style={styles.secondaryButton}><ArrowLeft size={16}/> Retour aux rubriques</button></div>}
      {profile.role === 'chef_etablissement' && <div hidden={studentSection !== 'officials'}><form onSubmit={saveOfficials} style={{...styles.formGrid,marginBottom:20,padding:14,border:'1px solid #dbeafe',borderRadius:12}}>
        <div style={{...styles.field,gridColumn:'1 / -1'}}><strong>Responsables à afficher sur les fiches d’inscription</strong><span style={styles.planDescription}>Ces noms seront mémorisés pour votre établissement.</span></div>
        <div style={styles.field}><label style={styles.label}>Nom du préfet</label><input style={styles.textInput} value={prefectName} onChange={e=>setPrefectName(e.target.value)} placeholder="Nom complet du préfet" /></div>
        <div style={styles.field}><label style={styles.label}>Nom du directeur des études</label><input style={styles.textInput} value={directorName} onChange={e=>setDirectorName(e.target.value)} placeholder="Nom complet du directeur" /></div>
        <div style={{...styles.field,gridColumn:'1 / -1'}}><button type="submit" disabled={saving} style={styles.primaryButton}>{saving ? 'Enregistrement...' : 'Enregistrer les responsables'}</button></div>
      </form></div>}
      {error && <p style={styles.error}>{error}</p>}
      {notice && <p style={styles.notice}><CheckCircle2 size={17} /> {notice}</p>}
      {loading ? <p style={styles.muted}>Chargement des élèves...</p> : <>
        <div hidden={studentSection !== 'enroll'}>
        <div style={styles.formGrid}>
          <div style={styles.field}>
            <label style={styles.label}>Année scolaire</label>
            <select style={styles.textInput} value={selectedYear} onChange={e => changeYear(e.target.value)}>
              {years.map(item => <option key={item.id} value={item.id}>{item.name}{item.is_current ? ' (en cours)' : ''}</option>)}
            </select>
          </div>
          {!editingStudent && <div style={styles.field}>
            <label style={styles.label}>Classe pour la nouvelle inscription</label>
            <select style={styles.textInput} value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
              <option value="">Choisir une classe</option>
              {yearClasses.map(item => <option key={item.id} value={item.id}>{item.grade || item.name}{item.section ? ' - ' + item.section : ''}{item.option ? ' - ' + item.option : ''}</option>)}
            </select>
          </div>}
        </div>
        <div style={styles.note}>Chaque inscription est liée à une classe et à une année scolaire précises. Les anciennes inscriptions restent conservées.</div>
        <h3 id="student-form" style={{ marginTop: 22 }}>{editingStudent ? 'Modifier la fiche de ' + editingStudent.nom : 'Inscrire un nouvel élève'}</h3>
        <form onSubmit={saveStudent}>
          <div style={styles.formGrid}>
            <div style={styles.field}><label style={styles.label}>Nom *</label><input style={styles.textInput} value={nom} onChange={e => setNom(e.target.value)} required /></div>
            <div style={styles.field}><label style={styles.label}>Post-nom</label><input style={styles.textInput} value={postNom} onChange={e => setPostNom(e.target.value)} /></div>
            <div style={styles.field}><label style={styles.label}>Prénom</label><input style={styles.textInput} value={prenom} onChange={e => setPrenom(e.target.value)} /></div>
            <div style={styles.field}><label style={styles.label}>Sexe</label><select style={styles.textInput} value={sexe} onChange={e => setSexe(e.target.value)}><option value="">Choisir</option><option value="M">Masculin</option><option value="F">Féminin</option></select></div>
            <div style={styles.field}><label style={styles.label}>Date de naissance</label><input type="date" style={styles.textInput} value={dateNaissance} onChange={e => setDateNaissance(e.target.value)} /></div>
            <div style={styles.field}><label style={styles.label}>Lieu de naissance</label><input style={styles.textInput} value={lieuNaissance} onChange={e => setLieuNaissance(e.target.value)} /></div>
            <div style={styles.field}><label style={styles.label}>Adresse</label><input style={styles.textInput} value={adresse} onChange={e => setAdresse(e.target.value)} /></div>
            <div style={styles.field}><label style={styles.label}>Téléphone de l’élève</label><input style={styles.textInput} value={telephone} onChange={e => setTelephone(e.target.value)} /></div>
            <div style={{...styles.field,gridColumn:'1 / -1',marginTop:10}}><strong>Parcours scolaire antérieur</strong><p style={styles.planDescription}>Indiquez d’où vient l’élève. Les documents sont conservés dans l’espace privé de cet établissement.</p></div>
            <div style={{...styles.field,gridColumn:'1 / -1'}}>
              <label style={styles.label}>Provenance de l’élève *</label>
              <select style={styles.textInput} value={provenanceType} onChange={e=>{setProvenanceType(e.target.value);setFormerStudentId('');}} disabled={!!editingStudent && false}>
                <option value="premiere_inscription">Première inscription scolaire</option>
                <option value="autre_ecole">Nouvel élève venant d’une autre école</option>
                <option value="ancien_eleve">Ancien élève de notre établissement</option>
              </select>
            </div>
            {provenanceType === 'ancien_eleve' && !editingStudent && <div style={{...styles.field,gridColumn:'1 / -1'}}>
              <label style={styles.label}>Dossier de l’ancien élève *</label>
              <select style={styles.textInput} value={formerStudentId} onChange={e=>{
                const id=e.target.value; setFormerStudentId(id);
                const oldStudent=students.find(item=>String(item.id)===String(id));
                if(oldStudent){
                  setNom(oldStudent.nom||''); setPostNom(oldStudent.post_nom||''); setPrenom(oldStudent.prenom||'');
                  setSexe(oldStudent.sexe||''); setDateNaissance(oldStudent.date_naissance||'');
                  setLieuNaissance(oldStudent.lieu_naissance||''); setAdresse(oldStudent.adresse||'');
                  setTelephone(oldStudent.telephone||''); setResponsableNom(oldStudent.responsable_nom||'');
                  setResponsableAdresse(oldStudent.responsable_adresse||''); setResponsableTelephone(oldStudent.responsable_telephone||'');
                }
              }} required>
                <option value="">Choisir dans les anciens dossiers</option>
                {students.map(st=><option key={st.id} value={st.id}>{[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ')} · {st.matricule}</option>)}
              </select>
              <small style={styles.planDescription}>Le dossier existant sera réutilisé : aucun doublon ne sera créé.</small>
            </div>}
            {provenanceType === 'autre_ecole' && <>
              <div style={styles.field}><label style={styles.label}>Nom de l’ancienne école *</label><input style={styles.textInput} value={previousSchoolName} onChange={e=>setPreviousSchoolName(e.target.value)} required /></div>
              <div style={styles.field}><label style={styles.label}>Province d’origine</label><input style={styles.textInput} value={previousSchoolProvince} onChange={e=>setPreviousSchoolProvince(e.target.value)} placeholder="Ex. Mongala, Kinshasa..." /></div>
              <div style={styles.field}><label style={styles.label}>Ville / Territoire</label><input style={styles.textInput} value={previousSchoolCity} onChange={e=>setPreviousSchoolCity(e.target.value)} /></div>
              <div style={styles.field}><label style={styles.label}>Année scolaire précédente</label><input style={styles.textInput} value={previousSchoolYear} onChange={e=>setPreviousSchoolYear(e.target.value)} placeholder="Ex. 2025-2026" /></div>
              <div style={styles.field}><label style={styles.label}>Classe fréquentée</label><input style={styles.textInput} value={previousSchoolClass} onChange={e=>setPreviousSchoolClass(e.target.value)} /></div>
              <div style={styles.field}><label style={styles.label}>Option (si applicable)</label><input style={styles.textInput} value={previousSchoolOption} onChange={e=>setPreviousSchoolOption(e.target.value)} /></div>
              <div style={styles.field}><label style={styles.label}>Résultat obtenu</label><select style={styles.textInput} value={previousSchoolResult} onChange={e=>setPreviousSchoolResult(e.target.value)}><option value="">Non renseigné</option><option value="reussi">Réussi</option><option value="echoue">Échoué</option><option value="abandon">Abandon</option><option value="autre">Autre / à vérifier</option></select></div>
              <div style={{...styles.field,gridColumn:'1 / -1'}}><label style={styles.label}>Bulletin scolaire précédent (PDF, JPG, PNG ou WEBP · 10 Mo maximum)</label><input type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={e=>setPreviousBulletinFile(e.target.files?.[0]||null)} />{editingStudent?.previous_bulletin_path && <small style={styles.planDescription}>Un bulletin est déjà joint. Sélectionnez un fichier uniquement pour le remplacer.</small>}</div>
              <div style={styles.field}><label style={styles.label}>Certificat de transfert (facultatif)</label><input type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={e=>setPreviousTransferFile(e.target.files?.[0]||null)} />{editingStudent?.previous_transfer_certificate_path && <small style={styles.planDescription}>Un certificat est déjà joint.</small>}</div>
              <div style={styles.field}><label style={styles.label}>Autre document (facultatif)</label><input type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={e=>setPreviousOtherFile(e.target.files?.[0]||null)} />{editingStudent?.previous_other_document_path && <small style={styles.planDescription}>Un autre document est déjà joint.</small>}</div>
            </>}
            <div style={{...styles.field,gridColumn:'1 / -1',marginTop:10}}><strong>Identification du parent ou responsable</strong></div>
            <div style={styles.field}><label style={styles.label}>Nom complet du responsable</label><input style={styles.textInput} value={responsableNom} onChange={e => setResponsableNom(e.target.value)} placeholder="Nom et post-nom du parent / tuteur" /></div>
            <div style={styles.field}><label style={styles.label}>Adresse du responsable</label><input style={styles.textInput} value={responsableAdresse} onChange={e => setResponsableAdresse(e.target.value)} placeholder="Adresse ou quartier" /></div>
            <div style={styles.field}><label style={styles.label}>Téléphone du responsable</label><input style={styles.textInput} value={responsableTelephone} onChange={e => setResponsableTelephone(e.target.value)} placeholder="Numéro joignable" /></div>
          </div>
          <button type="submit" disabled={saving || (!editingStudent && (!selectedYear || !selectedClass))} style={styles.primaryButton}>
            {saving ? <LoaderCircle size={18} /> : editingStudent ? <Pencil size={18} /> : <Plus size={18} />}
            {saving ? 'Enregistrement...' : editingStudent ? 'Enregistrer les modifications' : 'Enregistrer l’élève et son inscription'}
          </button>
          {editingStudent && <button type="button" onClick={()=>{clearForm();setStudentSection('menu');}} style={{...styles.secondaryButton,marginLeft:10}}>Annuler la modification</button>}
        </form>
        </div>

        <div hidden={studentSection !== 'list'}>
          <div style={{...styles.panelTitle,marginTop:8,flexWrap:'wrap'}}>
            <div><h2>Liste des élèves</h2><p>{visibleEnrollments.length} inscription(s) pour l’année sélectionnée.</p></div>
            <button type="button" onClick={printStudentList} disabled={!visibleEnrollments.length} style={styles.primaryButton}><CreditCard size={16}/> Imprimer la liste en tableau</button>
          </div>
          <div style={styles.formGrid}>
            <div style={styles.field}><label style={styles.label}>Année scolaire</label><select style={styles.textInput} value={selectedYear} onChange={e=>{changeYear(e.target.value);setSelectedEnrollment(null);setStudentListPage(1);}}>{years.map(item=><option key={item.id} value={item.id}>{item.name}{item.is_current?' (en cours)':''}</option>)}</select></div>
            <div style={styles.field}><label style={styles.label}>Rechercher un élève</label><input style={styles.textInput} value={search} onChange={e=>{setSearch(e.target.value);setSelectedEnrollment(null);setStudentListPage(1);}} placeholder="Nom ou matricule..."/></div>
            <div style={styles.field}><label style={styles.label}>Filtrer par classe</label><select style={styles.textInput} value={studentClassFilter} onChange={e=>{setStudentClassFilter(e.target.value);setStudentListPage(1);setSelectedEnrollment(null);}}><option value="all">Toutes les classes</option>{yearClasses.map(item=><option key={item.id} value={item.id}>{item.grade||item.name}{item.section?' - '+item.section:''}{item.option?' · '+item.option:''}</option>)}</select></div>
            <div style={styles.field}><label style={styles.label}>Statut d’inscription</label><select style={styles.textInput} value={studentStatusFilter} onChange={e=>{setStudentStatusFilter(e.target.value);setStudentListPage(1);setSelectedEnrollment(null);}}><option value="all">Tous les statuts</option><option value="inscrit">Inscrits</option><option value="abandon">Abandons</option><option value="transfere">Transférés</option></select></div>
          </div>
          {visibleEnrollments.length===0 ? <div style={styles.empty}>Aucun élève ne correspond aux critères sélectionnés.</div> :
            <div style={{marginTop:14}}>
              <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
                <table style={{width:'100%',minWidth:760,borderCollapse:'collapse',fontSize:12}}>
                  <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['N°','Matricule','Nom complet','Classe','Statut','Dossier'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8'}}>{h}</th>)}</tr></thead>
                  <tbody>{studentListPageRows.map((item,index)=>{const full=[item.student.nom,item.student.post_nom,item.student.prenom].filter(Boolean).join(' ');return <tr key={item.id} style={{background:selectedEnrollment?.id===item.id?'#eff6ff':'#fff'}}>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{(safeStudentListPage-1)*studentListPageSize+index+1}</td>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{item.student.matricule||'—'}</td>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',fontWeight:650}}>{full}</td>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{item.schoolClass?(item.schoolClass.grade||item.schoolClass.name)+(item.schoolClass.section?' - '+item.schoolClass.section:''):'—'}</td>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{item.status==='inscrit'?'Inscrit':item.status==='abandon'?'Abandon':item.status==='transfere'?'Transféré':item.status}</td>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}><button type="button" style={styles.secondaryButton} onClick={()=>setSelectedEnrollment(selectedEnrollment?.id===item.id?null:item)}>{selectedEnrollment?.id===item.id?'Fermer':'Consulter'}</button></td>
                  </tr>;})}</tbody>
                </table>
              </div>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}>
                <small style={styles.planDescription}>{visibleEnrollments.length} inscription(s) · Page {safeStudentListPage}/{studentListPageCount} · 25 par page</small>
                <div style={{display:'flex',gap:7}}><button type="button" style={styles.secondaryButton} disabled={safeStudentListPage<=1} onClick={()=>setStudentListPage(p=>Math.max(1,p-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={safeStudentListPage>=studentListPageCount} onClick={()=>setStudentListPage(p=>Math.min(studentListPageCount,p+1))}>Suivant</button></div>
              </div>
            </div>}
          {selectedEnrollment && <article style={{...styles.planCard,marginTop:16,border:'2px solid #2563eb',background:'#f8fbff'}}>
            <div style={styles.panelTitle}><div><h3 style={{margin:'0 0 5px'}}>{[selectedEnrollment.student.nom,selectedEnrollment.student.post_nom,selectedEnrollment.student.prenom].filter(Boolean).join(' ')}</h3><p style={styles.planDescription}>{selectedEnrollment.student.matricule}</p></div><button type="button" onClick={()=>setSelectedEnrollment(null)} style={styles.secondaryButton}>Fermer</button></div>
            <div style={styles.formGrid}>
              <div><strong>Sexe</strong><p style={styles.planDescription}>{selectedEnrollment.student.sexe==='M'?'Masculin':selectedEnrollment.student.sexe==='F'?'Féminin':selectedEnrollment.student.sexe||'Non renseigné'}</p></div>
              <div><strong>Date de naissance</strong><p style={styles.planDescription}>{selectedEnrollment.student.date_naissance||'Non renseignée'}</p></div>
              <div><strong>Lieu de naissance</strong><p style={styles.planDescription}>{selectedEnrollment.student.lieu_naissance||'Non renseigné'}</p></div>
              <div><strong>Adresse</strong><p style={styles.planDescription}>{selectedEnrollment.student.adresse||'Non renseignée'}</p></div>
              <div><strong>Téléphone</strong><p style={styles.planDescription}>{selectedEnrollment.student.telephone||'Non renseigné'}</p></div>
              <div><strong>Responsable</strong><p style={styles.planDescription}>{selectedEnrollment.student.responsable_nom||'Non renseigné'}</p></div>
              <div><strong>Téléphone du responsable</strong><p style={styles.planDescription}>{selectedEnrollment.student.responsable_telephone||'Non renseigné'}</p></div>
              <div><strong>Classe</strong><p style={styles.planDescription}>{selectedEnrollment.schoolClass?(selectedEnrollment.schoolClass.grade||selectedEnrollment.schoolClass.name)+(selectedEnrollment.schoolClass.section?' - '+selectedEnrollment.schoolClass.section:''):'Non définie'}</p></div>
              <div><strong>Statut</strong><p style={styles.planDescription}>{selectedEnrollment.status==='inscrit'?'Inscrit':selectedEnrollment.status==='abandon'?'Abandon':selectedEnrollment.status==='transfere'?'Transféré':selectedEnrollment.status}</p></div>
            </div>
            <div style={styles.planActions}>
              <button type="button" onClick={()=>startEdit(selectedEnrollment.student)} style={styles.secondaryButton}><Pencil size={15}/> Modifier la fiche</button>
              <button type="button" onClick={()=>printStudent(selectedEnrollment)} style={styles.secondaryButton}><CreditCard size={15}/> Imprimer la fiche</button>
              {selectedEnrollment.status==='inscrit' && <button type="button" disabled={saving} onClick={()=>markAbandon(selectedEnrollment.id)} style={styles.secondaryButton}>Marquer comme abandon</button>}
            </div>
            {selectedEnrollment.status==='inscrit' && yearClasses.length>1 && <div style={{...styles.formGrid,marginTop:12}}>
              <div style={styles.field}><label style={styles.label}>Transférer vers une autre classe</label><select style={styles.textInput} value={transferTargets[selectedEnrollment.id]||''} onChange={e=>setTransferTargets(prev=>({...prev,[selectedEnrollment.id]:e.target.value}))}><option value="">Choisir la classe de destination</option>{yearClasses.filter(cl=>String(cl.id)!==String(selectedEnrollment.class_id)).map(cl=><option key={cl.id} value={cl.id}>{cl.grade||cl.name}{cl.section?' - '+cl.section:''}{cl.option?' - '+cl.option:''}</option>)}</select></div>
              <div style={{display:'flex',alignItems:'end'}}><button type="button" disabled={saving||!transferTargets[selectedEnrollment.id]} onClick={()=>transferStudent(selectedEnrollment)} style={styles.secondaryButton}>Confirmer le transfert</button></div>
            </div>}
          </article>}
        </div>
      </>}
    </section>
  );
}



function TeacherAssignments({ profile }) {
  const [years, setYears] = useState([]);
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [weeklyHours, setWeeklyHours] = useState('4');
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectLevel, setSubjectLevel] = useState('');
  const [subjectClassId, setSubjectClassId] = useState('');
  const [subjectOption, setSubjectOption] = useState('');
  const [gradeRates, setGradeRates] = useState([]);
  const [scheduleRows, setScheduleRows] = useState([]);
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [rateGrade, setRateGrade] = useState('');
  const [rateAmount, setRateAmount] = useState('');
  const [schoolType, setSchoolType] = useState('complexe');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [assignmentSection, setAssignmentSection] = useState('menu');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);
  const [assignmentSearch, setAssignmentSearch] = useState('');
  const [assignmentPage, setAssignmentPage] = useState(1);
  const assignmentPageSize = 20;
  const [subjectSearch, setSubjectSearch] = useState('');
  const [subjectPage, setSubjectPage] = useState(1);
  const subjectPageSize = 20;

  const visibleClasses = classes.filter(item => String(item.school_year_id) === String(selectedYear));
  const selectedYearName = years.find(item => String(item.id) === String(selectedYear))?.name || '';
  const subjectRows = subjectGroups.flatMap(group => group.items.map(item => ({...item,classLabel:group.title,groupSubtitle:group.subtitle})));
  const filteredSubjectRows = subjectRows.filter(item => [item.name,item.code,item.option_name,item.classLabel,item.groupSubtitle].filter(Boolean).join(' ').toLowerCase().includes(subjectSearch.trim().toLowerCase()));
  const subjectPageCount = Math.max(1, Math.ceil(filteredSubjectRows.length / subjectPageSize));
  const safeSubjectPage = Math.min(subjectPage, subjectPageCount);
  const visibleSubjectRows = filteredSubjectRows.slice((safeSubjectPage - 1) * subjectPageSize, safeSubjectPage * subjectPageSize);
  const teacherNameForSearch = id => {
    const person = teachers.find(item => String(item.id) === String(id));
    return person ? [person.nom, person.post_nom, person.prenom].filter(Boolean).join(' ') : '';
  };
  const classNameForSearch = id => classes.find(item => String(item.id) === String(id))?.name || '';
  const subjectNameForSearch = id => subjects.find(item => String(item.id) === String(id))?.name || '';
  const filteredAssignments = assignments.filter(item => {
    const haystack = [teacherNameForSearch(item.staff_id), classNameForSearch(item.class_id), subjectNameForSearch(item.subject_id)].join(' ').toLowerCase();
    return haystack.includes(assignmentSearch.trim().toLowerCase());
  });
  const assignmentPageCount = Math.max(1, Math.ceil(filteredAssignments.length / assignmentPageSize));
  const safeAssignmentPage = Math.min(assignmentPage, assignmentPageCount);
  const visibleAssignments = filteredAssignments.slice((safeAssignmentPage - 1) * assignmentPageSize, safeAssignmentPage * assignmentPageSize);
  const subjectGroups = [
    ...visibleClasses.map(cls => ({
      id: String(cls.id),
      title: cls.name,
      subtitle: cls.option ? 'Option : ' + cls.option : (cls.level_type === 'education_base' ? 'Éducation de base' : cls.level_type === 'primaire' ? 'Primaire' : 'Secondaire'),
      items: subjects.filter(item => String(item.class_id) === String(cls.id)).sort((a,b) => a.name.localeCompare(b.name, 'fr'))
    })),
    ...((subjects.filter(item => !item.class_id || !classes.some(cls => String(cls.id) === String(item.class_id)))).length ? [{
      id: 'unlinked',
      title: 'Matières anciennes ou sans classe',
      subtitle: 'À vérifier et rattacher à une classe',
      items: subjects.filter(item => !item.class_id || !classes.some(cls => String(cls.id) === String(item.class_id))).sort((a,b) => a.name.localeCompare(b.name, 'fr'))
    }] : [])
  ];

  async function loadData() {
    setLoading(true);
    setError('');
    const [y, c, t, s, a, school, rates, schedule] = await Promise.all([
      supabase.from('school_years').select('id,name,is_current').eq('school_uuid', profile.school_id).order('name', { ascending: false }),
      supabase.from('classes').select('id,name,school_year_id,level_type,grade,option').eq('school_uuid', profile.school_id).order('name'),
      supabase.from('staff').select('id,matricule,nom,post_nom,prenom,fonction,statut').eq('school_uuid', profile.school_id).ilike('fonction', 'enseignant').ilike('statut', 'actif').order('nom'),
      supabase.from('subjects').select('id,name,code,education_level,option_name,class_id').eq('school_uuid', profile.school_id).order('name'),
      supabase.from('teacher_assignments').select('id,staff_id,class_id,subject_id,weekly_hours,is_active,created_at').eq('school_uuid', profile.school_id).order('created_at', { ascending: false }),
      supabase.from('schools').select('school_type').eq('school_uuid', profile.school_id).maybeSingle(),
      supabase.from('teacher_grade_rates').select('id,academic_grade,hourly_rate_cdf,is_active').eq('school_uuid', profile.school_id).order('academic_grade'),
      supabase.from('teacher_assignment_schedule').select('id,assignment_id,weekday,planned_hours,is_active').eq('school_uuid', profile.school_id).eq('is_active', true)
    ]);
    const failed = [y, c, t, s, a, school, rates, schedule].find(result => result.error);
    if (failed) setError('Chargement impossible : ' + failed.error.message);
    else {
      const yearRows = y.data || [];
      setYears(yearRows);
      setClasses(c.data || []);
      setTeachers(t.data || []);
      setSubjects(s.data || []);
      setAssignments(a.data || []);
      setGradeRates(rates.data || []);
      setScheduleRows(schedule.data || []);
      setSchoolType(school.data?.school_type || 'complexe');
      if (school.data?.school_type === 'secondaire') setSubjectLevel('secondaire');
      const current = yearRows.find(item => item.is_current) || yearRows[0];
      if (current && !selectedYear) setSelectedYear(String(current.id));
      if (!selectedSubject && (s.data || []).length) setSelectedSubject(String(s.data[0].id));
    }
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  async function saveGradeRate(e) {
    e.preventDefault();
    const grade = rateGrade.trim();
    const amount = Number(rateAmount);
    if (!grade || !Number.isFinite(amount) || amount <= 0) { setError('Indiquez un grade académique et un tarif horaire positif.'); return; }
    setSaving(true); setError(''); setNotice('');
    const existing = gradeRates.find(item => item.academic_grade.toLowerCase() === grade.toLowerCase());
    const result = existing
      ? await supabase.from('teacher_grade_rates').update({ academic_grade: grade, hourly_rate_cdf: amount, is_active: true }).eq('id', existing.id).eq('school_uuid', profile.school_id)
      : await supabase.from('teacher_grade_rates').insert({ school_uuid: profile.school_id, academic_grade: grade, hourly_rate_cdf: amount });
    if (result.error) setError('Enregistrement du tarif impossible : ' + result.error.message);
    else { setNotice('Tarif horaire enregistré.'); setRateGrade(''); setRateAmount(''); await loadData(); }
    setSaving(false);
  }

  async function createSubject(e) {
    e.preventDefault();
    if (!subjectName.trim() || !subjectClassId) { setError('Choisissez une classe pour cette matière.'); return; }
    const subjectClass = classes.find(item => String(item.id) === String(subjectClassId));
    if (!subjectClass) { setError('La classe sélectionnée est introuvable.'); return; }
    setSaving(true); setError(''); setNotice('');
    const { error: insertError } = await supabase.from('subjects').insert({
      school_uuid: profile.school_id,
      name: subjectName.trim(),
      code: subjectCode.trim() || null,
      class_id: Number(subjectClassId),
      education_level: subjectClass.level_type,
      option_name: subjectClass.level_type === 'secondaire' ? (subjectOption.trim() || null) : null
    });
    if (insertError) setError(insertError.code === '23505'
      ? 'Cette matière existe déjà dans votre établissement.'
      : 'Création de la matière impossible : ' + insertError.message);
    else {
      setNotice('Matière enregistrée avec succès.');
      setSubjectName(''); setSubjectCode(''); setSubjectClassId(''); setSubjectOption('');
      await loadData();
    }
    setSaving(false);
  }

  async function createAssignment(e) {
    e.preventDefault();
    if (!selectedYear || !selectedClass || !selectedTeacher || !selectedSubject) {
      setError('Sélectionnez une année, une classe, un enseignant et une matière.');
      return;
    }
    const hours = Number(weeklyHours);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 60) {
      setError('Le nombre d’heures doit être supérieur à 0 et ne pas dépasser 60.');
      return;
    }
    setSaving(true); setError(''); setNotice('');
    const existing = assignments.find(item =>
      String(item.staff_id) === String(selectedTeacher) &&
      String(item.class_id) === String(selectedClass) &&
      String(item.subject_id) === String(selectedSubject)
    );
    const result = existing
      ? await supabase.from('teacher_assignments').update({ is_active: true, weekly_hours: hours })
          .eq('id', existing.id).eq('school_uuid', profile.school_id)
      : await supabase.from('teacher_assignments').insert({
          school_uuid: profile.school_id,
          staff_id: Number(selectedTeacher),
          class_id: Number(selectedClass),
          subject_id: Number(selectedSubject),
          weekly_hours: hours,
          is_active: true
        });
    if (result.error) setError('Affectation impossible : ' + result.error.message);
    else {
      setNotice(existing ? 'Affectation réactivée et mise à jour.' : 'Enseignant affecté à la classe et à la matière avec succès.');
      await loadData();
    }
    setSaving(false);
  }

  async function deactivateAssignment(item) {
    setSaving(true); setError(''); setNotice('');
    const { error: updateError } = await supabase.from('teacher_assignments')
      .update({ is_active: false }).eq('id', item.id).eq('school_uuid', profile.school_id);
    if (updateError) setError('Désactivation impossible : ' + updateError.message);
    else {
      setNotice('Affectation désactivée. Son historique est conservé.');
      await loadData();
    }
    setSaving(false);
  }

  async function saveAssignmentSchedule(assignmentId, weekday, plannedHours) {
    const hours = Number(plannedHours);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
      setError('Les heures prévues par jour doivent être comprises entre 0,5 et 24.');
      return;
    }
    const assignment = assignments.find(item => item.id === assignmentId);
    const alreadyPlanned = scheduleRows
      .filter(row => row.assignment_id === assignmentId && Number(row.weekday) !== Number(weekday))
      .reduce((sum, row) => sum + Number(row.planned_hours || 0), 0);
    if (assignment && alreadyPlanned + hours > Number(assignment.weekly_hours)) {
      setError('Le total des heures configurées par semaine dépasserait les ' + assignment.weekly_hours + ' h prévues pour cette matière.');
      return;
    }
    setScheduleSaving(true); setError(''); setNotice('');
    const { error: scheduleError } = await supabase.from('teacher_assignment_schedule').upsert({
      school_uuid: profile.school_id,
      assignment_id: assignmentId,
      weekday,
      planned_hours: hours,
      is_active: true,
      updated_at: new Date().toISOString()
    }, { onConflict: 'school_uuid,assignment_id,weekday' });
    if (scheduleError) setError('Enregistrement de l’horaire impossible : ' + scheduleError.message);
    else {
      setNotice('Horaire hebdomadaire enregistré.');
      await loadData();
    }
    setScheduleSaving(false);
  }

  const teacherName = id => {
    const person = teachers.find(item => String(item.id) === String(id));
    return person ? [person.nom, person.post_nom, person.prenom].filter(Boolean).join(' ') : 'Enseignant non disponible';
  };
  const className = id => classes.find(item => String(item.id) === String(id))?.name || 'Classe non disponible';
  const subjectNameFor = id => subjects.find(item => String(item.id) === String(id))?.name || 'Matière non disponible';
  const yearForClass = id => {
    const item = classes.find(row => String(row.id) === String(id));
    return years.find(row => String(row.id) === String(item?.school_year_id))?.name || 'Année non précisée';
  };

  return (
    <section style={styles.panel}>
      <div style={styles.panelTitle}>
        <div><h2>Affectation des enseignants</h2><p>Répartissez les enseignants par classe, matière et volume horaire hebdomadaire.</p></div>
        <button type="button" onClick={loadData} style={styles.secondaryButton}><RefreshCw size={16} /> Actualiser</button>
      </div>
      {error && <p style={styles.error}>{error}</p>}
      {notice && <p style={styles.notice}><CheckCircle2 size={17} /> {notice}</p>}
      {loading ? <p style={styles.muted}>Chargement des classes, enseignants et matières...</p> : <>
        {assignmentSection === 'menu' ? <div style={styles.adminMenuGrid}>
          {[
            {id:'subjects',title:'Matières de l’établissement',description:'Créer et consulter les matières classées par classe'},
            {id:'rates',title:'Tarifs horaires par grade',description:'Définir les tarifs en francs congolais selon le grade'},
            {id:'new_assignment',title:'Nouvelle affectation',description:'Affecter un enseignant à une classe et une matière'},
            {id:'saved_assignments',title:'Affectations enregistrées',description:'Consulter les affectations et leurs horaires'}
          ].map(item=><button key={item.id} type="button" onClick={()=>setAssignmentSection(item.id)} style={styles.adminMenuCard}>
            <strong>{item.title}</strong><span style={styles.planDescription}>{item.description}</span>
          </button>)}
        </div> : <div style={styles.sectionToolbar}>
          <button type="button" onClick={()=>setAssignmentSection('menu')} style={styles.secondaryButton}><ArrowLeft size={16}/> Retour aux rubriques</button>
          <strong>{{subjects:'Matières de l’établissement',rates:'Tarifs horaires par grade',new_assignment:'Nouvelle affectation',saved_assignments:'Affectations enregistrées'}[assignmentSection]}</strong>
        </div>}
        <div style={{display: assignmentSection === 'subjects' ? 'block' : 'none'}}>
        <h3>1. Matières de l’établissement</h3>
        <p style={styles.planDescription}>Enregistrez les matières classe par classe. Pour le secondaire, l’option est reprise automatiquement de la classe choisie.</p>
        <form onSubmit={createSubject}>
          <div style={styles.formGrid}>
            <div style={styles.field}><label style={styles.label}>Nom de la matière *</label><input style={styles.textInput} value={subjectName} onChange={e=>setSubjectName(e.target.value)} placeholder="Ex. Mathématiques" required /></div>
            <div style={styles.field}><label style={styles.label}>Code (facultatif)</label><input style={styles.textInput} value={subjectCode} onChange={e=>setSubjectCode(e.target.value)} placeholder="Ex. MATH" /></div>
            <div style={styles.field}><label style={styles.label}>Classe concernée *</label><select style={styles.textInput} value={subjectClassId} onChange={e=>setSubjectClassId(e.target.value)} required><option value="">Choisir une classe</option>{classes.filter(item => String(item.school_year_id) === String(selectedYear)).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
            {classes.find(item => String(item.id) === String(subjectClassId))?.level_type === 'secondaire' && <div style={styles.field}><label style={styles.label}>Option concernée *</label><input style={styles.textInput} value={subjectOption} onChange={e=>setSubjectOption(e.target.value)} placeholder="Ex. Pédagogie, Coupe et couture" required /></div>}
          </div>
          <button type="submit" disabled={saving || !subjectName.trim()} style={styles.primaryButton}><Plus size={17} /> Ajouter la matière</button>
        </form>
        <p style={styles.planDescription}>{subjectRows.length} matière(s) affichée(s) pour l’année sélectionnée.</p>
        <div style={styles.field}><label style={styles.label}>Rechercher une matière</label><input style={styles.textInput} value={subjectSearch} onChange={e=>{setSubjectSearch(e.target.value);setSubjectPage(1);}} placeholder="Matière, code, classe ou option..."/></div>
        {filteredSubjectRows.length===0 ? <div style={styles.empty}>Aucune matière ne correspond à cette recherche pour l’année sélectionnée.</div> : <>
          <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10,marginTop:10}}>
            <table style={{width:'100%',minWidth:620,borderCollapse:'collapse',fontSize:12}}>
              <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Classe','Niveau','Matière','Code','Option'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
              <tbody>{visibleSubjectRows.map(item=><tr key={item.id}>
                <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',fontWeight:650}}>{item.classLabel}</td>
                <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{item.groupSubtitle}</td>
                <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{item.name}</td>
                <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{item.code||'—'}</td>
                <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{item.option_name||'—'}</td>
              </tr>)}</tbody>
            </table>
          </div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}>
            <small style={styles.planDescription}>{filteredSubjectRows.length} matière(s) · Page {safeSubjectPage}/{subjectPageCount} · {subjectPageSize} par page</small>
            <div style={{display:'flex',gap:7}}><button type="button" style={styles.secondaryButton} disabled={safeSubjectPage<=1} onClick={()=>setSubjectPage(p=>Math.max(1,p-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={safeSubjectPage>=subjectPageCount} onClick={()=>setSubjectPage(p=>Math.min(subjectPageCount,p+1))}>Suivant</button></div>
          </div>
        </>}
        <div style={{borderTop:'1px solid #e2e8f0',margin:'20px 0'}} />
        </div>
        <div style={{display: assignmentSection === 'rates' ? 'block' : 'none'}}>
        <h3>2. Tarifs horaires par grade académique</h3>
        <p style={styles.planDescription}>Le chef d’établissement définit le tarif en francs congolais pour chaque grade. Le tarif sera associé automatiquement à l’enseignant selon son grade.</p>
        {profile.role === 'chef_etablissement' && <form onSubmit={saveGradeRate}>
          <div style={styles.formGrid}>            <div style={styles.field}><label style={styles.label}>Grade académique *</label><input style={styles.textInput} value={rateGrade} onChange={e=>setRateGrade(e.target.value)} placeholder="Ex. Gradué, Licencié, Master" required /></div>
            <div style={styles.field}><label style={styles.label}>Tarif par heure (FC) *</label><input type="number" min="1" step="1" style={styles.textInput} value={rateAmount} onChange={e=>setRateAmount(e.target.value)} placeholder="Ex. 5000" required /></div>
          </div>          <button type="submit" disabled={saving} style={styles.primaryButton}><Plus size={17}/> Enregistrer le tarif du grade</button>
        </form>}
        {gradeRates.length === 0 ? <div style={styles.empty}>Aucun tarif horaire n’est encore défini.</div> : <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10,marginTop:12}}>
          <table style={{width:'100%',minWidth:420,borderCollapse:'collapse',fontSize:12}}>
            <thead><tr style={{background:'#edf4fb',textAlign:'left'}}><th style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8'}}>Grade académique</th><th style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8'}}>Tarif horaire</th><th style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8'}}>Statut</th></tr></thead>
            <tbody>{gradeRates.map(rate=><tr key={rate.id}><td style={{padding:'8px',borderBottom:'1px solid #edf1f6',fontWeight:650}}>{rate.academic_grade}</td><td style={{padding:'8px',borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{Number(rate.hourly_rate_cdf).toLocaleString('fr-FR')} FC / heure</td><td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{rate.is_active?'Actif':'Désactivé'}</td></tr>)}</tbody>
          </table>
        </div>}
        <div style={{borderTop:'1px solid #e2e8f0',margin:'20px 0'}} />

        </div>
        <div style={{display: assignmentSection === 'new_assignment' ? 'block' : 'none'}}>
        <h3>3. Nouvelle affectation</h3>
        {years.length === 0 ? <div style={styles.note}>Créez d’abord une année scolaire et les classes correspondantes.</div> :
        teachers.length === 0 ? <div style={styles.note}>Aucun enseignant actif n’est enregistré. Ajoutez d’abord les enseignants dans « Gestion des enseignants et du personnel » en choisissant la fonction « Enseignant ».</div> :
        subjects.length === 0 ? <div style={styles.note}>Ajoutez au moins une matière avant de créer une affectation.</div> :
        <form onSubmit={createAssignment}>
          <div style={styles.formGrid}>
            <div style={styles.field}><label style={styles.label}>Année scolaire *</label><select style={styles.textInput} value={selectedYear} onChange={e=>{setSelectedYear(e.target.value);setSelectedClass('');}} required>{years.map(item=><option key={item.id} value={item.id}>{item.name}{item.is_current?' (en cours)':''}</option>)}</select></div>
            <div style={styles.field}><label style={styles.label}>Classe *</label><select style={styles.textInput} value={selectedClass} onChange={e=>setSelectedClass(e.target.value)} required><option value="">Choisir une classe</option>{visibleClasses.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
            <div style={styles.field}><label style={styles.label}>Enseignant *</label><select style={styles.textInput} value={selectedTeacher} onChange={e=>setSelectedTeacher(e.target.value)} required><option value="">Choisir un enseignant</option>{teachers.map(item=><option key={item.id} value={item.id}>{[item.nom,item.post_nom,item.prenom].filter(Boolean).join(' ')} · {item.matricule}</option>)}</select></div>
            <div style={styles.field}><label style={styles.label}>Matière *</label><select style={styles.textInput} value={selectedSubject} onChange={e=>setSelectedSubject(e.target.value)} required>{subjects.filter(item => { const cls = visibleClasses.find(row => String(row.id) === String(selectedClass)); return (!item.class_id || String(item.class_id) === String(selectedClass)) && (!item.education_level || !cls || item.education_level === cls.level_type); }).map(item=><option key={item.id} value={item.id}>{item.name}{item.option_name ? ' · ' + item.option_name : ''}</option>)}</select></div>
            <div style={styles.field}><label style={styles.label}>Nombre d’heures hebdomadaires pour cette matière *</label><input type="number" min="0.5" max="60" step="0.5" style={styles.textInput} value={weeklyHours} onChange={e=>setWeeklyHours(e.target.value)} required /></div>
          </div>
          {visibleClasses.length === 0 && <p style={styles.note}>Aucune classe n’est enregistrée pour {selectedYearName}. Sélectionnez une autre année ou créez ses classes.</p>}
          <button type="submit" disabled={saving || visibleClasses.length===0 || !selectedClass} style={styles.primaryButton}><Plus size={17} /> Enregistrer l’affectation</button>
        </form>}
        <div style={{borderTop:'1px solid #e2e8f0',margin:'22px 0'}} />

        </div>
        <div style={{display: assignmentSection === 'saved_assignments' ? 'block' : 'none'}}>
        <h3>4. Affectations enregistrées</h3>
        {assignments.length === 0 ? <div style={styles.empty}>Aucune affectation n’a encore été enregistrée.</div> :
          <div style={{marginTop:10}}>
            <div style={styles.field}><label style={styles.label}>Rechercher une affectation</label><input style={styles.textInput} value={assignmentSearch} onChange={e=>{setAssignmentSearch(e.target.value);setAssignmentPage(1);setSelectedAssignmentId(null);}} placeholder="Enseignant, classe ou matière..."/></div>
            {filteredAssignments.length===0 ? <div style={styles.empty}>Aucune affectation ne correspond à cette recherche.</div> : <>
              <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
                <table style={{width:'100%',minWidth:720,borderCollapse:'collapse',fontSize:12}}>
                  <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Enseignant','Classe','Matière','Année','Heures / sem.','Statut','Détails'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
                  <tbody>{visibleAssignments.map(item=><tr key={item.id} style={{background:selectedAssignmentId===item.id?'#eff6ff':'#fff'}}>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',fontWeight:650}}>{teacherName(item.staff_id)}</td>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{className(item.class_id)}</td>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{subjectNameFor(item.subject_id)}</td>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{yearForClass(item.class_id)}</td>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{item.weekly_hours} h</td>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{item.is_active?'Active':'Désactivée'}</td>
                    <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}><button type="button" style={styles.secondaryButton} onClick={()=>setSelectedAssignmentId(selectedAssignmentId===item.id?null:item.id)}>{selectedAssignmentId===item.id?'Fermer':'Consulter'}</button></td>
                  </tr>)}</tbody>
                </table>
              </div>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}>
                <small style={styles.planDescription}>{filteredAssignments.length} affectation(s) · Page {safeAssignmentPage}/{assignmentPageCount} · {assignmentPageSize} par page</small>
                <div style={{display:'flex',gap:7}}><button type="button" style={styles.secondaryButton} disabled={safeAssignmentPage<=1} onClick={()=>setAssignmentPage(p=>Math.max(1,p-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={safeAssignmentPage>=assignmentPageCount} onClick={()=>setAssignmentPage(p=>Math.min(assignmentPageCount,p+1))}>Suivant</button></div>
              </div>
            </>}
            {selectedAssignmentId && assignments.find(item=>item.id===selectedAssignmentId) && (()=>{const item=assignments.find(row=>row.id===selectedAssignmentId);return <article style={{...styles.planCard,marginTop:12,border:'1px solid #bfdbfe'}}>
              <p style={styles.planDescription}>Année : {yearForClass(item.class_id)} · Matière : {subjectNameFor(item.subject_id)} · Volume prévu : {item.weekly_hours} h/semaine</p>
              {item.is_active && <AssignmentScheduleEditor scheduleRows={scheduleRows.filter(row=>row.assignment_id===item.id)} onSave={(weekday,hours)=>saveAssignmentSchedule(item.id,weekday,hours)} saving={scheduleSaving}/>}
              {item.is_active && <button type="button" disabled={saving} onClick={()=>deactivateAssignment(item)} style={styles.secondaryButton}><XCircle size={15}/> Désactiver cette affectation</button>}
            </article>;})()}
          </div>}

        </div>
      </>}
      <div style={styles.note}>Les tarifs horaires sont propres à chaque établissement et dépendent du grade académique. Le nombre d’heures est défini pour chaque matière, classe et enseignant. Les heures réellement prestées seront ensuite utilisées pour calculer la rémunération.</div>
    </section>
  );
}


function AssignmentScheduleEditor({ scheduleRows, onSave, saving }) {
  const [weekday, setWeekday] = useState('1');
  const [hours, setHours] = useState('2');
  const dayNames = {1:'Lundi',2:'Mardi',3:'Mercredi',4:'Jeudi',5:'Vendredi',6:'Samedi'};
  const current = scheduleRows.find(row => String(row.weekday) === weekday);
  useEffect(() => {
    setHours(current ? String(current.planned_hours) : '2');
  }, [weekday, scheduleRows]);
  return (
    <div style={{background:'#f8fafc',border:'1px solid #e2e8f0',borderRadius:9,padding:12,margin:'10px 0'}}>
      <strong style={{fontSize:13}}>Horaire hebdomadaire de cette matière</strong>
      <p style={styles.planDescription}>Définissez les jours où cet enseignant doit donner ce cours et les heures prévues chaque jour.</p>
      <div style={styles.formGrid}>
        <div style={styles.field}><label style={styles.label}>Jour</label>
          <select style={styles.textInput} value={weekday} onChange={e=>setWeekday(e.target.value)}>
            {Object.entries(dayNames).map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div style={styles.field}><label style={styles.label}>Heures prévues ce jour</label>
          <input type="number" min="0.5" max="24" step="0.5" style={styles.textInput} value={hours} onChange={e=>setHours(e.target.value)} />
        </div>
      </div>
      <button type="button" disabled={saving} onClick={()=>onSave(Number(weekday),hours)} style={styles.secondaryButton}>
        {saving ? 'Enregistrement...' : current ? 'Modifier ce jour' : 'Ajouter ce jour'}
      </button>
      <p style={{...styles.planDescription,marginBottom:0}}>
        Jours configurés : {scheduleRows.length ? scheduleRows.map(row=>dayNames[row.weekday]+' ('+row.planned_hours+' h)').join(' · ') : 'Aucun jour défini'}
      </p>
    </div>
  );
}


function ClassTimetable({ profile }) {
  const [years, setYears] = useState([]);
  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [entries, setEntries] = useState([]);
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [weekday, setWeekday] = useState('1');
  const [assignmentId, setAssignmentId] = useState('');
  const [periodNo, setPeriodNo] = useState('1');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeSection, setActiveSection] = useState('');

  const dayNames = {1:'Lundi',2:'Mardi',3:'Mercredi',4:'Jeudi',5:'Vendredi',6:'Samedi'};
  const slotsForDay = (day) => {
    if ([1,3,5].includes(Number(day))) return [
      {no:1,start:'07:30',end:'08:20',label:'1re heure · 07:30–08:20'},
      {no:2,start:'08:20',end:'09:10',label:'2e heure · 08:20–09:10'},
      {no:3,start:'09:30',end:'10:20',label:'3e heure · 09:30–10:20'},
      {no:4,start:'10:20',end:'11:10',label:'4e heure · 10:20–11:10'},
      {no:5,start:'11:10',end:'12:00',label:'5e heure · 11:10–12:00'},
      {no:6,start:'14:00',end:'14:50',label:'6e heure · 14:00–14:50'},
      {no:7,start:'14:50',end:'15:40',label:'7e heure · 14:50–15:40'},
      {no:8,start:'15:40',end:'16:30',label:'8e heure · 15:40–16:30'}
    ];
    return [
      {no:1,start:'07:30',end:'08:20',label:'1re heure · 07:30–08:20'},
      {no:2,start:'08:20',end:'09:10',label:'2e heure · 08:20–09:10'},
      {no:3,start:'09:10',end:'10:00',label:'3e heure · 09:10–10:00'},
      {no:4,start:'10:20',end:'11:10',label:'4e heure · 10:20–11:10'},
      {no:5,start:'11:10',end:'12:00',label:'5e heure · 11:10–12:00'},
      {no:6,start:'12:00',end:'12:50',label:'6e heure · 12:00–12:50'}
    ];
  };

  async function loadData() {
    setLoading(true); setError('');
    const [y,c,a,t,s,e] = await Promise.all([
      supabase.from('school_years').select('id,name,is_current').eq('school_uuid',profile.school_id).order('name',{ascending:false}),
      supabase.from('classes').select('id,name,school_year_id,grade,section,option').eq('school_uuid',profile.school_id).order('name'),
      supabase.from('teacher_assignments').select('id,staff_id,class_id,subject_id,weekly_hours,is_active').eq('school_uuid',profile.school_id).eq('is_active',true),
      supabase.from('staff').select('id,nom,post_nom,prenom').eq('school_uuid',profile.school_id),
      supabase.from('subjects').select('id,name').eq('school_uuid',profile.school_id),
      supabase.from('class_timetable_entries').select('id,assignment_id,weekday,period_no,start_time,end_time').eq('school_uuid',profile.school_id)
    ]);
    const failed = [y,c,a,t,s,e].find(x=>x.error);
    if (failed) setError('Chargement de l’emploi du temps impossible : '+failed.error.message);
    else {
      setYears(y.data||[]); setClasses(c.data||[]); setAssignments(a.data||[]);
      setTeachers(t.data||[]); setSubjects(s.data||[]); setEntries(e.data||[]);
      const current = (y.data||[]).find(x=>x.is_current)||(y.data||[])[0];
      if (!selectedYear && current) setSelectedYear(String(current.id));
    }
    setLoading(false);
  }
  useEffect(()=>{loadData();},[]);
  const yearClasses = classes.filter(x=>String(x.school_year_id)===String(selectedYear));
  const classAssignments = assignments.filter(x=>String(x.class_id)===String(selectedClass));
  const dayEntries = entries.filter(x=>String(x.weekday)===weekday && classAssignments.some(a=>a.id===x.assignment_id))
    .sort((a,b)=>Number(a.period_no)-Number(b.period_no));
  const personName = id => {
    const p=teachers.find(x=>String(x.id)===String(id));
    return p ? [p.nom,p.post_nom,p.prenom].filter(Boolean).join(' ') : 'Enseignant';
  };
  const subjectName = id => subjects.find(x=>String(x.id)===String(id))?.name || 'Matière';
  const classLabel = id => classes.find(x=>String(x.id)===String(id))?.name || 'Classe';
  async function addEntry(e) {
    e.preventDefault();
    const slot=slotsForDay(weekday).find(x=>String(x.no)===periodNo);
    if (!selectedClass || !assignmentId || !slot) {setError('Choisissez la classe, la matière et le créneau.');return;}
    setSaving(true);setError('');setNotice('');
    const {error:insertError}=await supabase.from('class_timetable_entries').insert({
      school_uuid:profile.school_id, assignment_id:assignmentId, weekday:Number(weekday),
      period_no:slot.no,start_time:slot.start,end_time:slot.end
    });
    if(insertError) setError(insertError.message.includes('Conflit enseignant') || insertError.message.includes('classe a déjà')
      ? insertError.message : 'Enregistrement impossible : '+insertError.message);
    else {setNotice('Cours ajouté à l’emploi du temps.');await loadData();}
    setSaving(false);
  }
  async function removeEntry(id) {
    setSaving(true);setError('');setNotice('');
    const {error:deleteError}=await supabase.from('class_timetable_entries').delete().eq('id',id).eq('school_uuid',profile.school_id);
    if(deleteError) setError('Suppression impossible : '+deleteError.message);
    else {setNotice('Créneau retiré.');await loadData();}
    setSaving(false);
  }
  return (
    <section style={styles.panel}>
      <div style={styles.panelTitle}><div><h2>Construction de l’emploi du temps</h2><p>Chaque cours dure 50 minutes. Les conflits de classe et d’enseignant sont contrôlés automatiquement.</p></div>
        <button type="button" onClick={loadData} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button>
      </div>
      {error && <p style={styles.error}>{error}</p>}
      {notice && <p style={styles.notice}><CheckCircle2 size={17}/> {notice}</p>}
      {loading ? <p style={styles.muted}>Chargement des classes et affectations...</p> : <>
        <div style={styles.formGrid}>
          <div style={styles.field}><label style={styles.label}>Année scolaire</label>
            <select style={styles.textInput} value={selectedYear} onChange={e=>{setSelectedYear(e.target.value);setSelectedClass('');setAssignmentId('');}}>
              <option value="">Choisir une année</option>{years.map(x=><option key={x.id} value={x.id}>{x.name}{x.is_current?' (en cours)':''}</option>)}
            </select>
          </div>
          <div style={styles.field}><label style={styles.label}>Classe</label>
            <select style={styles.textInput} value={selectedClass} onChange={e=>{setSelectedClass(e.target.value);setAssignmentId('');setActiveSection('grid');}}>
              <option value="">Choisir une classe</option>{yearClasses.map(x=><option key={x.id} value={x.id}>{x.name}{x.option?' · '+x.option:''}</option>)}
            </select>
          </div>
          <div style={styles.field}><label style={styles.label}>Jour</label>
            <select style={styles.textInput} value={weekday} onChange={e=>{setWeekday(e.target.value);setPeriodNo('1');}}>
              {Object.entries(dayNames).map(([v,n])=><option key={v} value={v}>{n}</option>)}
            </select>
          </div>
        </div>
        <div style={{display:'flex',flexWrap:'wrap',gap:8,margin:'18px 0'}}>
          <button type="button" onClick={()=>setActiveSection('grid')} style={activeSection==='grid'?styles.primaryButton:styles.secondaryButton}>Grille de la classe</button>
          <button type="button" onClick={()=>setActiveSection('add')} style={activeSection==='add'?styles.primaryButton:styles.secondaryButton}>Ajouter un cours</button>
          <button type="button" onClick={()=>setActiveSection('hours')} style={activeSection==='hours'?styles.primaryButton:styles.secondaryButton}>Horaires retenus</button>
        </div>
        <div style={{display:activeSection==='hours'?'block':'none'}}>
          <h3>Horaires de fonctionnement</h3>
          <div style={styles.note}>
            <strong>Lundi, mercredi et vendredi</strong><br/>
            Matin : 07:30–12:00 · Pause : 09:10–09:30<br/>
            Après-midi : 14:00–16:30<br/><br/>
            <strong>Mardi, jeudi et samedi</strong><br/>
            Matin : 07:30–12:50 · Pause : 10:00–10:20<br/><br/>
            Chaque leçon dure 50 minutes.
          </div>
        </div>
        <div style={{display:activeSection==='add'?'block':'none'}}>
          <h3>Ajouter un cours au planning</h3>
          {!selectedClass ? <p style={styles.note}>Sélectionnez d’abord une classe pour afficher ses affectations.</p> : classAssignments.length===0 ? <p style={styles.note}>Aucune affectation active n’est enregistrée pour cette classe. Affectez d’abord les enseignants et les matières.</p> :
            <form onSubmit={addEntry}>
              <div style={styles.formGrid}>
                <div style={styles.field}><label style={styles.label}>Matière et enseignant</label>
                  <select style={styles.textInput} value={assignmentId} onChange={e=>setAssignmentId(e.target.value)} required>
                    <option value="">Choisir une affectation</option>{classAssignments.map(x=><option key={x.id} value={x.id}>{subjectName(x.subject_id)} — {personName(x.staff_id)}</option>)}
                  </select>
                </div>
                <div style={styles.field}><label style={styles.label}>Créneau de 50 minutes</label>
                  <select style={styles.textInput} value={periodNo} onChange={e=>setPeriodNo(e.target.value)}>
                    {slotsForDay(weekday).map(x=><option key={x.no} value={x.no}>{x.label}</option>)}
                  </select>
                </div>
              </div>
              <button type="submit" disabled={saving||!assignmentId||!selectedClass} style={styles.primaryButton}>{saving?'Enregistrement...':'Ajouter au planning'}</button>
            </form>
          }
        </div>
        <div style={{display:activeSection==='grid'?'block':'none'}}>
          <h3>Grille de la classe — {dayNames[weekday]}</h3>
          {!selectedClass ? <div style={styles.empty}>Sélectionnez une classe pour afficher sa grille.</div> :
            <div style={styles.planList}>
              {slotsForDay(weekday).map(slot=>{
                const row=dayEntries.find(x=>Number(x.period_no)===slot.no);
                const assignment=assignments.find(x=>x.id===row?.assignment_id);
                return <article key={slot.no} style={styles.planCard}>
                  <div style={styles.planTop}><strong>{slot.label}</strong>
                    {row ? <span style={styles.activeBadge}>Programmé</span> : <span style={styles.pendingBadge}>Libre</span>}
                  </div>
                  {row && <><p style={styles.planDescription}>{subjectName(assignment?.subject_id)} · {personName(assignment?.staff_id)}</p>
                    <button type="button" disabled={saving} onClick={()=>removeEntry(row.id)} style={styles.secondaryButton}>Retirer ce cours</button></>}
                </article>;
              })}
            </div>
          }
        </div>
        <div style={{...styles.note,marginTop:18}}>
          <strong>Contrôle automatique</strong><br/>
          Un même enseignant ne peut pas être programmé dans deux classes au même moment. Une classe ne peut pas recevoir deux cours simultanément. La direction des études et le chef d’établissement peuvent modifier les créneaux.
        </div>
      </>}
      <div style={styles.note}>Un même enseignant ne pourra pas être programmé dans deux classes au même moment. Une classe ne pourra pas recevoir deux cours simultanément. Les créneaux restent modifiables par la direction des études et le chef d’établissement.</div>
    </section>
  );
}

function TeacherServiceBook({ profile }) {
  const canRecord = ['chef_etablissement', 'directeur_etudes'].includes(profile.role);
  const [workDate, setWorkDate] = useState(new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeSection, setActiveSection] = useState('summary');
  const [expandedTeacherId, setExpandedTeacherId] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherPage, setTeacherPage] = useState(1);

  async function loadBook() {
    if (!profile.school_id || !workDate) return;
    setLoading(true); setError(''); setNotice('');
    const [a, staff, classes, subjects, schedule] = await Promise.all([
      supabase.from('teacher_assignments').select('id,staff_id,class_id,subject_id,weekly_hours').eq('school_uuid', profile.school_id).eq('is_active', true),
      supabase.from('staff').select('id,nom,post_nom,prenom,academic_grade').eq('school_uuid', profile.school_id),
      supabase.from('classes').select('id,grade,name,section,option').eq('school_uuid', profile.school_id),
      supabase.from('subjects').select('id,name').eq('school_uuid', profile.school_id),
      supabase.from('teacher_assignment_schedule').select('assignment_id,weekday,planned_hours').eq('school_uuid', profile.school_id).eq('is_active', true)
    ]);
    const failed = [a, staff, classes, subjects, schedule].find(result => result.error);
    if (failed) {
      setError('Chargement du cahier impossible : ' + failed.error.message);
      setLoading(false); return;
    }
    const assignments = a.data || [];
    const weekday = new Date(workDate + 'T12:00:00').getDay() || 7;
    const todaySchedule = (schedule.data || []).filter(item => Number(item.weekday) === weekday);
    const scheduledAssignments = assignments.filter(item => todaySchedule.some(row => row.assignment_id === item.id));
    if (canRecord && scheduledAssignments.length) {
      const defaults = scheduledAssignments.map(item => ({
        school_uuid: profile.school_id,
        assignment_id: item.id,
        attendance_date: workDate,
        status: 'absent',
        hours_worked: 0
      }));
      const { error: seedError } = await supabase.from('teacher_daily_services')
        .upsert(defaults, { onConflict: 'school_uuid,assignment_id,attendance_date', ignoreDuplicates: true });
      if (seedError) {
        setError('Initialisation des absences impossible : ' + seedError.message);
        setLoading(false); return;
      }
    }
    const { data: daily, error: dailyError } = await supabase.from('teacher_daily_services')
      .select('id,assignment_id,attendance_date,status,hours_worked,observation')
      .eq('school_uuid', profile.school_id).eq('attendance_date', workDate);
    if (dailyError) setError('Lecture du cahier impossible : ' + dailyError.message);
    else {
      const staffMap = new Map((staff.data || []).map(item => [String(item.id), item]));
      const classMap = new Map((classes.data || []).map(item => [String(item.id), item]));
      const subjectMap = new Map((subjects.data || []).map(item => [String(item.id), item]));
      const assignmentMap = new Map(scheduledAssignments.map(item => [item.id, item]));
      const hoursMap = new Map(todaySchedule.map(item => [item.assignment_id, Number(item.planned_hours)]));
      setRows((daily || []).filter(record => assignmentMap.has(record.assignment_id)).map(record => {
        const assignment = assignmentMap.get(record.assignment_id);
        const teacher = assignment ? staffMap.get(String(assignment.staff_id)) : null;
        const schoolClass = assignment ? classMap.get(String(assignment.class_id)) : null;
        const subject = assignment ? subjectMap.get(String(assignment.subject_id)) : null;
        return {
          ...record,
          teacher_id: assignment?.staff_id,
          weekly_hours: assignment?.weekly_hours || 0,
          planned_hours_day: hoursMap.get(record.assignment_id) || 0,
          teacher_name: teacher ? [teacher.nom, teacher.post_nom, teacher.prenom].filter(Boolean).join(' ') : 'Enseignant',
          academic_grade: teacher?.academic_grade || '',
          class_name: schoolClass ? [schoolClass.grade || schoolClass.name, schoolClass.section, schoolClass.option].filter(Boolean).join(' - ') : 'Classe',
          subject_name: subject?.name || 'Matière'
        };
      }).sort((x,y)=>x.teacher_name.localeCompare(y.teacher_name,'fr')));
    }
    setLoading(false);
  }

  useEffect(() => { loadBook(); }, [workDate]);

  function changeRow(id, changes) {
    setRows(current => current.map(item => item.id === id ? { ...item, ...changes } : item));
  }

  async function saveRow(item) {
    if (!canRecord) return;
    const hours = item.status === 'present' ? Number(item.hours_worked) : 0;
    if (item.status === 'present' && (!Number.isFinite(hours) || hours <= 0 || hours > 24)) {
      setError('Pour une présence, indiquez un nombre d’heures supérieur à 0 et inférieur ou égal à 24.');
      return;
    }
    setSavingId(item.id); setError(''); setNotice('');
    const { error: saveError } = await supabase.from('teacher_daily_services').update({
      status: item.status,
      hours_worked: hours,
      observation: item.observation?.trim() || null,
      recorded_by: profile.id || null,
      updated_at: new Date().toISOString()
    }).eq('id', item.id).eq('school_uuid', profile.school_id);
    if (saveError) setError('Enregistrement impossible : ' + saveError.message);
    else {
      setNotice('Prestation enregistrée pour ' + item.teacher_name + '.');
      await loadBook();
    }
    setSavingId('');
  }

  const totalPlanned = rows.reduce((sum,item)=>sum+Number(item.planned_hours_day || 0),0);
  const totalDone = rows.reduce((sum,item)=>sum+(item.status === 'present' ? Number(item.hours_worked || 0) : 0),0);
  const presentCount = rows.filter(item=>item.status === 'present').length;
  const absentCount = rows.filter(item=>item.status === 'absent').length;
  const teacherGroups = Object.values(rows.reduce((groups,item)=>{
    const key=String(item.teacher_id ?? item.teacher_name);
    if(!groups[key]) groups[key]={id:key,name:item.teacher_name,grade:item.academic_grade,items:[]};
    groups[key].items.push(item);
    return groups;
  },{})).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  const filteredTeacherGroups = teacherGroups.filter(group =>
    [group.name,group.grade,...group.items.flatMap(item=>[item.class_name,item.subject_name])]
      .filter(Boolean).join(' ').toLocaleLowerCase('fr-FR')
      .includes(teacherSearch.trim().toLocaleLowerCase('fr-FR'))
  );
  const teacherPageSize = 15;
  const teacherPageCount = Math.max(1,Math.ceil(filteredTeacherGroups.length/teacherPageSize));
  const safeTeacherPage = Math.min(teacherPage,teacherPageCount);
  const visibleTeacherGroups = filteredTeacherGroups.slice((safeTeacherPage-1)*teacherPageSize,safeTeacherPage*teacherPageSize);

  return (
    <section style={styles.panel}>
      <div style={styles.panelTitle}>
        <div><h2>Cahier de suivi des prestations</h2><p>Le directeur des études enregistre la présence et les heures réellement prestées chaque jour.</p></div>
        <button type="button" onClick={loadBook} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button>
      </div>
      <div style={styles.field}>
        <label style={styles.label}>Date du cahier</label>
        <input type="date" style={styles.textInput} value={workDate} onChange={e=>setWorkDate(e.target.value)} />
      </div>
      {error && <p style={styles.error}>{error}</p>}
      {notice && <p style={styles.notice}><CheckCircle2 size={17}/> {notice}</p>}
      {loading ? <p style={styles.muted}>Chargement des prestations...</p> : rows.length === 0 ?
        <div style={styles.empty}>Aucun cours n’est prévu pour cette date. Vérifiez l’horaire hebdomadaire des affectations.</div> : <>
          <div style={styles.note}>Seules les matières prévues à l’horaire de ce jour apparaissent. Elles sont initialisées « Absent » ; le directeur des études signale « Présent » et saisit les heures réellement effectuées.</div>
          <div style={styles.formGrid}>
            <article style={styles.planCard}><strong>{rows.length}</strong><p style={styles.planDescription}>Prestations prévues</p></article>
            <article style={styles.planCard}><strong>{presentCount}</strong><p style={styles.planDescription}>Présents</p></article>
            <article style={styles.planCard}><strong>{absentCount}</strong><p style={styles.planDescription}>Absents par défaut</p></article>
            <article style={styles.planCard}><strong>{totalDone.toLocaleString('fr-FR')} h</strong><p style={styles.planDescription}>Heures réellement prestées</p></article>
          </div>
          <div style={{display:'flex',flexWrap:'wrap',gap:8,margin:'18px 0'}}>
            <button type="button" onClick={()=>setActiveSection('summary')} style={activeSection==='summary'?styles.primaryButton:styles.secondaryButton}>Vue d’ensemble</button>
            <button type="button" onClick={()=>setActiveSection('teachers')} style={activeSection==='teachers'?styles.primaryButton:styles.secondaryButton}>Prestations par enseignant ({teacherGroups.length})</button>
          </div>
          <div style={{display:activeSection==='summary'?'block':'none'}}>
            <h3>Résumé de la journée</h3>
            <div style={styles.note}>
              <strong>{presentCount} présence(s) enregistrée(s)</strong> sur {rows.length} prestation(s) prévues.<br/>
              {absentCount} prestation(s) restent marquées absentes par défaut.<br/>
              Total prévu : <strong>{totalPlanned.toLocaleString('fr-FR')} h</strong> · Total presté : <strong>{totalDone.toLocaleString('fr-FR')} h</strong>.
            </div>
            <p style={styles.planDescription}>Les prestations sont regroupées par enseignant. Ouvrez la deuxième rubrique pour enregistrer ou modifier les détails.</p>
          </div>
          <div style={{display:activeSection==='teachers'?'block':'none'}}>
            <h3>Suivi individuel des enseignants</h3>
            <div style={{display:'flex',gap:9,flexWrap:'wrap',alignItems:'end',margin:'12px 0'}}>
              <div style={{...styles.field,flex:'1 1 230px',margin:0}}>
                <label style={styles.label}>Rechercher un enseignant, une classe ou une matière</label>
                <input style={styles.textInput} type="search" value={teacherSearch} onChange={e=>{setTeacherSearch(e.target.value);setTeacherPage(1);}} placeholder="Nom, grade, classe ou matière..."/>
              </div>
            </div>
            <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
              <table style={{width:'100%',minWidth:720,borderCollapse:'collapse',fontSize:12}}>
                <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Enseignant','Grade','Prestations','Présences','Heures prévues','Heures prestées','Détail'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
                <tbody>{visibleTeacherGroups.map(group=>{
                  const isOpen=expandedTeacherId===group.id;
                  const done=group.items.filter(item=>item.status==='present').length;
                  const planned=group.items.reduce((sum,item)=>sum+Number(item.planned_hours_day||0),0);
                  const worked=group.items.reduce((sum,item)=>sum+(item.status==='present'?Number(item.hours_worked||0):0),0);
                  return <React.Fragment key={group.id}>
                    <tr>
                      <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:650}}>{group.name}</td>
                      <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{group.grade||'—'}</td>
                      <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{group.items.length}</td>
                      <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{done}/{group.items.length}</td>
                      <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{planned.toLocaleString('fr-FR')} h</td>
                      <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{worked.toLocaleString('fr-FR')} h</td>
                      <td style={{padding:6,borderBottom:'1px solid #edf1f6'}}><button type="button" onClick={()=>setExpandedTeacherId(isOpen?'':group.id)} style={styles.secondaryButton}>{isOpen?'Fermer':'Ouvrir'}</button></td>
                    </tr>
                    {isOpen&&<tr><td colSpan="7" style={{padding:8,background:'#f8fafc',borderBottom:'1px solid #dbe5f0'}}>
                      <div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:760,borderCollapse:'collapse',fontSize:12}}>
                        <thead><tr style={{textAlign:'left'}}>{['Classe','Matière','Prévu','Statut','Heures prestées','Observation','Action'].map(h=><th key={h} style={{padding:7,borderBottom:'1px solid #dbe5f0',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
                        <tbody>{group.items.map(item=><tr key={item.id}>
                          <td style={{padding:7,borderBottom:'1px solid #e5eaf1'}}>{item.class_name}</td>
                          <td style={{padding:7,borderBottom:'1px solid #e5eaf1'}}>{item.subject_name}</td>
                          <td style={{padding:7,borderBottom:'1px solid #e5eaf1',whiteSpace:'nowrap'}}>{item.planned_hours_day} h</td>
                          <td style={{padding:7,borderBottom:'1px solid #e5eaf1'}}><select disabled={!canRecord} style={{...styles.textInput,minHeight:36,padding:'5px 7px'}} value={item.status} onChange={e=>changeRow(item.id,{status:e.target.value,hours_worked:e.target.value==='absent'?'0':item.hours_worked})}><option value="absent">Absent</option><option value="present">Présent</option></select></td>
                          <td style={{padding:7,borderBottom:'1px solid #e5eaf1',minWidth:115}}><input disabled={!canRecord||item.status==='absent'} type="number" min="0" max="24" step="0.5" style={{...styles.textInput,minHeight:36,padding:'5px 7px'}} value={item.status==='absent'?'0':item.hours_worked} onChange={e=>changeRow(item.id,{hours_worked:e.target.value})}/></td>
                          <td style={{padding:7,borderBottom:'1px solid #e5eaf1',minWidth:170}}><input disabled={!canRecord} style={{...styles.textInput,minHeight:36,padding:'5px 7px'}} value={item.observation||''} onChange={e=>changeRow(item.id,{observation:e.target.value})} placeholder="Observation"/></td>
                          <td style={{padding:7,borderBottom:'1px solid #e5eaf1'}}>{canRecord?<button type="button" disabled={savingId===item.id} onClick={()=>saveRow(item)} style={styles.primaryButton}>{savingId===item.id?'Enregistrement...':'Enregistrer'}</button>:'—'}</td>
                        </tr>)}</tbody>
                      </table></div>
                    </td></tr>}
                  </React.Fragment>;
                })}
                {!visibleTeacherGroups.length&&<tr><td colSpan="7" style={{padding:16,textAlign:'center'}}>Aucun enseignant ne correspond à cette recherche.</td></tr>}
                </tbody>
              </table>
            </div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}>
              <small style={styles.planDescription}>{filteredTeacherGroups.length} enseignant(s) · Page {safeTeacherPage}/{teacherPageCount} · {teacherPageSize} par page</small>
              <div style={{display:'flex',gap:7}}>
                <button type="button" style={styles.secondaryButton} disabled={safeTeacherPage<=1} onClick={()=>setTeacherPage(p=>Math.max(1,p-1))}>Précédent</button>
                <button type="button" style={styles.secondaryButton} disabled={safeTeacherPage>=teacherPageCount} onClick={()=>setTeacherPage(p=>Math.min(teacherPageCount,p+1))}>Suivant</button>
              </div>
            </div>
          </div>
          <div style={styles.note}>La paie sera calculée à partir des heures réellement validées, du tarif lié au grade et des primes validées par le chef d’établissement.</div>
        </>}
      {!canRecord && <p style={styles.note}>Consultation uniquement : le directeur des études ou le chef d’établissement peut enregistrer les prestations.</p>}
    </section>
  );
}


function StaffManagement({ profile }) {
  const canEdit = profile.role === 'chef_etablissement';
  const canCreate = canEdit;
  const [staff, setStaff] = useState([]);
  const [nom, setNom] = useState('');
  const [postNom, setPostNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [sexe, setSexe] = useState('');
  const [dateNaissance, setDateNaissance] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [adresse, setAdresse] = useState('');
  const [fonction, setFonction] = useState('enseignant');
  const [typeEngagement, setTypeEngagement] = useState('permanent');
  const [datePriseService, setDatePriseService] = useState('');
  const [statut, setStatut] = useState('actif');
  const [academicGrade, setAcademicGrade] = useState('');
  const [domaineSpecialisation, setDomaineSpecialisation] = useState('');
  const [lieuNaissance, setLieuNaissance] = useState('');
  const [nationalite, setNationalite] = useState('Congolaise');
  const [etatCivil, setEtatCivil] = useState('');
  const [nombreEnfants, setNombreEnfants] = useState('');
  const [search, setSearch] = useState('');
  const [staffPage, setStaffPage] = useState(1);
  const staffPageSize = 20;
  const [editing, setEditing] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [activeSection, setActiveSection] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadStaff() {
    setLoading(true);
    setError('');
    const { data, error: loadError } = await supabase.from('staff')
      .select('id,matricule,nom,post_nom,prenom,sexe,date_naissance,telephone,email,adresse,fonction,academic_grade,domaine_specialisation,type_engagement,date_prise_service,statut,created_at')
      .eq('school_uuid', profile.school_id).order('nom');
    if (loadError) setError('Chargement du personnel impossible : ' + loadError.message);
    else {
      let rows = data || [];
      if (canEdit && rows.length) {
        const { data: privateRows, error: privateError } = await supabase.from('staff_private_details')
          .select('staff_id,lieu_naissance,nationalite,etat_civil,nombre_enfants_biologiques')
          .eq('school_uuid', profile.school_id);
        if (privateError) setError('Fiches confidentielles : ' + privateError.message);
        else {
          const privateById = new Map((privateRows || []).map(item => [item.staff_id, item]));
          rows = rows.map(person => ({...person, ...(privateById.get(person.id) || {})}));
        }
      }
      setStaff(rows);
    }
    setLoading(false);
  }

  useEffect(() => { loadStaff(); }, []);

  function clearForm() {
    setNom(''); setPostNom(''); setPrenom(''); setSexe('');
    setDateNaissance(''); setTelephone(''); setEmail(''); setAdresse('');
    setFonction('enseignant'); setTypeEngagement('permanent');
    setDatePriseService(''); setStatut('actif'); setAcademicGrade('');
    setDomaineSpecialisation(''); setLieuNaissance(''); setNationalite('Congolaise');
    setEtatCivil(''); setNombreEnfants(''); setEditing(null);
  }

  function editStaff(person) {
    setActiveSection('register');
    setEditing(person);
    setNom(person.nom || ''); setPostNom(person.post_nom || '');
    setPrenom(person.prenom || ''); setSexe(person.sexe || '');
    setDateNaissance(person.date_naissance || '');
    setTelephone(person.telephone || ''); setEmail(person.email || '');
    setAdresse(person.adresse || ''); setFonction(person.fonction || 'enseignant');
    setAcademicGrade(person.academic_grade || '');
    setDomaineSpecialisation(person.domaine_specialisation || '');
    setLieuNaissance(person.lieu_naissance || '');
    setNationalite(person.nationalite || 'Congolaise');
    setEtatCivil(person.etat_civil || '');
    setNombreEnfants(person.nombre_enfants_biologiques == null ? '' : String(person.nombre_enfants_biologiques));
    setTypeEngagement(person.type_engagement || 'permanent');
    setDatePriseService(person.date_prise_service || '');
    setStatut(person.statut || 'actif');
    setError(''); setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveStaff(e) {
    e.preventDefault();
    if (!canCreate) return;
    if (!nom.trim()) { setError('Le nom est obligatoire.'); return; }
    setSaving(true); setError(''); setNotice('');
    const values = {
      nom: nom.trim(), post_nom: postNom.trim() || null,
      prenom: prenom.trim() || null, sexe: sexe || null,
      date_naissance: dateNaissance || null, telephone: telephone.trim() || null,
      email: email.trim() || null, adresse: adresse.trim() || null,
      fonction, academic_grade: academicGrade.trim() || null,
      domaine_specialisation: domaineSpecialisation.trim() || null,
      type_engagement: typeEngagement, date_prise_service: datePriseService || null, statut
    };
    let result;
    if (editing) {
      result = await supabase.from('staff').update(values)
        .eq('id', editing.id).eq('school_uuid', profile.school_id);
    } else {
      result = await supabase.from('staff').insert({
        ...values, school_uuid: profile.school_id,
        matricule: 'PER-' + Date.now().toString().slice(-8)
      }).select('id').single();
    }
    if (result.error) setError('Enregistrement impossible : ' + result.error.message);
    else {
      const staffId = editing ? editing.id : result.data?.id;
      const privateValues = {
        staff_id: staffId, school_uuid: profile.school_id,
        lieu_naissance: lieuNaissance.trim() || null,
        nationalite: nationalite.trim() || null,
        etat_civil: etatCivil || null,
        nombre_enfants_biologiques: nombreEnfants === '' ? null : Number(nombreEnfants),
        updated_at: new Date().toISOString()
      };
      const { error: privateError } = await supabase.from('staff_private_details').upsert(privateValues, {onConflict:'staff_id'});
      if (privateError) setError('Fiche professionnelle enregistrée, mais les informations confidentielles n’ont pas été enregistrées : ' + privateError.message);
      else {
        setNotice(editing ? 'Fiche du personnel modifiée avec succès.' : 'Membre du personnel enregistré avec succès.');
        clearForm();
        await loadStaff();
      }
    }
    setSaving(false);
  }

  const filtered = staff.filter(person =>
    [person.nom, person.post_nom, person.prenom, person.matricule, person.telephone, person.fonction]
      .filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase())
  );
  const staffPageCount = Math.max(1, Math.ceil(filtered.length / staffPageSize));
  const visibleStaff = filtered.slice((Math.min(staffPage, staffPageCount)-1)*staffPageSize, Math.min(staffPage, staffPageCount)*staffPageSize);
  function printStaffList(rows, includePrivate = false) {
    const esc = value => String(value ?? '—').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const popup = window.open('', '_blank');
    if (!popup) { alert('Autorisez les fenêtres contextuelles pour imprimer.'); return; }
    const body = rows.map(person => `<tr><td>${esc(person.matricule)}</td><td>${esc([person.nom,person.post_nom,person.prenom].filter(Boolean).join(' '))}</td><td>${esc(functionLabel(person.fonction))}</td><td>${esc(person.academic_grade)}</td><td>${esc(person.domaine_specialisation)}</td><td>${canEdit ? esc(person.telephone) : '—'}</td><td>${esc(person.statut)}</td></tr>`).join('');
    popup.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Liste du personnel</title><style>@page{size:A4 landscape;margin:12mm}body{font-family:Arial,sans-serif;color:#172b4d}h1,h2{text-align:center}p{font-size:12px}table{width:100%;border-collapse:collapse;font-size:10px}th,td{border:1px solid #9aa9bb;padding:6px;text-align:left}th{background:#eaf2fb}.sign{display:flex;justify-content:space-between;margin-top:45px}.sign div{width:40%;text-align:center}</style></head><body><header style="display:flex;align-items:center;justify-content:center;gap:14px"><img src="${esc(getActiveSchoolPrintLogo())}" style="width:58px;height:58px;object-fit:contain;${getActiveSchoolPrintLogo()?'':'display:none'}"><h1>${esc(profile.school_name || 'Établissement scolaire')}</h1></header><h2>LISTE NOMINATIVE DU PERSONNEL</h2><p>Année scolaire : ____________ · Généré le : ${new Date().toLocaleDateString('fr-FR')} · Effectif : ${rows.length}</p><table><thead><tr><th>Matricule</th><th>Nom complet</th><th>Fonction</th><th>Grade / diplôme</th><th>Domaine</th><th>Téléphone</th><th>Statut</th></tr></thead><tbody>${body}</tbody></table><div class="sign"><div>Le Chef d’établissement<br><br><br>Nom, signature et cachet</div><div>Le responsable administratif<br><br><br>Nom et signature</div></div><script>window.onload=()=>window.print()</script></body></html>`);
    popup.document.close();
  }

  function printStaffCard(person) {
    const esc = value => String(value ?? 'Non renseigné').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const popup = window.open('', '_blank');
    if (!popup) { alert('Autorisez les fenêtres contextuelles pour imprimer.'); return; }
    const fields = [
      ['Matricule',person.matricule],['Nom',person.nom],['Post-nom',person.post_nom],['Prénom',person.prenom],
      ['Sexe',person.sexe==='M'?'Masculin':person.sexe==='F'?'Féminin':null],['Date de naissance',person.date_naissance],
      ['Lieu de naissance',person.lieu_naissance],['Nationalité',person.nationalite],['État civil',person.etat_civil],
      ['Enfants biologiques',person.nombre_enfants_biologiques],['Téléphone',person.telephone],['E-mail',person.email],
      ['Adresse',person.adresse],['Fonction',functionLabel(person.fonction)],['Grade / diplôme',person.academic_grade],
      ['Domaine de spécialisation',person.domaine_specialisation],['Engagement',person.type_engagement],
      ['Date de prise de service',person.date_prise_service],['Statut',person.statut]
    ];
    popup.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Fiche du personnel</title><style>@page{size:A4 portrait;margin:18mm}body{font-family:Arial,sans-serif;color:#172b4d}h1,h2{text-align:center}.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.item{border-bottom:1px solid #d5deea;padding:7px}.label{font-size:10px;color:#64748b}.value{font-weight:600;margin-top:3px}.sign{display:flex;justify-content:space-between;margin-top:55px}.sign div{width:40%;text-align:center}</style></head><body><header style="display:flex;align-items:center;justify-content:center;gap:14px"><img src="${esc(getActiveSchoolPrintLogo())}" style="width:58px;height:58px;object-fit:contain;${getActiveSchoolPrintLogo()?'':'display:none'}"><h1>${esc(profile.school_name || 'Établissement scolaire')}</h1></header><h2>FICHE INDIVIDUELLE DU PERSONNEL</h2><p>Date d’édition : ${new Date().toLocaleDateString('fr-FR')}</p><div class="grid">${fields.map(([label,value])=>`<div class="item"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div></div>`).join('')}</div><div class="sign"><div>Le membre du personnel<br><br>Signature</div><div>Le Chef d’établissement<br><br>Signature et cachet</div></div><script>window.onload=()=>window.print()</script></body></html>`);
    popup.document.close();
  }

  const functionLabel = value => ({
    chef_etablissement: 'Chef d’établissement',
    directeur_etudes: 'Directeur des études',
    charge_discipline: 'Chargé de discipline',
    enseignant: 'Enseignant',
    comptable: 'Comptable',
    percepteur: 'Percepteur',
    secretaire: 'Secrétaire',
    autre: 'Autre'
  }[value] || value);

  return (
    <section style={styles.panel}>
      <div style={styles.panelTitle}>
        <div><h2>Gestion des enseignants et du personnel</h2>
          <p>Fiches administratives de tous les membres du personnel. L’engagement officiel relève du Chef d’établissement.</p></div>
        <button type="button" onClick={loadStaff} style={styles.secondaryButton}><RefreshCw size={16} /> Actualiser</button>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:10,margin:'18px 0'}}>
        <button type="button" onClick={()=>{setActiveSection(activeSection==='register'?'':'register');setSelectedStaff(null);}} style={{...styles.secondaryButton,textAlign:'left',padding:14,border:activeSection==='register'?'2px solid #2563eb':'1px solid #dbe4f0',background:activeSection==='register'?'#eff6ff':'#fff',color:'#172b4d'}}><strong>1. Enregistrement du personnel</strong><span style={{display:'block',fontSize:12,marginTop:4}}>Ouvrir le formulaire d’enregistrement</span></button>
        <button type="button" onClick={()=>setActiveSection(activeSection==='list'?'':'list')} style={{...styles.secondaryButton,textAlign:'left',padding:14,border:activeSection==='list'?'2px solid #2563eb':'1px solid #dbe4f0',background:activeSection==='list'?'#eff6ff':'#fff',color:'#172b4d'}}><strong>2. Liste des personnes enregistrées ({staff.length})</strong><span style={{display:'block',fontSize:12,marginTop:4}}>Consulter les fiches du personnel</span></button>
      </div>
      <div hidden={activeSection !== 'register'}>
      {canCreate ? <form onSubmit={saveStaff}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap'}}>
          <h3 style={{margin:0}}>{editing ? 'Modifier la fiche du personnel' : 'Enregistrer un membre du personnel'}</h3>
          <button type="button" onClick={()=>{clearForm();setActiveSection('');setError('');setNotice('');setSelectedStaff(null);}} style={styles.secondaryButton}>Fermer</button>
        </div>
        <div style={styles.formGrid}>
          <div style={styles.field}><label style={styles.label}>Nom *</label><input style={styles.textInput} value={nom} onChange={e=>setNom(e.target.value)} required /></div>
          <div style={styles.field}><label style={styles.label}>Post-nom</label><input style={styles.textInput} value={postNom} onChange={e=>setPostNom(e.target.value)} /></div>
          <div style={styles.field}><label style={styles.label}>Prénom</label><input style={styles.textInput} value={prenom} onChange={e=>setPrenom(e.target.value)} /></div>
          <div style={styles.field}><label style={styles.label}>Sexe</label><select style={styles.textInput} value={sexe} onChange={e=>setSexe(e.target.value)}><option value="">Choisir</option><option value="M">Masculin</option><option value="F">Féminin</option></select></div>
          <div style={styles.field}><label style={styles.label}>Date de naissance</label><input type="date" style={styles.textInput} value={dateNaissance} onChange={e=>setDateNaissance(e.target.value)} /></div>
          <div style={styles.field}><label style={styles.label}>Lieu de naissance</label><input style={styles.textInput} value={lieuNaissance} onChange={e=>setLieuNaissance(e.target.value)} /></div>
          <div style={styles.field}><label style={styles.label}>Nationalité</label><input style={styles.textInput} value={nationalite} onChange={e=>setNationalite(e.target.value)} /></div>
          <div style={styles.field}><label style={styles.label}>État civil</label><select style={styles.textInput} value={etatCivil} onChange={e=>setEtatCivil(e.target.value)}><option value="">Choisir</option><option value="celibataire">Célibataire</option><option value="marie">Marié(e)</option><option value="divorce">Divorcé(e)</option><option value="veuf">Veuf / Veuve</option><option value="autre">Autre</option></select></div>
          <div style={styles.field}><label style={styles.label}>Nombre d’enfants biologiques</label><input type="number" min="0" step="1" style={styles.textInput} value={nombreEnfants} onChange={e=>setNombreEnfants(e.target.value)} /></div>
          <div style={styles.field}><label style={styles.label}>Téléphone</label><input style={styles.textInput} value={telephone} onChange={e=>setTelephone(e.target.value)} /></div>
          <div style={styles.field}><label style={styles.label}>Adresse e-mail</label><input type="email" style={styles.textInput} value={email} onChange={e=>setEmail(e.target.value)} /></div>
          <div style={styles.field}><label style={styles.label}>Adresse / quartier</label><input style={styles.textInput} value={adresse} onChange={e=>setAdresse(e.target.value)} /></div>
          {canEdit ? <div style={styles.field}><label style={styles.label}>Fonction *</label><select style={styles.textInput} value={fonction} onChange={e=>setFonction(e.target.value)}><option value="enseignant">Enseignant</option>
              <option value="directeur_etudes">Directeur des études</option><option value="chef_etablissement">Chef d’établissement</option><option value="charge_discipline">Chargé de discipline</option><option value="comptable">Comptable</option><option value="percepteur">Percepteur</option><option value="secretaire">Secrétaire</option><option value="autre">Autre</option></select></div> : <div style={styles.field}><label style={styles.label}>Fonction</label><input style={styles.textInput} value="Enseignant" disabled /></div>}
          {<div style={styles.field}><label style={styles.label}>Grade académique / diplôme</label><select style={styles.textInput} value={academicGrade} onChange={e=>setAcademicGrade(e.target.value)}><option value="">Choisir le diplôme</option>{academicGrade && !['Diplôme d’État','Gradué','Licencié'].includes(academicGrade) && <option value={academicGrade}>{academicGrade}</option>}<option value="Diplôme d’État">Diplôme d’État</option><option value="Gradué">Gradué</option><option value="Licencié">Licencié</option></select></div>}
          <div style={styles.field}><label style={styles.label}>Domaine de spécialisation</label><input style={styles.textInput} value={domaineSpecialisation} onChange={e=>setDomaineSpecialisation(e.target.value)} placeholder="Ex. Mathématiques, Sciences infirmières..." /></div>
          <div style={styles.field}><label style={styles.label}>Type d’engagement</label><select style={styles.textInput} value={typeEngagement} onChange={e=>setTypeEngagement(e.target.value)}><option value="permanent">Permanent</option><option value="temporaire">Temporaire</option><option value="journalier">Journalier</option></select></div>
          <div style={styles.field}><label style={styles.label}>Date de prise de service</label><input type="date" style={styles.textInput} value={datePriseService} onChange={e=>setDatePriseService(e.target.value)} /></div>
          <div style={styles.field}><label style={styles.label}>Statut</label><select style={styles.textInput} value={statut} onChange={e=>setStatut(e.target.value)}><option value="actif">Actif</option><option value="suspendu">Suspendu</option><option value="sorti">Sorti de l’établissement</option></select></div>
        </div>
        {error && <p style={styles.error}>{error}</p>}
        {notice && <p style={styles.notice}><CheckCircle2 size={17} /> {notice}</p>}
        <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:12}}>
          <button type="submit" disabled={saving} style={styles.primaryButton}>{saving ? <LoaderCircle size={18}/> : <Plus size={18}/>} {saving ? 'Enregistrement...' : editing ? 'Enregistrer les modifications' : 'Enregistrer le membre du personnel'}</button>
          <button type="button" disabled={saving} onClick={()=>{clearForm();setError('');setNotice('');}} style={styles.secondaryButton}>Annuler / Effacer</button>
        </div>
      </form> : <div style={styles.note}>Consultation uniquement : le chef d’établissement gère les fiches du personnel.</div>}
      </div>
      <div hidden={activeSection !== 'list'}>
      {!selectedStaff && <>
      <div style={{...styles.panelTitle, marginTop:24}}>
        <div><h3>Liste du personnel</h3><p>{staff.length} membre(s) enregistré(s).</p></div>
        <button type="button" onClick={()=>printStaffList(filtered, profile.role==='chef_etablissement')} style={styles.secondaryButton}>Imprimer la liste</button>
      </div>
      <div style={styles.field}><label style={styles.label}>Rechercher par nom, matricule, téléphone ou fonction</label><input style={styles.textInput} value={search} onChange={e=>{setSearch(e.target.value);setStaffPage(1);}} placeholder="Saisir un nom ou un matricule..." /></div>
      {loading ? <p style={styles.muted}>Chargement...</p> : filtered.length === 0 ? <div style={styles.empty}>Aucun membre du personnel trouvé.</div> : <>
        <div style={{overflowX:'auto',marginTop:12,border:'1px solid #dbe4f0',borderRadius:9}}>
          <table style={{width:'100%',borderCollapse:'collapse',minWidth:650,fontSize:13}}>
            <thead><tr style={{background:'#eaf2fb',textAlign:'left'}}>{['Matricule','Nom complet','Fonction','Grade / diplôme','Téléphone','Statut','Action'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd8e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
            <tbody>{visibleStaff.map(person=><tr key={person.id}>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f7'}}>{person.matricule||'—'}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f7',fontWeight:650}}>{[person.nom,person.post_nom,person.prenom].filter(Boolean).join(' ')}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f7'}}>{functionLabel(person.fonction)}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f7'}}>{person.academic_grade||'—'}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f7'}}>{canEdit?person.telephone||'—':'—'}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f7',whiteSpace:'nowrap'}}>{person.statut==='actif'?'Actif':person.statut==='suspendu'?'Suspendu':'Sorti'}</td>
              <td style={{padding:'6px',borderBottom:'1px solid #edf1f7'}}><button type="button" onClick={()=>setSelectedStaff(person)} style={styles.secondaryButton}>Ouvrir</button></td>
            </tr>)}</tbody>
          </table>
        </div>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap',marginTop:10}}>
          <small style={styles.planDescription}>{filtered.length} membre(s) · Page {Math.min(staffPage,staffPageCount)} / {staffPageCount} · 20 par page</small>
          <div style={{display:'flex',gap:7}}><button type="button" disabled={staffPage<=1} onClick={()=>setStaffPage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type="button" disabled={staffPage>=staffPageCount} onClick={()=>setStaffPage(p=>Math.min(staffPageCount,p+1))} style={styles.secondaryButton}>Suivant</button></div>
        </div>
      </>}
      </>}
      {selectedStaff && (
        <article style={{...styles.planCard,marginTop:16,border:'2px solid #2563eb',background:'#f8fbff'}}>
          <div style={styles.panelTitle}>
            <div><h3 style={{margin:'0 0 5px'}}>{[selectedStaff.nom,selectedStaff.post_nom,selectedStaff.prenom].filter(Boolean).join(' ')}</h3><p style={styles.planDescription}>{selectedStaff.matricule} · {functionLabel(selectedStaff.fonction)}</p></div>
            <button type="button" onClick={()=>setSelectedStaff(null)} style={styles.secondaryButton}>← Retour à la liste</button>
          </div>
          <div style={styles.formGrid}>
            {canEdit && <>
            <div><strong>Sexe</strong><p style={styles.planDescription}>{selectedStaff.sexe==='M'?'Masculin':selectedStaff.sexe==='F'?'Féminin':'Non renseigné'}</p></div>
            <div><strong>Date de naissance</strong><p style={styles.planDescription}>{selectedStaff.date_naissance || 'Non renseignée'}</p></div>
            <div><strong>Lieu de naissance</strong><p style={styles.planDescription}>{selectedStaff.lieu_naissance || 'Non renseigné'}</p></div>
            <div><strong>Nationalité</strong><p style={styles.planDescription}>{selectedStaff.nationalite || 'Non renseignée'}</p></div>
            <div><strong>État civil</strong><p style={styles.planDescription}>{selectedStaff.etat_civil || 'Non renseigné'}</p></div>
            <div><strong>Enfants biologiques</strong><p style={styles.planDescription}>{selectedStaff.nombre_enfants_biologiques ?? 'Non renseigné'}</p></div>
            <div><strong>Téléphone</strong><p style={styles.planDescription}>{selectedStaff.telephone || 'Non renseigné'}</p></div>
            <div><strong>E-mail</strong><p style={styles.planDescription}>{selectedStaff.email || 'Non renseigné'}</p></div>
            <div><strong>Adresse / quartier</strong><p style={styles.planDescription}>{selectedStaff.adresse || 'Non renseignée'}</p></div>
          </>}
            <div><strong>Grade académique</strong><p style={styles.planDescription}>{selectedStaff.academic_grade || 'Non renseigné'}</p></div>
            <div><strong>Type d’engagement</strong><p style={styles.planDescription}>{selectedStaff.type_engagement || 'Permanent'}</p></div>
            <div><strong>Date de prise de service</strong><p style={styles.planDescription}>{selectedStaff.date_prise_service || 'Non renseignée'}</p></div>
            <div><strong>Statut</strong><p style={styles.planDescription}>{selectedStaff.statut==='actif'?'Actif':selectedStaff.statut==='suspendu'?'Suspendu':'Sorti de l’établissement'}</p></div>
          </div>
          {canEdit && <><button type="button" onClick={()=>printStaffCard(selectedStaff)} style={styles.secondaryButton}>Imprimer la fiche individuelle</button><button type="button" onClick={()=>editStaff(selectedStaff)} style={styles.primaryButton}><Pencil size={15}/> Modifier la fiche du personnel</button></>}
        </article>
      )}
      </div>
    </section>
  );
}

function RecruitmentRequestReview({ profile }) {
  const [requests, setRequests] = useState([]);
  const [userId, setUserId] = useState('');
  const [notes, setNotes] = useState({});
  const [requestSearch, setRequestSearch] = useState('');
  const [requestPage, setRequestPage] = useState(1);
  const [expandedRequest, setExpandedRequest] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadRequests() {
    setLoading(true); setError('');
    const [{ data: authData }, result] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('teacher_recruitment_requests').select('id,candidate_name,subject_or_specialty,reason,status,created_at')
        .eq('school_uuid', profile.school_id).order('created_at', { ascending: false })
    ]);
    if (authData?.user) setUserId(authData.user.id);
    if (result.error) setError('Chargement des demandes impossible : ' + result.error.message);
    else setRequests(result.data || []);
    setLoading(false);
  }
  useEffect(() => { loadRequests(); }, []);

  const filteredRequests = requests.filter(row => [row.candidate_name,row.subject_or_specialty,row.reason,row.status].filter(Boolean).join(' ').toLocaleLowerCase('fr').includes(requestSearch.trim().toLocaleLowerCase('fr')));
  const requestPageSize = 20;
  const requestPageCount = Math.max(1,Math.ceil(filteredRequests.length/requestPageSize));
  const safeRequestPage = Math.min(requestPage,requestPageCount);
  const visibleRequests = filteredRequests.slice((safeRequestPage-1)*requestPageSize,safeRequestPage*requestPageSize);

  async function decide(id, status) {
    if (!userId) return;
    setError(''); setNotice('');
    const { error: updateError } = await supabase.from('teacher_recruitment_requests').update({
      status, reviewed_by: userId, reviewed_at: new Date().toISOString(),
      decision_note: notes[id]?.trim() || null
    }).eq('id', id).eq('school_uuid', profile.school_id);
    if (updateError) setError('Décision impossible : ' + updateError.message);
    else { setNotice(status === 'approved' ? 'Demande approuvée. Le Chef d’établissement peut maintenant créer la fiche et formaliser l’engagement.' : 'Demande refusée.'); await loadRequests(); }
  }

  return (
    <section style={{...styles.panel,marginTop:18}}>
      <div style={styles.panelTitle}><div><h2>Demandes de recrutement</h2><p>Décidez des propositions transmises par le Directeur des études.</p></div><button type="button" onClick={loadRequests} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
      {error && <p style={styles.error}>{error}</p>}{notice && <p style={styles.notice}><CheckCircle2 size={17}/> {notice}</p>}
      <div style={{...styles.field,marginTop:12}}><label style={styles.label}>Rechercher une demande</label><input style={styles.textInput} value={requestSearch} onChange={e=>{setRequestSearch(e.target.value);setRequestPage(1);setExpandedRequest('');}} placeholder="Nom, spécialité, motif ou statut..."/></div>
      {loading ? <p style={styles.muted}>Chargement...</p> : !filteredRequests.length ? <div style={styles.empty}>Aucune demande reçue ou correspondante à la recherche.</div> : <>
        <div style={{overflowX:'auto',border:'1px solid #dbe4f0',borderRadius:9,marginTop:12}}>
          <table style={{width:'100%',borderCollapse:'collapse',minWidth:620,fontSize:13}}>
            <thead><tr style={{background:'#eaf2fb',textAlign:'left'}}>{['Candidat','Spécialité','Date','Statut','Détail'].map(h=><th key={h} style={{padding:9,borderBottom:'1px solid #cbd8e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
            <tbody>{visibleRequests.map(r=>{const opened=expandedRequest===String(r.id);const statusText=r.status==='approved'?'Approuvée':r.status==='rejected'?'Refusée':'En attente';return <React.Fragment key={r.id}>
              <tr><td style={{padding:9,borderBottom:'1px solid #edf1f7',fontWeight:650}}>{r.candidate_name}</td><td style={{padding:9,borderBottom:'1px solid #edf1f7'}}>{r.subject_or_specialty||'—'}</td><td style={{padding:9,borderBottom:'1px solid #edf1f7',whiteSpace:'nowrap'}}>{r.created_at?new Date(r.created_at).toLocaleDateString('fr-FR'):'—'}</td><td style={{padding:9,borderBottom:'1px solid #edf1f7',whiteSpace:'nowrap'}}><span style={r.status==='approved'?styles.activeBadge:r.status==='pending'?styles.pendingBadge:styles.inactiveBadge}>{statusText}</span></td><td style={{padding:7,borderBottom:'1px solid #edf1f7'}}><button type="button" style={styles.secondaryButton} onClick={()=>setExpandedRequest(opened?'':String(r.id))}>{opened?'Fermer':'Ouvrir'}</button></td></tr>
              {opened&&<tr><td colSpan={5} style={{padding:12,background:'#f8fafc',borderBottom:'1px solid #edf1f7'}}><strong>Motif :</strong> {r.reason||'Non précisé'}
                {r.status==='pending'&&<><div style={{...styles.field,marginTop:10}}><label style={styles.label}>Observation (facultative)</label><input style={styles.textInput} value={notes[r.id]||''} onChange={e=>setNotes(prev=>({...prev,[r.id]:e.target.value}))} placeholder="Motif de la décision"/></div><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" onClick={()=>decide(r.id,'approved')} style={styles.primaryButton}>Approuver la demande</button><button type="button" onClick={()=>decide(r.id,'rejected')} style={styles.secondaryButton}>Refuser</button></div></>}
              </td></tr>}</React.Fragment>;})}</tbody>
          </table>
        </div>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap',marginTop:10}}><small style={styles.planDescription}>{filteredRequests.length} demande(s) · Page {safeRequestPage} / {requestPageCount} · 20 par page</small><div style={{display:'flex',gap:7}}><button type="button" disabled={safeRequestPage<=1} onClick={()=>setRequestPage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type="button" disabled={safeRequestPage>=requestPageCount} onClick={()=>setRequestPage(p=>Math.min(requestPageCount,p+1))} style={styles.secondaryButton}>Suivant</button></div></div>
      </>}
    </section>
  );
}


function printParentConvocation({schoolName,student,className,incidentDate,motif,date,time,location}) {
  const esc=value=>String(value??'—').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const popup=window.open('','_blank');
  if(!popup){alert('Autorisez les fenêtres contextuelles pour imprimer la convocation.');return;}
  popup.document.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Convocation des parents</title><style>@page{size:A4 portrait;margin:22mm}body{font-family:Arial,sans-serif;color:#172b4d;font-size:14px;line-height:1.65}h1{text-align:center;font-size:20px;margin:0 0 6px}h2{text-align:center;font-size:17px;margin:25px 0}p{margin:14px 0}.right{text-align:right}.motif{border:1px solid #cbd5e1;padding:12px;margin:12px 0}.sign{margin-top:55px;display:flex;justify-content:space-between}.sign div{width:40%;text-align:center}</style></head><body><header style="display:flex;align-items:center;justify-content:center;gap:14px"><img src="'+esc(getActiveSchoolPrintLogo())+'" style="width:58px;height:58px;object-fit:contain;'+(getActiveSchoolPrintLogo()?'':'display:none')+'"><h1>'+esc(schoolName)+'</h1></header><p class="right">Date : '+new Date().toLocaleDateString('fr-FR')+'</p><h2>CONVOCATION DES PARENTS / RESPONSABLES</h2><p>Madame, Monsieur le parent ou responsable de l’élève <strong>'+esc(student)+'</strong>, inscrit(e) en classe de <strong>'+esc(className)+'</strong>,</p><p>La direction de l’établissement vous prie de bien vouloir vous présenter pour un entretien concernant la situation disciplinaire de votre enfant.</p><p><strong>Motif de la convocation :</strong></p><div class="motif">'+esc(motif)+'</div><p>La rencontre est fixée au <strong>'+esc(date?new Date(date+'T00:00:00').toLocaleDateString('fr-FR'):'à convenir')+'</strong> à <strong>'+esc(time?String(time).slice(0,5):'heure à convenir')+'</strong>, au <strong>'+esc(location||'bureau de la direction')+'</strong>.</p><p>Nous vous remercions de votre disponibilité et de votre collaboration pour accompagner l’élève.</p><p>Veuillez agréer, Madame, Monsieur, nos salutations distinguées.</p><div class="sign"><div>Le Chargé de discipline<br><br><br>Nom et signature</div><div>La Direction<br><br><br>Nom, signature et cachet</div></div><script>window.onload=()=>window.print()<\/script></body></html>');
  popup.document.close();
}

function StudentAttendanceWorkspace({ profile }) {
  const [classes,setClasses] = useState([]);
  const [classId,setClassId] = useState('');
  const [attendanceDate,setAttendanceDate] = useState(new Date().toISOString().slice(0,10));
  const [students,setStudents] = useState([]);
  const [marks,setMarks] = useState({});
  const [attendanceSearch,setAttendanceSearch] = useState('');
  const [attendanceFilter,setAttendanceFilter] = useState('all');
  const [attendancePage,setAttendancePage] = useState(1);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [calendarEvents,setCalendarEvents] = useState([]);
  const [calendarLoaded,setCalendarLoaded] = useState(false);

  function closureForDate(date) {
    const d=new Date(date+'T00:00:00');
    if(d.getDay()===0) return 'Dimanche : aucun appel scolaire à enregistrer.';
    const event=calendarEvents.find(x=>date>=x.start_date&&date<=x.end_date&&['holiday','vacation','school_closure'].includes(x.event_type));
    return event ? event.title+' : le registre d’appel est suspendu.' : '';
  }
  async function loadCalendar() {
    const [national,local]=await Promise.all([
      supabase.from('school_calendar_events').select('title,event_type,start_date,end_date').is('school_uuid',null),
      supabase.from('school_calendar_events').select('title,event_type,start_date,end_date').eq('school_uuid',profile.school_id)
    ]);
    if(national.error||local.error){setError('Calendrier scolaire indisponible : '+(national.error||local.error).message);setCalendarLoaded(false);return;}
    setCalendarEvents([...(national.data||[]),...(local.data||[])]);setCalendarLoaded(true);
  }
  async function loadClasses() {
    setLoading(true); setError(''); setNotice('');
    await loadCalendar();
    let ids = [];
    if (profile.role === 'charge_discipline') {
      const {data,error:classError} = await supabase.from('classes')
        .select('id,name,level_type,grade,section,option').eq('school_uuid',profile.school_id)
        .in('level_type',['secondaire','education_base']).order('name');
      if (classError) {setError(classError.message);setLoading(false);return;}
      const rows=data||[]; setClasses(rows);
      const next=rows.some(x=>String(x.id)===String(classId))?String(classId):(rows[0]?String(rows[0].id):'');
      setClassId(next);
      if(next) await loadRoster(next);
      else {setStudents([]);setMarks({});}
      setLoading(false); return;
    }
    const {data:staffRows,error:staffError}=await teacherStaffQuery(profile,'id');
    if(staffError||!staffRows?.length||staffRows.length!==1) {
      setError(staffError?.message||'Votre fiche enseignant active n’est pas reliée à ce compte. Contactez la direction.');
      setLoading(false);return;
    }
    const {data:assignments,error:assignmentError}=await supabase.from('teacher_assignments')
      .select('class_id').eq('school_uuid',profile.school_id).eq('staff_id',staffRows[0].id).eq('is_active',true);
    if(assignmentError){setError(assignmentError.message);setLoading(false);return;}
    ids=[...new Set((assignments||[]).map(x=>x.class_id))];
    if(!ids.length){setClasses([]);setStudents([]);setMarks({});setClassId('');setLoading(false);return;}
    const {data:rows,error:classError}=await supabase.from('classes').select('id,name,level_type,grade,section,option')
      .eq('school_uuid',profile.school_id).in('id',ids).eq('level_type','primaire').order('name');
    if(classError){setError(classError.message);setLoading(false);return;}
    const available=rows||[];setClasses(available);
    const next=available.some(x=>String(x.id)===String(classId))?String(classId):(available[0]?String(available[0].id):'');
    setClassId(next);
    if(next) await loadRoster(next); else {setStudents([]);setMarks({});}
    setLoading(false);
  }

  async function loadRoster(id) {
    setError('');setNotice('');
    const {data:enrollments,error:enrollmentError}=await supabase.from('enrollments').select('student_id')
      .eq('school_uuid',profile.school_id).eq('class_id',Number(id)).eq('status','inscrit');
    if(enrollmentError){setError(enrollmentError.message);setStudents([]);return;}
    const ids=[...new Set((enrollments||[]).map(x=>x.student_id))];
    if(!ids.length){setStudents([]);setMarks({});return;}
    const [studentsResult,attendanceResult]=await Promise.all([
      supabase.from('students').select('id,matricule,nom,post_nom,prenom').eq('school_uuid',profile.school_id).in('id',ids).order('nom').order('post_nom').order('prenom'),
      supabase.from('student_attendance_records').select('student_id,status,note').eq('school_uuid',profile.school_id).eq('class_id',Number(id)).eq('attendance_date',attendanceDate)
    ]);
    if(studentsResult.error||attendanceResult.error){setError((studentsResult.error||attendanceResult.error).message);setStudents([]);return;}
    const rows=studentsResult.data||[];setStudents(rows);
    const saved=Object.fromEntries((attendanceResult.data||[]).map(x=>[String(x.student_id),{status:x.status,note:x.note||''}]));
    setMarks(Object.fromEntries(rows.map(st=>[String(st.id),saved[String(st.id)]||{status:'present',note:''}])));
  }

  useEffect(()=>{loadClasses();},[profile.id,profile.school_id,profile.role]);
  useEffect(()=>{if(classId)loadRoster(classId);},[classId,attendanceDate]);
  const selectedClass=classes.find(x=>String(x.id)===String(classId));
  const changeMark=(id,key,value)=>setMarks(old=>({...old,[String(id)]:{...(old[String(id)]||{status:'present',note:''}),[key]:value}}));
  const count=status=>students.filter(st=>(marks[String(st.id)]?.status||'present')===status).length;
  const attendancePageSize=25;
  const filteredAttendanceStudents=students.filter(st=>{
    const fullName=[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ');
    const query=attendanceSearch.trim().toLocaleLowerCase('fr-FR');
    const matchesSearch=!query||[fullName,st.matricule].some(value=>String(value||'').toLocaleLowerCase('fr-FR').includes(query));
    const status=marks[String(st.id)]?.status||'present';
    return matchesSearch&&(attendanceFilter==='all'||status===attendanceFilter);
  });
  const attendancePageCount=Math.max(1,Math.ceil(filteredAttendanceStudents.length/attendancePageSize));
  const safeAttendancePage=Math.min(attendancePage,attendancePageCount);
  const attendancePageRows=filteredAttendanceStudents.slice((safeAttendancePage-1)*attendancePageSize,safeAttendancePage*attendancePageSize);
  const printAttendanceReport=()=>{
    const rows=filteredAttendanceStudents.map((st,index)=>[index+1,st.matricule||'—',[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' '),({present:'Présent',absent:'Absent',late:'En retard',excused:'Absence justifiée'})[marks[String(st.id)]?.status||'present'],marks[String(st.id)]?.note||'—']);
    printWorkspaceReport({schoolName:document.querySelector('.mrpen-hero-school-name')?.textContent?.trim()||'Établissement scolaire',title:'REGISTRE D’APPEL',subtitle:(selectedClass?.name||'Classe')+' · '+new Date(attendanceDate+'T12:00:00').toLocaleDateString('fr-FR')+' · '+filteredAttendanceStudents.length+' élève(s) filtré(s)',headers:['N°','Matricule','Nom complet','Présence','Observation'],rows,orientation:'landscape',signatureBlocks:['Enseignant / Responsable de l’appel','Chef d’établissement']});
  };

  async function saveAttendance() {
    const closure=closureForDate(attendanceDate);
    if(closure){setError(closure);return;}
    if(!classId||!students.length){setError('Choisissez une classe contenant des élèves inscrits.');return;}
    setSaving(true);setError('');setNotice('');
    const rows=students.map(st=>({school_uuid:profile.school_id,class_id:Number(classId),student_id:st.id,
      attendance_date:attendanceDate,status:marks[String(st.id)]?.status||'present',
      note:(marks[String(st.id)]?.note||'').trim()||null,recorded_by:profile.id}));
    const {error:saveError}=await supabase.from('student_attendance_records')
      .upsert(rows,{onConflict:'school_uuid,class_id,student_id,attendance_date'});
    if(saveError)setError(saveError.message);
    else setNotice('Appel enregistré pour '+students.length+' élève(s).');
    setSaving(false);
  }

  return <div>
    <div className={styles.panelTitle}><div><h2>Registre d’appel</h2>
      <p>{profile.role==='charge_discipline'?'Appel des classes du secondaire, y compris la 7e et la 8e année de l’éducation de base.':'Appel réservé à l’enseignant responsable de sa classe au primaire.'}</p></div>
      <button type="button" style={styles.secondaryButton} onClick={()=>{if(classId)loadRoster(classId);}}>Actualiser</button>
    </div>
    {error&&<p style={styles.error}>{error}</p>}{notice&&<p style={styles.notice}>{notice}</p>}
    {calendarLoaded&&closureForDate(attendanceDate)&&<div style={styles.empty}><strong>Journée non scolaire</strong><p>{closureForDate(attendanceDate)}</p><small>Les vacances, jours fériés et fermetures enregistrées ne sont pas comptés comme absences.</small></div>}
    {loading?<p style={styles.muted}>Chargement des classes...</p>:!classes.length?
      <div style={styles.empty}>Aucune classe autorisée pour l’appel n’a été trouvée.</div>:<>
      <div style={styles.formGrid}>
        <div style={styles.field}><label style={styles.label}>Classe</label><select style={styles.textInput} value={classId} onChange={e=>setClassId(e.target.value)}>
          {classes.map(x=><option key={x.id} value={x.id}>{x.name}{x.option?' · '+x.option:''}</option>)}
        </select></div>
        <div style={styles.field}><label style={styles.label}>Date de l’appel</label><input type="date" style={styles.textInput} value={attendanceDate} onChange={e=>setAttendanceDate(e.target.value)}/></div>
      </div>
      {selectedClass&&<p style={styles.planDescription}><strong>{selectedClass.name}</strong> · {students.length} élève(s) inscrit(s)</p>}
      <div style={styles.formGrid}>
        {['present','absent','late','excused'].map((v,i)=><article key={v} style={styles.planCard}><strong>{count(v)}</strong><p style={styles.planDescription}>{['Présents','Absents','En retard','Absences justifiées'][i]}</p></article>)}
      </div>
      {students.length?<div>
        <div style={{display:'flex',gap:9,flexWrap:'wrap',alignItems:'end',margin:'12px 0'}}>
          <div style={{...styles.field,flex:'1 1 210px',margin:0}}><label style={styles.label}>Rechercher un élève</label><input style={styles.textInput} value={attendanceSearch} onChange={e=>{setAttendanceSearch(e.target.value);setAttendancePage(1);}} placeholder="Nom ou matricule"/></div>
          <div style={{...styles.field,flex:'1 1 180px',margin:0}}><label style={styles.label}>Filtrer par présence</label><select style={styles.textInput} value={attendanceFilter} onChange={e=>{setAttendanceFilter(e.target.value);setAttendancePage(1);}}><option value="all">Tous les statuts</option><option value="present">Présents</option><option value="absent">Absents</option><option value="late">En retard</option><option value="excused">Absences justifiées</option></select></div>
          <button type="button" style={styles.secondaryButton} onClick={printAttendanceReport}>Imprimer le registre filtré</button>
        </div>
        <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
          <table style={{width:'100%',minWidth:760,borderCollapse:'collapse',fontSize:12}}>
            <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['N°','Matricule','Nom complet','Statut de présence','Observation'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8'}}>{h}</th>)}</tr></thead>
            <tbody>{attendancePageRows.map((st,index)=>{const value=marks[String(st.id)]||{status:'present',note:''};return <tr key={st.id}>
              <td style={{padding:'7px 8px',borderBottom:'1px solid #edf1f6'}}>{(safeAttendancePage-1)*attendancePageSize+index+1}</td>
              <td style={{padding:'7px 8px',borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{st.matricule||'—'}</td>
              <td style={{padding:'7px 8px',borderBottom:'1px solid #edf1f6',fontWeight:650}}>{[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ')}</td>
              <td style={{padding:'7px 8px',borderBottom:'1px solid #edf1f6',minWidth:175}}><select aria-label={'Présence de '+[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ')} style={{...styles.textInput,minHeight:38,padding:'6px 8px'}} value={value.status} onChange={e=>changeMark(st.id,'status',e.target.value)}><option value="present">Présent</option><option value="absent">Absent</option><option value="late">En retard</option><option value="excused">Absence justifiée</option></select></td>
              <td style={{padding:'7px 8px',borderBottom:'1px solid #edf1f6',minWidth:190}}><input aria-label={'Observation pour '+[st.nom,st.post_nom,st.prenom].filter(Boolean).join(' ')} style={{...styles.textInput,minHeight:38,padding:'6px 8px'}} value={value.note} onChange={e=>changeMark(st.id,'note',e.target.value)} placeholder="Motif ou précision"/></td>
            </tr>;})}
            {!attendancePageRows.length&&<tr><td colSpan="5" style={{padding:16,textAlign:'center'}}>Aucun élève ne correspond à cette recherche.</td></tr>}
            </tbody>
          </table>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}>
          <small style={styles.planDescription}>{filteredAttendanceStudents.length} élève(s) · Page {safeAttendancePage}/{attendancePageCount} · 25 par page</small>
          <div style={{display:'flex',gap:7}}><button type="button" style={styles.secondaryButton} disabled={safeAttendancePage<=1} onClick={()=>setAttendancePage(p=>Math.max(1,p-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={safeAttendancePage>=attendancePageCount} onClick={()=>setAttendancePage(p=>Math.min(attendancePageCount,p+1))}>Suivant</button></div>
        </div>
      </div>:<div style={styles.empty}>Aucun élève inscrit dans cette classe.</div>}
      {students.length>0&&!closureForDate(attendanceDate)&&<button type="button" style={styles.primaryButton} disabled={saving||!calendarLoaded} onClick={saveAttendance}>{saving?'Enregistrement...':'Enregistrer l’appel'}</button>}
    </>}
  </div>;
}

function DisciplineWorkspace({ profile }) {
  const isTeacher = profile.role === 'enseignant';
  const isCharge = profile.role === 'charge_discipline';
  const canDecide = ['chef_etablissement','directeur_etudes'].includes(profile.role);
  const [students, setStudents] = useState([]);
  const [schoolName, setSchoolName] = useState('Établissement scolaire');
  const [classes, setClasses] = useState([]);
  const [assignedClassIds, setAssignedClassIds] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [attendanceRows,setAttendanceRows] = useState([]);
  const [abandonmentReports,setAbandonmentReports] = useState([]);
  const [convocationAcksByIncident, setConvocationAcksByIncident] = useState({});
  const [activeTab, setActiveTab] = useState('dashboard');
  const [studentId, setStudentId] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [classId, setClassId] = useState('');
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().slice(0,10));
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('ordinary');
  const [measure, setMeasure] = useState('observation');
  const [convocationDate, setConvocationDate] = useState('');
  const [convocationTime, setConvocationTime] = useState('');
  const [convocationLocation, setConvocationLocation] = useState('Bureau de la direction');
  const [decision, setDecision] = useState({});
  const [search, setSearch] = useState('');
  const [incidentPage,setIncidentPage] = useState(1);
  const [abandonCandidateSearch,setAbandonCandidateSearch] = useState('');
  const [abandonCandidatePage,setAbandonCandidatePage] = useState(1);
  const [abandonReportSearch,setAbandonReportSearch] = useState('');
  const [abandonReportPage,setAbandonReportPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const allowedClasses = classes.filter(c => isTeacher ? c.level_type === 'primaire' && assignedClassIds.includes(String(c.id)) :
    isCharge ? ['secondaire','education_base'].includes(c.level_type) : true);

  async function loadData() {
    setLoading(true); setError('');
    const [s, cl, inc, school, attendance, abandonment] = await Promise.all([
      supabase.from('students').select('id,matricule,nom,post_nom,prenom,classe_id').eq('school_uuid',profile.school_id).order('nom'),
      supabase.from('classes').select('id,name,level_type,grade,section,option').eq('school_uuid',profile.school_id).order('name'),
      supabase.from('discipline_incidents').select('id,student_id,class_id,reported_by,incident_date,description,severity,measure,status,direction_decision,convocation_date,convocation_time,convocation_location,convocation_status,created_at').eq('school_uuid',profile.school_id).order('created_at',{ascending:false}).limit(200),
      supabase.from('schools').select('name').eq('school_uuid',profile.school_id).maybeSingle(),
      supabase.from('student_attendance_records').select('student_id,class_id,attendance_date,status,note').eq('school_uuid',profile.school_id).gte('attendance_date',new Date(Date.now()-90*86400000).toISOString().slice(0,10)).order('attendance_date',{ascending:false}),
      supabase.from('student_abandonment_reports').select('*').eq('school_uuid',profile.school_id).order('created_at',{ascending:false}).limit(100)
    ]);
    if (school.data?.name) setSchoolName(school.data.name);
    if (s.error || cl.error || inc.error || attendance.error || abandonment.error) setError((s.error || cl.error || inc.error || attendance.error || abandonment.error).message);
    else {
      setStudents(s.data || []); setClasses(cl.data || []); setIncidents(inc.data || []);
      setAttendanceRows(attendance.data||[]); setAbandonmentReports(abandonment.data||[]);
      const convocationIncidentIds = (inc.data || []).filter(row => row.measure === 'parent_meeting').map(row => row.id);
      if (convocationIncidentIds.length) {
        const {data: ackRows, error: ackError} = await supabase.from('parent_convocation_acknowledgements')
          .select('incident_id,parent_profile_id,confirmed_at,viewed_at')
          .in('incident_id', convocationIncidentIds);
        if (ackError) {
          setError('Chargement des confirmations parentales impossible : ' + ackError.message);
          setConvocationAcksByIncident({});
        } else {
          const ackMap = {};
          (ackRows || []).forEach(row => {
            if (!ackMap[row.incident_id] || (row.confirmed_at && (!ackMap[row.incident_id].confirmed_at || row.confirmed_at > ackMap[row.incident_id].confirmed_at))) {
              ackMap[row.incident_id] = row;
            }
          });
          setConvocationAcksByIncident(ackMap);
        }
      } else setConvocationAcksByIncident({});
      if (isTeacher) {
        const staffResult = await supabase.from('staff').select('id').eq('school_uuid',profile.school_id).eq('profile_id',profile.id).maybeSingle();
        if (staffResult.error) setError(staffResult.error.message);
        else if (staffResult.data) {
          const assignmentResult = await supabase.from('teacher_assignments').select('class_id').eq('school_uuid',profile.school_id).eq('staff_id',staffResult.data.id).eq('is_active',true);
          if (assignmentResult.error) setError(assignmentResult.error.message);
          else setAssignedClassIds((assignmentResult.data || []).map(a=>String(a.class_id)));
        } else setAssignedClassIds([]);
      }
    }
    setLoading(false);
  }
  useEffect(() => { loadData(); }, [profile.school_id]);

  const studentName = id => {
    const s = students.find(x => String(x.id) === String(id));
    return s ? [s.nom,s.post_nom,s.prenom].filter(Boolean).join(' ') : 'Élève';
  };
  const className = id => classes.find(x => String(x.id) === String(id))?.name || 'Classe non précisée';
  const disciplineStudentCandidates = students.filter(s => {
    const studentClass = classes.find(c => String(c.id) === String(s.classe_id));
    const classAllowed = !classId || String(s.classe_id) === String(classId);
    const roleAllowed = !isTeacher || (studentClass?.level_type === 'primaire' && assignedClassIds.includes(String(s.classe_id)));
    const query = studentSearch.trim().toLocaleLowerCase('fr');
    const searchable = [s.nom,s.post_nom,s.prenom,s.matricule].filter(Boolean).join(' ').toLocaleLowerCase('fr');
    return classAllowed && roleAllowed && (!query || searchable.includes(query));
  });
  const visibleIncidents = incidents.filter(x => {
    if (isTeacher) return x.reported_by === profile.id;
    return true;
  }).filter(x => !search || (studentName(x.student_id)+' '+x.description+' '+className(x.class_id)).toLowerCase().includes(search.toLowerCase()));
  const incidentsForTab=visibleIncidents.filter(x=>activeTab==='direction'?x.status==='referred':activeTab==='measures'?!!x.measure:true);
  const incidentPageSize=20;
  const incidentPageCount=Math.max(1,Math.ceil(incidentsForTab.length/incidentPageSize));
  const safeIncidentPage=Math.min(incidentPage,incidentPageCount);
  const incidentPageRows=incidentsForTab.slice((safeIncidentPage-1)*incidentPageSize,safeIncidentPage*incidentPageSize);
  const printDisciplineRegister=()=>{
    const rows=incidentsForTab.map((item,index)=>[index+1,studentName(item.student_id),className(item.class_id),new Date(item.incident_date+'T00:00:00').toLocaleDateString('fr-FR'),item.severity==='serious'?'Cas grave':'Ordinaire',item.description,item.measure||'—',item.status,item.direction_decision||'—']);
    printWorkspaceReport({schoolName,title:'REGISTRE DES INCIDENTS DISCIPLINAIRES',subtitle:(activeTab==='direction'?'Cas transmis à la direction':activeTab==='measures'?'Mesures disciplinaires':activeTab==='reports'?'Rapport disciplinaire':'Dossiers disciplinaires')+' · '+incidentsForTab.length+' dossier(s)',headers:['N°','Élève','Classe','Date','Gravité','Description','Mesure','Statut','Décision'],rows,orientation:'landscape',signatureBlocks:['Le Chargé de discipline','Le Chef d’établissement']});
  };
  const ordinaryCount = visibleIncidents.filter(x => x.severity === 'ordinary').length;
  const seriousCount = visibleIncidents.filter(x => x.severity === 'serious' || x.status === 'referred').length;
  const pendingCount = visibleIncidents.filter(x => x.status === 'referred').length;

  async function saveIncident(e) {
    e.preventDefault();
    if (!studentId || !classId || !description.trim()) { setError('Sélectionnez l’élève, la classe et décrivez les faits.'); return; }
    setSaving(true); setError(''); setNotice('');
    const payload = { school_uuid:profile.school_id, student_id:Number(studentId), class_id:Number(classId), reported_by:profile.id,
      incident_date:incidentDate, description:description.trim(), severity,
      measure:severity === 'serious' ? 'referred_to_direction' : measure,
      status:severity === 'serious' ? 'referred' : 'recorded',
      convocation_date:measure === 'parent_meeting' && severity === 'ordinary' ? (convocationDate || null) : null,
      convocation_time:measure === 'parent_meeting' && severity === 'ordinary' ? (convocationTime || null) : null,
      convocation_location:measure === 'parent_meeting' && severity === 'ordinary' ? (convocationLocation.trim() || null) : null,
      convocation_status:measure === 'parent_meeting' && severity === 'ordinary' ? 'to_send' : 'not_applicable' };
    const { error: saveError } = await supabase.from('discipline_incidents').insert(payload);
    if (saveError) setError(saveError.message);
    else { setNotice(severity === 'serious' ? 'Incident enregistré et transmis à la direction.' : 'Incident enregistré.'); setStudentId(''); setClassId(''); setDescription(''); setSeverity('ordinary'); setMeasure('observation'); setConvocationDate(''); setConvocationTime(''); setConvocationLocation('Bureau de la direction'); await loadData(); }
    setSaving(false);
  }
  async function saveDecision(item) {
    const value = decision[item.id];
    if (!value?.trim()) { setError('Saisissez la décision de la direction.'); return; }
    const { error: updateError } = await supabase.from('discipline_incidents').update({direction_decision:value.trim(),direction_decided_by:profile.id,direction_decided_at:new Date().toISOString(),status:'decided'}).eq('id',item.id);
    if (updateError) setError(updateError.message);
    else { setNotice('Décision de la direction enregistrée.'); await loadData(); }
  }
  const prolongedAbsenceCandidates = (() => {
    const groups={};
    attendanceRows.forEach(row=>{(groups[row.student_id] ||= []).push(row);});
    const today=new Date();today.setHours(0,0,0,0);
    return Object.entries(groups).map(([id,rows])=>{
      const ordered=[...rows].sort((a,b)=>b.attendance_date.localeCompare(a.attendance_date));
      if(!ordered.length||ordered[0].status!=='absent')return null;
      const trailing=[];
      for(const row of ordered){if(row.status!=='absent')break;trailing.push(row);}
      const first=[...trailing].sort((a,b)=>a.attendance_date.localeCompare(b.attendance_date))[0];
      const elapsed=Math.floor((today-new Date(first.attendance_date+'T00:00:00'))/86400000);
      if(elapsed<30)return null;
      const student=students.find(x=>String(x.id)===String(id));
      if(!student)return null;
      return {student,firstDate:first.attendance_date,lastDate:ordered[0].attendance_date,days:trailing.length,classId:ordered[0].class_id};
    }).filter(Boolean);
  })();
  const filteredAbandonmentCandidates=prolongedAbsenceCandidates.filter(x=>{
    const q=abandonCandidateSearch.trim().toLocaleLowerCase('fr');
    const name=[x.student.nom,x.student.post_nom,x.student.prenom,x.student.matricule,className(x.classId)].join(' ').toLocaleLowerCase('fr');
    return !q||name.includes(q);
  });
  const abandonmentCandidatePageCount=Math.max(1,Math.ceil(filteredAbandonmentCandidates.length/15));
  const pageAbandonmentCandidates=filteredAbandonmentCandidates.slice((abandonCandidatePage-1)*15,abandonCandidatePage*15);
  const filteredAbandonmentReports=abandonmentReports.filter(r=>{
    const q=abandonReportSearch.trim().toLocaleLowerCase('fr');
    const student=students.find(x=>String(x.id)===String(r.student_id));
    const name=[student?.nom,student?.post_nom,student?.prenom,student?.matricule,className(r.class_id),r.status].join(' ').toLocaleLowerCase('fr');
    return !q||name.includes(q);
  });
  const abandonmentReportPageCount=Math.max(1,Math.ceil(filteredAbandonmentReports.length/15));
  const pageAbandonmentReports=filteredAbandonmentReports.slice((abandonmentReportPage-1)*15,abandonmentReportPage*15);
  async function submitProlongedAbsence(candidate){
    if(abandonmentReports.some(r=>String(r.student_id)===String(candidate.student.id)&&['pending','verified'].includes(r.status))){setNotice('Un signalement est déjà en cours pour cet élève.');return;}
    setSaving(true);setError('');setNotice('');
    const {error}=await supabase.from('student_abandonment_reports').insert({
      school_uuid:profile.school_id,student_id:candidate.student.id,class_id:candidate.classId||null,
      reported_by:profile.id,first_absence_date:candidate.firstDate,last_absence_date:candidate.lastDate,
      absent_days_count:candidate.days,note:'Absence injustifiée prolongée détectée dans le registre d’appel. Vérification de la situation familiale et scolaire requise.'
    });
    if(error)setError('Transmission du signalement impossible : '+error.message);
    else{setNotice('Signalement transmis à la direction. Aucun abandon officiel n’a été déclaré.');await loadData();}
    setSaving(false);
  }
  async function reviewAbandonmentReport(report,status){
    if(!canDecide)return;
    const note=window.prompt(status==='verified'?'Observation de vérification (facultatif)':'Motif du rejet (obligatoire)')||'';
    if(status==='rejected'&&!note.trim())return;
    const {error}=await supabase.from('student_abandonment_reports').update({status,reviewed_by:profile.id,reviewed_at:new Date().toISOString(),review_note:note.trim()||null}).eq('id',report.id).eq('school_uuid',profile.school_id);
    if(error)setError(error.message);else{setNotice(status==='verified'?'Signalement vérifié. La déclaration officielle reste à effectuer par le responsable des inscriptions.':'Signalement rejeté.');await loadData();}
  }
  const tabs = [
    ['dashboard','Tableau de bord'],
    ['new','Enregistrer un incident'],
    ['files','Dossiers disciplinaires'],
    ['measures','Mesures disciplinaires'],
    ['direction','Cas transmis à la direction'],
    ['reports','Rapports'],
    ...(isCharge ? [['attendance','Registre d’appel'],['abandonments','Absences prolongées / abandons présumés']] : []),
    ...(canDecide ? [['abandonments','Signalements d’abandon à examiner']] : [])
  ];
  return <section style={styles.panel}>
    <div style={styles.panelHeader}><div><h2>Discipline scolaire</h2><p style={styles.planDescription}>{isTeacher ? 'Primaire : gestion des incidents dans votre classe.' : isCharge ? 'Secondaire : suivi disciplinaire et transmission des cas graves.' : 'Suivi et décisions disciplinaires de l’établissement.'}</p></div></div>
    <div style={{display:'flex',gap:8,flexWrap:'wrap',margin:'12px 0 18px'}}>
      {tabs.filter(([id]) => !isTeacher || ['dashboard','new','files','measures'].includes(id)).map(([id,label])=><button key={id} type="button" onClick={()=>setActiveTab(id)} style={activeTab===id?styles.primaryButton:styles.secondaryButton}>{label}</button>)}
    </div>
    {error && <p style={{color:'#b42318'}}>{error}</p>}{notice && <p style={{color:'#087653'}}>{notice}</p>}
    {loading ? <p>Chargement des dossiers...</p> : <>
      {activeTab === 'attendance' && isCharge && <StudentAttendanceWorkspace profile={profile}/>}
      {activeTab === 'abandonments' && (isCharge||canDecide) && <div style={styles.panel}>
        <h3>Signalements d’absences prolongées</h3>
        <p style={styles.planDescription}>Un signalement est proposé après 30 jours civils depuis le début de la série d’absences injustifiées, sans présence enregistrée depuis. Les vacances et jours fériés ne génèrent aucune absence dans le registre. Le chargé de discipline transmet le signalement ; la direction vérifie avant toute déclaration officielle.</p>
        {isCharge&&<><h4>Élèves nécessitant une vérification</h4>{prolongedAbsenceCandidates.length===0?<div style={styles.empty}>Aucun cas ne remplit actuellement le critère de 30 jours.</div>:<div style={{display:'grid',gap:8}}>
           <input type="search" value={abandonCandidateSearch} onChange={e=>{setAbandonCandidateSearch(e.target.value);setAbandonCandidatePage(1);}} placeholder="Rechercher un élève ou une classe..." style={styles.textInput}/>
           <div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:700,borderCollapse:'collapse',fontSize:12}}><thead><tr>{['Élève','Classe','Première absence','Dernier appel absent','Jours absents','Action'].map(h=><th key={h} style={{padding:8,textAlign:'left',borderBottom:'2px solid #dbe3ee',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{pageAbandonmentCandidates.map(x=><tr key={x.student.id}><td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{[x.student.nom,x.student.post_nom,x.student.prenom].filter(Boolean).join(' ')}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{className(x.classId)}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{x.firstDate}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{x.lastDate}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{x.days}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6'}}><button type="button" style={styles.primaryButton} disabled={saving} onClick={()=>submitProlongedAbsence(x)}>Transmettre</button></td></tr>)}</tbody></table></div>
           <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}><span style={styles.planDescription}>{filteredAbandonmentCandidates.length} cas · Page {Math.min(abandonCandidatePage,abandonmentCandidatePageCount)}/{abandonmentCandidatePageCount}</span><div style={{display:'flex',gap:6}}><button type="button" disabled={abandonCandidatePage<=1} onClick={()=>setAbandonCandidatePage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type="button" disabled={abandonCandidatePage>=abandonmentCandidatePageCount} onClick={()=>setAbandonCandidatePage(p=>Math.min(abandonmentCandidatePageCount,p+1))} style={styles.secondaryButton}>Suivant</button></div></div>
         </div>}</>}
         <h4>Historique des signalements</h4>{abandonmentReports.length===0?<div style={styles.empty}>Aucun signalement transmis.</div>:<div style={{display:'grid',gap:8}}>
           <input type="search" value={abandonReportSearch} onChange={e=>{setAbandonReportSearch(e.target.value);setAbandonReportPage(1);}} placeholder="Rechercher un élève, une classe ou un statut..." style={styles.textInput}/>
           <div style={{overflowX:'auto'}}><table style={{width:'100%',minWidth:850,borderCollapse:'collapse',fontSize:12}}><thead><tr>{['Élève','Classe','Période d’absence','Jours','Statut','Observation','Décision'].map(h=><th key={h} style={{padding:8,textAlign:'left',borderBottom:'2px solid #dbe3ee',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead><tbody>{pageAbandonmentReports.map(r=><tr key={r.id}><td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{studentName(r.student_id)}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{className(r.class_id)}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{r.first_absence_date} → {r.last_absence_date}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{r.absent_days_count}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}><span style={r.status==='pending'?styles.pendingBadge:r.status==='rejected'?styles.inactiveBadge:styles.activeBadge}>{({pending:'À examiner',verified:'Vérifié',rejected:'Rejeté',declared:'Abandon déclaré'})[r.status]||r.status}</span></td><td style={{padding:8,borderBottom:'1px solid #edf1f6',minWidth:180}}>{r.review_note||r.note||'—'}</td><td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{canDecide&&r.status==='pending'?<div style={{display:'flex',gap:5}}><button type="button" style={styles.primaryButton} onClick={()=>reviewAbandonmentReport(r,'verified')}>Vérifier</button><button type="button" style={styles.secondaryButton} onClick={()=>reviewAbandonmentReport(r,'rejected')}>Rejeter</button></div>:'—'}</td></tr>)}</tbody></table></div>
           <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}><span style={styles.planDescription}>{filteredAbandonmentReports.length} signalement(s) · Page {Math.min(abandonmentReportPage,abandonmentReportPageCount)}/{abandonmentReportPageCount}</span><div style={{display:'flex',gap:6}}><button type="button" disabled={abandonmentReportPage<=1} onClick={()=>setAbandonmentReportPage(p=>Math.max(1,p-1))} style={styles.secondaryButton}>Précédent</button><button type="button" disabled={abandonmentReportPage>=abandonmentReportPageCount} onClick={()=>setAbandonmentReportPage(p=>Math.min(abandonmentReportPageCount,p+1))} style={styles.secondaryButton}>Suivant</button></div></div>
         </div>}
       </div>}
       = 'dashboard' && <DashboardMetricGrid title="Indicateurs de discipline" metrics={[
        {label:'Incidents enregistrés',value:visibleIncidents.length},
        {label:'Incidents ordinaires',value:ordinaryCount},
        {label:'Cas graves / transmis',value:seriousCount},
        {label:'En attente de décision',value:pendingCount}
      ]}/>}
      {activeTab === 'new' && <form onSubmit={saveIncident} style={styles.form}>
        <div style={styles.field}><label style={styles.label}>Classe</label><select style={styles.textInput} value={classId} onChange={e=>{setClassId(e.target.value);setStudentId('');setStudentSearch('');}} required><option value="">Choisir une classe</option>{allowedClasses.map(c=><option key={c.id} value={c.id}>{c.name} · {c.level_type}</option>)}</select></div>
        <div style={{...styles.field,background:'#eff6ff',border:'2px solid #2563eb',borderRadius:12,padding:12,marginTop:12}}>
          <label style={{...styles.label,color:'#1d4ed8',fontWeight:800}}>🔎 RECHERCHER UN ÉLÈVE — nom, post-nom, prénom ou matricule</label>
          <input type="search" autoComplete="off" style={{...styles.textInput,border:'2px solid #2563eb',background:'#fff',minHeight:48}} value={studentSearch} onChange={e=>{setStudentSearch(e.target.value);setStudentId('');}} placeholder="Tapez ici le nom ou le matricule de l’élève..." />
          <p style={{fontSize:12,color:'#1e40af',margin:'6px 0 0'}}>La recherche filtre les élèves de la classe sélectionnée.</p>
        </div>
        <div style={styles.field}><label style={styles.label}>Élève <span style={styles.planDescription}>({disciplineStudentCandidates.length} résultat(s))</span></label><select style={styles.textInput} value={studentId} onChange={e=>setStudentId(e.target.value)} required><option value="">Choisir un élève</option>{disciplineStudentCandidates.map(s=><option key={s.id} value={s.id}>{[s.nom,s.post_nom,s.prenom].filter(Boolean).join(' ')} · {s.matricule || 'Sans matricule'}</option>)}</select>{studentSearch.trim() && disciplineStudentCandidates.length===0 && <p style={styles.muted}>Aucun élève ne correspond à cette recherche dans la classe sélectionnée.</p>}</div>
        <div style={styles.field}><label style={styles.label}>Date</label><input style={styles.textInput} type="date" value={incidentDate} onChange={e=>setIncidentDate(e.target.value)} required /></div>
        <div style={styles.field}><label style={styles.label}>Description des faits</label><textarea style={styles.textInput} rows="4" value={description} onChange={e=>setDescription(e.target.value)} placeholder="Décrivez objectivement les faits..." required /></div>
        <div style={styles.field}><label style={styles.label}>Gravité</label><select style={styles.textInput} value={severity} onChange={e=>setSeverity(e.target.value)}><option value="ordinary">Incident ordinaire</option><option value="serious">Cas grave — transmettre à la direction</option></select></div>
        {severity === 'ordinary' && <div style={styles.field}><label style={styles.label}>Mesure prise</label><select style={styles.textInput} value={measure} onChange={e=>setMeasure(e.target.value)}><option value="observation">Observation</option><option value="verbal_warning">Avertissement verbal</option><option value="written_warning">Avertissement écrit</option><option value="parent_meeting">Convocation du parent</option></select></div>}
        {severity === 'ordinary' && measure === 'parent_meeting' && <div style={{...styles.planCard,marginTop:12}}><h3 style={{margin:'0 0 6px',color:'#123b70'}}>Préparer la convocation du parent</h3><p style={styles.planDescription}>Le motif sera automatiquement repris de la description des faits enregistrée ci-dessus.</p><div style={styles.formGrid}><div style={styles.field}><label style={styles.label}>Date du rendez-vous</label><input type="date" style={styles.textInput} value={convocationDate} onChange={e=>setConvocationDate(e.target.value)} required /></div><div style={styles.field}><label style={styles.label}>Heure</label><input type="time" style={styles.textInput} value={convocationTime} onChange={e=>setConvocationTime(e.target.value)} required /></div><div style={styles.field}><label style={styles.label}>Lieu de rencontre</label><input style={styles.textInput} value={convocationLocation} onChange={e=>setConvocationLocation(e.target.value)} required placeholder="Bureau de la direction" /></div></div></div>}
        <button type="submit" disabled={saving} style={styles.primaryButton}>{saving?'Enregistrement...':'Enregistrer l’incident'}</button>
      </form>}
      {['files','measures','direction','reports'].includes(activeTab) && <>
        <div style={{display:'flex',gap:9,flexWrap:'wrap',alignItems:'end',margin:'12px 0'}}>
          <div style={{...styles.field,flex:'1 1 230px',margin:0}}><label style={styles.label}>Rechercher un élève ou un incident</label><input style={styles.textInput} value={search} onChange={e=>{setSearch(e.target.value);setIncidentPage(1);}} placeholder="Nom, classe ou description..." /></div>
          <button type="button" style={styles.secondaryButton} onClick={printDisciplineRegister}>Imprimer le rapport filtré</button>
        </div>
        <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
          <table style={{width:'100%',minWidth:1050,borderCollapse:'collapse',fontSize:12}}>
            <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['N°','Élève','Classe','Date','Gravité','Faits / mesure','Statut et décision','Actions'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
            <tbody>{incidentPageRows.map((item,index)=><tr key={item.id}>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{(safeIncidentPage-1)*incidentPageSize+index+1}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',fontWeight:650,minWidth:145}}>{studentName(item.student_id)}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{className(item.class_id)}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{new Date(item.incident_date+'T00:00:00').toLocaleDateString('fr-FR')}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}><span style={item.severity==='serious'?styles.pendingBadge:styles.activeBadge}>{item.severity==='serious'?'Cas grave':'Ordinaire'}</span></td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',minWidth:220}}><div>{item.description}</div><small style={styles.planDescription}>Mesure : {item.measure||'À déterminer'}</small></td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',minWidth:210}}><div>{item.status}</div>{item.direction_decision&&<small>Décision : {item.direction_decision}</small>}</td>
              <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',minWidth:230}}>
                {item.measure==='parent_meeting'&&<div style={{marginBottom:8}}><small>Rendez-vous : {item.convocation_date?new Date(item.convocation_date+'T00:00:00').toLocaleDateString('fr-FR'):'Date non définie'} {item.convocation_time?'à '+String(item.convocation_time).slice(0,5):''} · {item.convocation_location||'Lieu non défini'}</small><p style={styles.planDescription}>Convocation : {convocationAcksByIncident[item.id]?.confirmed_at?'Prise en compte par le parent':item.convocation_status==='sent'?'Envoyée':item.convocation_status==='held'?'Rencontre effectuée':'À remettre au parent'}</p><button type="button" style={styles.secondaryButton} onClick={()=>printParentConvocation({schoolName,student:studentName(item.student_id),className:className(item.class_id),incidentDate:item.incident_date,motif:item.description,date:item.convocation_date,time:item.convocation_time,location:item.convocation_location})}>Imprimer convocation</button></div>}
                {canDecide&&item.status==='referred'&&<div><textarea style={{...styles.textInput,minHeight:64}} rows="2" value={decision[item.id]||''} onChange={e=>setDecision(v=>({...v,[item.id]:e.target.value}))} placeholder="Décision de la direction..."/><button type="button" style={styles.primaryButton} onClick={()=>saveDecision(item)}>Enregistrer la décision</button></div>}
              </td>
            </tr>)}
            {!incidentPageRows.length&&<tr><td colSpan="8" style={{padding:16,textAlign:'center'}}>Aucun dossier pour le moment.</td></tr>}
            </tbody>
          </table>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}>
          <small style={styles.planDescription}>{incidentsForTab.length} dossier(s) · Page {safeIncidentPage}/{incidentPageCount} · 20 par page</small>
          <div style={{display:'flex',gap:7}}><button type="button" style={styles.secondaryButton} disabled={safeIncidentPage<=1} onClick={()=>setIncidentPage(p=>Math.max(1,p-1))}>Précédent</button><button type="button" style={styles.secondaryButton} disabled={safeIncidentPage>=incidentPageCount} onClick={()=>setIncidentPage(p=>Math.min(incidentPageCount,p+1))}>Suivant</button></div>
        </div>
      </>}
    </>}
  </section>;
}


function ParentsManagement({ profile }) {
  const isSuper = profile.role === 'super_admin';
  const canLinkChildren = profile.role === 'chef_etablissement';
  const [schools, setSchools] = useState([]);
  const [selectedSchool, setSelectedSchool] = useState(profile.school_id || 'all');
  const [rows, setRows] = useState([]);
  const [parentOptions, setParentOptions] = useState([]);
  const [studentOptions, setStudentOptions] = useState([]);
  const [selectedParentId, setSelectedParentId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [relationship, setRelationship] = useState('Parent / responsable');
  const [search, setSearch] = useState('');
  const [parentPage, setParentPage] = useState(1);
  const parentPageSize = 20;
  const [loading, setLoading] = useState(true);
  const [savingLink, setSavingLink] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadParents() {
    setLoading(true); setError(''); setNotice('');
    const [schoolResult, linkResult, parentOptionsResult, studentOptionsResult] = await Promise.all([
      isSuper ? supabase.from('schools').select('school_uuid,name').order('name') : Promise.resolve({ data: [], error: null }),
      (() => {
        let query = supabase.from('student_guardians')
          .select('id,school_uuid,student_id,profile_id,relationship,created_at')
          .order('created_at', { ascending: false });
        if (!isSuper) query = query.eq('school_uuid', profile.school_id);
        else if (selectedSchool !== 'all') query = query.eq('school_uuid', selectedSchool);
        return query;
      })(),
      canLinkChildren ? supabase.from('Profiles').select('id,full_name,email,phone')
        .eq('school_id', profile.school_id).eq('role', 'parent').eq('is_active', true).order('full_name')
        : Promise.resolve({data:[],error:null}),
      canLinkChildren ? supabase.from('students').select('id,nom,post_nom,prenom,matricule')
        .eq('school_uuid', profile.school_id).order('nom')
        : Promise.resolve({data:[],error:null})
    ]);
    if (schoolResult.error) setError('Établissements : ' + schoolResult.error.message);
    else if (isSuper) setSchools(schoolResult.data || []);
    if (linkResult.error) {
      setError('Chargement des parents impossible : ' + linkResult.error.message);
      setRows([]); setLoading(false); return;
    }
    if (parentOptionsResult.error) setError('Chargement des comptes parents : ' + parentOptionsResult.error.message);
    if (studentOptionsResult.error) setError('Chargement des élèves : ' + studentOptionsResult.error.message);
    setParentOptions(parentOptionsResult.data || []);
    setStudentOptions(studentOptionsResult.data || []);
    const links = linkResult.data || [];
    const profileIds = [...new Set(links.map(x => x.profile_id))];
    const studentIds = [...new Set(links.map(x => x.student_id))];
    const schoolIds = [...new Set(links.map(x => x.school_uuid))];
    const [parentResult, studentResult, namesResult] = await Promise.all([
      profileIds.length ? supabase.from('Profiles').select('id,full_name,email,phone,role').in('id', profileIds) : Promise.resolve({data:[],error:null}),
      studentIds.length ? supabase.from('students').select('id,nom,post_nom,prenom,matricule').in('id', studentIds) : Promise.resolve({data:[],error:null}),
      isSuper && schoolIds.length ? supabase.from('schools').select('school_uuid,name').in('school_uuid', schoolIds) : Promise.resolve({data:[],error:null})
    ]);
    if (parentResult.error) setError('Coordonnées des parents : ' + parentResult.error.message);
    if (studentResult.error) setError('Dossiers des élèves : ' + studentResult.error.message);
    const parents = new Map((parentResult.data || []).map(x => [x.id,x]));
    const students = new Map((studentResult.data || []).map(x => [x.id,x]));
    const schoolNames = new Map((namesResult.data || []).map(x => [x.school_uuid,x.name]));
    setRows(links.map(link => ({
      ...link, parent: parents.get(link.profile_id), student: students.get(link.student_id),
      schoolName: schoolNames.get(link.school_uuid) || ''
    })));
    setSelectedParentId(current => (parentOptionsResult.data || []).some(x=>x.id===current) ? current : (parentOptionsResult.data?.[0]?.id || ''));
    setSelectedStudentId(current => (studentOptionsResult.data || []).some(x=>String(x.id)===String(current)) ? current : '');
    setLoading(false);
  }

  useEffect(() => { loadParents(); }, [profile.id, selectedSchool]);

  async function linkAnotherChild(e) {
    e.preventDefault();
    if (!canLinkChildren || !selectedParentId || !selectedStudentId) {
      setError('Choisissez un compte parent et un élève.');
      return;
    }
    setSavingLink(true); setError(''); setNotice('');
    const {data, error:invokeError} = await supabase.functions.invoke('created-school-user', {
      body: {mode:'link_parent_student', parent_id:selectedParentId, student_id:Number(selectedStudentId), relationship}
    });
    if (invokeError || data?.error) {
      setError('Rattachement impossible : ' + (data?.error || invokeError.message));
    } else {
      const successMessage = data?.message || 'Enfant rattaché au compte parent.';
      setSelectedStudentId('');
      await loadParents();
      setNotice(successMessage);
    }
    setSavingLink(false);
  }

  const filtered = rows.filter(row => {
    const p = row.parent || {}; const s = row.student || {};
    const haystack = [p.full_name,p.email,p.phone,s.nom,s.post_nom,s.prenom,s.matricule,row.schoolName].filter(Boolean).join(' ').toLowerCase();
    return haystack.includes(search.trim().toLowerCase());
  });
  const parentPageCount = Math.max(1, Math.ceil(filtered.length / parentPageSize));
  const safeParentPage = Math.min(parentPage, parentPageCount);
  const visibleParents = filtered.slice((safeParentPage - 1) * parentPageSize, safeParentPage * parentPageSize);
  const studentName = s => [s?.nom,s?.post_nom,s?.prenom].filter(Boolean).join(' ');

  function printParents() {
    printWorkspaceReport({schoolName:schools.find(x=>x.school_uuid===profile.school_id)?.name||'Établissement scolaire',
      title:'Liste des parents et responsables',subtitle:'Rattachements enregistrés',
      headers:['Parent / responsable','E-mail','Téléphone','Lien','Élève','Matricule'],
      rows:filtered.map(row=>[row.parent?.full_name||'—',row.parent?.email||'—',row.parent?.phone||'—',
        row.relationship||'—',studentName(row.student)||'—',row.student?.matricule||'—'])});
  }

  return (
    <section style={styles.panel}>
      <div style={styles.panelTitle}>
        <div><h2>Parents et responsables d’élèves</h2><p>{isSuper ? 'Liste centralisée des parents de tous les établissements.' : 'Liste des parents rattachés aux élèves de votre établissement.'}</p></div>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <button type="button" onClick={printParents} disabled={loading||filtered.length===0} style={styles.secondaryButton}>Imprimer la liste</button>
          <button type="button" onClick={loadParents} disabled={loading} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button>
        </div>
      </div>
      {isSuper && <div style={styles.field}>
        <label style={styles.label}>Établissement</label>
        <select style={styles.textInput} value={selectedSchool} onChange={e=>setSelectedSchool(e.target.value)}>
          <option value="all">Tous les établissements</option>
          {schools.map(s=><option key={s.school_uuid} value={s.school_uuid}>{s.name}</option>)}
        </select>
      </div>}
      {canLinkChildren && <details style={{...styles.planCard,marginBottom:18}}>
        <summary style={{cursor:'pointer',fontWeight:700,color:'#123b70',padding:'4px 0'}}>Rattacher un autre enfant à un parent existant</summary>
        <div style={{marginTop:12}}>
        <form onSubmit={linkAnotherChild}>
        <p style={styles.planDescription}>Un même parent peut suivre plusieurs enfants de votre établissement. Cette opération ne crée pas un deuxième compte.</p>
        <p style={styles.planDescription}>Un même parent peut suivre plusieurs enfants de votre établissement. Cette opération ne crée pas un deuxième compte.</p>
        <div style={styles.formGrid}>
          <div style={styles.field}><label style={styles.label}>Compte parent</label>
            <select style={styles.textInput} value={selectedParentId} onChange={e=>setSelectedParentId(e.target.value)} required>
              <option value="">Choisir un parent</option>
              {parentOptions.map(p=><option key={p.id} value={p.id}>{p.full_name} · {p.email||p.phone||'Compte parent'}</option>)}
            </select>
          </div>
          <div style={styles.field}><label style={styles.label}>Élève à rattacher</label>
            <select style={styles.textInput} value={selectedStudentId} onChange={e=>setSelectedStudentId(e.target.value)} required>
              <option value="">Choisir un élève</option>
              {studentOptions.map(s=><option key={s.id} value={s.id}>{studentName(s)} · {s.matricule||'Sans matricule'}</option>)}
            </select>
          </div>
          <div style={styles.field}><label style={styles.label}>Lien familial</label>
            <select style={styles.textInput} value={relationship} onChange={e=>setRelationship(e.target.value)}>
              {['Père','Mère','Tuteur','Tutrice','Frère','Sœur','Autre responsable','Parent / responsable'].map(x=><option key={x} value={x}>{x}</option>)}
            </select>
          </div>
        </div>
        <button type="submit" disabled={savingLink||!selectedParentId||!selectedStudentId} style={styles.primaryButton}>
          {savingLink?'Rattachement en cours...':'Rattacher cet enfant au compte parent'}
        </button>
        </form>
        </div>
      </details>}
      <div style={styles.field}>
        <label style={styles.label}>Rechercher un parent ou un élève</label>
        <input style={styles.textInput} value={search} onChange={e=>{setSearch(e.target.value);setParentPage(1);}} placeholder="Nom, e-mail, téléphone, matricule..." />
      </div>
      {error && <p style={styles.error}>{error}</p>}
      {notice && <p style={styles.notice}><CheckCircle2 size={17}/> {notice}</p>}
      {loading ? <p style={styles.muted}>Chargement des parents...</p> :
        filtered.length === 0 ? <div style={styles.empty}>Aucun parent rattaché à un élève ne correspond à cette recherche.</div> :
        <div style={{marginTop:12}}>
          <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
            <table style={{width:'100%',minWidth:isSuper?850:760,borderCollapse:'collapse',fontSize:12}}>
              <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>
                {['Parent / responsable','E-mail','Téléphone','Lien familial','Élève','Matricule',...(isSuper?['Établissement']:[])].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{h}</th>)}
              </tr></thead>
              <tbody>{visibleParents.map(row=><tr key={row.id}>
                <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',fontWeight:650}}>{row.parent?.full_name||'Nom non renseigné'}</td>
                <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{row.parent?.email||'—'}</td>
                <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{row.parent?.phone||'—'}</td>
                <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{row.relationship||'Parent / responsable'}</td>
                <td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{studentName(row.student)||'Dossier introuvable'}</td>
                <td style={{padding:'8px',borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{row.student?.matricule||'—'}</td>
                {isSuper&&<td style={{padding:'8px',borderBottom:'1px solid #edf1f6'}}>{row.schoolName||'—'}</td>}
              </tr>)}</tbody>
            </table>
          </div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap',marginTop:10}}>
            <small style={styles.planDescription}>{filtered.length} rattachement(s) · Page {safeParentPage}/{parentPageCount} · {parentPageSize} par page</small>
            <div style={{display:'flex',gap:7}}>
              <button type="button" style={styles.secondaryButton} disabled={safeParentPage<=1} onClick={()=>setParentPage(p=>Math.max(1,p-1))}>Précédent</button>
              <button type="button" style={styles.secondaryButton} disabled={safeParentPage>=parentPageCount} onClick={()=>setParentPage(p=>Math.min(parentPageCount,p+1))}>Suivant</button>
            </div>
          </div>
        </div>}
      <div style={styles.note}>Chaque parent accède uniquement aux enfants qui lui sont rattachés dans son établissement. Les informations financières et les mots de passe ne figurent pas dans cette liste.</div>
    </section>
  );
}

function UserManagement({ profile }) {
  const isSuper = profile.role === 'super_admin';
  const [schools, setSchools] = useState([]);
  const [schoolProfiles, setSchoolProfiles] = useState([]);
  const [expandedSchoolId, setExpandedSchoolId] = useState('');
  const [schoolSubscriptions, setSchoolSubscriptions] = useState([]);
  const [loadingSchools, setLoadingSchools] = useState(false);
  const [mode, setMode] = useState(isSuper ? 'create_school' : 'create_staff');
  const [schoolId, setSchoolId] = useState(profile.school_id || '');
  const [ownSchoolType, setOwnSchoolType] = useState('complexe');
  const [studentsForParent, setStudentsForParent] = useState([]);
  const [studentId, setStudentId] = useState('');
  const [relationship, setRelationship] = useState('Parent / responsable');
  const [schoolName, setSchoolName] = useState('');
  const [schoolType, setSchoolType] = useState('secondaire');
  const [fullName, setFullName] = useState('');
  const [identifierType, setIdentifierType] = useState('email');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('enseignant');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingAccountId, setEditingAccountId] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountIdentifierType, setAccountIdentifierType] = useState('email');
  const [accountIdentifier, setAccountIdentifier] = useState('');
  const [accountNewPassword, setAccountNewPassword] = useState('');
  const [accountActionSaving, setAccountActionSaving] = useState(false);
  const [activePanel, setActivePanel] = useState('');
  const [selectedSchoolDetailId, setSelectedSchoolDetailId] = useState('');
  const [accountListSearch, setAccountListSearch] = useState('');
  const [accountListPage, setAccountListPage] = useState(1);
  const [schoolDirectorySearch, setSchoolDirectorySearch] = useState('');
  const [schoolDirectoryPage, setSchoolDirectoryPage] = useState(1);
  const [accountSheetMode, setAccountSheetMode] = useState('');
  const [pendingAccessAction, setPendingAccessAction] = useState(null);

  async function loadSchools() {
    if (!isSuper) return;
    setLoadingSchools(true);
    setError('');
    const [schoolResult, profileResult, subscriptionResult] = await Promise.all([
      supabase.from('schools').select('school_uuid,name,school_type,address,phone,email,created_at,is_active,suspended_at,suspension_reason').order('name'),
      supabase.from('Profiles').select('id,school_id,full_name,email,role,phone,created_at,is_active,suspended_at,suspension_reason').not('school_id','is',null),
      supabase.from('school_subscriptions').select('school_uuid,status,starts_at,ends_at,trial_ends_at,created_at').order('created_at',{ascending:false})
    ]);
    if (schoolResult.error) setError('Chargement des établissements impossible : ' + schoolResult.error.message);
    else {
      setSchools(schoolResult.data || []);
      if (schoolResult.data?.length) {
        setSchoolId(current => current || schoolResult.data[0].school_uuid);
      }
    }
    if (profileResult.error) setError('Chargement des responsables impossible : ' + profileResult.error.message);
    else setSchoolProfiles(profileResult.data || []);
    if (subscriptionResult.error) setError('Chargement des abonnements impossible : ' + subscriptionResult.error.message);
    else setSchoolSubscriptions(subscriptionResult.data || []);
    setLoadingSchools(false);
  }

  async function saveAccountChanges(person) {
    setAccountActionSaving(true); setError(''); setNotice('');
    let email = null, phone = null;
    try {
      if (accountIdentifierType === 'email') {
        email = accountIdentifier.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Adresse e-mail invalide.');
      } else phone = normalizeLoginPhone(accountIdentifier);
    } catch (validationError) {
      setError(validationError.message); setAccountActionSaving(false); return;
    }
    const { data, error: invokeError } = await supabase.functions.invoke('created-school-user', {
      body: { mode: 'update_user', user_id: person.id, school_id: person.school_id,
        full_name: accountName.trim(), identifier_type: accountIdentifierType, email, phone }
    });
    if (invokeError || data?.error) setError('Modification impossible : ' + (data?.error || invokeError.message));
    else {
      setNotice('Fiche utilisateur modifiée avec succès.');
      setEditingAccountId(''); setAccountSheetMode('');
      await loadSchools();
    }
    setAccountActionSaving(false);
  }

  async function resetAccountPassword(person) {
    if (accountNewPassword.length < 8) { setError('Le nouveau mot de passe doit contenir au moins 8 caractères.'); return; }
    setAccountActionSaving(true); setError(''); setNotice('');
    const { data, error: invokeError } = await supabase.functions.invoke('created-school-user', {
      body: { mode: 'reset_password', user_id: person.id, school_id: person.school_id, password: accountNewPassword }
    });
    if (invokeError || data?.error) setError('Réinitialisation impossible : ' + (data?.error || invokeError.message));
    else { setNotice('Mot de passe réinitialisé. Communiquez-le à l’utilisateur de manière confidentielle.'); setAccountNewPassword(''); setAccountSheetMode(''); }
    setAccountActionSaving(false);
  }

  async function changeAccessStatus(kind, target, suspended, confirmed = false) {
    const label = kind === 'school' ? 'cet établissement et tous ses utilisateurs' : 'ce compte utilisateur';
    if (!confirmed) { setPendingAccessAction({kind,target,suspended,label}); return; }
    setPendingAccessAction(null);
    setAccountActionSaving(true); setError(''); setNotice('');
    const body = kind === 'school'
      ? { mode: suspended ? 'suspend_school' : 'activate_school', school_id: target.school_uuid }
      : { mode: suspended ? 'suspend_user' : 'activate_user', user_id: target.id, school_id: target.school_id };
    const { data, error: invokeError } = await supabase.functions.invoke('created-school-user', { body });
    if (invokeError || data?.error) {
      setError('Modification de l’accès impossible : ' + (data?.error || invokeError.message));
    } else {
      setNotice(data?.message || 'Statut d’accès mis à jour.');
      await loadSchools();
    }
    setAccountActionSaving(false);
  }

  useEffect(() => { loadSchools(); }, []);

  useEffect(() => {
    let active = true;
    async function loadOwnSchoolType() {
      if (isSuper || !profile.school_id) return;
      const { data, error: schoolTypeError } = await supabase.from('schools')
        .select('school_type').eq('school_uuid', profile.school_id).maybeSingle();
      if (!active) return;
      if (schoolTypeError) setError('Type d’établissement inaccessible : ' + schoolTypeError.message);
      else setOwnSchoolType(data?.school_type || 'complexe');
    }
    loadOwnSchoolType();
    return () => { active = false; };
  }, [isSuper, profile.school_id]);

  useEffect(() => {
    let active = true;
    async function loadStudentsForParent() {
      if (mode !== 'create_staff' || !['parent', 'eleve'].includes(role) || !schoolId) {
        setStudentsForParent([]); setStudentId(''); return;
      }
      const { data, error: studentsError } = await supabase
        .from('students')
        .select('id,matricule,nom,post_nom,prenom')
        .eq('school_uuid', schoolId)
        .order('nom');
      if (!active) return;
      if (studentsError) setError('Chargement des élèves impossible : ' + studentsError.message);
      else setStudentsForParent(data || []);
      setStudentId('');
    }
    loadStudentsForParent();
    return () => { active = false; };
  }, [mode, role, schoolId]);

  const selectedSchoolType = isSuper
    ? (schools.find(school => school.school_uuid === schoolId)?.school_type || 'secondaire')
    : ownSchoolType;
  const staffRoleOptions = [
    ...(isSuper ? [{ value: 'promoteur', label: 'Promoteur / propriétaire de l’établissement' }] : []),
    ...(isSuper ? [{ value: 'chef_etablissement', label: 'Directeur / Chef d’établissement' }] : []),
    ...(selectedSchoolType !== 'primaire' ? [
      { value: 'prefet_etudes', label: 'Préfet des études' },
      { value: 'directeur_etudes', label: 'Directeur des études' }
    ] : []),
    { value: 'comptable', label: 'Comptable' },
    { value: 'percepteur', label: 'Percepteur' },
    { value: 'enseignant', label: 'Enseignant' },
    ...(selectedSchoolType !== 'primaire' ? [{ value: 'charge_discipline', label: 'Chargé de discipline' }] : []),
    { value: 'eleve', label: 'Élève' },
    { value: 'parent', label: 'Parent / responsable d’élève' }
  ];

  useEffect(() => {
    if (mode === 'create_staff' && !staffRoleOptions.some(option => option.value === role)) {
      setRole('enseignant');
    }
  }, [mode, selectedSchoolType, role, isSuper]);

  // L'école de démonstration portant le nom de la plateforme n'est pas une école cliente.
  const customerSchools = schools.filter(school =>
    school.name?.trim().toLowerCase() !== 'gestion scolaire rdc - mr-pen' &&
    school.email?.trim().toLowerCase() !== 'contact@mr-pen.com'
  );

  async function submit(e) {
    e.preventDefault();
    setSaving(true); setError(''); setNotice('');
    let email = null;
    let phone = null;
    try {
      if (identifierType === 'email') {
        email = identifier.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Saisissez une adresse e-mail valide.');
      } else phone = normalizeLoginPhone(identifier);
    } catch (validationError) {
      setError(validationError.message); setSaving(false); return;
    }
    const institutionalMode = ['create_school','create_institution_account'].includes(mode);
    if (institutionalMode && identifierType !== 'email') { setError('Le compte institutionnel doit utiliser une adresse e-mail.'); setSaving(false); return; }
    const body = {
      mode, school_name: schoolName, school_type: schoolType, school_id: schoolId,
      full_name: fullName, identifier_type: identifierType, email, phone, password, role,
      student_id: ['parent', 'eleve'].includes(role) ? Number(studentId) : null, relationship
    };
    const { data, error: invokeError } = await supabase.functions.invoke('created-school-user', { body });
    if (invokeError) setError('Création impossible : ' + invokeError.message);
    else if (data?.error) setError(data.error);
    else {
      setNotice(data?.message || 'Compte créé avec succès.');
      setSchoolName(''); setFullName(''); setIdentifier(''); setPassword(''); setStudentId('');
    }
    setSaving(false);
  }

  return (
    <section style={styles.panel}>
      <div style={styles.panelTitle}>
        <div><h2>{isSuper ? 'Gestion des écoles et des utilisateurs' : 'Gestion de votre équipe'}</h2>
          <p>{isSuper ? 'Ouvrez une rubrique pour consulter les écoles ou gérer les comptes.' : 'Choisissez une rubrique pour gérer les accès de votre équipe.'}</p></div>
      </div>
      {!isSuper && <div style={{...styles.adminMenuGrid,marginBottom:16}}><button type="button" onClick={() => setActivePanel(current => current === 'create' ? '' : 'create')} style={styles.adminMenuCard}><span style={styles.adminMenuIcon}><Plus size={21}/></span><strong>Créer un compte personnel</strong><span>Ouvrir le formulaire de création d’un membre de l’équipe</span></button></div>}
      {isSuper && <div style={{...styles.adminMenuGrid,marginBottom:16}}>
        <button type="button" onClick={() => setActivePanel(current => current === 'schools' ? '' : 'schools')} style={styles.adminMenuCard}><span style={styles.adminMenuIcon}><Building2 size={21}/></span><strong>Établissements enregistrés</strong><span>Consulter les écoles et leurs comptes</span></button>
        <button type="button" onClick={() => setActivePanel(current => current === 'create' ? '' : 'create')} style={styles.adminMenuCard}><span style={styles.adminMenuIcon}><Plus size={21}/></span><strong>Créer un compte</strong><span>Établissement ou utilisateur</span></button>
      </div>}
      {isSuper && activePanel === 'schools' && <section style={{...styles.panel,minHeight:'calc(100vh - 150px)',marginBottom:20}}>
        <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:18,flexWrap:'wrap'}}>
          <button type="button" onClick={()=>{setSelectedSchoolDetailId('');setActivePanel('');}} style={styles.secondaryButton}><ArrowLeft size={17}/> Retour au menu</button>
          <div><h2 style={{margin:0}}>{selectedSchoolDetailId ? 'Comptes utilisateurs' : 'Établissements enregistrés'}</h2>
          <p style={{margin:'4px 0 0',color:'#64748b'}}>{selectedSchoolDetailId ? 'Consultez et gérez les comptes de cet établissement.' : 'Sélectionnez un établissement pour ouvrir sa page de détails.'}</p></div>
        </div>
        {loadingSchools ? <p style={styles.muted}>Chargement des établissements...</p> : selectedSchoolDetailId ? (() => {
          const school = customerSchools.find(item=>item.school_uuid===selectedSchoolDetailId);
          if(!school) return <div style={styles.empty}>Établissement introuvable. <button type="button" onClick={()=>setSelectedSchoolDetailId('')} style={styles.secondaryButton}>Retour à la liste</button></div>;
          const managers=schoolProfiles.filter(person=>person.school_id===school.school_uuid);
          const subscription=schoolSubscriptions.find(item=>item.school_uuid===school.school_uuid);
          return <div style={{display:'grid',gap:14}}>
            <article style={{...styles.planCard,background:'#f8fbff'}}>
              <h3 style={{marginTop:0,color:'#123b70'}}>{school.name}</h3>
              <p style={styles.planDescription}>{school.school_type==='primaire'?'École primaire':school.school_type==='secondaire'?'École secondaire':school.school_type==='complexe'?'Complexe scolaire':'Type non précisé'} · {school.is_active===false?'Établissement suspendu':subscription?.status==='trial'?'Période d’essai':subscription?.status==='active'&&subscription.starts_at&&new Date(subscription.starts_at)>new Date()?'Abonnement programmé':subscription?.status==='active'?'Abonnement actif':subscription?.status||'Aucun abonnement'}</p>
              <p style={styles.planDescription}>Responsable : {managers.find(x=>x.role==='chef_etablissement')?.full_name||managers[0]?.full_name||'Non renseigné'}</p>
              <p style={styles.planDescription}>E-mail : {school.email||'Non renseigné'} · Téléphone : {school.phone||'Non renseigné'}</p>
              <button type="button" disabled={accountActionSaving} onClick={()=>changeAccessStatus('school',school,school.is_active!==false)} style={school.is_active===false?styles.primaryButton:styles.secondaryButton}>{school.is_active===false?'Réactiver l’établissement':'Suspendre l’établissement'}</button>
            </article>
            <div style={styles.panelTitle}><div><h3>Comptes utilisateurs ({managers.length})</h3><p>Chaque compte peut être consulté séparément.</p></div></div>
            {managers.length===0?<div style={styles.empty}>Aucun compte utilisateur trouvé pour cette école.</div>:(()=>{
              const matchingManagers=managers.filter(person=>[person.full_name,person.email,person.phone,accountRoleLabel(person.role),person.is_active===false?'suspendu':'actif'].filter(Boolean).join(' ').toLocaleLowerCase('fr').includes(accountListSearch.trim().toLocaleLowerCase('fr')));
              const pageSize=15;
              const pageCount=Math.max(1,Math.ceil(matchingManagers.length/pageSize));
              const safePage=Math.min(accountListPage,pageCount);
              const visibleManagers=matchingManagers.slice((safePage-1)*pageSize,safePage*pageSize);
              return <div style={{display:'grid',gap:9}}>
                <div style={{display:'flex',gap:8,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'}}>
                  <input type="search" aria-label="Rechercher un compte utilisateur" value={accountListSearch} onChange={event=>{setAccountListSearch(event.target.value);setAccountListPage(1);}} placeholder="Rechercher nom, e-mail, téléphone, rôle ou statut…" style={{...styles.textInput,flex:'1 1 260px',minWidth:180}}/>
                  <small style={styles.planDescription}>{matchingManagers.length} compte(s) / {managers.length}</small>
                </div>
                {!matchingManagers.length?<div style={styles.empty}>Aucun compte ne correspond à cette recherche.</div>:<>
                  <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
                    <table style={{width:'100%',minWidth:850,borderCollapse:'collapse',fontSize:12}}>
                      <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Nom','Fonction','Identifiant','Création','Statut','Actions'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
                      <tbody>{visibleManagers.map(person=><tr key={person.id}>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700}}>{person.full_name||'Nom non renseigné'}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{accountRoleLabel(person.role)}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{person.email||person.phone||'Non renseigné'}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{person.created_at?new Date(person.created_at).toLocaleDateString('fr-FR'):'—'}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700,color:person.is_active===false?'#b91c1c':'#087a4a'}}>{person.is_active===false?'Suspendu':'Actif'}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>
                          <div style={{display:'flex',gap:6,flexWrap:'wrap',minWidth:310}}>
                            <button type="button" style={styles.secondaryButton} onClick={()=>{setEditingAccountId(person.id);setAccountSheetMode('edit');setAccountName(person.full_name||'');setAccountIdentifierType(person.email?'email':'phone');setAccountIdentifier(person.email||person.phone||'');setAccountNewPassword('');setError('');setNotice('');}}>Modifier</button>
                            <button type="button" style={styles.secondaryButton} onClick={()=>{setEditingAccountId(person.id);setAccountSheetMode('password');setAccountNewPassword('');setError('');setNotice('');}}>Mot de passe</button>
                            <button type="button" disabled={accountActionSaving||school.is_active===false} onClick={()=>changeAccessStatus('user',person,person.is_active!==false)} style={person.is_active===false?styles.primaryButton:styles.secondaryButton}>{person.is_active===false?'Réactiver':'Suspendre'}</button>
                          </div>
                        </td>
                      </tr>)}</tbody>
                    </table>
                  </div>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                    <small style={styles.planDescription}>Page {safePage} / {pageCount}</small>
                    <div style={{display:'flex',gap:6}}>
                      <button type="button" style={styles.secondaryButton} disabled={safePage<=1} onClick={()=>setAccountListPage(page=>Math.max(1,page-1))}>Précédent</button>
                      <button type="button" style={styles.secondaryButton} disabled={safePage>=pageCount} onClick={()=>setAccountListPage(page=>Math.min(pageCount,page+1))}>Suivant</button>
                    </div>
                  </div>
                </>}
              </div>;
            })()}
            <button type="button" onClick={()=>{setMode('create_staff');setSchoolId(school.school_uuid);setActivePanel('create');setSelectedSchoolDetailId('');setError('');setNotice('');}} style={styles.primaryButton}><Plus size={17}/> Créer un compte dans cette école</button>
          </div>;
        })() : <div style={{display:'grid',gap:12}}>
          <div style={{display:'flex',justifyContent:'flex-end'}}><button type="button" onClick={loadSchools} disabled={loadingSchools} style={styles.secondaryButton}><RefreshCw size={16}/> Actualiser</button></div>
          {customerSchools.length===0?<div style={styles.empty}>Aucun établissement client enregistré.</div>:(()=>{
            const matchingSchools=customerSchools.filter(school=>{
              const managers=schoolProfiles.filter(person=>person.school_id===school.school_uuid);
              const subscription=schoolSubscriptions.find(item=>item.school_uuid===school.school_uuid);
              const status=school.is_active===false?'Établissement suspendu':subscription?.status==='active'&&subscription.starts_at&&new Date(subscription.starts_at)>new Date()?'Abonnement programmé':subscription?.status==='active'?'Abonnement actif':subscription?.status==='trial'?'Période d’essai':subscription?.status||'Aucun abonnement';
              const type=school.school_type==='primaire'?'École primaire':school.school_type==='secondaire'?'École secondaire':school.school_type==='complexe'?'Complexe scolaire':'Type non précisé';
              const manager=schoolProfiles.find(p=>p.school_id===school.school_uuid&&p.role==='chef_etablissement')?.full_name||managers[0]?.full_name||'';
              return [school.name,type,status,manager,school.email,school.phone].filter(Boolean).join(' ').toLocaleLowerCase('fr').includes(schoolDirectorySearch.trim().toLocaleLowerCase('fr'));
            });
            const pageSize=15;
            const pageCount=Math.max(1,Math.ceil(matchingSchools.length/pageSize));
            const safePage=Math.min(schoolDirectoryPage,pageCount);
            const visibleSchools=matchingSchools.slice((safePage-1)*pageSize,safePage*pageSize);
            return <div style={{display:'grid',gap:9}}>
              <div style={{display:'flex',gap:8,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'}}>
                <input type="search" aria-label="Rechercher un établissement" value={schoolDirectorySearch} onChange={event=>{setSchoolDirectorySearch(event.target.value);setSchoolDirectoryPage(1);}} placeholder="Rechercher établissement, responsable, type ou statut…" style={{...styles.textInput,flex:'1 1 260px',minWidth:180}}/>
                <small style={styles.planDescription}>{matchingSchools.length} établissement(s) / {customerSchools.length}</small>
              </div>
              {!matchingSchools.length?<div style={styles.empty}>Aucun établissement ne correspond à cette recherche.</div>:<>
                <div style={{overflowX:'auto',border:'1px solid #dbe5f0',borderRadius:10}}>
                  <table style={{width:'100%',minWidth:850,borderCollapse:'collapse',fontSize:12}}>
                    <thead><tr style={{background:'#edf4fb',textAlign:'left'}}>{['Établissement','Type','Responsable','Comptes','Abonnement','Création','Action'].map(h=><th key={h} style={{padding:'9px 8px',borderBottom:'1px solid #cbd9e8',whiteSpace:'nowrap'}}>{h}</th>)}</tr></thead>
                    <tbody>{visibleSchools.map(school=>{
                      const managers=schoolProfiles.filter(person=>person.school_id===school.school_uuid);
                      const subscription=schoolSubscriptions.find(item=>item.school_uuid===school.school_uuid);
                      const statusLabel=school.is_active===false?'Établissement suspendu':subscription?.status==='active'&&subscription.starts_at&&new Date(subscription.starts_at)>new Date()?'Abonnement programmé':subscription?.status==='active'?'Abonnement actif':subscription?.status==='trial'?'Période d’essai':subscription?.status==='pending'?'En attente':subscription?.status==='expired'?'Expiré':subscription?.status==='suspended'?'Suspendu':subscription?.status||'Aucun abonnement';
                      const manager=schoolProfiles.find(p=>p.school_id===school.school_uuid&&p.role==='chef_etablissement')?.full_name||managers[0]?.full_name||'Non renseigné';
                      return <tr key={school.school_uuid}>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700}}>{school.name}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{school.school_type==='primaire'?'Primaire':school.school_type==='secondaire'?'Secondaire':school.school_type==='complexe'?'Complexe':'Non précisé'}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}>{manager}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6',textAlign:'center'}}>{managers.length}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6',fontWeight:700,color:school.is_active===false?'#b91c1c':subscription?.status==='active'||subscription?.status==='trial'?'#087a4a':'#a16207'}}>{statusLabel}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6',whiteSpace:'nowrap'}}>{school.created_at?new Date(school.created_at).toLocaleDateString('fr-FR'):'—'}</td>
                        <td style={{padding:8,borderBottom:'1px solid #edf1f6'}}><button type="button" onClick={()=>setSelectedSchoolDetailId(school.school_uuid)} style={styles.primaryButton}><Users size={15}/> Comptes</button></td>
                      </tr>;
                    })}</tbody>
                  </table>
                </div>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                  <small style={styles.planDescription}>Page {safePage} / {pageCount}</small>
                  <div style={{display:'flex',gap:6}}>
                    <button type="button" style={styles.secondaryButton} disabled={safePage<=1} onClick={()=>setSchoolDirectoryPage(page=>Math.max(1,page-1))}>Précédent</button>
                    <button type="button" style={styles.secondaryButton} disabled={safePage>=pageCount} onClick={()=>setSchoolDirectoryPage(page=>Math.min(pageCount,page+1))}>Suivant</button>
                  </div>
                </div>
              </>}
            </div>;
          })()}
          <div style={styles.note}>La suspension bloque l’accès aux données côté serveur sans supprimer les dossiers scolaires, élèves, classes, bulletins ou paiements.</div>
        </div>}
      </section>}
      {accountSheetMode && <div role="presentation" onClick={()=>{if(!accountActionSaving){setAccountSheetMode('');setEditingAccountId('');}}} style={{position:'fixed',inset:0,zIndex:10020,background:'rgba(9,22,40,.48)',display:'flex',alignItems:'flex-end',justifyContent:'center'}}><section role="dialog" aria-modal="true" aria-label={accountSheetMode==='edit'?'Modifier la fiche du compte':'Réinitialiser le mot de passe'} onClick={e=>e.stopPropagation()} style={{width:'min(100%,620px)',maxHeight:'88vh',overflowY:'auto',background:'#fff',borderRadius:'20px 20px 0 0',padding:'22px 18px max(22px,env(safe-area-inset-bottom))',boxShadow:'0 -12px 40px #0003',display:'grid',gap:10}}><div style={{width:42,height:5,borderRadius:9,background:'#cbd5e1',margin:'-8px auto 8px'}}/><div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><h3 style={{margin:0,color:'#123b70'}}>{accountSheetMode==='edit'?'Modifier la fiche du compte':'Réinitialiser le mot de passe'}</h3><button type="button" onClick={()=>{setAccountSheetMode('');setEditingAccountId('');}} style={styles.secondaryButton}>Fermer</button></div>{accountSheetMode==='edit'?<form onSubmit={e=>{e.preventDefault();const person=schoolProfiles.find(x=>x.id===editingAccountId);if(person)saveAccountChanges(person);}} style={{display:'grid',gap:9}}><label style={styles.label}>Nom complet</label><input style={styles.textInput} value={accountName} onChange={e=>setAccountName(e.target.value)} required/><label style={styles.label}>Identifiant de connexion</label><select style={styles.textInput} value={accountIdentifierType} onChange={e=>{setAccountIdentifierType(e.target.value);setAccountIdentifier('');}}><option value="email">Adresse e-mail</option><option value="phone">Numéro de téléphone</option></select><input style={styles.textInput} type={accountIdentifierType==='email'?'email':'tel'} value={accountIdentifier} onChange={e=>setAccountIdentifier(e.target.value)} required/><button type="submit" disabled={accountActionSaving} style={styles.primaryButton}>{accountActionSaving?'Enregistrement...':'Enregistrer les modifications'}</button></form>:<form onSubmit={e=>{e.preventDefault();const person=schoolProfiles.find(x=>x.id===editingAccountId);if(person)resetAccountPassword(person);}} style={{display:'grid',gap:9}}><label style={styles.label}>Nouveau mot de passe (8 caractères minimum)</label><input type="password" minLength={8} style={styles.textInput} value={accountNewPassword} onChange={e=>setAccountNewPassword(e.target.value)} required/><p style={styles.planDescription}>Communiquez le nouveau mot de passe à l’utilisateur de manière confidentielle.</p><button type="submit" disabled={accountActionSaving} style={styles.primaryButton}>{accountActionSaving?'Mise à jour...':'Confirmer le nouveau mot de passe'}</button></form>}{error&&<p style={styles.error}>{error}</p>}{notice&&<p style={styles.notice}>{notice}</p>}</section></div>}
      {pendingAccessAction && <div role="presentation" onClick={()=>setPendingAccessAction(null)} style={{position:'fixed',inset:0,zIndex:10021,background:'rgba(9,22,40,.48)',display:'flex',alignItems:'flex-end',justifyContent:'center'}}><section role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()} style={{width:'min(100%,560px)',background:'#fff',borderRadius:'20px 20px 0 0',padding:'22px 18px max(22px,env(safe-area-inset-bottom))',display:'grid',gap:12}}><div style={{width:42,height:5,borderRadius:9,background:'#cbd5e1',margin:'-8px auto 8px'}}/><h3 style={{margin:0,color:'#123b70'}}>Confirmer l’opération</h3><p style={styles.planDescription}>Voulez-vous vraiment {pendingAccessAction.suspended?'suspendre':'réactiver'} {pendingAccessAction.label} ? Les données scolaires seront conservées.</p><div style={{display:'flex',gap:9}}><button type="button" onClick={()=>setPendingAccessAction(null)} style={{...styles.secondaryButton,flex:1}}>Annuler</button><button type="button" disabled={accountActionSaving} onClick={()=>changeAccessStatus(pendingAccessAction.kind,pendingAccessAction.target,pendingAccessAction.suspended,true)} style={{...styles.primaryButton,flex:1}}>Confirmer</button></div></section></div>}
      {activePanel === 'create' && <form onSubmit={submit}>
        {isSuper && <div style={styles.field}>
          <label style={styles.label}>Opération</label>
          <select style={styles.textInput} value={mode} onChange={e=>setMode(e.target.value)}>
            <option value="create_school">Créer une école et son compte institutionnel</option>
            <option value="create_institution_account">Créer le compte institutionnel d’une école existante</option>
            <option value="create_staff">Créer un compte personnel dans une école existante</option>
          </select>
        </div>}
        {mode === 'create_school' ? <div style={styles.field}>
          <label style={styles.label}>Nom de l’établissement</label>
          <input style={styles.textInput} value={schoolName} onChange={e=>setSchoolName(e.target.value)} required placeholder="Nom de l’école" />
          <label style={styles.label}>Type d’établissement</label>
          <select style={styles.textInput} value={schoolType} onChange={e=>setSchoolType(e.target.value)} required><option value="primaire">École primaire</option><option value="secondaire">École secondaire</option><option value="complexe">Complexe scolaire (primaire et secondaire)</option></select>
        </div> : isSuper ? <div style={styles.field}>
          <label style={styles.label}>Établissement</label>
          <select style={styles.textInput} value={schoolId} onChange={e=>setSchoolId(e.target.value)} required>
            {schools.map(s=><option key={s.school_uuid} value={s.school_uuid}>{s.name}</option>)}
          </select>
        </div> : null}
        <div style={styles.formGrid}>
          <div style={styles.field}><label style={styles.label}>{['create_school','create_institution_account'].includes(mode) ? 'Nom du compte institutionnel' : 'Nom complet'}</label>
            <input style={styles.textInput} value={fullName} onChange={e=>setFullName(e.target.value)} required /></div>
          <div style={styles.field}><label style={styles.label}>Identifiant de connexion *</label>
            {['create_school','create_institution_account'].includes(mode)
              ? <><input type="email" style={styles.textInput} value={identifier} onChange={e=>{setIdentifier(e.target.value);setIdentifierType('email');}} required placeholder="adresse@etablissement.cd" /><small>Compte institutionnel : connexion par e-mail uniquement.</small></>
              : <><input type="tel" style={styles.textInput} value={identifier} onChange={e=>{setIdentifier(e.target.value);setIdentifierType('phone');}} required placeholder="+243833336000" /><small>Compte personnel : connexion par numéro de téléphone.</small></>}
          </div>
          <div style={styles.field}><label style={styles.label}>Mot de passe provisoire (8 caractères minimum)</label>
            <input type="password" minLength={8} style={styles.textInput} value={password} onChange={e=>setPassword(e.target.value)} required /></div>
          
          {mode === 'create_staff' && <div style={styles.field}><label style={styles.label}>Fonction au sein de l’établissement *</label>
            <select style={styles.textInput} value={role} onChange={e=>setRole(e.target.value)} required>
              {staffRoleOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select></div>}
          {mode === 'create_staff' && ['parent', 'eleve'].includes(role) && <>
            <div style={styles.field}><label style={styles.label}>{role === 'eleve' ? 'Dossier de l’élève à rattacher *' : 'Enfant à rattacher *'}</label>
              <select style={styles.textInput} value={studentId} onChange={e=>setStudentId(e.target.value)} required>
                <option value="">Choisir un élève</option>
                {studentsForParent.map(student => <option key={student.id} value={student.id}>{[student.nom,student.post_nom,student.prenom].filter(Boolean).join(' ')}{student.matricule ? ' · '+student.matricule : ''}</option>)}
              </select>
              {studentsForParent.length === 0 && <p style={styles.muted}>Aucun élève disponible dans cet établissement.</p>}
            </div>
            <div style={styles.field}><label style={styles.label}>Lien avec l’élève</label>
              <select style={styles.textInput} value={relationship} onChange={e=>setRelationship(e.target.value)}>
                <option>Parent / responsable</option><option>Père</option><option>Mère</option><option>Tuteur / tutrice</option><option>Autre responsable</option>
              </select>
            </div>
          </>}
        </div>
        {error && <p style={styles.error}>{error}</p>}
        {notice && <p style={styles.notice}><CheckCircle2 size={17} /> {notice}</p>}
        <button type="submit" disabled={saving || (mode === 'create_staff' && isSuper && !schoolId)} style={styles.primaryButton}>
          {saving ? <LoaderCircle size={18}/> : <Plus size={18}/>}
          {saving ? 'Création en cours...' : mode === 'create_school' ? 'Créer l’école et son compte institutionnel' : 'Créer le compte utilisateur'}
        </button>
      </form>}
      {activePanel === 'create' && <div style={styles.note}>Le mot de passe provisoire doit être communiqué à l’utilisateur de manière confidentielle. Les comptes sont créés côté serveur avec vérification des autorisations.</div>}
    </section>
  );
}

const styles = {
  page: { minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px', background: 'linear-gradient(135deg, #eaf1fb, #f8fafc)', fontFamily: 'Inter, system-ui, -apple-system, Segoe UI, sans-serif' },
  card: { width: '100%', maxWidth: '430px', background: '#fff', padding: '32px 25px', borderRadius: '18px', boxShadow: '0 12px 40px rgba(15, 40, 80, 0.12)' },
  logo: { width: '76px', height: '76px', margin: '0 auto 18px', borderRadius: '20px', background: '#123b70', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  title: { textAlign: 'center', color: '#123b70', fontSize: '25px', marginBottom: '9px' },
  subtitle: { textAlign: 'center', color: '#64748b', marginBottom: '20px' },
  brand: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', color: '#2563eb', fontWeight: 'bold', marginBottom: '25px' },
  label: { display: 'block', color: '#334155', fontWeight: 'bold', margin: '12px 0 8px', fontSize: '14px' },
  inputBox: { display: 'flex', alignItems: 'center', gap: '10px', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '0 12px', height: '50px' },
  input: { flex: 1, width: '100%', border: 'none', outline: 'none', fontSize: '15px', background: 'transparent' },
  eye: { border: 'none', background: 'transparent', color: '#64748b', padding: '5px' },
  button: { width: '100%', minHeight: '50px', marginTop: '24px', border: 'none', borderRadius: '10px', background: '#123b70', color: '#fff', fontSize: '16px', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', cursor: 'pointer' },
  error: { color: '#b91c1c', background: '#fef2f2', padding: '12px', borderRadius: '8px', fontSize: '14px', marginTop: '15px' },
  footer: { textAlign: 'center', color: '#94a3b8', fontSize: '12px', marginTop: '25px' },
  profile: { textAlign: 'center', background: '#f0fdf4', padding: '22px', borderRadius: '12px', marginTop: '25px', color: '#334155' },
  success: { color: '#168653', fontWeight: 'bold', marginTop: '15px' },
  adminPage: { minHeight: '100vh', background: 'linear-gradient(180deg, #edf3fb 0%, #f7f9fc 260px, #f5f7fb 100%)', fontFamily: 'Inter, system-ui, -apple-system, Segoe UI, sans-serif', color: '#172b4d' },
  adminHeader: { background: 'linear-gradient(110deg, #ffffff 0%, #f2f7ff 100%)', color: '#082c67', padding: '10px 20px', borderBottom: '1px solid #d9e6f5', boxShadow: '0 3px 14px rgba(8,44,103,.09)' },
  headerInner: { maxWidth: '1050px', margin: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' },
  headerBrand: { display: 'flex', alignItems: 'center', gap: '10px', color: '#092b66' },
  smallLogo: { width: '42px', height: '42px', borderRadius: '12px', background: 'rgba(255,255,255,.15)', display: 'grid', placeItems: 'center' },
  logoutButton: { display: 'flex', alignItems: 'center', gap: '7px', border: '1px solid rgba(255,255,255,.45)', color: '#fff', background: 'transparent', borderRadius: '8px', padding: '9px 12px', cursor: 'pointer' },
  adminContent: { maxWidth: 'none', margin: 'auto', padding: '14px 16px 34px' },
  welcome: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '18px', minHeight: '150px', background: 'linear-gradient(105deg, #d9edff 0%, #edf7ff 58%, #d5ebff 100%)', border: '1px solid #b9d8fa', borderRadius: '15px', padding: '22px 26px', marginBottom: '20px', boxShadow: '0 5px 16px rgba(13,63,130,.09)' },
  eyebrow: { color: '#2563eb', fontWeight: '800', fontSize: '11px', letterSpacing: '1.4px', margin: '0 0 9px' },
  pageHeading: { margin: '0 0 8px', color: '#123b70', fontSize: 'clamp(23px, 4vw, 31px)', lineHeight: 1.18, fontWeight: '800', letterSpacing: '-.5px' },
  welcomeMeta: { margin: 0, color: '#64748b', fontSize: '13px', lineHeight: 1.6 },
  metaDot: { color: '#3b82c4', padding: '0 5px', fontWeight: 'bold' },
  welcomeIcon: { width: '58px', height: '58px', borderRadius: '16px', background: '#eaf1fb', color: '#123b70', display: 'grid', placeItems: 'center', flexShrink: 0 },
  panel: { background: '#fff', border: '1px solid #cbdced', borderRadius: '15px', padding: '20px', marginBottom: '18px', boxShadow: '0 4px 15px rgba(12,48,92,.07)' },
  panelTitle: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '19px', paddingBottom: '13px', borderBottom: '1px solid #edf1f7' },
  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' },
  field: { minWidth: 0 },
  textInput: { width: '100%', boxSizing: 'border-box', height: '46px', border: '1px solid #cbd8e8', borderRadius: '10px', padding: '0 13px', fontSize: '14px', background: '#fff', color: '#172b4d', outlineColor: '#3b82f6', boxShadow: '0 1px 2px rgba(15,40,80,.025)' },
  checkField: { display: 'flex', alignItems: 'end', paddingBottom: '10px', fontSize: '14px' },
  note: { marginTop: '14px', padding: '11px 13px', background: '#eff6ff', color: '#1e40af', borderRadius: '8px', fontSize: '13px', lineHeight: 1.5 },
  primaryButton: { marginTop: '16px', minHeight: '46px', padding: '0 18px', border: 0, borderRadius: '10px', background: 'linear-gradient(110deg, #123b70, #2563a6)', color: '#fff', fontWeight: '700', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer', boxShadow: '0 4px 10px rgba(18,59,112,.18)' },
  secondaryButton: { minHeight: '38px', padding: '8px 12px', border: '1px solid #d5dfec', borderRadius: '9px', background: '#fff', color: '#284563', display: 'inline-flex', alignItems: 'center', gap: '7px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  notice: { display: 'flex', alignItems: 'center', gap: '7px', color: '#168653', background: '#f0fdf4', padding: '10px 12px', borderRadius: '8px', fontSize: '14px' },
  muted: { display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b' },
  empty: { padding: '24px', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px' },
  planList: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '13px' },
  planCard: { border: '1px solid #e1e9f3', borderRadius: '13px', padding: '18px', background: 'linear-gradient(150deg, #fff, #fbfdff)', boxShadow: '0 3px 12px rgba(15,40,80,.035)' },
  planTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '8px' },
  duration: { display: 'inline-block', color: '#64748b', fontSize: '12px', marginTop: '5px' },
  activeBadge: { color: '#15803d', background: '#dcfce7', borderRadius: '20px', padding: '5px 9px', fontSize: '11px', fontWeight: 'bold' },
  inactiveBadge: { color: '#64748b', background: '#e2e8f0', borderRadius: '20px', padding: '5px 9px', fontSize: '11px', fontWeight: 'bold' },
  pendingBadge: { color: '#92400e', background: '#fef3c7', borderRadius: '20px', padding: '5px 9px', fontSize: '11px', fontWeight: 'bold' },
  planDescription: { color: '#64748b', fontSize: '13px', lineHeight: 1.4 },
  prices: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', background: '#f8fafc', borderRadius: '8px', padding: '12px', margin: '13px 0' },
  planActions: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  adminMenuGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '9px' },
  schoolMenuGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '9px' },
  schoolMenuCard: { position: 'relative', overflow: 'hidden', minHeight: '78px', border: '1px solid #dbe6f2', borderRadius: '11px', background: '#fff', padding: '8px', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: '8px', textAlign: 'left', color: '#173b63', cursor: 'pointer', boxShadow: '0 3px 10px rgba(15,40,80,.06)', transition: 'transform .18s ease', fontSize: '16px', lineHeight: 1.2 },
  schoolMenuIcon: { width: '30px', height: '30px', borderRadius: '8px', display: 'grid', placeItems: 'center', color: '#174f88', background: '#eaf2fb', flexShrink: 0 },
  adminMenuCard: { minHeight: '82px', border: '1px solid #dbe6f2', borderRadius: '11px', background: '#fff', padding: '8px', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: '8px', textAlign: 'left', color: '#173b63', fontSize: '15px', cursor: 'pointer', boxShadow: '0 3px 10px rgba(15,40,80,.06)' },
  adminMenuIcon: { width: '30px', height: '30px', borderRadius: '8px', background: '#eaf2fb', color: '#174f88', display: 'grid', placeItems: 'center', flexShrink: 0 },
  sectionToolbar: { display: 'flex', alignItems: 'center', gap: '14px', background: '#fff', borderRadius: '12px', padding: '12px 15px', marginBottom: '14px', flexWrap: 'wrap' },
  sectionVisualIcon: { width: '52px', height: '52px', borderRadius: '15px', background: 'linear-gradient(145deg,#e6f1ff,#cfe3fb)', color: '#174f88', border: '1px solid #bfd7f2', display: 'grid', placeItems: 'center', flexShrink: 0, boxShadow: '0 3px 10px rgba(18,59,112,.10)' }
};

export default App;
