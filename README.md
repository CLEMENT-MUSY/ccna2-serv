# CCNA 2 SRWE Studio — Application de Révision Complète

Application Web full-stack moderne (React + TypeScript + Node.js + SQLite) dédiée à la préparation de l'**examen final CCNA 2 v7.0 (SRWE — *Switching, Routing, and Wireless Essentials*)**.

## Contenu inclus

- **172 questions officielles** extraites d'ITExamAnswers (133 QCM à choix unique, 31 QCM à choix multiples, 8 questions **Drag & Drop interactives**).
- **49 schémas et topologies réseau** téléchargés localement dans `client/public/images/questions/` (avec zoom lightbox au clic).
- **Interface 100 % en français** + énoncés en anglais original (fidèles à l'examen Cisco) + **traductions et explications FR intégrées hors-ligne** (bouton `FR` ou touche `T`).
- **Répartition complète sur les 16 modules officiels CCNA 2 SRWE**.

## Les 6 modes de révision

1. **Ordre du site (`#1 → #174`) :** parcourt toutes les questions dans l'ordre exact d'ITExamAnswers, avec reprise automatique à la dernière question vue, saut direct par numéro (`Aller à #`), grille complète colorée (réussies/erreurs) et option pour mélanger uniquement les choix.
2. **Entraînement libre :** questions et propositions mélangées, correction immédiate, explications EN/FR, favoris et notes personnelles.
3. **Examen blanc Cisco :** chronomètre configurable (45 à 180 min), nombre de questions au choix (30, 60, 100 ou 172), drapeau *À revoir*, score % + équivalent Cisco sur 1000, revue détaillée sauvegardée.
4. **Flashcards / Répétition espacée (SM-2) :** algorithme type Anki (*À revoir / Difficile / Bien / Facile*) avec planification persistante en base SQLite.
5. **Révision ciblée :** filtrage multi-modules, *Mes erreurs*, *Favoris*, *Jamais vues*, *Drag & Drop*, *Avec schéma* ou recherche par mot-clé.
6. **Défi Streak / Speedrun :** série sans erreur chronométrée avec record personnel synchronisé.

## Outils compagnons & Ergonomie

- **Calculatrice de sous-réseaux IPv4 + convertisseur Binaire / Décimal / Hexadécimal** accessible à tout moment.
- **Antisèche interactive des commandes Cisco IOS (CCNA 2)** filtrable et copiable en 1 clic.
- **Comptes utilisateurs & Base SQLite** pour synchroniser progression, erreurs, favoris, flashcards et historique d'examens entre PC et téléphone.
- **Thème sombre / clair** et **raccourcis clavier** (`1`–`6`, `Entrée`, `←`/`→`, `Espace`, `T`, `F`).

---

## Démarrage rapide

### 1. Lancer l'application (PC + accès téléphone sur le même Wi-Fi)

```bash
npm start
```

Ouvrez ensuite :
- **Sur votre PC :** `http://localhost:4000`
- **Sur votre téléphone (même réseau Wi-Fi) :** utilisez l'adresse réseau affichée dans le terminal au démarrage (ex. `http://192.168.1.X:4000`). Votre compte synchronise automatiquement toute votre progression.

### 2. Mode développement (rechargement à chaud)

Dans deux terminaux séparés :

```bash
npm run dev:server
npm run dev:client
```

### 3. Re-compiler après modification

```bash
npm run build
```

### 4. Mettre à jour la banque de questions depuis ITExamAnswers

Le script Python `scripts/scrape_ccna2.py` télécharge la page, met à jour les images locales et conserve automatiquement les traductions FR de `scripts/translations_fr.json` :

```bash
npm run scrape
```

---

## Structure du projet

```text
RE4F/
├── scripts/
│   ├── scrape_ccna2.py          # Script d'extraction ITExamAnswers + téléchargement images
│   └── translations_fr.json     # Traductions et explications FR (172/172)
├── server/
│   ├── src/                     # API Express + Auth JWT/scrypt + SQLite (node:sqlite)
│   └── data/
│       ├── ccna2_questions.json # Base complète prête à l'emploi
│       └── ccna2.sqlite         # Base utilisateurs / progression (créée automatiquement)
└── client/
    ├── public/images/questions/ # 49 schémas & images locales
    └── src/                     # Frontend React + TypeScript + Tailwind CSS
```
