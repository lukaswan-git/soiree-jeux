// Copie dans public/emoji/ les images Twemoji utilisées par Wajin Méninges.
// Usage : npm pack @twemoji/svg, décompresser, puis `node server/meninges-emoji.js <dossier des svg>`.
const fs = require("fs"), path = require("path");
const M = require("./meninges");
const src = process.argv[2], out = path.join(__dirname, "..", "public", "emoji");
fs.mkdirSync(out, { recursive: true });
let miss = [];
for (const e of M.allEmoji()) {
  const f = M.code(e) + ".svg", to = path.join(out, f);
  if (fs.existsSync(to)) continue;
  if (src && fs.existsSync(path.join(src, f))) fs.copyFileSync(path.join(src, f), to); else miss.push(e + " " + f);
}
console.log(miss.length ? "Manquants :\n" + miss.join("\n") : "Toutes les images sont là (" + M.allEmoji().length + ").");
