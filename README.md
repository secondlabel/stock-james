# 🏷️ Second Label – gestion de stock

Une petite application pour retrouver très vite n'importe quel vêtement (prix, emplacement, taille, statut…)
et suivre ses ventes. Elle s'utilise surtout sur **iPhone**, s'installe sur l'écran d'accueil comme une vraie
appli, et **toutes tes données restent dans ton téléphone** : rien n'est envoyé sur Internet.

---

## 1. Utiliser l'application au quotidien

**Onglet Stock**
- **Aller directement à l'article n°** : tape le numéro écrit sur le vêtement (`12` ou `JV-0012`), le prix et
  l'emplacement s'affichent tout de suite. Touche la carte pour ouvrir la fiche complète.
- **Recherche** : par marque, titre, notes, couleur, emplacement…
- **Filtres et tri** : catégorie, statut, taille, marque, emplacement, prix. Ils se combinent.
- Bouton **+** : ajouter un article (la référence `JV-0001`, `JV-0002`… est créée toute seule : écris-la sur
  l'étiquette). Sur iPhone, le bouton photo propose de prendre la photo directement.
- Sur une **fiche** : changer le statut en un clic, « Marquer comme vendu » (demande le prix réel et la date),
  modifier, dupliquer, supprimer (avec confirmation).

**Onglet Finances** : nombre d'articles en stock, valeur du stock, ventes et marge du mois, articles en stock depuis
plus de 60 jours, puis le détail des ventes (filtre par période, graphique, tableau par mois).

**Onglet Données** : sauvegarde, restauration, export Excel, et « repartir de zéro ».

**Mode sombre** : bouton 🌙 / ☀️ en haut à droite (sinon, l'appli suit le réglage de ton iPhone).

---

## 2. ⚠️ Les sauvegardes : à lire absolument

Tes articles sont stockés **dans l'iPhone, pas sur Internet**. Donc :

- **Si tu supprimes l'icône de l'appli de ton écran d'accueil, ou si tu effaces les données du site Safari,
  tout le stock est perdu.**
- Si tu changes de téléphone, rien ne suit tout seul.

La solution : **sauvegarde régulièrement** (l'appli te le rappelle après 7 jours).

1. Onglet **Données** → **Sauvegarder mes données**.
2. Sur iPhone, une fenêtre s'ouvre : choisis **Enregistrer dans Fichiers** (de préférence **iCloud Drive**).
3. Un fichier `second-label-sauvegarde-AAAA-MM-JJ.json` est créé. Il contient tous les articles **et les photos**.

**Pour restaurer** (nouveau téléphone, problème…) : onglet **Données** → **Choisir un fichier de sauvegarde** →
sélectionne le fichier. Attention, cela **remplace** tout ce qui est dans l'appli (une confirmation est demandée).

> L'**export CSV** sert à ouvrir ton inventaire dans Excel. Il ne contient pas les photos : ce n'est **pas**
> une sauvegarde.

---

## 3. Mise en ligne (une seule fois) et installation sur l'iPhone

Pour s'installer sur l'écran d'accueil, l'application doit avoir une adresse web sécurisée (`https://`).
On utilise **GitHub Pages**, un hébergement gratuit. **Seul le code de l'appli est publié, jamais tes articles.**
L'adresse sera publique : quelqu'un qui la connaît verrait une appli vide (avec ses propres données, dans son
propre navigateur, jamais les tiennes).

### A. Créer un compte GitHub (gratuit)
1. Va sur <https://github.com> → **Sign up** et suis les étapes (e-mail, mot de passe, nom d'utilisateur).
2. Confirme ton adresse e-mail.

### B. Créer le « dépôt » (le dossier en ligne)
1. Une fois connecté, clique sur le **+** en haut à droite → **New repository**.
2. **Repository name** : `stock-james` (ce nom n'apparaît que dans l'adresse web ; il ne change pas le nom affiché de l'appli)
3. Laisse **Public** coché (obligatoire pour l'hébergement gratuit).
4. Clique sur **Create repository**.

### C. Envoyer les fichiers
1. Sur la page du dépôt, clique sur **uploading an existing file** (ou **Add file → Upload files**).
2. Ouvre le dossier `JAMES` sur ton Mac et **glisse-dépose tout son contenu** dans la page :
   `index.html`, `style.css`, `app.js`, `db.js`, `theme.js`, `sw.js`, `manifest.webmanifest`, le dossier
   `images`… (Tu peux tout envoyer, y compris `README.md` et `lancer.command` : c'est sans danger.)
3. Attends la fin du chargement, puis clique sur **Commit changes** (bouton vert en bas).

### D. Activer l'hébergement
1. Dans le dépôt : **Settings** (onglet en haut) → **Pages** (menu de gauche).
2. Sous **Build and deployment**, **Source** : **Deploy from a branch**.
3. **Branch** : choisis `main` et le dossier `/ (root)`, puis **Save**.
4. Attends 1 à 2 minutes et recharge la page : l'adresse apparaît en haut :

   **`https://TON-NOM-UTILISATEUR.github.io/stock-james/`**

(Les noms exacts des boutons GitHub peuvent légèrement changer avec le temps, mais le principe reste le même.)

### E. Installer sur l'iPhone
1. Sur l'iPhone, ouvre l'adresse ci-dessus **avec Safari** (pas Chrome : seule Safari permet l'installation).
2. Touche le bouton **Partager** (le carré avec une flèche vers le haut).
3. Fais défiler et touche **Sur l'écran d'accueil**, puis **Ajouter**.
4. Ouvre l'appli **depuis la nouvelle icône** (étiquette orange « Second Label »). Elle s'ouvre en plein écran.

**Important** : utilise toujours l'icône de l'écran d'accueil. Les données de l'appli installée sont séparées de
celles de Safari (et de celles de ton Mac) : si tu as testé ailleurs, rien n'est repris automatiquement.

### F. Premier démarrage : effacer les articles d'exemple
Au premier lancement, 11 articles d'exemple sont créés pour que tu puisses essayer. Quand tu as fini :
onglet **Données** → **Tout effacer et repartir de zéro** (deux confirmations). La numérotation repart à `JV-0001`.

---

> **Ne renomme pas le dépôt GitHub** : l'adresse de l'appli changerait, et les données de l'iPhone sont liées
> à l'adresse (elles seraient perdues). Le nom affiché (« Second Label ») se change dans les fichiers, pas dans l'adresse.

### G. Changer le nom ou l'icône sur l'iPhone
Le nom et l'icône de l'écran d'accueil sont mémorisés **au moment de l'installation**. Après un changement de nom
ou de logo : (1) fais une **sauvegarde**, (2) supprime l'icône de l'écran d'accueil, (3) réinstalle l'appli depuis Safari,
(4) **restaure** la sauvegarde (Données → Choisir un fichier de sauvegarde).

---

## 4. Lancer l'application sur le Mac (pour tester)

1. Dans le Finder, ouvre le dossier `JAMES`.
2. **Double-clique sur `lancer.command`** (la première fois : clic droit → **Ouvrir** → **Ouvrir**).
3. Ton navigateur s'ouvre sur `http://localhost:8080`. Pour arrêter, ferme la fenêtre noire (le Terminal).

Les données du Mac sont **différentes** de celles de l'iPhone (chaque appareil a sa propre base).
Pour passer des données de l'un à l'autre : sauvegarde sur l'un, restaure sur l'autre.

---

## 5. Modifier ou mettre à jour l'application

1. Modifie les fichiers dans le dossier `JAMES` (par exemple avec Claude).
2. Sur GitHub, ouvre ton dépôt → **Add file → Upload files**, glisse les fichiers modifiés (ils remplacent les
   anciens, même nom) → **Commit changes**.
3. Attends 1 à 2 minutes. Sur l'iPhone, **ferme complètement l'appli** (balayage vers le haut) puis rouvre-la,
   éventuellement deux fois : la nouvelle version se charge toute seule (avec du réseau).

Tes données ne sont **jamais** touchées par une mise à jour.

---

## 6. Problèmes fréquents

| Problème | Solution |
|---|---|
| « Sur l'écran d'accueil » n'apparaît pas | Tu n'es pas dans Safari. Ouvre l'adresse dans Safari. |
| L'appli est vide après une réinstallation | Normal : restaure ton dernier fichier de sauvegarde (Données → Restaurer). |
| Je ne vois pas la dernière version | Ferme complètement l'appli et rouvre-la (avec du réseau). |
| La page GitHub Pages affiche « 404 » | Attends 2 minutes, vérifie que le dépôt est **Public** et que `index.html` est bien à la racine. |
| Les photos prennent de la place | Elles sont réduites automatiquement (environ 100 Ko). Pour 300 articles, compte moins de 100 Mo. |
| Le bandeau orange « sauvegarder » | Fais une sauvegarde (Données). Il disparaît pendant 7 jours. |

---

## 7. Pour la maintenance (le code)

Aucune installation, aucun outil de compilation : ce sont de simples fichiers.

| Fichier | Rôle |
|---|---|
| `index.html` | Squelette de la page (en-tête avec le nom Second Label, onglets) |
| `style.css` | Toutes les couleurs et la mise en page (couleurs en haut du fichier, dont le mode sombre) |
| `app.js` | L'application : liste, fiches, formulaire, finances, sauvegarde |
| `db.js` | Stockage des données dans le téléphone (IndexedDB) |
| `theme.js` | Mode clair / sombre |
| `sw.js` | Permet d'ouvrir l'appli sans connexion |
| `manifest.webmanifest` | Nom et icône de l'appli installée |
| `images/` | Icônes de l'appli (`images/modeles` : les anciens logos « Stock's James », inutilisés) |
| `lancer.command` | Lance l'appli sur le Mac pour tester |

Réglages faciles à changer au début de `app.js` : listes des statuts, états, catégories, tailles proposées,
délai du rappel de sauvegarde (`RAPPEL_JOURS`), seuil « stock ancien » (`SEUIL_ANCIEN_JOURS`, 60 jours).
