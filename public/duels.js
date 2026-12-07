// Wajin King : petites animations (≈1,7 s) quand une interaction spéciale décide le pli.
//   sirene-roi    : la Sirène chante, le Wajin King coule et elle récupère sa couronne
//   pirate-sirene : le Pirate lance son filet et ramène la Sirène
//   roi-pirate    : le Wajin King libère une onde dorée qui balaie le Pirate
//   kraken        : des tentacules sortent d'un tourbillon et engloutissent les cartes du pli
// Affichée par-dessus la page chez tous les joueurs en même temps ; un clic ou une touche la passe.
// Tout passe par l'API Web Animations (aucun minuteur), pour pouvoir la filmer image par image.
window.WKDuel = (() => {
  const SW = 820, SH = 460, NS = "http://www.w3.org/2000/svg";
  const LEFT = 230, RIGHT = 590, CY = 200, CW = 150, CH = 225;
  let current = null;

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  const svg = (html, cls, vb = `0 0 ${SW} ${SH}`) => { const e = document.createElementNS(NS, "svg"); e.setAttribute("viewBox", vb); e.setAttribute("class", "dz-fx " + (cls || "")); e.innerHTML = html; return e; };
  // Une carte posée sur la scène, centrée en (x, y).
  function card(stage, html, x, y, w = CW) {
    const h = w * 1.5, d = el("div", "dz-card", html);
    d.style.cssText = `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px`;
    stage.appendChild(d); return d;
  }

  function sireneRoi(st, o, A) {
    const sir = card(st, o.cardHTML(o.win.c, { w: CW, as: o.win.as }), LEFT, CY), king = card(st, o.cardHTML(o.lose[0].c, { w: CW }), RIGHT, CY);
    A(sir, [{ transform: "translateX(-90px)", opacity: 0 }, { transform: "none", opacity: 1 }], 0, 280, "cubic-bezier(.22,1,.36,1)");
    A(king, [{ transform: "translateX(90px)", opacity: 0 }, { transform: "none", opacity: 1 }], 0, 280, "cubic-bezier(.22,1,.36,1)");
    A(sir, [{ rotate: "0deg" }, { rotate: "-4deg" }, { rotate: "3deg" }, { rotate: "-2deg" }, { rotate: "0deg" }], 280, 1200, "ease-in-out");
    // Le chant : des arcs et des notes qui vont de la Sirène au Roi.
    const waves = svg(`<defs><linearGradient id="dzsong" x1="0" x2="1"><stop offset="0" stop-color="#7FE3E0"/><stop offset="1" stop-color="#0E7C86"/></linearGradient></defs>` +
      [0, 1, 2].map(i => `<path class="dzw${i}" d="M0,-46 A52,52 0 0 1 0,46" transform="translate(320 ${CY})" fill="none" stroke="url(#dzsong)" stroke-width="7" stroke-linecap="round"/>`).join("") +
      [0, 1, 2].map(i => `<text class="dzn${i}" x="330" y="${CY - 40 + i * 30}" font-size="34" fill="#0E7C86" font-family="serif">${i % 2 ? "♫" : "♪"}</text>`).join(""));
    st.appendChild(waves);
    [0, 1, 2].forEach(i => {
      A(waves.querySelector(".dzw" + i), [{ transform: `translate(320px,${CY}px) scale(.5)`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `translate(${RIGHT - 90}px,${CY}px) scale(1.7)`, opacity: 0 }], 260 + i * 150, 620, "ease-out");
      A(waves.querySelector(".dzn" + i), [{ transform: "translate(0,0) rotate(0)", opacity: 0 }, { opacity: 1, offset: .3 }, { transform: `translate(${190 + i * 20}px,${-30 + i * 12}px) rotate(${i % 2 ? 20 : -20}deg)`, opacity: 0 }], 320 + i * 170, 700, "ease-out");
    });
    // Le Roi tremble, l'eau monte, il coule ; sa couronne s'envole vers la Sirène.
    A(king, [{ translate: "0 0" }, { translate: "-6px 0" }, { translate: "6px 0" }, { translate: "-4px 0" }, { translate: "0 0" }], 720, 260);
    const water = svg(`<defs><linearGradient id="dzsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5FD0CE" stop-opacity=".95"/><stop offset="1" stop-color="#0B5C66" stop-opacity=".98"/></linearGradient></defs>
      <g class="dzsea"><path d="M-200,22 C-120,6 -60,38 20,22 S160,6 240,22 S380,38 460,22 S600,6 700,22 S860,38 940,22 S1080,6 1100,22 V200 H-200 Z" fill="url(#dzsea)"/><path d="M-200,22 C-120,6 -60,38 20,22 S160,6 240,22 S380,38 460,22 S600,6 700,22 S860,38 940,22 S1080,6 1100,22" fill="none" stroke="#E6FFFD" stroke-width="5" stroke-linecap="round"/></g>
      ${[0, 1, 2, 3, 4].map(i => `<circle class="dzb${i}" cx="${RIGHT - 40 + i * 20}" cy="${SH + 20}" r="${5 + (i % 3) * 3}" fill="none" stroke="#E6FFFD" stroke-width="2.5"/>`).join("")}`, "dz-top dz-water", "-210 0 1240 600");
    st.appendChild(water);
    A(water.querySelector(".dzsea"), [{ transform: "translate(0,720px)", opacity: 0 }, { transform: "translate(0,318px)", opacity: 1 }], 600, 380, "cubic-bezier(.22,1,.36,1)");
    A(water.querySelector(".dzsea"), [{ translate: "0 0" }, { translate: "-50px 4px" }, { translate: "0 0" }], 980, 760, "ease-in-out");
    A(king, [{ transform: "none", filter: "none" }, { transform: "translateY(230px) rotate(14deg)", filter: "saturate(.4) brightness(.8)" }], 980, 520, "cubic-bezier(.55,0,.75,.4)", "forwards");
    [0, 1, 2, 3, 4].forEach(i => A(water.querySelector(".dzb" + i), [{ transform: "translateY(0)", opacity: 0 }, { opacity: 1, offset: .2 }, { transform: `translateY(${-150 - i * 18}px)`, opacity: 0 }], 1050 + i * 70, 520, "ease-out"));
    const crown = el("div", "dz-crown", `<svg viewBox="0 0 64 44" width="64" height="44"><path d="M4,38 L8,8 L22,24 L32,4 L42,24 L56,8 L60,38 Z" fill="#FFC93C" stroke="#6B4A00" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="30" r="4" fill="#E0457B"/><path d="M8,38 H56" stroke="#6B4A00" stroke-width="3"/></svg>`);
    crown.style.cssText = `left:${RIGHT - 32}px;top:${CY - CH / 2 - 30}px`;
    st.appendChild(crown);
    A(crown, [{ transform: "translate(0,0) rotate(0) scale(.6)", opacity: 0 }, { transform: "translate(0,-20px) rotate(-10deg) scale(1)", opacity: 1, offset: .2 },
      { transform: `translate(${(LEFT - RIGHT) / 2}px,-120px) rotate(-200deg) scale(1.15)`, opacity: 1, offset: .6 }, { transform: `translate(${LEFT - RIGHT - 18}px,-6px) rotate(-372deg) scale(1)`, opacity: 1 }], 900, 620, "cubic-bezier(.3,.7,.4,1)");
  }

  function pirateSirene(st, o, A) {
    const pir = card(st, o.cardHTML(o.win.c, { w: CW, as: o.win.as }), LEFT, CY);
    const sirs = o.lose.slice(0, 2).map((e, i) => card(st, o.cardHTML(e.c, { w: CW }), RIGHT + i * 26, CY + i * 10));
    A(pir, [{ transform: "translateX(-90px)", opacity: 0 }, { transform: "none", opacity: 1 }], 0, 280, "cubic-bezier(.22,1,.36,1)");
    sirs.forEach((s, i) => A(s, [{ transform: "translateX(90px)", opacity: 0 }, { transform: "none", opacity: 1 }], i * 60, 280, "cubic-bezier(.22,1,.36,1)"));
    // Élan puis lancer.
    A(pir, [{ translate: "0 0", rotate: "0deg" }, { translate: "-24px 4px", rotate: "-9deg", offset: .55 }, { translate: "18px -6px", rotate: "6deg", offset: .8 }, { translate: "0 0", rotate: "0deg" }], 260, 520, "ease-in-out");
    // Le filet : un losange de cordes dans un cercle, lesté.
    let mesh = "";
    for (let k = -100; k <= 100; k += 20) mesh += `M${k - 100},-100 L${k + 100},100 M${k + 100},-100 L${k - 100},100 `;
    const net = svg(`<defs><clipPath id="dznetc"><circle r="96"/></clipPath></defs><g class="dznet"><g clip-path="url(#dznetc)"><path d="${mesh}" fill="none" stroke="#5B3A1A" stroke-width="3.2"/><path d="${mesh}" fill="none" stroke="#E9C88E" stroke-width="1.4"/></g>
      <circle r="96" fill="none" stroke="#5B3A1A" stroke-width="7"/><circle r="96" fill="none" stroke="#E9C88E" stroke-width="3" stroke-dasharray="10 8"/>
      ${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<circle cx="${(96 * Math.cos(a)).toFixed(1)}" cy="${(96 * Math.sin(a)).toFixed(1)}" r="8" fill="#6A6470" stroke="#2A2630" stroke-width="2.5"/>`; }).join("")}</g>`, "dz-top");
    st.appendChild(net);
    const N = net.querySelector(".dznet"), tx = RIGHT + 12, ty = CY + 4;
    A(N, [{ transform: `translate(${LEFT + 40}px,${CY - 40}px) scale(.15) rotate(0deg)`, opacity: 0 }, { opacity: 1, offset: .1 },
      { transform: `translate(${(LEFT + tx) / 2}px,${CY - 170}px) scale(.75) rotate(160deg)`, opacity: 1, offset: .5 }, { transform: `translate(${tx}px,${ty}px) scale(1.12) rotate(300deg)`, opacity: 1 }], 560, 420, "cubic-bezier(.3,.5,.5,1)");
    // Prise : la Sirène se débat puis est ramenée vers le Pirate avec le filet.
    sirs.forEach(s => A(s, [{ transform: "none" }, { transform: "scale(.9) rotate(6deg)", offset: .3 }, { transform: "scale(.92) rotate(-5deg)", offset: .6 }, { transform: "scale(.9) rotate(3deg)" }], 970, 260, "ease-out", "forwards"));
    const pull = `translate(-205px,26px)`;
    sirs.forEach(s => A(s, [{ translate: "0 0", scale: "1" }, { translate: "-205px 26px", scale: ".72" }], 1230, 380, "cubic-bezier(.55,0,.3,1)"));
    A(N, [{ transform: `translate(${tx}px,${ty}px) scale(1.12) rotate(300deg)` }, { transform: `${pull} translate(${tx}px,${ty}px) scale(.82) rotate(300deg)` }], 1230, 380, "cubic-bezier(.55,0,.3,1)", "forwards");
    A(pir, [{ translate: "0 0" }, { translate: "0 -16px" }, { translate: "0 0" }], 1420, 280, "ease-out");
    // Gerbe au moment de l'impact.
    const burst = svg(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; return `<path class="dzs${i}" d="M${(tx + 105 * Math.cos(a)).toFixed(1)},${(ty + 105 * Math.sin(a)).toFixed(1)} l${(26 * Math.cos(a)).toFixed(1)},${(26 * Math.sin(a)).toFixed(1)}" stroke="#FFD866" stroke-width="7" stroke-linecap="round"/>`; }).join(""), "dz-top");
    st.appendChild(burst);
    for (let i = 0; i < 10; i++) A(burst.querySelector(".dzs" + i), [{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, offset: .3 }, { opacity: 0, transform: "scale(1.15)" }], 960, 360, "ease-out");
  }

  function roiPirate(st, o, A) {
    const king = card(st, o.cardHTML(o.win.c, { w: CW }), LEFT, CY);
    const pirs = o.lose.slice(0, 3).map((e, i) => card(st, o.cardHTML(e.c, { w: CW, as: e.as }), RIGHT + i * 28, CY + i * 12));
    const rays = svg(`<defs><radialGradient id="dzgold"><stop offset="0" stop-color="#FFE7A0" stop-opacity=".95"/><stop offset="1" stop-color="#FFC93C" stop-opacity="0"/></radialGradient></defs>
      <g class="dzrays"><circle r="170" fill="url(#dzgold)"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0,0 L-16,-210 L16,-210 Z" fill="#FFD866" opacity=".55" transform="rotate(${i * 30})"/>`).join("")}</g>`, "dz-back");
    st.prepend(rays);
    const R = rays.querySelector(".dzrays");
    A(king, [{ transform: "translateX(-90px)", opacity: 0 }, { transform: "none", opacity: 1 }], 0, 280, "cubic-bezier(.22,1,.36,1)");
    pirs.forEach((p, i) => A(p, [{ transform: "translateX(90px)", opacity: 0 }, { transform: "none", opacity: 1 }], i * 60, 280, "cubic-bezier(.22,1,.36,1)"));
    A(R, [{ transform: `translate(${LEFT}px,${CY}px) scale(.2) rotate(0deg)`, opacity: 0 }, { transform: `translate(${LEFT}px,${CY}px) scale(1) rotate(40deg)`, opacity: 1, offset: .3 }, { transform: `translate(${LEFT}px,${CY}px) scale(1.05) rotate(110deg)`, opacity: 0 }], 280, 1350, "ease-out");
    A(king, [{ translate: "0 0", scale: "1", filter: "drop-shadow(0 0 0 rgba(255,201,60,0))" }, { translate: "0 -22px", scale: "1.1", filter: "drop-shadow(0 0 22px rgba(255,201,60,.95))", offset: .35 }, { translate: "0 -14px", scale: "1.06", filter: "drop-shadow(0 0 14px rgba(255,201,60,.7))" }], 300, 1100, "cubic-bezier(.22,1,.36,1)");
    // Onde de choc dorée.
    const ring = svg([0, 1].map(i => `<circle class="dzr${i}" r="60" fill="none" stroke="${i ? "#FFF3C4" : "#FFC93C"}" stroke-width="${i ? 6 : 14}"/>`).join(""), "dz-top");
    st.appendChild(ring);
    [0, 1].forEach(i => A(ring.querySelector(".dzr" + i), [{ transform: `translate(${LEFT}px,${CY}px) scale(.3)`, opacity: 1 }, { transform: `translate(${LEFT}px,${CY}px) scale(7)`, opacity: 0 }], 560 + i * 110, 700, "cubic-bezier(.2,.6,.4,1)"));
    // Les pirates sont balayés.
    pirs.forEach((p, i) => A(p, [{ transform: "none", opacity: 1 }, { transform: "translate(-10px,0) rotate(-4deg)", opacity: 1, offset: .12 }, { transform: `translate(${300 + i * 30}px,${70 + i * 40}px) rotate(${80 + i * 25}deg) scale(.7)`, opacity: 0 }], 760 + i * 70, 720, "cubic-bezier(.4,0,.6,1)", "forwards"));
    // Pièces qui jaillissent à l'impact.
    const coins = svg(Array.from({ length: 9 }, (_, i) => `<g class="dzc${i}"><circle r="9" fill="#FFC93C" stroke="#8A5A00" stroke-width="2.5"/><circle r="4" fill="none" stroke="#8A5A00" stroke-width="1.6"/></g>`).join(""), "dz-top");
    st.appendChild(coins);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * .32, d = 120 + (i % 3) * 40, x0 = RIGHT - 40, y0 = CY - 30;
      A(coins.querySelector(".dzc" + i), [{ transform: `translate(${x0}px,${y0}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x0 + d * Math.cos(a) * .6}px,${y0 + d * Math.sin(a)}px) scale(1)`, opacity: 1, offset: .45 }, { transform: `translate(${x0 + d * Math.cos(a) * 1.1}px,${y0 + 120}px) scale(.9)`, opacity: 0 }], 780 + i * 25, 720, "cubic-bezier(.2,.7,.5,1)");
    }
  }

  function kraken(st, o, A) {
    const others = o.cards.filter(e => e.c !== o.win.c).slice(0, 8), n = others.length;
    const w = n > 5 ? 96 : 118, gap = Math.min(w + 22, 720 / Math.max(n, 1)), x0 = SW / 2 - gap * (n - 1) / 2, cy = 175;
    // Le tourbillon, sous les cartes.
    const pool = svg(`<defs><radialGradient id="dzvx"><stop offset="0" stop-color="#0D0617"/><stop offset=".6" stop-color="#2A1446"/><stop offset="1" stop-color="#3B1F5C" stop-opacity="0"/></radialGradient></defs>
      <g class="dzvx"><ellipse rx="380" ry="80" fill="url(#dzvx)"/><g class="dzsp">${[0, 1, 2, 3].map(i => `<path d="M0,0 C60,-10 120,10 150,40" transform="rotate(${i * 90}) scale(${1.6 - i * .1})" fill="none" stroke="#8E6BC0" stroke-width="5" stroke-linecap="round" opacity=".65"/>`).join("")}</g></g>`, "dz-back");
    st.appendChild(pool);
    const V = pool.querySelector(".dzvx"), SP = pool.querySelector(".dzsp");
    A(V, [{ transform: `translate(${SW / 2}px,415px) scale(0,0)`, opacity: 0 }, { transform: `translate(${SW / 2}px,415px) scale(1,1)`, opacity: 1, offset: .2 }, { transform: `translate(${SW / 2}px,415px) scale(1.05,1.1)`, opacity: 1, offset: .85 }, { transform: `translate(${SW / 2}px,415px) scale(.2,.2)`, opacity: 0 }], 120, 1650, "ease-in-out");
    A(SP, [{ transform: "scale(1,.22) rotate(0deg)" }, { transform: "scale(1,.22) rotate(-720deg)" }], 120, 1650, "linear");
    others.forEach((e, i) => {
      const cx = x0 + gap * i, s = cx < SW / 2 - 1 ? -1 : 1, hw = w / 2, top = cy - w * .75;
      const wrap = el("div", "dz-layer");
      st.appendChild(wrap);
      card(wrap, o.cardHTML(e.c, { w, as: e.as, v: e.v }), cx, cy, w);
      const p = `M${cx + s * 10},${SH + 30} C${cx + s * (hw + 40)},${SH - 70} ${cx + s * (hw + 22)},${cy + 80} ${cx + s * (hw + 6)},${cy} C${cx + s * (hw - 6)},${top - 30} ${cx - s * 10},${top - 34} ${cx - s * 22},${top + 6} C${cx - s * 30},${top + 26} ${cx - s * 8},${top + 34} ${cx - s * 4},${top + 16}`;
      const t = svg(`<defs><mask id="dzm${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="${SW}" height="${SH + 40}"><path class="dzrev" d="${p}" pathLength="1" fill="none" stroke="#fff" stroke-width="40" stroke-linecap="round" stroke-dasharray="1 1" stroke-dashoffset="1"/></mask></defs>
        <g mask="url(#dzm${i})"><path d="${p}" fill="none" stroke="#2A1446" stroke-width="27" stroke-linecap="round"/><path d="${p}" fill="none" stroke="#6B3FA0" stroke-width="21" stroke-linecap="round"/>
        <path d="${p}" fill="none" stroke="#9C74D1" stroke-width="7" stroke-linecap="round" transform="translate(${-s * 3} -3)" opacity=".7"/><path d="${p}" fill="none" stroke="#F3D9F7" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 17" transform="translate(${s * 4} 2)"/></g>`);
      wrap.appendChild(t);
      const card0 = wrap.querySelector(".dz-card");
      A(card0, [{ transform: "translateY(-30px) scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], i * 40, 260, "cubic-bezier(.22,1,.36,1)");
      A(t.querySelector(".dzrev"), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 330 + i * 55, 480, "cubic-bezier(.3,.6,.4,1)");
      A(card0, [{ transform: "none" }, { transform: `rotate(${s * 5}deg) scale(.96)` }], 640 + i * 55, 200, "ease-out", "forwards");
      // Tout est entraîné dans le tourbillon.
      wrap.style.transformOrigin = `${cx}px ${cy}px`;
      A(wrap, [{ transform: "none", opacity: 1 }, { transform: `translate(${(SW / 2 - cx) * .2}px,-14px) rotate(${-s * 4}deg)`, opacity: 1, offset: .15 }, { transform: `translate(${(SW / 2 - cx) * .75}px,330px) rotate(${s * 50}deg) scale(.35)`, opacity: 0 }], 960 + (i % 3) * 60, 600, "cubic-bezier(.55,0,.8,.4)");
    });
  }

  const SCENES = { "sirene-roi": sireneRoi, "pirate-sirene": pirateSirene, "roi-pirate": roiPirate, kraken };

  // o = { type, win, lose, cards, title, sub, cardHTML }. Renvoie une promesse tenue quand l'animation est finie ou passée.
  function play(o) {
    if (current) current.close();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ov = el("div", "dz-ov"), stage = el("div", "dz-stage"), cap = el("div", "dz-cap glass", `<b>${o.title}</b>${o.sub ? `<span>${o.sub}</span>` : ""}`);
    ov.setAttribute("role", "status"); ov.setAttribute("aria-live", "polite");
    ov.appendChild(stage); ov.appendChild(cap); ov.appendChild(el("small", "dz-skip", "Clic pour passer"));
    stage.style.setProperty("--dzs", Math.min(1.3, (innerWidth - 40) / SW, (innerHeight - 190) / SH));
    document.body.appendChild(ov);
    const anims = [];
    const A = (target, kf, delay, duration, easing = "linear", fill = "both") => { const a = target.animate(kf, { delay, duration, easing, fill }); anims.push(a); return a; };
    let total;
    if (reduce) {
      // Mouvement réduit : la carte gagnante et la légende apparaissent en fondu, sans déplacement.
      card(stage, o.cardHTML(o.win.c, { w: CW, as: o.win.as }), SW / 2, CY);
      total = 1600;
      A(ov, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .85 }, { opacity: 0 }], 0, total);
    } else {
      (SCENES[o.type] || (() => {}))(stage, o, A);
      total = o.type === "kraken" ? 1900 : 1750;
      A(ov, [{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .88 }, { opacity: 0 }], 0, total);
      A(cap, [{ transform: "translateY(24px) scale(.94)", opacity: 0 }, { transform: "none", opacity: 1 }], 260, 380, "cubic-bezier(.22,1,.36,1)");
    }
    return new Promise(res => {
      let done = false;
      const close = () => {
        if (done) return; done = true;
        anims.forEach(a => a.cancel()); ov.remove();
        removeEventListener("keydown", close, true);
        if (current && current.close === close) current = null;
        res();
      };
      current = { close, anims, ov };
      ov.addEventListener("pointerdown", e => { e.preventDefault(); close(); });
      addEventListener("keydown", close, true);
      anims[anims.length - (reduce ? 1 : 2)].finished.then(close, () => {});
    });
  }
  return { play, get current() { return current; } };
})();
