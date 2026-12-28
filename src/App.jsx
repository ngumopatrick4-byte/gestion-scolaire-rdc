import React, { useState } from 'react';
import { supabase } from './supabaseClient.js';
import {
  GraduationCap,
  Eye,
  EyeOff,
  Lock,
  Mail,
  LogOut,
  School,
  ShieldCheck,
  LoaderCircle
} from 'lucide-react';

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
            <p>École : {profile.school_id || 'Administration générale'}</p>
            <p style={styles.success}>Connexion sécurisée réussie.</p>
          </div>
          <button onClick={handleLogout} style={styles.button}>
            <LogOut size={18} /> Déconnexion
          </button>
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

        <div style={styles.brand}>
          <School size={17} /> MR-PEN
        </div>

        <form onSubmit={handleLogin}>
          <label style={styles.label}>Adresse e-mail</label>
          <div style={styles.inputBox}>
            <Mail size={19} color="#64748b" />
            <input
              type="email"
              placeholder="Votre adresse e-mail"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              style={styles.input}
            />
          </div>

          <label style={styles.label}>Mot de passe</label>
          <div style={styles.inputBox}>
            <Lock size={19} color="#64748b" />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Votre mot de passe"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              style={styles.input}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={styles.eye}
            >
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

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '20px',
    background: 'linear-gradient(135deg, #eaf1fb, #f8fafc)',
    fontFamily: 'Arial, sans-serif'
  },
  card: {
    width: '100%',
    maxWidth: '430px',
    background: '#ffffff',
    padding: '32px 25px',
    borderRadius: '18px',
    boxShadow: '0 12px 40px rgba(15, 40, 80, 0.12)'
  },
  logo: {
    width: '76px',
    height: '76px',
    margin: '0 auto 18px',
    borderRadius: '20px',
    background: '#123b70',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    textAlign: 'center',
    color: '#123b70',
    fontSize: '25px',
    marginBottom: '9px'
  },
  subtitle: {
    textAlign: 'center',
    color: '#64748b',
    marginBottom: '20px'
  },
  brand: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '8px',
    color: '#2563eb',
    fontWeight: 'bold',
    marginBottom: '25px'
  },
  label: {
    display: 'block',
    color: '#334155',
    fontWeight: 'bold',
    margin: '17px 0 8px'
  },
  inputBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    border: '1px solid #cbd5e1',
    borderRadius: '10px',
    padding: '0 12px',
    height: '50px'
  },
  input: {
    flex: 1,
    width: '100%',
    border: 'none',
    outline: 'none',
    fontSize: '15px',
    background: 'transparent'
  },
  eye: {
    border: 'none',
    background: 'transparent',
    color: '#64748b',
    padding: '5px'
  },
  button: {
    width: '100%',
    minHeight: '50px',
    marginTop: '24px',
    border: 'none',
    borderRadius: '10px',
    background: '#123b70',
    color: 'white',
    fontSize: '16px',
    fontWeight: 'bold',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '10px',
    cursor: 'pointer'
  },
  error: {
    color: '#dc2626',
    background: '#fef2f2',
    padding: '12px',
    borderRadius: '8px',
    fontSize: '14px',
    marginTop: '15px'
  },
  footer: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: '12px',
    marginTop: '25px'
  },
  profile: {
    textAlign: 'center',
    background: '#f0fdf4',
    padding: '22px',
    borderRadius: '12px',
    marginTop: '25px',
    color: '#334155'
  },
  success: {
    color: '#168653',
    fontWeight: 'bold',
    marginTop: '15px'
  }
};
