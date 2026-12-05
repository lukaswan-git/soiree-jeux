// Choix du thème du site : « Sorbet » (orange-rose) ou « Lagon » (bleuté). Gardé sur l'appareil.
(function () {
  const root = document.documentElement, right = document.querySelector(".righthead");
  const save = v => { try { localStorage.setItem("theme", v); } catch (e) {} };
  const btn = document.createElement("button");
  btn.className = "iconbtn glass wheelbtn themebtn";
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>';
  const label = () => { const lagon = root.dataset.theme === "lagon"; btn.setAttribute("aria-label", lagon ? "Passer au thème orange-rose" : "Passer au thème bleu"); btn.title = btn.getAttribute("aria-label"); const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = lagon ? "#3C78E0" : "#F27B4E"; };
  btn.addEventListener("click", () => {
    const lagon = root.dataset.theme !== "lagon";
    root.classList.add("themefade");
    if (lagon) root.dataset.theme = "lagon"; else delete root.dataset.theme;
    save(lagon ? "lagon" : "sorbet"); label();
    setTimeout(() => root.classList.remove("themefade"), 700);
  });
  right.insertBefore(btn, right.lastElementChild);
  label();
})();
