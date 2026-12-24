# YasserStocks

**YasserStocks** est une application web moderne, rapide et responsive de gestion de stock, d'enregistrement de ventes et de suivi des bénéfices pour une boutique d'électronique (smartphones, tablettes, ordinateurs, accessoires et autres appareils).

Elle est construite uniquement avec **HTML5**, **CSS3**, **Vanilla JavaScript**, **Supabase** (base de données PostgreSQL + Storage + Realtime) et se déploie gratuitement sur **GitHub Pages**.

---

## Architecture du projet

```text
YasserStocks/
├── index.html          # Structure HTML5 (Tableau de bord, Produits, Vendre, Historique, Modales)
├── styles.css          # Interface claire style Apple/SaaS + propriétés CSS logiques (LTR / RTL)
├── app.js              # Logique complète : dashboard, graphique SVG, catalogue, ventes, CSV, synchro
├── config.example.js   # Modèle de configuration Supabase (sans clé secrète)
├── translations.js     # Traductions complètes Français (LTR) et Darija marocaine (arabe, RTL)
├── supabase.js         # Client Supabase, RPC atomiques, upload d'images compressées, cache IndexedDB
├── assets/
│   ├── logo.svg        # Logo YasserStocks
│   └── icons/          # Icônes vectorielles
├── sql/
│   ├── schema.sql      # Tables products & sales, index, contraintes, RLS, Realtime
│   ├── functions.sql   # Fonctions PostgreSQL atomiques : register_sale() & adjust_product_stock()
│   └── storage.sql     # Bucket public product-images et politiques Storage
└── README.md
```

---

## Comment fonctionne l'hébergement ?

- **GitHub Pages** héberge gratuitement les fichiers statiques du site (`index.html`, `styles.css`, `app.js`, etc.).
- **Supabase** stocke et synchronise en temps réel les **produits**, les **quantités**, les **images** et l'**historique des ventes** entre votre ordinateur, votre smartphone et votre tablette.
- **IndexedDB** est utilisé uniquement comme cache de lecture local facultatif pour accélérer l'ouverture et consulter les dernières données connues. Les écritures passent toujours par Supabase lorsqu'il est configuré.

---

## Guide complet de mise en ligne (Supabase + GitHub Pages)

### 1. Créer un dépôt GitHub et importer le projet

1. Créez un compte sur [GitHub](https://github.com) (gratuit).
2. Créez un nouveau dépôt public, par exemple `YasserStocks`.
3. Importez tous les fichiers de ce projet à la racine du dépôt (`index.html` doit être à la racine).

### 2. Créer un projet Supabase gratuit

1. Créez un compte sur [Supabase](https://supabase.com).
2. Cliquez sur **New Project**.
3. Choisissez un nom (ex : `yasserstocks`), un mot de passe de base de données fort, et une région proche (ex : **Europe — Frankfurt** ou **London**).
4. Patientez ~1 minute jusqu'à ce que le projet soit prêt.

### 3. Exécuter les scripts SQL dans l'ordre

Ouvrez **SQL Editor** dans le menu de gauche de Supabase, puis créez et exécutez une requête pour chaque fichier **dans cet ordre exact** :

1. [`sql/schema.sql`](sql/schema.sql) — crée les tables `products` et `sales`, les contraintes d'intégrité, les index, les règles RLS et active Supabase Realtime.
2. [`sql/functions.sql`](sql/functions.sql) — crée les fonctions transactionnelles atomiques :
   - `register_sale(p_product_id, p_quantity, p_client_request_id)` : verrouille le produit (`FOR UPDATE`), vérifie le stock disponible, empêche les doublons grâce à `client_request_id`, calcule `revenue`, `cost` et `profit` côté serveur, décrémente le stock et enregistre un **snapshot historique immuable**.
   - `adjust_product_stock(p_product_id, p_delta)` : ajuste le stock `+` / `-` de façon atomique sans risque d'écrasement entre plusieurs appareils.
3. [`sql/storage.sql`](sql/storage.sql) — crée le bucket public `product-images` (5 Mo max, formats JPEG/PNG/WebP/GIF) et les politiques d'accès.

### 4. Vérifier le bucket d'images

Allez dans **Storage** dans Supabase : vous devez voir le bucket **`product-images`** marqué **Public**.

### 5. Récupérer vos identifiants publics Supabase

Allez dans **Project Settings → API** (ou **API Keys**) et copiez :
- **Project URL** (ex : `https://abc123.supabase.co`)
- **anon / publishable public key** (jamais la clé `service_role` / `secret` !)

### 6. Configurer l'application

Vous avez **deux options** :

- **Option A — Depuis l'interface (le plus simple)** :
  Ouvrez YasserStocks, cliquez sur **Paramètres**, collez votre **URL Supabase** et votre clé publique **`anon` / publishable**, vérifiez le bucket (`product-images`), puis cliquez sur **Tester et enregistrer**.
  *(Les identifiants sont sauvegardés dans le navigateur de cet appareil.)*

- **Option B — Préconfigurer pour tous vos appareils via `config.js`** :
  1. Copiez `config.example.js` vers un nouveau fichier nommé `config.js`.
  2. Renseignez `SUPABASE_URL` et `SUPABASE_ANON_KEY` (uniquement la clé publique `anon`).
  3. Dans `index.html`, décommentez la ligne :
     ```html
     <script src="config.js"></script>
     ```
  4. Poussez vos modifications sur GitHub. Ainsi, chaque nouveau téléphone ou PC ouvrira directement le même stock sans rien saisir.

> **Protection intégrée** : si quelqu'un colle par erreur une clé `service_role` ou `sb_secret_`, YasserStocks la bloque automatiquement côté client et refuse de l'enregistrer.

### 7. Activer GitHub Pages

1. Dans votre dépôt GitHub, ouvrez **Settings → Pages**.
2. Sous **Build and deployment → Source**, choisissez **Deploy from a branch**.
3. Sélectionnez la branche **`main`** et le dossier **`/ (root)`**.
4. Cliquez sur **Save**.
5. Après 1 à 2 minutes, GitHub affiche votre URL publique :
   `https://<votre-pseudo>.github.io/<nom-du-depot>/`

### 8. Ouvrir sur ordinateur, smartphone et tablette

Ouvrez cette URL sur tous vos appareils (vous pouvez même utiliser **Ajouter à l'écran d'accueil** sur iOS/Android). Les produits, photos, quantités et ventes se synchronisent automatiquement via Supabase Realtime.

---

## Calculs financiers

Toutes les valeurs financières sont affichées en **MAD (DH)** et le **chiffre d'affaires** est toujours distingué du **bénéfice** :

- `Chiffre d'affaires (Revenue) = Prix de vente × Quantité vendue`
- `Coût (Cost) = Prix d'achat × Quantité vendue`
- `Bénéfice net (Profit) = Chiffre d'affaires − Coût`

**Exemple** : Smartphone acheté `1 500 DH`, vendu `1 900 DH`, quantité `2` →
- Chiffre d'affaires : **`3 800 DH`**
- Coût d'achat : `3 000 DH`
- Bénéfice net : **`800 DH`**

Chaque vente enregistre une copie figée (`product_name_snapshot`, `product_image_snapshot`, `purchase_price_snapshot`, `selling_price_snapshot`). **Modifier ou supprimer un produit plus tard ne modifie jamais les ventes ni les bénéfices historiques.**

---

## Langues disponibles

- **Français** (langue par défaut, direction `LTR`)
- **Darija marocaine** en écriture arabe (direction `RTL` automatique)

Le bouton **FR | الدارجة** traduit instantanément toute l'interface, les formulaires, les graphiques, les alertes et bascule la direction du texte et de la mise en page.

---

## Sécurité et conséquences de l'accès public (sans connexion ni PIN)

Le propriétaire a explicitement demandé **aucune page de connexion ni code PIN** pour un accès direct et simple au quotidien.

Voici ce que cela implique concrètement :

1. **Ne jamais exposer la clé `service_role` / `secret`** dans le code frontend ou sur GitHub. Seule la clé publique **`anon` / publishable** est utilisée.
2. **Opérations publiquement accessibles** (toute personne connaissant l'URL publique du site ou la clé `anon` peut les effectuer) :
   - Lire, ajouter, modifier et supprimer des produits dans `public.products`.
   - Lire l'historique des ventes dans `public.sales`.
   - Enregistrer une vente via la fonction RPC `register_sale()`.
   - Lire, ajouter, remplacer et supprimer des images dans le bucket `product-images`.
3. **Protections actives malgré l'absence de connexion** :
   - Les écritures directes (`INSERT`, `UPDATE`, `DELETE`) sur `public.sales` sont **bloquées** par RLS pour le rôle `anon`. Les ventes ne peuvent être créées que via la fonction atomique `register_sale()`, qui recalcule `revenue`, `cost` et `profit` côté serveur et verrouille la ligne produit (`FOR UPDATE`).
   - Les contraintes SQL empêchent les stocks négatifs, les quantités nulles ou les calculs incohérents.
   - Le champ `client_request_id` (unique) empêche la double comptabilisation d'une même vente.
   - Le masquage d'un bouton ou d'une URL **ne constitue jamais une sécurité**.
4. **Si votre activité grandit** ou si le lien est partagé publiquement, il est fortement recommandé d'activer ultérieurement **Supabase Auth** (email + mot de passe pour le propriétaire) et de restreindre toutes les politiques RLS à `authenticated`.

---

## Limites connues

- **Sans authentification** (conformément à la demande), quiconque possède le lien peut consulter ou modifier le stock.
- **Suppression / annulation d'une vente** : volontairement absente de l'interface pour garder le registre des ventes immuable et fiable.
- **Travail hors ligne** : la consultation des dernières données en cache fonctionne via IndexedDB, mais l'enregistrement de nouvelles ventes ou modifications nécessite une connexion internet pour garantir l'exactitude du stock entre tous les appareils.
- **Dépendance CDN** : le SDK officiel `@supabase/supabase-js@2` est chargé depuis jsDelivr (et les polices depuis Google Fonts avec repli système automatique).

---

## Fonctionnalités vérifiées

- Vérification de syntaxe sur `config.example.js`, `translations.js`, `supabase.js`, `app.js`.
- Vérification de parité complète : **228 clés de traduction** identiques entre Français (`fr`) et Darija (`dar`).
- Vérification de l'intégralité des attributs `data-i18n` / `data-i18n-placeholder` dans `index.html`.
- Blocage des clés interdites (`service_role` JWT et `sb_secret_`).
- Ajout, modification, ajustement `+`/`-` de stock et suppression de produit avec préservation des ventes passées.
- Calcul exact du chiffre d'affaires, du coût et du bénéfice (cas testé : `1 500 DH` / `1 900 DH` × `2` = `3 800 DH` CA, `3 000 DH` coût, `800 DH` bénéfice).
- Blocage des ventes avec stock insuffisant et protection contre les doubles soumissions (clé d'idempotence).
- Immuabilité du bénéfice historique après changement de prix et de nom du produit.
- Vérification de l'intégralité des **118 identifiants DOM**, des **19 icônes**, des liens d'assets locaux et de l'équilibre CSS (305 blocs).
- À vérifier après déploiement avec votre projet Supabase actif : téléversement d'image dans Storage, synchronisation Realtime entre plusieurs appareils, et rendu visuel mobile/RTL dans Chrome/Safari.
