// Bouton « couper le son » en bas à droite, sur tous les écrans : coupe les sons du site et la musique du salon.
(() => {
  let m = false; try { m = localStorage.getItem("mute") === "1"; } catch (e) {}
  window.WG_MUTED = m;
  const ON = '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
  const OFF = '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>';
  const b = document.createElement("button");
  b.className = "mutebtn glass";
  const paint = () => { b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${window.WG_MUTED ? OFF : ON}</svg>`; b.setAttribute("aria-label", window.WG_MUTED ? "Remettre le son" : "Couper le son"); b.title = b.getAttribute("aria-label"); b.classList.toggle("off", window.WG_MUTED); };
  b.addEventListener("click", () => { window.WG_MUTED = !window.WG_MUTED; try { localStorage.setItem("mute", window.WG_MUTED ? "1" : "0"); } catch (e) {} paint(); window.dispatchEvent(new Event("wg-mute")); });
  paint(); document.body.appendChild(b);
})();
