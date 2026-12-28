import React, { useEffect, useState } from 'react';
import { supabase } from './supabaseClient.js';
import {
  GraduationCap, Eye, EyeOff, Lock, Mail, LogOut, School,
  ShieldCheck, LoaderCircle, CreditCard, Plus, Pencil, RefreshCw,
  CheckCircle2, XCircle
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

export default function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  async function handleLogin(e) {
    e.preventDefault();
    setMessage('');
    if (!supabase) {
      setMessage('La configuration Supabase est incomplète.');
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });
      if (error) throw error;

      const { data: userProfile, error: profileError } = await supabase
        .from('Profiles')
        .select('full_name, email, role, school_id')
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
    setEmail('');
    setPassword('');
  }

  if (user && profile) {
    if (profile.role === 'super_admin') {
      return <AdminDashboard profile={profile} onLogout={handleLogout} />;
    }
    return (
      <main style={styles.page}>
        <section style={styles.card}>
          <div style={styles.logo}><GraduationCap size={38} /></div>
          <h1 style={styles.title}>Gestion Scolaire RDC</h1>
          <p style={styles.subtitle}>Bienvenue dans votre espace de gestion.</p>
          <div style={styles.profile}>
            <ShieldCheck size={30} color="#168653" />
            <h2>{profile.full_name || profile.email}</h2>
            <p>Rôle : {profile.role}</p>
            <p>École : {profile.school_id || 'Non attribuée'}</p>
            <p style={styles.success}>Connexion sécurisée réussie.</p>
          </div>
          <button onClick={handleLogout} style={styles.button}><LogOut size={18} /> Déconnexion</button>
        </section>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <section style={styles.card}>
        <div style={styles.logo}><GraduationCap size={42} /></div>
        <h1 style={styles.title}>Gestion Scolaire RDC</h1>
        <p style={styles.subtitle}>La gestion scolaire simplifiée en RDC</p>
        <div style={styles.brand}><School size={17} /> MR-PEN</div>
        <form onSubmit={handleLogin}>
          <label style={styles.label}>Adresse e-mail</label>
          <div style={styles.inputBox}>
            <Mail size={19} color="#64748b" />
            <input type="email" placeholder="Votre adresse e-mail" value={email}
              onChange={e => setEmail(e.target.value)} required style={styles.input} />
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
    </main>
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
    const reviewedAt = new Date().toISOString();
    const changes = {
      status: decision,
      reviewed_at: reviewedAt,
      ...(decision === 'confirmed' ? { confirmed_at: reviewedAt, confirmed_by: authData.user.id } : {})
    };
    const { error: updateError } = await supabase
      .from('subscription_payments')
      .update(changes)
      .eq('id', payment.id)
      .eq('status', 'pending');
    if (updateError) {
      setPaymentError('Traitement impossible : ' + updateError.message);
    } else {
      setPaymentNotice(decision === 'confirmed'
        ? 'Paiement confirmé. L’activation de l’abonnement sera traitée par la procédure sécurisée.'
        : 'Paiement rejeté.');
      await loadPayments();
    }
    setProcessingPayment(null);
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

  useEffect(() => { loadPlans(); loadPayments(); }, []);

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
      price_cdf: Number(form.price_cdf),
      price_usd: Number(form.price_usd),
      is_active: Boolean(form.is_active)
    };

    if (!payload.name || ![1, 3, 6, 12].includes(payload.duration_months) ||
        !Number.isFinite(payload.price_cdf) || payload.price_cdf < 0 ||
        !Number.isFinite(payload.price_usd) || payload.price_usd < 0) {
      setError('Vérifiez le nom, la durée et les deux tarifs. Les montants doivent être positifs ou égaux à zéro.');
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
    <main style={styles.adminPage}>
      <header style={styles.adminHeader}>
        <div style={styles.headerInner}>
          <div style={styles.headerBrand}>
            <div style={styles.smallLogo}><GraduationCap size={25} /></div>
            <div><strong>Gestion Scolaire RDC</strong><span>Administration Mr-pen</span></div>
          </div>
          <button onClick={onLogout} style={styles.logoutButton}><LogOut size={17} /> Déconnexion</button>
        </div>
      </header>

      <div style={styles.adminContent}>
        <section style={styles.welcome}>
          <div>
            <p style={styles.eyebrow}>ESPACE SUPER ADMINISTRATEUR</p>
            <h1>Gestion des abonnements</h1>
            <p>Bienvenue {profile.full_name || profile.email}. Configurez les forfaits proposés aux établissements.</p>
          </div>
          <div style={styles.welcomeIcon}><CreditCard size={30} /></div>
        </section>

        <section style={styles.panel}>
          <div style={styles.panelTitle}>
            <div><h2>{editingId ? 'Modifier un forfait' : 'Créer un forfait'}</h2>
              <p>Définissez le prix en francs congolais et en dollars américains.</p></div>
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
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Prix en CDF</label>
                <input style={styles.textInput} type="number" min="0" step="0.01"
                  value={form.price_cdf} placeholder="Ex. 50000"
                  onChange={e => setForm({ ...form, price_cdf: e.target.value })} required />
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
            <div style={styles.note}>Une modification de tarif s'applique aux futurs abonnements. Les abonnements déjà payés conservent leur montant initial.</div>
            {error && <p style={styles.error}>{error}</p>}
            {notice && <p style={styles.notice}><CheckCircle2 size={17} /> {notice}</p>}
            <button type="submit" disabled={saving} style={styles.primaryButton}>
              {saving ? <LoaderCircle size={18} /> : editingId ? <Pencil size={18} /> : <Plus size={18} />}
              {saving ? 'Enregistrement...' : editingId ? 'Enregistrer les modifications' : 'Ajouter le forfait'}
            </button>
          </form>
        </section>

        <section style={styles.panel}>
          <div style={styles.panelTitle}>
            <div><h2>Forfaits disponibles</h2><p>Tarifs configurés pour les établissements scolaires.</p></div>
            <button onClick={loadPlans} style={styles.secondaryButton}><RefreshCw size={16} /> Actualiser</button>
          </div>
          {loadingPlans ? <p style={styles.muted}><LoaderCircle size={17} /> Chargement des forfaits...</p> :
            plans.length === 0 ? <div style={styles.empty}>Aucun forfait enregistré. Créez votre premier forfait ci-dessus.</div> :
            <div style={styles.planList}>
              {plans.map(plan => (
                <article key={plan.id} style={styles.planCard}>
                  <div style={styles.planTop}>
                    <div><h3>{plan.name}</h3><span style={styles.duration}>{durationLabels[plan.duration_months] || plan.duration_months + ' mois'}</span></div>
                    <span style={plan.is_active ? styles.activeBadge : styles.inactiveBadge}>
                      {plan.is_active ? 'Actif' : 'Désactivé'}
                    </span>
                  </div>
                  {plan.description && <p style={styles.planDescription}>{plan.description}</p>}
                  <div style={styles.prices}>
                    <div><strong>{Number(plan.price_cdf).toLocaleString('fr-FR')} CDF</strong><span>Prix en francs congolais</span></div>
                    <div><strong>{Number(plan.price_usd).toLocaleString('en-US')} USD</strong><span>Prix en dollars</span></div>
                  </div>
                  <div style={styles.planActions}>
                    <button onClick={() => startEdit(plan)} style={styles.secondaryButton}><Pencil size={15} /> Modifier</button>
                    <button onClick={() => togglePlan(plan)} style={styles.secondaryButton}>
                      {plan.is_active ? <XCircle size={15} /> : <CheckCircle2 size={15} />}
                      {plan.is_active ? 'Désactiver' : 'Activer'}
                    </button>
                  </div>
                </article>
              ))}
            </div>}
        </section>
        <section style={styles.panel}>
          <div style={styles.panelTitle}>
            <div><h2>Paiements des abonnements</h2><p>Consultez les références et vérifiez les paiements transmis par les établissements.</p></div>
            <button onClick={loadPayments} style={styles.secondaryButton}><RefreshCw size={16} /> Actualiser</button>
          </div>
          {paymentError && <p style={styles.error}>{paymentError}</p>}
          {paymentNotice && <p style={styles.notice}><CheckCircle2 size={17} /> {paymentNotice}</p>}
          {loadingPayments ? <p style={styles.muted}><LoaderCircle size={17} /> Chargement des paiements...</p> :
            payments.length === 0 ? <div style={styles.empty}>Aucun paiement transmis pour le moment.</div> :
            <div style={styles.planList}>
              {payments.map(payment => (
                <article key={payment.id} style={styles.planCard}>
                  <div style={styles.planTop}>
                    <div><h3>{Number(payment.amount).toLocaleString('fr-FR')} {payment.currency}</h3>
                      <span style={styles.duration}>École : {payment.school_uuid}</span></div>
                    <span style={payment.status === 'confirmed' ? styles.activeBadge : payment.status === 'pending' ? styles.pendingBadge : styles.inactiveBadge}>
                      {payment.status === 'confirmed' ? 'Confirmé' : payment.status === 'pending' ? 'En attente' : payment.status === 'rejected' ? 'Rejeté' : payment.status}
                    </span>
                  </div>
                  <p style={styles.planDescription}>Mode : {payment.payment_method || 'Non précisé'} · Référence : {payment.transaction_reference || 'Non fournie'}</p>
                  <p style={styles.planDescription}>Payeur : {payment.payer_name || 'Non précisé'} · Téléphone : {payment.payer_phone || 'Non précisé'}</p>
                  <p style={styles.planDescription}>Date : {payment.paid_at ? new Date(payment.paid_at).toLocaleString('fr-FR') : new Date(payment.created_at).toLocaleString('fr-FR')}</p>
                  {payment.status === 'pending' && <div style={styles.planActions}>
                    <button disabled={processingPayment === payment.id} onClick={() => reviewPayment(payment, 'confirmed')} style={styles.primaryButton}>
                      {processingPayment === payment.id ? <LoaderCircle size={15} /> : <CheckCircle2 size={15} />} Confirmer
                    </button>
                    <button disabled={processingPayment === payment.id} onClick={() => reviewPayment(payment, 'rejected')} style={styles.secondaryButton}>
                      <XCircle size={15} /> Rejeter
                    </button>
                  </div>}
                </article>
              ))}
            </div>}
          <div style={styles.note}>Important : confirmer un paiement valide son règlement. L’activation automatique de l’abonnement sera ajoutée séparément avec une procédure serveur sécurisée.</div>
        </section>
        
        <p style={styles.footer}>© 2026 Mr-pen · Gestion Scolaire RDC</p>
      </div>
    </main>
  );
}

const styles = {
  page: { minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px', background: 'linear-gradient(135deg, #eaf1fb, #f8fafc)', fontFamily: 'Arial, sans-serif' },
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
  adminPage: { minHeight: '100vh', background: '#f3f6fb', fontFamily: 'Arial, sans-serif', color: '#172b4d' },
  adminHeader: { background: '#123b70', color: '#fff', padding: '14px 20px', boxShadow: '0 3px 12px rgba(15,40,80,.15)' },
  headerInner: { maxWidth: '1050px', margin: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' },
  headerBrand: { display: 'flex', alignItems: 'center', gap: '10px' },
  smallLogo: { width: '42px', height: '42px', borderRadius: '12px', background: 'rgba(255,255,255,.15)', display: 'grid', placeItems: 'center' },
  logoutButton: { display: 'flex', alignItems: 'center', gap: '7px', border: '1px solid rgba(255,255,255,.45)', color: '#fff', background: 'transparent', borderRadius: '8px', padding: '9px 12px', cursor: 'pointer' },
  adminContent: { maxWidth: '1050px', margin: 'auto', padding: '24px 16px 40px' },
  welcome: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '15px', background: '#fff', borderRadius: '14px', padding: '22px', marginBottom: '18px', boxShadow: '0 4px 18px rgba(15,40,80,.05)' },
  eyebrow: { color: '#2563eb', fontWeight: 'bold', fontSize: '11px', letterSpacing: '1px', margin: '0 0 8px' },
  welcomeIcon: { width: '58px', height: '58px', borderRadius: '16px', background: '#eaf1fb', color: '#123b70', display: 'grid', placeItems: 'center', flexShrink: 0 },
  panel: { background: '#fff', borderRadius: '14px', padding: '22px', marginBottom: '18px', boxShadow: '0 4px 18px rgba(15,40,80,.05)' },
  panelTitle: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' },
  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' },
  field: { minWidth: 0 },
  textInput: { width: '100%', boxSizing: 'border-box', height: '44px', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0 11px', fontSize: '14px', background: '#fff', color: '#172b4d' },
  checkField: { display: 'flex', alignItems: 'end', paddingBottom: '10px', fontSize: '14px' },
  note: { marginTop: '14px', padding: '11px 13px', background: '#eff6ff', color: '#1e40af', borderRadius: '8px', fontSize: '13px', lineHeight: 1.5 },
  primaryButton: { marginTop: '16px', minHeight: '45px', padding: '0 17px', border: 0, borderRadius: '8px', background: '#123b70', color: '#fff', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer' },
  secondaryButton: { minHeight: '36px', padding: '7px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', background: '#fff', color: '#334155', display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px' },
  notice: { display: 'flex', alignItems: 'center', gap: '7px', color: '#168653', background: '#f0fdf4', padding: '10px 12px', borderRadius: '8px', fontSize: '14px' },
  muted: { display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b' },
  empty: { padding: '24px', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px' },
  planList: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '13px' },
  planCard: { border: '1px solid #e2e8f0', borderRadius: '11px', padding: '16px', background: '#fff' },
  planTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '8px' },
  duration: { display: 'inline-block', color: '#64748b', fontSize: '12px', marginTop: '5px' },
  activeBadge: { color: '#15803d', background: '#dcfce7', borderRadius: '20px', padding: '5px 9px', fontSize: '11px', fontWeight: 'bold' },
  inactiveBadge: { color: '#64748b', background: '#e2e8f0', borderRadius: '20px', padding: '5px 9px', fontSize: '11px', fontWeight: 'bold' },
  pendingBadge: { color: '#92400e', background: '#fef3c7', borderRadius: '20px', padding: '5px 9px', fontSize: '11px', fontWeight: 'bold' },
  planDescription: { color: '#64748b', fontSize: '13px', lineHeight: 1.4 },
  prices: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', background: '#f8fafc', borderRadius: '8px', padding: '12px', margin: '13px 0' },
  planActions: { display: 'flex', flexWrap: 'wrap', gap: '8px' }
};
