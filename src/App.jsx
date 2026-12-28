
import React, { useState } from 'react';

function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');

  function handleSubmit(e) {
    e.preventDefault();

    if (!email || !password) {
      setMessage('Veuillez remplir tous les champs.');
      return;
    }

    setMessage(
      'Interface prête. La connexion sécurisée sera activée avec Supabase.'
    );
  }

  return (
    <div className="page">
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; font-family: Arial, sans-serif; }
        .page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          background: linear-gradient(135deg, #eaf1fa, #f8fafc);
        }
        .login-card {
          width: 100%;
          max-width: 430px;
          background: white;
          padding: 36px 30px;
          border-radius: 20px;
          box-shadow: 0 12px 40px rgba(18, 59, 112, 0.12);
        }
        .brand {
          text-align: center;
          margin-bottom: 30px;
        }
        .logo {
          width: 66px;
          height: 66px;
          margin: auto;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #123b70;
          color: white;
          border-radius: 18px;
          font-size: 28px;
          font-weight: bold;
        }
        h1 {
          color: #123b70;
          font-size: 23px;
          margin: 17px 0 6px;
        }
        .subtitle {
          color: #64748b;
          font-size: 14px;
        }
        h2 {
          color: #1e293b;
          font-size: 21px;
          margin-bottom: 8px;
        }
        .description {
          color: #64748b;
          font-size: 14px;
          margin-bottom: 25px;
        }
        label {
          display: block;
          color: #334155;
          font-size: 14px;
          font-weight: bold;
          margin: 17px 0 8px;
        }
        input {
          width: 100%;
          padding: 14px;
          border: 1px solid #cbd5e1;
          border-radius: 9px;
          font-size: 15px;
          outline: none;
        }
        input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px #dbeafe;
        }
        .password-box {
          display: flex;
          gap: 8px;
        }
        .password-box input { flex: 1; min-width: 0; }
        .show-button {
          border: 1px solid #cbd5e1;
          background: #f8fafc;
          border-radius: 9px;
          padding: 0 12px;
          color: #123b70;
          cursor: pointer;
        }
        .submit {
          width: 100%;
          margin-top: 25px;
          padding: 15px;
          background: #123b70;
          color: white;
          border: none;
          border-radius: 9px;
          font-size: 16px;
          font-weight: bold;
          cursor: pointer;
        }
        .submit:active { background: #2563eb; }
        .message {
          margin-top: 16px;
          padding: 12px;
          background: #eff6ff;
          color: #1e40af;
          border-radius: 8px;
          font-size: 13px;
          line-height: 1.5;
        }
        .footer {
          text-align: center;
          color: #94a3b8;
          font-size: 12px;
          margin-top: 28px;
        }
        @media (max-width: 480px) {
          .page { padding: 14px; }
          .login-card { padding: 28px 21px; }
        }
      `}</style>

      <div className="login-card">
        <div className="brand">
          <div className="logo">GS</div>
          <h1>GESTION SCOLAIRE RDC</h1>
          <div className="subtitle">
            Une gestion moderne des établissements scolaires
          </div>
        </div>

        <h2>Bienvenue !</h2>
        <p className="description">
          Connectez-vous à votre espace de gestion scolaire.
        </p>

        <form onSubmit={handleSubmit}>
          <label>Adresse e-mail</label>
          <input
            type="email"
            placeholder="Exemple : nom@ecole.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />

          <label>Mot de passe</label>
          <div className="password-box">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Votre mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="show-button"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? 'Masquer' : 'Voir'}
            </button>
          </div>

          <button type="submit" className="submit">
            Se connecter
          </button>
        </form>

        {message && <div className="message">{message}</div>}

        <div className="footer">
          Développé par Mr-pen · RDC
          <br />
          © 2026 Gestion Scolaire RDC
        </div>
      </div>
    </div>
  );
}

export default App;
