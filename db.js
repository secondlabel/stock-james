// Stockage des données dans le téléphone (IndexedDB).
// Rien n'est envoyé sur Internet : tout reste dans le navigateur de l'appareil.

const DB = (() => {
  let base;

  // Ouvre (ou crée) la base de données.
  function ouvrir() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('stock-vinted', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore('articles', { keyPath: 'id', autoIncrement: true });
        db.createObjectStore('reglages', { keyPath: 'cle' });
      };
      req.onsuccess = () => { base = req.result; resolve(); };
      req.onerror = () => reject(req.error);
    });
  }

  // Petit outil : exécute une opération et renvoie le résultat.
  function op(magasin, mode, action) {
    return new Promise((resolve, reject) => {
      const tx = base.transaction(magasin, mode);
      const req = action(tx.objectStore(magasin));
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
    });
  }

  return {
    ouvrir,
    tous: () => op('articles', 'readonly', s => s.getAll()),
    lire: id => op('articles', 'readonly', s => s.get(id)),
    ecrire: article => op('articles', 'readwrite', s => s.put(article)),
    supprimer: id => op('articles', 'readwrite', s => s.delete(id)),
    reglage: cle => op('reglages', 'readonly', s => s.get(cle)).then(r => r && r.valeur),
    definirReglage: (cle, valeur) => op('reglages', 'readwrite', s => s.put({ cle, valeur })),

    // Restauration : efface tout puis remet les articles de la sauvegarde, en une seule opération.
    // Si quelque chose échoue en cours de route, rien n'est modifié (l'ancien stock reste intact).
    remplacerTout(articles, compteur) {
      return new Promise((resolve, reject) => {
        const tx = base.transaction(['articles', 'reglages'], 'readwrite');
        const magasin = tx.objectStore('articles');
        magasin.clear();
        articles.forEach(a => magasin.put(a));
        tx.objectStore('reglages').put({ cle: 'compteur', valeur: compteur });
        tx.objectStore('reglages').put({ cle: 'exemples', valeur: true }); // ne pas recréer les exemples
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    },

    // Donne la prochaine référence : JV-0001, JV-0002...
    async prochaineReference() {
      const n = ((await this.reglage('compteur')) || 0) + 1;
      await this.definirReglage('compteur', n);
      return 'JV-' + String(n).padStart(4, '0');
    },
  };
})();
