// Musique partagée du salon (en bas à gauche) : un lien YouTube, tout le lobby l'entend en même temps.
// Le serveur garde l'état ; ici, le lecteur officiel YouTube se cale dessus.
// Règle YouTube : le lecteur doit rester visible (200×200 px minimum) quand il joue.
// Panneau fermé = mini-lecteur en bas à gauche : la musique continue.
window.MusicUI = function (ctx) {
  const { send, esc } = ctx;
  const store = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  let M = null, recvAt = 0, open = false, visible = false, player = null, ready = false, loadedId = null, apiLoading = false, err = "", needTap = false, vol = +store.get("mu-vol", "70");

  const root = document.createElement("div");
  root.id = "mu"; root.className = "mu"; root.hidden = true;
  root.innerHTML = `<button class="mubtn glass" data-mu="toggle" aria-expanded="false"><span class="munote" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="17" cy="16" r="3" fill="currentColor"/></svg></span><span class="mulabel">Musique</span></button>
    <section class="mupanel glass" aria-label="Musique du salon">
      <div class="muhead"><b>Musique du salon</b><button class="muclose" data-mu="toggle" aria-label="Réduire (la musique continue)">×</button></div>
      <div class="muplayer"><div id="muyt"></div><div class="muempty">Aucune musique. Colle un lien YouTube ci-dessous.</div></div>
      <div class="munow"></div>
      <div class="muctl">
        <button class="mub" data-mu="play" aria-label="Lecture ou pause pour tout le salon"></button>
        <button class="mub" data-mu="skip" aria-label="Morceau suivant"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 5l10 7-10 7zM18 5v14" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>
        <label class="muvol"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="range" min="0" max="100" value="${vol}" data-mu="vol" aria-label="Volume chez toi"></label>
      </div>
      <button class="mutap" data-mu="tap" hidden>Activer le son chez moi</button>
      <form class="muadd" data-mu="add"><input type="text" placeholder="Lien YouTube…" aria-label="Lien YouTube" maxlength="300" autocomplete="off"><button class="btn sm" type="submit">Ajouter</button></form>
      <p class="muerr" role="status"></p>
      <ol class="muq"></ol>
      <div class="musim" hidden>
        <div class="musimhead"><b>Titres similaires</b><label class="muauto" title="Quand la file est vide, enchaîne tout seul sur un titre similaire"><input type="checkbox" data-mu="auto"> Lecture auto</label></div>
        <p class="small mut musimof"></p>
        <ul class="musiml"></ul>
      </div>
      <p class="small mut munote2">Tout le salon peut ajouter, mettre en pause ou passer. Le volume est réglé pour toi seul.</p>
    </section>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);

  const ICON_PLAY = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';

  // Position attendue maintenant (le serveur a donné la position au moment de l'envoi).
  const expected = () => M && M.cur ? M.cur.pos + (M.cur.playing ? (Date.now() - recvAt) / 1000 : 0) : 0;

  function loadApi() {
    if (window.YT && window.YT.Player) return makePlayer();
    if (apiLoading) return; apiLoading = true;
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) prev(); makePlayer(); };
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.async = true;
    s.onerror = () => { err = "Impossible de charger le lecteur YouTube."; paint(); };
    document.head.appendChild(s);
  }
  function makePlayer() {
    if (player) return;
    player = new YT.Player("muyt", {
      width: 280, height: 200,
      playerVars: { autoplay: 1, controls: 0, disablekb: 1, modestbranding: 1, playsinline: 1, rel: 0, fs: 0 },
      events: {
        onReady: () => { ready = true; player.setVolume(vol); if (window.WG_MUTED) player.mute(); sync(); },
        onStateChange: e => {
          if (e.data === 0 && M && M.cur) send("mu:ended", M.cur.n);       // fin du morceau
          if (e.data === 1) { needTap = false; paint(); }
        },
        onError: () => { err = "Cette vidéo ne peut pas être lue ici : morceau suivant."; if (M && M.cur) send("mu:ended", M.cur.n); paint(); }
      }
    });
  }

  // Cale le lecteur sur l'état du salon.
  function sync() {
    if (!ready || !player) return;
    const c = M && M.cur;
    if (!visible || !c) { try { if (!c) { player.stopVideo(); loadedId = null; } else player.pauseVideo(); } catch (e) {} return; }
    const p = expected();
    if (loadedId !== c.id) {
      loadedId = c.id;
      if (c.playing) player.loadVideoById({ videoId: c.id, startSeconds: p }); else player.cueVideoById({ videoId: c.id, startSeconds: p });
      if (c.playing) setTimeout(() => { if (visible && M && M.cur && M.cur.playing && player.getPlayerState && player.getPlayerState() !== 1) { needTap = true; paint(); } }, 2500);
      return;
    }
    const st = player.getPlayerState ? player.getPlayerState() : -1;
    if (c.playing) {
      if (Math.abs((player.getCurrentTime ? player.getCurrentTime() : 0) - p) > 2.5) player.seekTo(p, true);
      if (st !== 1 && st !== 3) player.playVideo();
    } else {
      if (st === 1 || st === 3) player.pauseVideo();
      if (Math.abs((player.getCurrentTime ? player.getCurrentTime() : 0) - p) > 2.5) player.seekTo(p, true);
    }
  }
  setInterval(() => { if (visible && M && M.cur && M.cur.playing) sync(); }, 4000);

  function paint() {
    root.hidden = !visible;
    root.classList.toggle("open", open);
    root.classList.toggle("mini", !open && !!(M && M.cur));
    $(".mubtn").setAttribute("aria-expanded", open);
    const c = M && M.cur;
    root.classList.toggle("live", !!(c && c.playing));
    $(".mulabel").textContent = c ? (open ? "Musique" : c.title) : "Musique";
    $(".muempty").hidden = !!c;
    $("#muyt") && ($("#muyt").style.visibility = c ? "visible" : "hidden");
    $(".munow").innerHTML = c ? `<b>${esc(c.title)}</b><span class="small mut">proposé par ${esc(c.by)}</span>` : "";
    const pb = $('[data-mu="play"]'); pb.innerHTML = c && c.playing ? ICON_PAUSE : ICON_PLAY; pb.disabled = !c;
    $('[data-mu="skip"]').disabled = !c;
    $(".mutap").hidden = !(visible && needTap && c && c.playing);
    $(".muerr").textContent = err;
    $(".muq").innerHTML = (M ? M.q : []).map((x, i) => `<li><span><b>${esc(x.title)}</b><small> · ${esc(x.by)}</small></span><button class="mux" data-mu="rm" data-i="${i}" aria-label="Retirer ${esc(x.title)}">×</button></li>`).join("");
    $(".muq").hidden = !(M && M.q.length);
    const sg = (M && M.sugg) || [];
    $(".musim").hidden = !(M && (sg.length || M.loading));
    $('[data-mu="auto"]').checked = !!(M && M.auto);
    $(".musimof").textContent = M && M.loading && !sg.length ? "Recherche de titres similaires…" : (M && M.suggOf ? "D'après « " + M.suggOf + " »" : "");
    $(".musiml").innerHTML = sg.map(x => `<li><img src="https://i.ytimg.com/vi/${esc(x.id)}/default.jpg" alt="" loading="lazy"><span class="musimt"><b>${esc(x.title)}</b>${x.author ? `<small>${esc(x.author)}</small>` : ""}</span><button class="musimb" data-mu="snow" data-id="${esc(x.id)}" aria-label="Lancer ${esc(x.title)} maintenant" title="Lancer maintenant">${ICON_PLAY}</button><button class="musimb add" data-mu="sadd" data-id="${esc(x.id)}" aria-label="Ajouter ${esc(x.title)} à la file" title="Ajouter à la file">+</button></li>`).join("");
  }

  root.addEventListener("click", e => {
    if (!open && e.target.closest(".muplayer")) { open = true; paint(); return; } // clic sur le mini-lecteur : on rouvre
    const b = e.target.closest("[data-mu]"); if (!b || b.tagName === "FORM") return;
    const k = b.dataset.mu;
    if (k === "toggle") { open = !open; err = ""; loadApi(); sync(); paint(); }
    else if (k === "play") send("mu:toggle");
    else if (k === "skip") send("mu:skip");
    else if (k === "rm") send("mu:remove", +b.dataset.i);
    else if (k === "sadd" || k === "snow") send("mu:sugg", { id: b.dataset.id, now: k === "snow" }, r => { err = r && r.error ? r.error : ""; paint(); });
    else if (k === "tap") { needTap = false; if (player) { player.seekTo(expected(), true); player.playVideo(); } paint(); }
  });
  root.addEventListener("change", e => { if (e.target.dataset.mu === "auto") send("mu:auto", e.target.checked); });
  root.addEventListener("input", e => { if (e.target.dataset.mu === "vol") { vol = +e.target.value; store.set("mu-vol", vol); if (ready) player.setVolume(vol); } });
  root.addEventListener("submit", e => {
    e.preventDefault();
    const inp = $(".muadd input"), url = inp.value.trim(); if (!url) return;
    err = "Ajout…"; paint();
    send("mu:add", { url }, r => { err = r && r.error ? r.error : ""; if (!err) inp.value = ""; paint(); });
  });

  return {
    set(m) { const prevId = M && M.cur && M.cur.id; M = m; recvAt = Date.now(); if (!m.cur || m.cur.id !== prevId) needTap = false; if (visible && m.cur) loadApi(); sync(); paint(); },
    show(v) { if (v === visible) return; visible = v; if (!v) open = false; else if (M && M.cur) loadApi(); sync(); paint(); },
    reset() { M = null; open = false; err = ""; sync(); visible = false; paint(); },
    mute(m) { if (ready && player) { try { m ? player.mute() : player.unMute(); } catch (e) {} } }
  };
};
