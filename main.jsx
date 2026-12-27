import React from 'react';
import ReactDOM from 'react-dom/client';

function App() {
  return (
    <div>
      <h1>Gestion Scolaire RDC</h1>
      <h2>Bienvenue sur notre plateforme</h2>
      <p>
        Une solution moderne pour les écoles de la RDC.
      </p>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
