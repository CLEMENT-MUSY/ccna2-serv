# Guide de Mise en Ligne 24h/24 (100 % Gratuit, sans PC allumé)

Ce guide te permet de publier le site **CCNA 2 SRWE** pour tous tes amis en **~5 minutes**, **gratuitement et sans carte bancaire**, avec tous leurs comptes et leur progression sauvegardés de manière permanente sur le site.

Le serveur gère automatiquement les deux modes :

- **Sur ton PC (`npm start`) :** utilise la base SQLite locale automatiquement.
- **Sur Internet (`DATABASE_URL` définie) :** utilise PostgreSQL dans le cloud (Neon / Supabase) pour garder les comptes de tes amis 24h/24.

---

## Étape 1 — Créer la base de données gratuite sur Neon (2 min)

1. Va sur **<https://neon.tech>** et clique sur **Sign up** (connecte-toi avec GitHub ou Google — aucune carte bancaire demandée).
2. Crée un nouveau projet (ex. `ccna2-srwe`, région **Europe / Frankfurt**).
3. Sur le tableau de bord, clique sur **Connect** et copie la **Connection string** (elle commence par `postgresql://...`).
   - Garde cette ligne de côté pour l'étape 3 : ce sera ta variable `DATABASE_URL`.

*(Les tables `users`, `question_stats`, `srs_cards` et `exam_sessions` seront créées automatiquement par le site dès son premier démarrage !)*

---

## Étape 2 — Envoyer ton projet sur GitHub (2 min)

1. Va sur **<https://github.com/new>** et crée un nouveau dépôt (ex. `ccna2-srwe`, public ou privé).
2. Ouvre PowerShell dans le dossier `c:\Users\cm25s\Ecole\branche 2\RE4F` et lance :

```powershell
git init
git add .
git commit -m "Application de revision CCNA 2 SRWE"
git branch -M main
git remote add origin https://github.com/<TON_PSEUDO>/ccna2-srwe.git
git push -u origin main
```

*(Le fichier `.gitignore` est déjà prêt : les 172 questions + les 49 images sont bien incluses, mais `node_modules` et tes fichiers locaux ne sont pas envoyés.)*

---

## Étape 3 — Publier le site 24h/24 sur Render (2 min)

1. Va sur **<https://render.com>** et connecte-toi avec ton compte **GitHub** (plan gratuit, sans carte bancaire).
2. En haut à droite, clique sur **New +** puis **Blueprint**.
3. Sélectionne ton dépôt GitHub `ccna2-srwe`.
   - Render détecte automatiquement les fichiers `render.yaml` et `Dockerfile` déjà créés dans ton projet.
4. Render te demande la variable **`DATABASE_URL`** : colle la ligne `postgresql://...` copiée à l'étape 1.
   - *(La clé `JWT_SECRET` est générée automatiquement par Render.)*
5. Clique sur **Apply** et attends 2 à 3 minutes le temps du premier build Docker.
6. Dès que le statut passe à **Live**, Render te donne une URL publique du type :
   **`https://ccna2-srwe-revision.onrender.com`**

Partage ce lien à tes amis : ils peuvent créer chacun leur compte, réviser sur téléphone ou PC 24h/24 (même quand ton PC est éteint), et toute leur progression reste enregistrée !

---

## Astuce bonus : éviter le temps de réveil (optionnel)

Sur le plan gratuit de Render, si personne ne visite le site pendant 15 minutes, le serveur se met en veille et met ~25 secondes à se réveiller à la visite suivante (sans jamais perdre aucune donnée grâce à Neon).

Pour qu'il reste instantané toute la journée gratuitement :

1. Crée un compte gratuit sur **<https://uptimerobot.com>**
2. Ajoute un moniteur **HTTP(s)** vers `https://<ton-lien>.onrender.com/api/health` toutes les **10 minutes**.
