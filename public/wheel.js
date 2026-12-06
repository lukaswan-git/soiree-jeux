// Roulette aléatoire : petit bouton discret en haut, on écrit les choix (un par ligne) et on lance.
// Tout reste sur l'appareil (les choix sont gardés pour la prochaine fois).
(function () {
  const store = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Couleurs des parts selon le thème : orange-rose (Sorbet) ou bleus (Lagon).
  const PAL = {
    // 24 teintes chaudes (orange, corail, rose, framboise, violet, or) : jamais deux fois la même, jusqu'à 24 choix.
    sorbet: ["#EE6A1F", "#C2185B", "#F2896A", "#7C4DDB", "#E84A5F", "#D98A1F", "#B14DB8", "#F06A8A",
             "#B7471A", "#E05A9C", "#9A3FB0", "#F08A3A", "#D23C4E", "#C9739A", "#8E44AD", "#E0782F",
             "#A8325E", "#F2A04A", "#D4568C", "#6A3FC0", "#CC5A2E", "#B8407A", "#E27A6A", "#9C4FD0"],
    // 24 teintes froides (bleu roi, ciel, nuit, turquoise, indigo, pervenche).
    lagon: ["#2F6FE0", "#0E8C9E", "#1C3F99", "#4FA3F7", "#5B5FE0", "#1E88C7", "#2A4FB8", "#38B6D8",
            "#3A2FA8", "#5C8FF0", "#0F6E8C", "#7A6FE8", "#1B5BC4", "#2BA3B8", "#24308A", "#4A86E8",
            "#6F5BD8", "#1679B8", "#3550C8", "#1FA0C9", "#2C2A8F", "#5AA0E8", "#127A96", "#4E46C8"]
  };
  const cols = () => PAL[document.documentElement.dataset.theme === "lagon" ? "lagon" : "sorbet"];
  let text = store.get("wheel-choices", "Pizza\nSushi\nBurger\nTacos"), angle = 0, spinning = false, result = "";
  const choices = () => text.split("\n").map(s => s.trim()).filter(Boolean).slice(0, 24);

  // Bouton dans l'en-tête, juste avant la maison.
  const right = document.querySelector(".righthead");
  const btn = document.createElement("button");
  btn.className = "iconbtn glass wheelbtn"; btn.setAttribute("aria-label", "Roulette aléatoire"); btn.title = "Roulette aléatoire"; btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5v17M3.5 12h17M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.3" opacity=".55"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>';
  right.insertBefore(btn, right.lastElementChild);

  const pop = document.createElement("section");
  pop.className = "wheelpop glass"; pop.hidden = true; pop.setAttribute("aria-label", "Roulette aléatoire");
  pop.innerHTML = `<div class="whead"><b>Roulette</b><button class="muclose" data-w="close" aria-label="Fermer">×</button></div>
    <div class="wwrap"><span class="wptr" aria-hidden="true"></span><svg class="wsvg" viewBox="-100 -100 200 200" role="img" aria-label="Roulette"></svg><button class="wspin" data-w="spin">Lancer</button></div>
    <p class="wres" role="status" aria-live="polite"></p>
    <label class="small mut" for="wtext">Les choix (un par ligne)</label>
    <textarea id="wtext" rows="5" maxlength="1200"></textarea>
    <div class="row" style="gap:6px;margin-top:8px"><button class="btn ghost sm" data-w="shuffle">Mélanger</button><button class="btn ghost sm" data-w="drop">Retirer le gagnant</button></div>`;
  document.body.appendChild(pop);
  const svg = pop.querySelector(".wsvg"), ta = pop.querySelector("textarea"), res = pop.querySelector(".wres");
  ta.value = text;

  function draw() {
    const c = choices(), n = c.length;
    if (!n) { svg.innerHTML = `<circle r="96" fill="rgba(255,255,255,.4)"/><text text-anchor="middle" y="4" font-size="11" font-weight="700" fill="#2b1210">Écris des choix</text>`; return; }
    const seg = 360 / n, rad = d => (d - 90) * Math.PI / 180, pt = (d, r) => `${(r * Math.cos(rad(d))).toFixed(2)},${(r * Math.sin(rad(d))).toFixed(2)}`;
    let h = `<g class="wrot" style="transform:rotate(${angle}deg)">`;
    c.forEach((t, i) => {
      const a0 = i * seg, a1 = a0 + seg, mid = a0 + seg / 2, large = seg > 180 ? 1 : 0;
      const C = cols(), path = n === 1 ? `<circle r="96" fill="${C[0]}"/>` : `<path d="M0,0 L${pt(a0, 96)} A96,96 0 ${large} 1 ${pt(a1, 96)} Z" fill="${C[i % C.length]}" stroke="#fff" stroke-width="1.2"/>`;
      const fs = Math.max(6, Math.min(12, 120 / n + 2)), label = t.length > 16 ? t.slice(0, 15) + "…" : t;
      h += path + `<text transform="rotate(${mid - 90}) translate(58 0)" text-anchor="middle" dominant-baseline="central" font-size="${fs}" font-weight="800" fill="#fff">${esc(label)}</text>`;
    });
    svg.innerHTML = h + `</g><circle r="16" fill="#fff"/><circle r="96" fill="none" stroke="#fff" stroke-width="3"/>`;
  }
  function spin() {
    const c = choices(); if (spinning || c.length < 2) { if (c.length < 2) { res.textContent = "Ajoute au moins 2 choix."; } return; }
    spinning = true; res.textContent = ""; result = "";
    const n = c.length, seg = 360 / n, win = Math.floor(Math.random() * n);
    // Le pointeur est en haut : on fait tourner pour que le milieu du gagnant arrive sous le pointeur (avec un petit décalage au hasard).
    const jitter = (Math.random() - .5) * seg * .5, target = 360 - (win * seg + seg / 2) + jitter;
    const turns = 5 + Math.floor(Math.random() * 3), cur = ((angle % 360) + 360) % 360;
    angle += turns * 360 + ((target - cur) % 360 + 360) % 360;
    const g = svg.querySelector(".wrot"), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    g.style.transition = reduce ? "none" : "transform 4.2s cubic-bezier(.12,.7,.12,1)";
    requestAnimationFrame(() => { g.style.transform = `rotate(${angle}deg)`; });
    setTimeout(() => { spinning = false; result = c[win]; res.innerHTML = `<span>Résultat</span><b>${esc(result)}</b>`; res.classList.remove("pop"); void res.offsetWidth; res.classList.add("pop"); }, reduce ? 50 : 4300);
  }

  const setOpen = v => { pop.hidden = !v; btn.setAttribute("aria-expanded", v); if (v) draw(); };
  btn.addEventListener("click", e => { e.stopPropagation(); setOpen(pop.hidden); });
  document.addEventListener("click", e => { if (!pop.hidden && !pop.contains(e.target) && e.target !== btn) setOpen(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) setOpen(false); });
  pop.addEventListener("click", e => {
    const b = e.target.closest("[data-w]"); if (!b) return;
    const k = b.dataset.w;
    if (k === "close") setOpen(false);
    else if (k === "spin") spin();
    else if (k === "shuffle" && !spinning) { const c = choices(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } text = c.join("\n"); ta.value = text; store.set("wheel-choices", text); draw(); }
    else if (k === "drop" && !spinning && result) { const c = choices(), i = c.indexOf(result); if (i >= 0) c.splice(i, 1); text = c.join("\n"); ta.value = text; store.set("wheel-choices", text); result = ""; res.textContent = ""; draw(); }
  });
  // Changement de thème : la roue se recolore.
  new MutationObserver(() => { if (!pop.hidden && !spinning) draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  ta.addEventListener("input", () => { if (spinning) return; text = ta.value; store.set("wheel-choices", text); draw(); });
})();
