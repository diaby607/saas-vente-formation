# Guide de Déploiement Vercel & Firebase — SavoirChezVous

## 1. Prérequis
- Node.js 20+
- Compte Vercel (`https://vercel.com`)
- Firebase CLI (optionnel pour déployer les règles) : `npm install -g firebase-tools`

## 2. Configuration Firebase pour la synchronisation temps réel multi-appareils
1. Ouvrez la console Firebase (`https://console.firebase.google.com/`) et sélectionnez le projet configuré dans `firebase-applet-config.json` (`gen-lang-client-0642060417`).
2. Dans **Authentication > Sign-in method**, vérifiez que **Google** et **Adresse e-mail/Mot de passe** sont activés.
3. Dans **Authentication > Paramètres > Domaines autorisés**, cliquez sur **Ajouter un domaine** et ajoutez votre domaine Vercel (ex. `votre-app.vercel.app` ou votre domaine personnalisé) afin que la connexion Google fonctionne en production.
4. Déployez les règles Firestore à jour (qui autorisent le catalogue temps réel et l’inscription directe sans paiement) :
```bash
firebase deploy --only firestore:rules,storage
```

## 3. Déploiement sur Vercel
Le dépôt inclut `vercel.json` (framework `vite`, build `npm run build`, répertoire `dist`, redirections SPA et en-têtes PWA pour `sw.js` et `manifest.webmanifest`).
1. Importez le projet sur Vercel ou lancez :
```bash
npm install
npm run build
npx vercel --prod
```
2. Connectez-vous sur `/connexion` avec le compte administrateur (`diaby607622@gmail.com`) via Google : le catalogue, les catégories et les classes se synchronisent alors automatiquement en temps réel entre tous les téléphones et ordinateurs.
