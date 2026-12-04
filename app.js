// Application "Mon stock" – étape 1 : fiche article, liste, recherche.
// Tout est écrit à la main, sans bibliothèque externe, pour rester simple à maintenir.

const STATUTS = [
  ['stock', 'En stock'], ['en-ligne', 'En ligne sur Vinted'],
  ['reserve', 'Réservé'], ['vendu', 'Vendu'], ['envoye', 'Envoyé'],
];
const ETATS = ['Neuf avec étiquette', 'Très bon état', 'Bon état', 'Satisfaisant'];
const GENRES = ['Femme', 'Homme', 'Enfant', 'Mixte'];
const CATEGORIES_DEFAUT = ['T-shirt', 'Pull', 'Pantalon', 'Jean', 'Robe', 'Jupe', 'Veste', 'Manteau', 'Chaussures', 'Accessoire'];
const TAILLES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '34', '36', '38', '40', '42', '44', '46', '30', '32', '36/38', '39', '40', '41', '42', '43', '44'];

const app = document.getElementById('app');
let recherche = ''; // texte tapé dans la barre de recherche
let numeroSaisi = ''; // numéro tapé dans le champ "aller à l'article n°"
// Filtres et tri de la liste (conservés quand on va sur une fiche puis qu'on revient)
const filtres = { categorie: '', statut: '', taille: '', marque: '', emplacement: '', prixMin: '', prixMax: '' };
let tri = 'date-desc';
let filtresOuverts = false;
const TRIS = [
  ['date-desc', 'Plus récents d\'abord'], ['date-asc', 'Plus anciens d\'abord'],
  ['prix-asc', 'Prix croissant'], ['prix-desc', 'Prix décroissant'],
  ['marque', 'Marque (A → Z)'], ['taille', 'Taille (XS → XXL, puis 34, 36…)'],
];

// Prix à retenir pour un article : prix réel s'il est vendu, sinon prix affiché (null si aucun prix).
function prixAffiche(a) {
  const v = (a.statut === 'vendu' || a.statut === 'envoye') && a.prixReel !== '' && a.prixReel != null ? a.prixReel : a.prixAffiche;
  return v === '' || v == null ? null : Number(v);
}

// Clé de tri des tailles : XS, S, M, L, XL, XXL d'abord, puis les tailles chiffrées, puis le reste.
function cleTaille(t) {
  const lettres = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
  const i = lettres.indexOf(String(t || '').toUpperCase());
  if (i >= 0) return [0, i, ''];
  const n = parseFloat(String(t || '').replace(',', '.'));
  if (!isNaN(n)) return [1, n, ''];
  return t ? [2, 0, String(t)] : [3, 0, ''];
}

// Fabrique la fonction de comparaison pour le tri choisi. Les valeurs vides vont toujours à la fin.
function comparateur(choix) {
  const texte = (x, y) => String(x || '').localeCompare(String(y || ''), 'fr', { sensitivity: 'base' });
  const parDate = (x, y) => (y.dateAjout || '').localeCompare(x.dateAjout || '') || y.id - x.id;
  return (x, y) => {
    if (choix === 'date-asc') return -parDate(x, y);
    if (choix === 'prix-asc' || choix === 'prix-desc') {
      const px = prixAffiche(x), py = prixAffiche(y);
      if (px === null || py === null) return px === py ? 0 : (px === null ? 1 : -1);
      return (choix === 'prix-asc' ? px - py : py - px) || parDate(x, y);
    }
    if (choix === 'marque') {
      if (!x.marque !== !y.marque) return x.marque ? -1 : 1;
      return texte(x.marque, y.marque) || parDate(x, y);
    }
    if (choix === 'taille') {
      const kx = cleTaille(x.taille), ky = cleTaille(y.taille);
      return kx[0] - ky[0] || kx[1] - ky[1] || texte(kx[2], ky[2]) || parDate(x, y);
    }
    return parDate(x, y);
  };
}

// ---------- Petits outils ----------
const $ = (sel, racine = document) => racine.querySelector(sel);
const aujourdhui = () => new Date().toISOString().slice(0, 10);
const euros = n => (n || n === 0) && n !== '' ? Number(n).toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' €' : '–';
const estVendu = a => a.statut === 'vendu' || a.statut === 'envoye';
const nomStatut = code => (STATUTS.find(s => s[0] === code) || [0, code])[1];
const echapper = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dateFr = d => d ? new Date(d).toLocaleDateString('fr-FR') : '–';

function message(texte) {
  const m = $('#message');
  m.textContent = texte; m.hidden = false;
  setTimeout(() => m.hidden = true, 2200);
}

// Réduit une photo (max 1000 px, JPEG qualité 70 %) pour économiser la place.
function compresserPhoto(fichier) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const max = 1000, ratio = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * ratio); c.height = Math.round(img.height * ratio);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(fichier);
  });
}

// ---------- Navigation (la partie après le # de l'adresse) ----------
async function afficher() {
  const [, page, param] = location.hash.split('/');
  window.scrollTo(0, 0);
  // Le bouton "+" est caché sur le formulaire et sur la page Argent.
  $('.bouton-flottant').hidden = ['nouveau', 'modifier', 'argent', 'sauvegarde'].includes(page);
  // Onglet en surbrillance selon la page ; "Stock" pour la liste, les fiches et le formulaire.
  $('#onglet-argent').classList.toggle('actif', page === 'argent');
  $('#onglet-donnees').classList.toggle('actif', page === 'sauvegarde');
  $('#onglet-stock').classList.toggle('actif', page !== 'argent' && page !== 'sauvegarde');
  if (page === 'argent') return pageArgent();
  if (page === 'sauvegarde') return pageSauvegarde();
  if (page === 'nouveau') return pageFormulaire();
  if (page === 'modifier') return pageFormulaire(Number(param));
  if (page === 'article') return pageFiche(Number(param));
  return pageListe();
}
window.addEventListener('hashchange', afficher);

// ---------- Page liste ----------
async function pageListe() {
  const rappel = await bandeauRappel((await DB.tous()).length);
  app.innerHTML = `
    ${rappel}
    <label for="numero" class="etiquette-numero">Aller directement à l'article n°</label>
    <input class="recherche numero" id="numero" type="text" inputmode="numeric" pattern="[0-9]*"
           autocomplete="off" placeholder="Ex. 12" value="${echapper(numeroSaisi)}">
    <div id="resultat-numero"></div>
    <input class="recherche" type="search" id="champ" placeholder="🔍 Ou chercher : marque, titre, notes…" value="${echapper(recherche)}">
    <details class="panneau" id="panneau" ${filtresOuverts ? 'open' : ''}>
      <summary>⚙️ Filtres et tri <span class="badge" id="badge" hidden></span></summary>
      <div class="filtres" id="filtres"></div>
    </details>
    <div class="compte" id="compte"></div>
    <div id="liste"></div>`;
  const tous = await DB.tous();
  $('#panneau').addEventListener('toggle', e => { filtresOuverts = e.target.open; });

  // ----- Panneau de filtres : les listes sont construites à partir des articles existants -----
  const valeurs = champ => [...new Set(tous.map(a => a[champ]).filter(Boolean))]
    .sort((x, y) => String(x).localeCompare(String(y), 'fr', { numeric: true }));
  const liste = (id, titre, options, defaut) => `<div><label for="${id}">${titre}</label>
    <select id="${id}"><option value="">${defaut}</option>${options.map(o =>
      `<option value="${echapper(o[0])}" ${filtres[id.slice(2)] === o[0] ? 'selected' : ''}>${echapper(o[1])}</option>`).join('')}</select></div>`;
  const paires = champ => valeurs(champ).map(v => [v, v]);
  $('#filtres').innerHTML = `
    <div class="ligne">${liste('f-categorie', 'Catégorie', paires('categorie'), 'Toutes')}${liste('f-statut', 'Statut', STATUTS, 'Tous')}</div>
    <div class="ligne">${liste('f-taille', 'Taille', paires('taille'), 'Toutes')}${liste('f-marque', 'Marque', paires('marque'), 'Toutes')}</div>
    ${liste('f-emplacement', 'Emplacement', paires('emplacement'), 'Tous')}
    <div class="ligne">
      <div><label for="f-prixMin">Prix min (€)</label><input id="f-prixMin" type="number" inputmode="decimal" min="0" value="${filtres.prixMin}"></div>
      <div><label for="f-prixMax">Prix max (€)</label><input id="f-prixMax" type="number" inputmode="decimal" min="0" value="${filtres.prixMax}"></div>
    </div>
    <label for="tri">Trier par</label>
    <select id="tri">${TRIS.map(t => `<option value="${t[0]}" ${t[0] === tri ? 'selected' : ''}>${t[1]}</option>`).join('')}</select>
    <button type="button" class="btn second large" id="effacer" style="margin-top:12px">Effacer les filtres</button>`;
  $('#filtres').addEventListener('input', e => {
    if (e.target.id === 'tri') tri = e.target.value;
    else if (e.target.id.startsWith('f-')) filtres[e.target.id.slice(2)] = e.target.value;
    dessiner();
  });
  $('#effacer').onclick = () => {
    for (const k in filtres) filtres[k] = '';
    document.querySelectorAll('#filtres select:not(#tri), #filtres input').forEach(c => c.value = '');
    dessiner();
  };

  // Recherche par numéro : "12", "012" et "JV-0012" désignent le même article.
  function montrerNumero() {
    const chiffres = numeroSaisi.replace(/\D/g, '');
    const zone = $('#resultat-numero');
    if (!chiffres) { zone.innerHTML = ''; return; }
    const ref = 'JV-' + chiffres.padStart(4, '0');
    const a = tous.find(x => x.reference === ref);
    zone.innerHTML = a
      ? carteArticle(a).replace('class="article"', 'class="article resultat"')
      : `<div class="vide">Aucun article n°${echapper(chiffres)}</div>`;
  }
  $('#numero').addEventListener('input', e => { numeroSaisi = e.target.value; montrerNumero(); });
  montrerNumero();

  function dessiner() {
    const mots = recherche.toLowerCase().split(/\s+/).filter(Boolean);
    // Un article est gardé si chaque mot tapé se retrouve quelque part dans ses champs texte.
    // Tous les filtres se combinent : un article doit les respecter tous en même temps.
    const min = filtres.prixMin === '' ? -Infinity : Number(filtres.prixMin);
    const max = filtres.prixMax === '' ? Infinity : Number(filtres.prixMax);
    const trouves = tous.filter(a => {
      const texte = [a.reference, a.titre, a.marque, a.notes, a.categorie, a.couleur, a.emplacement, a.taille].join(' ').toLowerCase();
      const prix = prixAffiche(a);
      return mots.every(m => texte.includes(m))
        && (!filtres.categorie || a.categorie === filtres.categorie)
        && (!filtres.statut || a.statut === filtres.statut)
        && (!filtres.taille || a.taille === filtres.taille)
        && (!filtres.marque || a.marque === filtres.marque)
        && (!filtres.emplacement || a.emplacement === filtres.emplacement)
        && (prix === null ? (min === -Infinity && max === Infinity) : (prix >= min && prix <= max));
    }).sort(comparateur(tri));

    const actifs = Object.values(filtres).filter(v => v !== '').length;
    $('#badge').hidden = !actifs; $('#badge').textContent = actifs;
    const filtre = actifs || mots.length;
    $('#compte').textContent = trouves.length + ' article' + (trouves.length > 1 ? 's' : '') + (filtre ? ` sur ${tous.length}` : '');
    $('#liste').innerHTML = trouves.length ? trouves.map(carteArticle).join('')
      : `<div class="vide">Aucun article trouvé.<br>Appuie sur + pour en ajouter un.</div>`;
  }
  $('#champ').addEventListener('input', e => { recherche = e.target.value; dessiner(); });
  dessiner();
}

function carteArticle(a) {
  const photo = a.photos && a.photos[0]
    ? `<img class="miniature" src="${a.photos[0]}" alt="">` : `<div class="miniature">👕</div>`;
  const prix = a.statut === 'vendu' || a.statut === 'envoye' ? a.prixReel : a.prixAffiche;
  return `<a class="article" href="#/article/${a.id}">${photo}
    <div class="infos">
      <div class="ref">${echapper(a.reference)}</div>
      <div class="nom">${echapper(a.titre || '(sans titre)')}</div>
      <div class="details">${echapper([a.taille && 'Taille ' + a.taille, a.marque].filter(Boolean).join(' · '))}${a.emplacement ? '<br>📍 ' + echapper(a.emplacement) : ''}</div>
      <div class="bas"><span class="prix">${euros(prix)}</span><span class="pastille ${a.statut}">${nomStatut(a.statut)}</span></div>
    </div></a>`;
}

// ---------- Page fiche (consultation) ----------
async function pageFiche(id) {
  const a = await DB.lire(id);
  if (!a) { location.hash = '#/'; return; }
  const photos = a.photos || [];
  app.innerHTML = `<div class="fiche">
    <p><a href="#/">← Retour à la liste</a></p>
    ${photos[0] ? `<img class="photo-principale" id="grande" src="${photos[0]}" alt="">` : ''}
    ${photos.length > 1 ? `<div class="galerie">${photos.map(p => `<img src="${p}" alt="">`).join('')}</div>` : ''}
    <div class="ref" style="color:var(--gris);font-weight:700">${echapper(a.reference)}</div>
    <h2>${echapper(a.titre || '(sans titre)')}</h2>
    <span class="pastille ${a.statut}">${nomStatut(a.statut)}</span>
    <div class="grille">
      <div><small>Emplacement</small>${echapper(a.emplacement) || '–'}</div>
      <div><small>Taille</small>${echapper(a.taille) || '–'}</div>
      <div><small>Prix affiché</small>${euros(a.prixAffiche)}</div>
      <div><small>Prix réel de vente</small>${euros(a.prixReel)}</div>
      <div><small>Prix d'achat</small>${euros(a.prixAchat)}</div>
      <div><small>Marque</small>${echapper(a.marque) || '–'}</div>
      <div><small>Catégorie</small>${echapper(a.categorie) || '–'}</div>
      <div><small>Couleur</small>${echapper(a.couleur) || '–'}</div>
      <div><small>Genre</small>${echapper(a.genre) || '–'}</div>
      <div><small>État</small>${echapper(a.etat) || '–'}</div>
      <div><small>Ajouté le</small>${dateFr(a.dateAjout)}</div>
      <div><small>Mis en ligne le</small>${dateFr(a.dateMiseEnLigne)}</div>
      <div><small>Vendu le</small>${dateFr(a.dateVente)}</div>
      <div><small>Annonce Vinted</small>${a.lien ? `<a href="${echapper(a.lien)}" target="_blank" rel="noopener">Ouvrir</a>` : '–'}</div>
    </div>
    ${a.notes ? `<div class="notes">${echapper(a.notes)}</div>` : ''}
    <h3 class="section">Statut</h3>
    <div class="statuts">${STATUTS.map(s =>
      `<button type="button" class="btn-statut ${s[0] === a.statut ? 'courant' : ''}" data-statut="${s[0]}">${s[1]}</button>`).join('')}</div>
    <div class="actions">
      ${estVendu(a) ? '' : '<button type="button" class="btn large" id="marquer-vendu">✅ Marquer comme vendu</button>'}
      <a class="btn second large" href="#/modifier/${a.id}">✏️ Modifier</a>
      <button type="button" class="btn second large" id="dupliquer">📋 Dupliquer cette fiche</button>
      <button type="button" class="btn danger large" id="supprimer">🗑️ Supprimer</button>
    </div>

    <dialog id="dlg-vente">
      <form id="form-vente">
        <h3 id="titre-vente"></h3>
        <label for="v-prix">Prix de vente réel (€)</label>
        <input id="v-prix" type="number" inputmode="decimal" step="0.01" min="0" required>
        <label for="v-date">Date de vente</label>
        <input id="v-date" type="date" required>
        <div class="actions">
          <button type="submit" class="btn large">Valider</button>
          <button type="button" class="btn second large" id="annuler-vente">Annuler</button>
        </div>
      </form>
    </dialog></div>`;
  // Un clic sur une vignette l'affiche en grand.
  document.querySelectorAll('.galerie img').forEach(i => i.onclick = () => $('#grande').src = i.src);

  // ----- Changement de statut en un clic -----
  // Enregistre le nouveau statut (et les infos associées) puis réaffiche la fiche.
  async function appliquerStatut(code, extra = {}) {
    const maj = { ...a, ...extra, statut: code };
    if (code === 'en-ligne' && !maj.dateMiseEnLigne) maj.dateMiseEnLigne = aujourdhui(); // première mise en ligne
    await DB.ecrire(maj);
    message('Statut : ' + nomStatut(code) + ' ✔');
    pageFiche(a.id);
  }

  // Vendu ou envoyé : on demande le prix réel (proposé : prix affiché) et la date (proposée : aujourd'hui).
  function demanderVente(code) {
    const dlg = $('#dlg-vente');
    $('#titre-vente').textContent = code === 'envoye' ? 'Marquer comme envoyé' : 'Marquer comme vendu';
    $('#v-prix').value = a.prixReel !== '' && a.prixReel != null ? a.prixReel : (a.prixAffiche ?? '');
    $('#v-date').value = a.dateVente || aujourdhui();
    $('#form-vente').onsubmit = e => {
      e.preventDefault();
      dlg.close();
      appliquerStatut(code, { prixReel: Number($('#v-prix').value), dateVente: $('#v-date').value });
    };
    $('#annuler-vente').onclick = () => dlg.close();
    dlg.showModal();
    $('#v-prix').select();
  }

  function choisirStatut(code) {
    if (code === a.statut) return;
    const prixConnu = a.prixReel !== '' && a.prixReel != null;
    if (code === 'vendu' || (code === 'envoye' && !(estVendu(a) && prixConnu))) demanderVente(code);
    else appliquerStatut(code);
  }
  document.querySelectorAll('.btn-statut').forEach(b => b.onclick = () => choisirStatut(b.dataset.statut));
  if ($('#marquer-vendu')) $('#marquer-vendu').onclick = () => demanderVente('vendu');

  // ----- Dupliquer : nouvelle fiche (nouvelle référence), prête à être ajustée -----
  $('#dupliquer').onclick = async () => {
    const copie = { ...a };
    delete copie.id;
    Object.assign(copie, {
      reference: await DB.prochaineReference(), statut: 'stock', photos: [...(a.photos || [])],
      prixReel: '', dateVente: '', dateMiseEnLigne: '', lien: '', dateAjout: aujourdhui(),
    });
    const nouvelId = await DB.ecrire(copie);
    message('Fiche dupliquée : ' + copie.reference);
    location.hash = '#/modifier/' + nouvelId; // on ouvre directement la copie pour changer taille, couleur…
  };

  // ----- Supprimer, avec confirmation -----
  $('#supprimer').onclick = async () => {
    const ok = confirm(`Supprimer ${a.reference} – ${a.titre || '(sans titre)'} ?\n\nLa fiche et ses photos seront effacées définitivement.`);
    if (!ok) return;
    await DB.supprimer(a.id);
    message(a.reference + ' supprimé');
    location.hash = '#/';
  };
}

// ---------- Page formulaire (ajout / modification) ----------
async function pageFormulaire(id) {
  const existant = id ? await DB.lire(id) : null;
  const a = existant || {
    reference: '(générée à l\'enregistrement)', statut: 'stock', photos: [], dateAjout: aujourdhui(),
    genre: 'Femme', etat: 'Très bon état',
  };
  let photos = [...(a.photos || [])];
  const opt = (liste, valeur) => liste.map(x => `<option ${x === valeur ? 'selected' : ''}>${echapper(x)}</option>`).join('');

  // La liste des catégories est modifiable : on garde celles déjà utilisées en plus de celles par défaut.
  const tous = await DB.tous();
  const cats = [...new Set([...CATEGORIES_DEFAUT, ...tous.map(t => t.categorie).filter(Boolean)])];

  app.innerHTML = `<form id="form">
    <p><a href="${id ? '#/article/' + id : '#/'}">← Annuler</a></p>
    <h2>${id ? 'Modifier ' + echapper(a.reference) : 'Nouvel article'}</h2>

    <label>Photos</label>
    <div class="photos" id="photos"></div>
    <input type="file" id="fichier" accept="image/*" multiple style="margin-top:8px">

    <label for="titre">Titre</label>
    <input id="titre" value="${echapper(a.titre)}" placeholder="Ex. Veste en jean Levi's">

    <div class="ligne">
      <div><label for="categorie">Catégorie</label>
        <input id="categorie" list="liste-cats" value="${echapper(a.categorie)}" placeholder="Choisir ou écrire">
        <datalist id="liste-cats">${cats.map(c => `<option value="${echapper(c)}">`).join('')}</datalist></div>
      <div><label for="marque">Marque</label><input id="marque" value="${echapper(a.marque)}"></div>
    </div>
    <div class="ligne">
      <div><label for="taille">Taille</label>
        <input id="taille" list="liste-tailles" value="${echapper(a.taille)}" placeholder="M, 38, 41…">
        <datalist id="liste-tailles">${[...new Set(TAILLES)].map(t => `<option value="${t}">`).join('')}</datalist></div>
      <div><label for="couleur">Couleur</label><input id="couleur" value="${echapper(a.couleur)}"></div>
    </div>
    <div class="ligne">
      <div><label for="genre">Genre</label><select id="genre">${opt(GENRES, a.genre)}</select></div>
      <div><label for="etat">État</label><select id="etat">${opt(ETATS, a.etat)}</select></div>
    </div>

    <fieldset><legend>Prix</legend>
      <div class="ligne">
        <div><label for="prixAchat">Achat (€)</label><input id="prixAchat" type="number" inputmode="decimal" step="0.01" min="0" value="${a.prixAchat ?? ''}"></div>
        <div><label for="prixAffiche">Affiché (€)</label><input id="prixAffiche" type="number" inputmode="decimal" step="0.01" min="0" value="${a.prixAffiche ?? ''}"></div>
      </div>
      <label for="prixReel">Prix réel de vente (€)</label>
      <input id="prixReel" type="number" inputmode="decimal" step="0.01" min="0" value="${a.prixReel ?? ''}">
    </fieldset>

    <label for="emplacement">Emplacement de rangement</label>
    <input id="emplacement" value="${echapper(a.emplacement)}" placeholder="Ex. bac 3, étagère B">

    <label for="statut">Statut</label>
    <select id="statut">${STATUTS.map(s => `<option value="${s[0]}" ${s[0] === a.statut ? 'selected' : ''}>${s[1]}</option>`).join('')}</select>

    <label for="lien">Lien de l'annonce Vinted (facultatif)</label>
    <input id="lien" type="url" value="${echapper(a.lien)}" placeholder="https://www.vinted.fr/items/…">

    <div class="ligne">
      <div><label for="dateMiseEnLigne">Mise en ligne</label><input id="dateMiseEnLigne" type="date" value="${a.dateMiseEnLigne || ''}"></div>
      <div><label for="dateVente">Date de vente</label><input id="dateVente" type="date" value="${a.dateVente || ''}"></div>
    </div>

    <label for="notes">Notes</label>
    <textarea id="notes">${echapper(a.notes)}</textarea>

    <div class="actions"><button class="btn large" type="submit">✅ Enregistrer</button></div>
  </form>`;

  function dessinerPhotos() {
    $('#photos').innerHTML = photos.map((p, i) =>
      `<div class="vignette"><img src="${p}" alt=""><button type="button" class="retirer" data-i="${i}">×</button></div>`).join('');
    document.querySelectorAll('.retirer').forEach(b => b.onclick = () => { photos.splice(Number(b.dataset.i), 1); dessinerPhotos(); });
  }
  dessinerPhotos();

  $('#fichier').addEventListener('change', async e => {
    for (const f of e.target.files) photos.push(await compresserPhoto(f));
    e.target.value = ''; dessinerPhotos();
  });

  $('#form').addEventListener('submit', async e => {
    e.preventDefault();
    const val = k => $('#' + k).value.trim();
    const nombre = k => $('#' + k).value === '' ? '' : Number($('#' + k).value);
    const article = {
      ...(existant || {}),
      reference: existant ? existant.reference : await DB.prochaineReference(),
      photos,
      titre: val('titre'), categorie: val('categorie'), marque: val('marque'),
      taille: val('taille'), couleur: val('couleur'), genre: val('genre'), etat: val('etat'),
      prixAchat: nombre('prixAchat'), prixAffiche: nombre('prixAffiche'), prixReel: nombre('prixReel'),
      emplacement: val('emplacement'), statut: val('statut'), lien: val('lien'),
      dateAjout: a.dateAjout, dateMiseEnLigne: val('dateMiseEnLigne'), dateVente: val('dateVente'),
      notes: val('notes'),
    };
    const idEnregistre = await DB.ecrire(article);
    message('Article enregistré ✔');
    location.hash = '#/article/' + (article.id || idEnregistre);
  });
}

// ---------- Page Argent (rentrées d'argent) ----------
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
let periode = { type: 'mois', debut: '', fin: '' }; // filtre choisi, conservé quand on change de page

// Donne les dates de début et de fin (AAAA-MM-JJ) selon le filtre choisi.
function bornesPeriode() {
  const now = new Date(), a = now.getFullYear(), m = now.getMonth();
  const fmt = d => d.toISOString().slice(0, 10);
  const jour = (y, mo, d) => fmt(new Date(Date.UTC(y, mo, d)));
  switch (periode.type) {
    case 'mois': return [jour(a, m, 1), jour(a, m + 1, 0)];
    case 'precedent': return [jour(a, m - 1, 1), jour(a, m, 0)];
    case 'annee': return [jour(a, 0, 1), jour(a, 11, 31)];
    case 'dates': return [periode.debut || '0000-01-01', periode.fin || '9999-12-31'];
    default: return ['0000-01-01', '9999-12-31']; // tout
  }
}

// Graphique en barres dessiné à la main (SVG) : chiffre d'affaires (noir) et bénéfice (gris).
function graphique(mois) {
  if (!mois.length) return '';
  const L = 340, H = 170, bas = 24, haut = 8;
  const max = Math.max(1, ...mois.map(x => Math.max(x.ca, x.benef)));
  const pas = L / mois.length, l = Math.min(16, pas / 3);
  const y = v => haut + (H - bas - haut) * (1 - Math.max(v, 0) / max);
  const barres = mois.map((x, i) => {
    const cx = i * pas + pas / 2;
    return `<rect x="${cx - l - 1}" y="${y(x.ca)}" width="${l}" height="${H - bas - y(x.ca)}" style="fill:var(--orange)"/>
      <rect x="${cx + 1}" y="${y(x.benef)}" width="${l}" height="${H - bas - y(x.benef)}" style="fill:var(--graph-sec)"/>
      <text x="${cx}" y="${H - 8}" font-size="10" text-anchor="middle" style="fill:var(--gris)">${MOIS[Number(x.cle.slice(5)) - 1]}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${L} ${H}" width="100%" role="img" aria-label="Ventes par mois">
      <line x1="0" x2="${L}" y1="${H - bas}" y2="${H - bas}" style="stroke:var(--texte)"/>${barres}</svg>
    <div class="legende"><span><i style="background:var(--orange)"></i>Chiffre d'affaires</span><span><i style="background:var(--graph-sec)"></i>Bénéfice</span></div>`;
}

async function pageArgent() {
  const tous = await DB.tous();
  const [debut, fin] = bornesPeriode();
  // Une vente = article vendu ou envoyé. Sans date de vente, on prend la date d'ajout.
  const ventes = tous
    .filter(a => a.statut === 'vendu' || a.statut === 'envoye')
    .map(a => ({ a, date: a.dateVente || a.dateAjout || '', prix: Number(a.prixReel) || 0, achat: Number(a.prixAchat) || 0 }))
    .filter(v => v.date >= debut && v.date <= fin)
    .sort((x, y) => y.date.localeCompare(x.date));

  const ca = ventes.reduce((s, v) => s + v.prix, 0);
  const cout = ventes.reduce((s, v) => s + v.achat, 0);

  // Regroupement par mois (clé "2026-12").
  const parMois = {};
  for (const v of ventes) {
    const k = v.date.slice(0, 7);
    parMois[k] = parMois[k] || { cle: k, n: 0, ca: 0, cout: 0, benef: 0 };
    const m = parMois[k];
    m.n++; m.ca += v.prix; m.cout += v.achat; m.benef += v.prix - v.achat;
  }
  const mois = Object.values(parMois).sort((x, y) => x.cle.localeCompare(y.cle));
  const nomMois = k => MOIS[Number(k.slice(5)) - 1] + ' ' + k.slice(0, 4);
  const cl = n => n < 0 ? 'benef-neg' : '';

  // ----- Tableau de bord (toujours calculé sur l'ensemble des articles, indépendamment du filtre de période) -----
  const enStock = tous.filter(a => !estVendu(a)); // en stock, en ligne ou réservé = pas encore vendu
  const valeurVente = enStock.reduce((s, a) => s + (Number(a.prixAffiche) || 0), 0);
  const valeurAchat = enStock.reduce((s, a) => s + (Number(a.prixAchat) || 0), 0);
  const debutMois = aujourdhui().slice(0, 8) + '01';
  const ventesMois = tous.filter(a => estVendu(a) && (a.dateVente || a.dateAjout || '') >= debutMois && (a.dateVente || a.dateAjout || '') <= aujourdhui());
  const caMois = ventesMois.reduce((s, a) => s + (Number(a.prixReel) || 0), 0);
  const margeMois = caMois - ventesMois.reduce((s, a) => s + (Number(a.prixAchat) || 0), 0);
  const ageJours = a => a.dateAjout ? Math.floor((Date.now() - new Date(a.dateAjout)) / 86400000) : 0;
  const anciens = enStock.filter(a => ageJours(a) > SEUIL_ANCIEN_JOURS).sort((x, y) => ageJours(y) - ageJours(x));
  const moisCourant = MOIS[new Date().getMonth()] + ' ' + new Date().getFullYear();

  app.innerHTML = `
    <h3 class="section" style="margin-top:4px">Tableau de bord</h3>
    <div class="tuiles">
      <div class="tuile"><small>Articles en stock</small><strong>${enStock.length}</strong></div>
      <div class="tuile noir"><small>Valeur du stock</small><strong>${euros(valeurVente)}</strong><em>prix d'achat : ${euros(valeurAchat)}</em></div>
      <div class="tuile"><small>Ventes de ${moisCourant}</small><strong>${euros(caMois)}</strong><em>${ventesMois.length} vente${ventesMois.length > 1 ? 's' : ''}</em></div>
      <div class="tuile"><small>Marge du mois</small><strong class="${cl(margeMois)}">${euros(margeMois)}</strong><em>ventes − prix d'achat</em></div>
    </div>

    <h3 class="section">Stock de plus de ${SEUIL_ANCIEN_JOURS} jours <span class="badge">${anciens.length}</span></h3>
    ${anciens.length ? anciens.map(a => `<a class="vente" href="#/article/${a.id}">
        <div class="gauche"><div>${echapper(a.titre || '(sans titre)')}</div><small>${echapper(a.reference)} · ${echapper(nomStatut(a.statut))}${a.emplacement ? ' · 📍 ' + echapper(a.emplacement) : ''}</small></div>
        <div class="droite"><strong>${euros(a.prixAffiche)}</strong><br><small>${ageJours(a)} jours</small></div></a>`).join('')
      : `<div class="vide" style="padding:16px">Aucun article ne dort depuis plus de ${SEUIL_ANCIEN_JOURS} jours 👍</div>`}

    <h3 class="section">Détail des ventes</h3>
    <div class="periode">
      <select id="periode">
        <option value="mois">Ce mois-ci</option>
        <option value="precedent">Mois dernier</option>
        <option value="annee">Cette année</option>
        <option value="tout">Depuis le début</option>
        <option value="dates">Dates précises…</option>
      </select>
      <div class="ligne" id="dates" ${periode.type === 'dates' ? '' : 'hidden'}>
        <div><label for="debut">Du</label><input type="date" id="debut" value="${periode.debut}"></div>
        <div><label for="fin">Au</label><input type="date" id="fin" value="${periode.fin}"></div>
      </div>
    </div>
    <div class="totaux">
      <div class="noir"><small>Entrées</small><strong>${euros(ca)}</strong></div>
      <div><small>Achats</small><strong>${euros(cout)}</strong></div>
      <div><small>Bénéfice</small><strong class="${cl(ca - cout)}">${euros(ca - cout)}</strong></div>
    </div>
    <div class="compte">${ventes.length} vente${ventes.length > 1 ? 's' : ''} sur la période</div>

    ${mois.length ? `<h3 class="section">Mois par mois</h3>${graphique(mois)}
    <table class="mois"><thead><tr><th>Mois</th><th>Ventes</th><th>Entrées</th><th>Marge</th></tr></thead>
      <tbody>${[...mois].reverse().map(m => `<tr><td>${nomMois(m.cle)}</td><td>${m.n}</td><td>${euros(m.ca)}</td><td class="${cl(m.benef)}">${euros(m.benef)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>Total</td><td>${ventes.length}</td><td>${euros(ca)}</td><td class="${cl(ca - cout)}">${euros(ca - cout)}</td></tr></tfoot></table>` : ''}

    <h3 class="section">Liste des ventes</h3>
    ${ventes.length ? ventes.map(v => `<a class="vente" href="#/article/${v.a.id}">
        <div class="gauche"><div>${echapper(v.a.titre || '(sans titre)')}</div><small>${echapper(v.a.reference)} · ${dateFr(v.date)} · acheté ${euros(v.a.prixAchat)}</small></div>
        <div class="droite"><strong>${v.a.prixReel === '' || v.a.prixReel == null ? 'prix ?' : euros(v.prix)}</strong><br><small class="${cl(v.prix - v.achat)}">${v.prix - v.achat >= 0 ? '+' : ''}${euros(v.prix - v.achat)}</small></div></a>`).join('')
      : `<div class="vide">Aucune vente sur cette période.</div>`}`;

  $('#periode').value = periode.type;
  $('#periode').onchange = e => { periode.type = e.target.value; pageArgent(); };
  $('#debut').onchange = e => { periode.debut = e.target.value; pageArgent(); };
  $('#fin').onchange = e => { periode.fin = e.target.value; pageArgent(); };
}

// ---------- Sauvegarde, restauration, export CSV ----------
// Identifiant écrit dans les fichiers de sauvegarde. Il garde l'ancien nom du projet pour que
// les sauvegardes faites avant le changement de nom restent restaurables : ne pas le modifier.
const FORMAT_SAUVEGARDE = 'stock-james';
const RAPPEL_JOURS = 7; // au-delà, l'appli rappelle de sauvegarder
const SEUIL_ANCIEN_JOURS = 60; // un article non vendu depuis plus de 60 jours apparaît dans "à relancer"

// Donne un fichier au téléphone/ordinateur. Sur iPhone, ouvre la feuille de partage
// ("Enregistrer dans Fichiers", iCloud Drive, AirDrop…). Sinon, télécharge simplement le fichier.
async function donnerFichier(nom, contenu, type) {
  const fichier = new File([contenu], nom, { type });
  if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier] }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; /* annulé : on ne fait rien */ }
  }
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(fichier); lien.download = nom;
  document.body.appendChild(lien); lien.click(); lien.remove();
  setTimeout(() => URL.revokeObjectURL(lien.href), 5000);
  return true;
}

// Transforme une valeur en cellule CSV (séparateur ";" : c'est ce qu'attend Excel en français).
function celluleCsv(v) {
  if (typeof v === 'number') return String(v).replace('.', ','); // 12.5 -> 12,5
  const t = String(v ?? '');
  return /[";\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
}

function construireCsv(articles) {
  const colonnes = [
    ['Référence', 'reference'], ['Titre', 'titre'], ['Catégorie', 'categorie'], ['Marque', 'marque'],
    ['Taille', 'taille'], ['Couleur', 'couleur'], ['Genre', 'genre'], ['État', 'etat'],
    ['Prix d\'achat', 'prixAchat'], ['Prix affiché', 'prixAffiche'], ['Prix réel de vente', 'prixReel'],
    ['Emplacement', 'emplacement'], ['Statut', a => nomStatut(a.statut)], ['Lien Vinted', 'lien'],
    ['Date d\'ajout', 'dateAjout'], ['Date de mise en ligne', 'dateMiseEnLigne'], ['Date de vente', 'dateVente'],
    ['Notes', 'notes'],
  ];
  const lignes = [colonnes.map(c => celluleCsv(c[0])).join(';')];
  for (const a of articles) {
    lignes.push(colonnes.map(c => celluleCsv(typeof c[1] === 'function' ? c[1](a) : a[c[1]])).join(';'));
  }
  // Le "﻿" au début permet à Excel d'afficher correctement les accents.
  return '﻿' + lignes.join('\r\n');
}

const taille = octets => octets > 1048576 ? (octets / 1048576).toFixed(1) + ' Mo' : Math.round(octets / 1024) + ' Ko';

async function pageSauvegarde() {
  const articles = await DB.tous();
  const derniere = await DB.reglage('derniereSauvegarde');
  const poids = articles.reduce((s, a) => s + (a.photos || []).reduce((t, p) => t + p.length, 0), 0);

  app.innerHTML = `
    <h2>Sauvegarde et export</h2>
    <div class="carte-info">
      <strong>${articles.length} article${articles.length > 1 ? 's' : ''}</strong> dans l'application
      (photos : environ ${taille(poids * 0.75)}).<br>
      Dernière sauvegarde : <strong>${derniere ? dateFr(derniere) : 'jamais'}</strong>
    </div>

    <h3 class="section">Sauvegarder</h3>
    <p class="aide">Crée un fichier avec <strong>tous tes articles et leurs photos</strong>.
      Enregistre-le dans <em>Fichiers</em> / iCloud Drive : si tu perds ou changes de téléphone, tu pourras tout retrouver.</p>
    <button class="btn large" id="sauver">💾 Sauvegarder mes données</button>

    <h3 class="section">Restaurer</h3>
    <p class="aide">Remet les données d'un fichier de sauvegarde.
      <strong>Attention : cela remplace tout ce qui est dans l'application actuellement.</strong></p>
    <label class="btn second large" for="restaurer">📂 Choisir un fichier de sauvegarde</label>
    <input type="file" id="restaurer" accept=".json,application/json" hidden>

    <h3 class="section">Exporter pour Excel</h3>
    <p class="aide">Crée un tableau (fichier .csv) lisible dans Excel, Numbers ou Google Sheets.
      Les photos n'y sont pas incluses : ce n'est <strong>pas</strong> une sauvegarde.</p>
    <button class="btn second large" id="exporter">📊 Exporter en CSV (Excel)</button>

    <h3 class="section">Repartir de zéro</h3>
    <p class="aide">Efface <strong>tous les articles</strong> (par exemple les 11 articles d'exemple du début) et remet
      la numérotation à JV-0001. <strong>Définitif</strong> : fais d'abord une sauvegarde si tu as un doute.</p>
    <button class="btn danger large" id="vider">🗑️ Tout effacer et repartir de zéro</button>`;

  $('#sauver').onclick = async () => {
    const donnees = {
      format: FORMAT_SAUVEGARDE, version: 1, date: new Date().toISOString(),
      compteur: (await DB.reglage('compteur')) || 0,
      articles: await DB.tous(),
    };
    const nom = `second-label-sauvegarde-${aujourdhui()}.json`;
    if (await donnerFichier(nom, JSON.stringify(donnees), 'application/json')) {
      await DB.definirReglage('derniereSauvegarde', aujourdhui());
      message('Sauvegarde créée ✔');
      pageSauvegarde();
    }
  };

  $('#exporter').onclick = async () => {
    const nom = `second-label-inventaire-${aujourdhui()}.csv`;
    if (await donnerFichier(nom, construireCsv(await DB.tous()), 'text/csv')) message('Export créé ✔');
  };

  $('#vider').onclick = async () => {
    const nb = (await DB.tous()).length;
    if (!nb) { alert("Il n'y a aucun article à effacer."); return; }
    if (!confirm(`Effacer les ${nb} article(s) et leurs photos ?\n\nLa numérotation repartira à JV-0001.\nCette action est définitive.`)) return;
    // Seconde confirmation : c'est l'action la plus destructrice de l'application.
    if (!confirm('Dernière question : vraiment tout effacer ?')) return;
    await DB.remplacerTout([], 0);
    message('Stock vidé ✔');
    pageSauvegarde();
  };

  $('#restaurer').onchange = async e => {
    const fichier = e.target.files[0];
    e.target.value = '';
    if (!fichier) return;
    let donnees;
    try { donnees = JSON.parse(await fichier.text()); } catch (err) { donnees = null; }
    if (!donnees || donnees.format !== FORMAT_SAUVEGARDE || !Array.isArray(donnees.articles)) {
      alert("Ce fichier n'est pas une sauvegarde de Second Label.");
      return;
    }
    const actuels = (await DB.tous()).length;
    const ok = confirm(
      `Restaurer la sauvegarde du ${dateFr(donnees.date)} ?\n\n` +
      `• ${donnees.articles.length} article(s) seront remis\n` +
      `• les ${actuels} article(s) actuels seront REMPLACÉS\n\n` +
      `Cette action est définitive. Pense à faire une sauvegarde avant si tu as un doute.`);
    if (!ok) return;
    try {
      // Le compteur ne doit jamais redescendre en dessous du plus grand numéro existant.
      const plusGrand = Math.max(0, ...donnees.articles.map(a => parseInt(String(a.reference).replace(/\D/g, ''), 10) || 0));
      await DB.remplacerTout(donnees.articles, Math.max(donnees.compteur || 0, plusGrand));
      message('Données restaurées ✔');
      pageSauvegarde();
    } catch (err) {
      alert("La restauration a échoué : tes données actuelles n'ont pas été modifiées.");
    }
  };
}

// Bandeau affiché en haut de la liste si la dernière sauvegarde est ancienne (ou n'a jamais eu lieu).
async function bandeauRappel(nbArticles) {
  if (!nbArticles) return '';
  const derniere = await DB.reglage('derniereSauvegarde');
  const jours = derniere ? Math.floor((Date.now() - new Date(derniere)) / 86400000) : Infinity;
  if (jours < RAPPEL_JOURS) return '';
  const texte = derniere ? `Dernière sauvegarde il y a ${jours} jours.` : 'Tes données ne sont pas encore sauvegardées.';
  return `<a class="rappel" href="#/sauvegarde">⚠️ ${texte} <strong>Sauvegarder maintenant →</strong></a>`;
}

// ---------- Articles d'exemple (créés au tout premier lancement) ----------
// Les photos d'exemple sont de simples images de couleur dessinées par le code.
function photoExemple(couleur, emoji) {
  const c = document.createElement('canvas'); c.width = c.height = 300;
  const g = c.getContext('2d');
  g.fillStyle = couleur; g.fillRect(0, 0, 300, 300);
  g.font = '140px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(emoji, 150, 160);
  return c.toDataURL('image/jpeg', 0.7);
}

async function creerExemples() {
  if (await DB.reglage('exemples')) return;
  const jours = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  const liste = [
    ['Veste en jean', 'Veste', "Levi's", 'M', 'Bleu', 'Homme', 'Très bon état', 8, 25, '', 'stock', 'Bac 1', 12, '#cfe0f3', '🧥'],
    ['Robe fleurie été', 'Robe', 'Zara', '38', 'Rose', 'Femme', 'Bon état', 5, 18, '', 'en-ligne', 'Étagère B', 20, '#f7d6e0', '👗'],
    ['T-shirt blanc basique', 'T-shirt', 'Uniqlo', 'S', 'Blanc', 'Mixte', 'Neuf avec étiquette', 3, 10, '', 'stock', 'Bac 2', 3, '#eeeeee', '👕'],
    ['Baskets blanches', 'Chaussures', 'Adidas', '41', 'Blanc', 'Homme', 'Bon état', 15, 40, 38, 'vendu', 'Étagère C', 45, '#e6efec', '👟'],
    ['Jean slim noir', 'Jean', 'Levi\'s', '32', 'Noir', 'Homme', 'Très bon état', 10, 30, '', 'reserve', 'Bac 3', 30, '#d0d0d8', '👖'],
    ['Pull en laine gris', 'Pull', 'Mango', 'L', 'Gris', 'Femme', 'Très bon état', 6, 22, '', 'stock', 'Bac 1', 75, '#dcdcdc', '🧶'],
    ['Manteau long camel', 'Manteau', 'Sandro', '36', 'Beige', 'Femme', 'Très bon état', 25, 70, 62, 'envoye', 'Penderie', 40, '#ecd9bd', '🧥'],
    ['Écharpe en laine', 'Accessoire', 'Burberry', 'Unique', 'Beige', 'Mixte', 'Bon état', 12, 35, '', 'en-ligne', 'Bac 4', 90, '#f1e4cc', '🧣'],
    // Ventes plus anciennes (le 16e élément = il y a combien de jours elles ont été vendues)
    ['Sweat à capuche noir', 'Pull', 'Nike', 'L', 'Noir', 'Homme', 'Bon état', 9, 28, 26, 'envoye', 'Bac 2', 80, '#d6d6d6', '🧥', 38],
    ['Jupe plissée', 'Jupe', 'H&M', '36', 'Vert', 'Femme', 'Très bon état', 4, 15, 14, 'envoye', 'Étagère B', 100, '#dfe8df', '👗', 70],
    ['Sac à main cuir', 'Accessoire', 'Mango', 'Unique', 'Marron', 'Femme', 'Très bon état', 14, 45, 40, 'envoye', 'Bac 4', 120, '#e8dccb', '👜', 95],
  ];
  for (const l of liste) {
    await DB.ecrire({
      reference: await DB.prochaineReference(), titre: l[0], categorie: l[1], marque: l[2], taille: l[3],
      couleur: l[4], genre: l[5], etat: l[6], prixAchat: l[7], prixAffiche: l[8], prixReel: l[9],
      statut: l[10], emplacement: l[11], dateAjout: jours(l[12]),
      dateMiseEnLigne: l[10] === 'stock' ? '' : jours(l[12] - 1),
      dateVente: (l[10] === 'vendu' || l[10] === 'envoye') ? jours(l[15] || 5) : '',
      lien: '', notes: '', photos: [photoExemple(l[13], l[14])],
    });
  }
  await DB.definirReglage('exemples', true);
}

// ---------- Démarrage ----------
(async () => {
  await DB.ouvrir();
  await creerExemples();
  afficher();

  // Demande au téléphone de ne pas effacer les données de l'appli quand il manque de place.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  // Permet d'ouvrir l'appli sans connexion (voir sw.js).
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
