# Soirée Jeux

Site de jeux d'ambiance en ligne. Premier jeu : **L'Imposteur** (en ligne, chacun sur son appareil, ou sur un seul téléphone).

## Organisation du projet

```
package.json              → la liste des outils dont le site a besoin
server/index.js           → le serveur : il affiche le site et gère les parties en ligne
server/games/imposteur.js → les règles de L'Imposteur
server/words.js           → les paires de mots (à compléter librement)
public/index.html         → la page du site
public/style.css          → le visuel (couleurs, polices, tailles)
public/app.js             → l'affichage des écrans et des jeux dans le navigateur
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
