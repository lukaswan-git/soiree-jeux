# WGames

Site de jeux d'ambiance en ligne :
- **L'Imposteur** (en ligne, chacun sur son appareil, ou sur un seul téléphone)
- **Wajin King** (jeu de plis des pirates, 2 à 8 joueurs, en ligne)
- **Wajin Tarot** (Tarot français, 3 à 5 joueurs, en ligne)

## Organisation du projet

```
package.json              → la liste des outils dont le site a besoin
server/index.js           → le serveur : il affiche le site et gère les parties en ligne
server/games/imposteur.js → les règles de L'Imposteur
server/games/wajin.js     → les règles de Wajin King
server/games/tarot.js     → les règles de Wajin Tarot
server/words.js           → les paires de mots (à compléter librement)
public/index.html         → la page du site
public/style.css          → le visuel (couleurs, polices, tailles)
public/app.js             → l'affichage des écrans et de L'Imposteur dans le navigateur
public/wajin.js           → l'affichage de Wajin King (table, cartes, paris, scores)
public/tarot.js           → l'affichage de Wajin Tarot (cartes, enchères, table, décompte)
public/avatars/           → les images d'avatars (ajoutées automatiquement)
```

## Lancer le site sur son ordinateur (facultatif)

1. Installer Node.js (version 18 ou plus) depuis nodejs.org
2. Dans ce dossier : `npm install`, puis `npm start`
3. Ouvrir http://localhost:3000

## Mettre en ligne

Hébergé sur Render (render.com), en « Web Service » :
- Build command : `npm install`
- Start command : `npm start`

Chaque modification envoyée sur GitHub remet le site à jour automatiquement.
