// Mode clair / sombre.
// - Par défaut, l'application suit le réglage du téléphone (clair ou sombre).
// - Le bouton 🌙 / ☀️ en haut à droite permet de choisir à la main ; le choix est mémorisé sur l'appareil.
// Ce fichier est chargé AVANT l'affichage de la page pour éviter un éclair blanc au démarrage.
(function () {
  const racine = document.documentElement;
  const systeme = window.matchMedia('(prefers-color-scheme: dark)');

  // Lit le choix mémorisé ('dark', 'light' ou rien = suivre le téléphone).
  function choix() {
    try { return localStorage.getItem('theme'); } catch (e) { return null; }
  }

  function appliquer() {
    const c = choix();
    const sombre = c ? c === 'dark' : systeme.matches;
    racine.dataset.theme = sombre ? 'dark' : 'light';
    const bouton = document.getElementById('theme');
    if (bouton) {
      bouton.textContent = sombre ? '☀️' : '🌙';
      bouton.title = sombre ? 'Passer en mode clair' : 'Passer en mode sombre';
    }
  }

  appliquer();
  systeme.addEventListener('change', appliquer); // si le téléphone change de mode et qu'aucun choix manuel n'est fait

  document.addEventListener('DOMContentLoaded', () => {
    const bouton = document.getElementById('theme');
    bouton.addEventListener('click', () => {
      const sombreMaintenant = racine.dataset.theme === 'dark';
      try { localStorage.setItem('theme', sombreMaintenant ? 'light' : 'dark'); } catch (e) { /* stockage indisponible */ }
      appliquer();
    });
    appliquer();
  });
})();
