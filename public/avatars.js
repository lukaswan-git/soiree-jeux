// Avatars : 12 super-héros originaux dessinés en SVG (h0 à h11) + les images de public/avatars/.
// Pour changer un héros, modifie sa ligne dans HEROES : [combinaison, accent, masque, emblème, coiffure].
// Emblèmes : star, bolt, ring, diamond, wing, flame, moon, leaf, drop, shield, eye, crown
// Coiffures : none, ears, hair, crest, horns, hood
window.Avatars = (() => {
  const SKIN = ["#f1c27d", "#c68642", "#8d5524", "#ffdbac", "#e0ac69", "#a0663d"];
  const HEROES = [
    ["#d63a3a", "#ffd23f", "#1d1d2b", "ring", "hair"],
    ["#2f6fe0", "#ffd23f", "#2f6fe0", "star", "none"],
    ["#26262f", "#ff6b5b", "#ff6b5b", "moon", "crest"],
    ["#2bb673", "#1d1d2b", "#1d1d2b", "leaf", "crest"],
    ["#8a4fff", "#5ad1ff", "#5ad1ff", "eye", "hood"],
    ["#ff8a1f", "#1d1d2b", "#1d1d2b", "flame", "hair"],
    ["#e0e6ef", "#2f6fe0", "#2f6fe0", "shield", "none"],
    ["#ff5fa2", "#ffffff", "#ffffff", "diamond", "hair"],
    ["#14a3a3", "#ffd23f", "#14a3a3", "drop", "crest"],
    ["#6b4a2b", "#ffb347", "#ffb347", "wing", "horns"],
    ["#8f9aa8", "#d63a3a", "#d63a3a", "bolt", "hood"],
    ["#ffd23f", "#1d1d2b", "#1d1d2b", "crown", "hair"],
  ];
  const EMB = {
    star: c => `<path d="M30 44l2 4.5 5 .5-3.8 3.3 1.2 4.9L30 54.6l-4.4 2.6 1.2-4.9L23 49l5-.5z" fill="${c}"/>`,
    bolt: c => `<path d="M32 43l-6 8h4l-2 7 7-9h-4l2-6z" fill="${c}"/>`,
    ring: c => `<circle cx="30" cy="50" r="5.5" fill="none" stroke="${c}" stroke-width="2.5"/><circle cx="30" cy="50" r="1.8" fill="${c}"/>`,
    diamond: c => `<path d="M30 43l6 7-6 7-6-7z" fill="${c}"/>`,
    wing: c => `<path d="M30 52c-4-5-9-6-11-5 3 1 5 3 6 6 2-1 4-1 5-1zm0 0c4-5 9-6 11-5-3 1-5 3-6 6-2-1-4-1-5-1z" fill="${c}"/>`,
    flame: c => `<path d="M30 42c3 4 6 6 6 10a6 6 0 0 1-12 0c0-3 2-4 3-6 0 2 1 3 2 3 0-3 0-5 1-7z" fill="${c}"/>`,
    moon: c => `<path d="M33 44a6.5 6.5 0 1 0 0 12 5.2 5.2 0 1 1 0-12z" fill="${c}"/>`,
    leaf: c => `<path d="M24 56c0-8 5-12 12-12 0 7-4 12-12 12zm1-1l8-8" fill="${c}" stroke="${c}" stroke-width=".8"/>`,
    drop: c => `<path d="M30 43c3 4 5.5 7 5.5 9.5a5.5 5.5 0 0 1-11 0C24.5 50 27 47 30 43z" fill="${c}"/>`,
    shield: c => `<path d="M30 43l6 2v5c0 4-3 6-6 7-3-1-6-3-6-7v-5z" fill="${c}"/>`,
    eye: c => `<path d="M23 50q7-7 14 0-7 7-14 0z" fill="${c}"/><circle cx="30" cy="50" r="2.2" fill="#0f2a47"/>`,
    crown: c => `<path d="M24 55v-8l3 3 3-5 3 5 3-3v8z" fill="${c}"/>`,
  };
  const HAIR = {
    none: () => "",
    ears: m => `<path d="M17 18l1-12 6 7zM43 18l-1-12-6 7z" fill="${m}"/><path d="M15 25a15 15 0 0 1 30 0v-3H15z" fill="${m}"/>`,
    hair: () => `<path d="M15 23c0-9 6-14 15-14s15 5 15 14c-3-4-6-5-9-5l2-3c-4 2-9 3-14 2l1 3c-4 0-7 1-10 3z" fill="#2a1a12"/>`,
    crest: m => `<path d="M30 3l4 9h-8z" fill="${m}"/><path d="M15 25a15 15 0 0 1 30 0v-4H15z" fill="${m}"/>`,
    horns: m => `<path d="M18 14c-4-3-5-8-3-11 1 4 4 6 7 7zM42 14c4-3 5-8 3-11-1 4-4 6-7 7z" fill="${m}"/><path d="M15 25a15 15 0 0 1 30 0v-4H15z" fill="${m}"/>`,
    hood: m => `<path d="M11 32c0-16 8-25 19-25s19 9 19 25c-2-3-4-5-4-8a15 15 0 0 0-30 0c0 3-2 5-4 8z" fill="${m}"/>`,
  };
  function hero(i) {
    const [suit, acc, mask, emb, hair] = HEROES[i % HEROES.length], skin = SKIN[i % SKIN.length];
    const cape = hair !== "hood" || i % 2 === 0;
    return (cape ? `<path d="M13 44Q5 58 3 69h54Q55 58 47 44z" fill="${acc}" opacity=".95"/>` : "") +
      `<ellipse cx="30" cy="68" rx="21" ry="3" fill="#000" opacity=".28"/>` +
      `<path d="M9 68Q9 39 30 39Q51 39 51 68Z" fill="${suit}"/>` +
      `<path d="M14 61Q16 45 29 42" stroke="#fff" stroke-opacity=".28" stroke-width="2.5" fill="none" stroke-linecap="round"/>` +
      `<rect x="12" y="60" width="36" height="3.5" rx="1.5" fill="${acc}"/>` +
      `<circle cx="30" cy="50" r="8.5" fill="#0f2a47" opacity=".35"/>` + EMB[emb](acc) +
      `<circle cx="30" cy="25" r="15" fill="${skin}"/>` + HAIR[hair](mask) +
      `<path d="M15 21Q30 15 45 21V28Q30 23 15 28Z" fill="${mask}"/>` +
      `<path d="M20 23.5q4-2 7 0-3.5 2.5-7 0zM33 23.5q3-2 7 0-3.5 2.5-7 0z" fill="#fff"/>` +
      `<path d="M25 32Q30 35 35 32" stroke="#0f2a47" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  }
  let custom = [];
  const ready = fetch("/api/avatars").then(r => r.ok ? r.json() : []).then(l => { custom = Array.isArray(l) ? l.filter(f => /^[\w.-]+$/.test(f)) : []; }).catch(() => {});
  function html(av, size = 52) {
    if (typeof av === "string" && av.startsWith("img:")) {
      const f = av.slice(4);
      if (/^[\w.-]+$/.test(f)) return `<img class="avimg" src="/avatars/${encodeURIComponent(f)}" width="${size}" height="${size}" alt="" loading="lazy">`;
    }
    const i = typeof av === "string" && /^h\d{1,2}$/.test(av) ? +av.slice(1) : 0;
    return `<svg viewBox="0 0 60 70" width="${size}" height="${Math.round(size * 70 / 60)}" aria-hidden="true">${hero(i)}</svg>`;
  }
  const all = () => [...HEROES.map((_, i) => "h" + i), ...custom.map(f => "img:" + f)];
  return { html, hero, all, ready, count: HEROES.length };
})();
