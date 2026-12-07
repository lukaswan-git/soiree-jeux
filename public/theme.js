// Choix du thème du site : « Sorbet » (orange-rose) ou « Lagon » (bleuté). Gardé sur l'appareil.
// Au changement, des taches de la nouvelle couleur arrivent du bord de l'écran et forment un tourbillon qui se referme,
// le thème change dessous, puis le tourbillon se rouvre dans le même sens et révèle le site (dessin WebGL).
// Sans WebGL ou avec « réduire les animations », simple fondu.
(function () {
  const root = document.documentElement, right = document.querySelector(".righthead");
  const save = v => { try { localStorage.setItem("theme", v); } catch (e) {} };
  const btn = document.createElement("button");
  btn.className = "iconbtn glass wheelbtn themebtn";
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>';
  const label = () => { const lagon = root.dataset.theme === "lagon"; btn.setAttribute("aria-label", lagon ? "Passer au thème orange-rose" : "Passer au thème bleu"); btn.title = btn.getAttribute("aria-label"); const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = lagon ? "#3C78E0" : "#F27B4E"; };
  const apply = lagon => { if (lagon) root.dataset.theme = "lagon"; else delete root.dataset.theme; save(lagon ? "lagon" : "sorbet"); label(); };
  const fade = lagon => { root.classList.add("themefade"); apply(lagon); setTimeout(() => root.classList.remove("themefade"), 700); };

  // Couleurs du liquide : les 4 teintes du dégradé de fond du thème d'arrivée.
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const LIQ = {
    lagon: { g: ["#3B78DC", "#2A5BC2", "#173A8A", "#0B1840"], ang: 165 },
    sorbet: { g: ["#F27B4E", "#F38766", "#F49E9A", "#F2A9C0"], ang: 160 }
  };

  const VS = "#version 300 es\nin vec2 v;void main(){gl_Position=vec4(v,0.,1.);}";
  const FS = `#version 300 es
precision highp float;
uniform vec2 R, D; uniform float T, P, K, V; uniform vec3 C0, C1, C2, C3;
out vec4 o;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return smoothstep(.12,.88,.66*n(p)+.34*n(p*2.07+vec3(7.1,3.3,1.7)));}
void main(){
  vec2 fc=gl_FragCoord.xy, p=(fc-.5*R)/R.y;
  float r=length(p), rm=length(.5*R/R.y);
  // Tout tourne dans le même sens : à la fermeture la spirale (K=1) s'enroule et coule vers le centre ;
  // à la réouverture (écran couvert, invisible) elle passe en miroir (K=-1) et coule vers l'extérieur.
  float a=atan(p.y,p.x)-T*2.2, u=log(r+.02);
  float s=a+K*1.7*u;
  vec3 q=vec3(cos(s)*2.3,sin(s)*2.3,u*3.1+V);
  float L=.62*fbm(q)+.46*r/rm;             // les taches arrivent du bord, le centre se ferme en dernier
  float d2=L-P;
  float w=min(fwidth(d2)*.9,.006)+1e-4, m2=smoothstep(-w,w,d2);
  vec2 uv=vec2(fc.x,R.y-fc.y);
  float g=clamp(dot(uv-.5*R,D)/(abs(R.x*D.x)+abs(R.y*D.y))+.5,0.,1.);
  vec3 c=g<.333?mix(C0,C1,g*3.):g<.667?mix(C1,C2,g*3.-1.):mix(C2,C3,g*3.-2.);
  c*=.9;c=mix(c,min(c*1.2+.06,1.),.55*(1.-smoothstep(0.,2.5,d2/max(fwidth(d2),1e-5))));   // reflet sur le bord du liquide
  o=vec4(c*m2,m2);
}`;

  let busy = false;
  function swirl(lagon) {
    const cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:9999;pointer-events:auto;cursor:progress";
    const gl = cv.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (!gl) return false;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "v"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = k => gl.getUniformLocation(pr, k);
    const L = LIQ[lagon ? "lagon" : "sorbet"], rad = L.ang * Math.PI / 180;
    L.g.forEach((c, i) => gl.uniform3fv(U("C" + i), hex(c)));
    gl.uniform2f(U("D"), Math.sin(rad), -Math.cos(rad));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const size = () => { cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U("R"), cv.width, cv.height); };
    size(); addEventListener("resize", size);
    document.body.appendChild(cv);

    // Fermeture : seuil 1.1 → -0.05 (le tourbillon couvre l'écran), on change le thème dessous,
    // puis réouverture -0.05 → 1.1 depuis le centre, en tournant toujours dans le même sens.
    const IN = 850, HOLD = 50, OUT = 900, TOP = 1.1, LOW = -0.04;
    let t0 = 0, swapped = false;
    const frame = () => {
      const now = performance.now();
      if (!t0) t0 = now;
      const e = now - t0;
      let P, K, V;
      if (e < IN + HOLD / 2) { P = TOP + (LOW - TOP) * Math.pow(Math.min(1, e / IN), 1.7); K = 1; V = 3.2 * e / 1000; }
      else { const x = Math.min(1, Math.max(0, (e - IN - HOLD) / OUT)); P = LOW + (TOP - LOW) * (1 - Math.pow(1 - x, 1.7)); K = -1; V = -3.2 * (e - IN - HOLD / 2) / 1000; }
      if (!swapped && e >= IN) { swapped = true; apply(lagon); }
      gl.uniform1f(U("T"), e / 1000); gl.uniform1f(U("P"), P); gl.uniform1f(U("K"), K); gl.uniform1f(U("V"), V);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (e < IN + HOLD + OUT) requestAnimationFrame(frame);
      else { removeEventListener("resize", size); cv.remove(); gl.getExtension("WEBGL_lose_context")?.loseContext(); busy = false; }
    };
    requestAnimationFrame(frame);
    return true;
  }

  btn.addEventListener("click", () => {
    if (busy) return;
    const lagon = root.dataset.theme !== "lagon";
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    busy = true;
    let ok = false;
    if (!calm) { try { ok = swirl(lagon); } catch (e) { ok = false; } }
    if (!ok) { fade(lagon); busy = false; }
  });
  right.insertBefore(btn, right.lastElementChild);
  label();
})();
