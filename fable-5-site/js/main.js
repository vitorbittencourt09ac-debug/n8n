/* ═══════════════════════════════════════════════════════════
   FABLE 5 — experiência interativa
   three.js (nebulosa de brasas) + GSAP (coreografia de scroll)
   ═══════════════════════════════════════════════════════════ */

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;

/* ───────────────────────── WEBGL · nebulosa de brasas ───── */

const gl = (() => {
  const canvas = document.getElementById("gl");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0d0b08, 0.055);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 3.4, 8.5);
  camera.lookAt(0, 0, 0);

  // ── galáxia de partículas: rotação diferencial + respiração ──
  const COUNT = isTouch ? 9000 : 16000;
  const geo = new THREE.BufferGeometry();
  const aRadius = new Float32Array(COUNT);
  const aAngle = new Float32Array(COUNT);
  const aY = new Float32Array(COUNT);
  const aSize = new Float32Array(COUNT);
  const aMix = new Float32Array(COUNT);
  const aSeed = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i++) {
    // distribuição em disco com braços espirais suaves
    const arm = Math.floor(Math.random() * 3);
    const r = Math.pow(Math.random(), 0.6) * 6.5 + 0.15;
    const spread = (Math.random() - 0.5) * (0.5 + r * 0.14);
    aRadius[i] = r;
    aAngle[i] = (arm / 3) * Math.PI * 2 + r * 0.55 + spread;
    aY[i] = (Math.random() - 0.5) * (0.24 + Math.exp(-r * 0.8) * 1.1);
    aSize[i] = Math.random() * 2.4 + 0.5;
    aMix[i] = Math.random();
    aSeed[i] = Math.random() * Math.PI * 2;
  }

  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
  geo.setAttribute("aRadius", new THREE.BufferAttribute(aRadius, 1));
  geo.setAttribute("aAngle", new THREE.BufferAttribute(aAngle, 1));
  geo.setAttribute("aY", new THREE.BufferAttribute(aY, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(aSize, 1));
  geo.setAttribute("aMix", new THREE.BufferAttribute(aMix, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(aSeed, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.75) },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uScroll: { value: 0 },
    uBoost: { value: 1 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aRadius, aAngle, aY, aSize, aMix, aSeed;
      uniform float uTime, uPixelRatio, uScroll, uBoost;
      uniform vec2 uMouse;
      varying float vMix, vFade;

      void main() {
        // rotação diferencial: o centro gira mais rápido — a galáxia "conta" a história
        float speed = 0.055 / (0.35 + aRadius * 0.55);
        float ang = aAngle + uTime * speed + uScroll * 0.9;

        vec3 p;
        p.x = cos(ang) * aRadius;
        p.z = sin(ang) * aRadius;
        p.y = aY + sin(uTime * 0.6 + aSeed) * 0.07
                 + sin(aRadius * 2.0 - uTime * 0.35) * 0.05;

        // respiração radial sutil
        float breathe = 1.0 + sin(uTime * 0.28 + aRadius * 1.2) * 0.035;
        p.xz *= breathe;

        // o mouse "sopra" as brasas
        vec2 m = uMouse * 4.0;
        float d = distance(p.xz, m);
        float force = smoothstep(2.2, 0.0, d) * 0.55;
        p.xz += normalize(p.xz - m + 0.0001) * force;
        p.y += force * 0.35;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uBoost * uPixelRatio * (26.0 / -mv.z);

        vMix = aMix;
        vFade = smoothstep(7.2, 1.4, aRadius) * 0.85 + 0.15;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vMix, vFade;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        float alpha = smoothstep(0.5, 0.02, d);
        alpha *= alpha * vFade;

        // brasa → papel: âmbar profundo, laranja quente, creme
        vec3 ember = vec3(0.85, 0.42, 0.12);
        vec3 gold  = vec3(1.00, 0.68, 0.30);
        vec3 paper = vec3(0.93, 0.89, 0.80);
        vec3 col = mix(ember, gold, smoothstep(0.0, 0.6, vMix));
        col = mix(col, paper, smoothstep(0.72, 1.0, vMix));

        gl_FragColor = vec4(col, alpha * 0.85);
      }
    `,
  });

  const galaxy = new THREE.Points(geo, mat);
  galaxy.rotation.x = 0.14;
  scene.add(galaxy);

  // ── núcleo: um "sol de tinta" pulsando no centro ──
  const coreMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      void main() {
        gl_FragColor = vec4(1.0, 0.66, 0.3, 0.5 + sin(uTime * 1.4) * 0.12);
      }
    `,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), coreMat);
  scene.add(core);

  // ── interação: mouse suavizado ──
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = -((e.clientY / window.innerHeight) * 2 - 1);
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 1.75);
  });

  const clock = new THREE.Clock();
  let running = true;
  document.addEventListener("visibilitychange", () => { running = !document.hidden; });

  (function tick() {
    requestAnimationFrame(tick);
    if (!running) return;
    const t = clock.getElapsedTime();
    uniforms.uTime.value = reduceMotion ? 0 : t;

    mouse.x += (mouse.tx - mouse.x) * 0.04;
    mouse.y += (mouse.ty - mouse.y) * 0.04;
    uniforms.uMouse.value.set(mouse.x, mouse.y);

    // paralaxe delicada da câmera
    camera.position.x += (mouse.x * 0.9 - camera.position.x) * 0.03;
    camera.position.y += (3.4 + mouse.y * 0.5 - camera.position.y) * 0.03;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  })();

  return { uniforms, camera, canvas };
})();

/* ───────────────────────── CURSOR customizado ───────────── */

if (!isTouch) {
  const cursor = document.getElementById("cursor");
  const label = document.getElementById("cursorLabel");
  const xTo = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3" });
  const yTo = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3" });
  window.addEventListener("pointermove", (e) => { xTo(e.clientX); yTo(e.clientY); });

  document.querySelectorAll("a, button, [data-cursor]").forEach((el) => {
    el.addEventListener("pointerenter", () => {
      cursor.classList.add("cursor--hover");
      label.textContent = el.dataset.cursor || "";
    });
    el.addEventListener("pointerleave", () => cursor.classList.remove("cursor--hover"));
  });
}

/* ───────────────────────── botões magnéticos ────────────── */

if (!isTouch && !reduceMotion) {
  document.querySelectorAll("[data-magnetic]").forEach((el) => {
    const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.35);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
  });
}

/* ───────────────────────── scramble nos links ───────────── */

document.querySelectorAll("[data-scramble]").forEach((el) => {
  const original = el.textContent;
  el.addEventListener("pointerenter", () => {
    gsap.to(el, {
      duration: 0.7,
      scrambleText: { text: original, chars: "✦aefbl5", speed: 1.2 },
    });
  });
});

/* ───────────────────────── PRELOADER → HERO ─────────────── */

const counter = { v: 0 };
const preCount = document.getElementById("preCount");

const heroSplitFable = new SplitText("#heroFable", { type: "chars" });
const heroSplitFive = new SplitText("#heroFive", { type: "chars" });
gsap.set([...heroSplitFable.chars, ...heroSplitFive.chars], { yPercent: 118 });

const intro = gsap.timeline({ defaults: { ease: "power4.inOut" } });

intro
  .to(counter, {
    v: 100,
    duration: reduceMotion ? 0.1 : 1.6,
    ease: "power2.inOut",
    onUpdate: () => (preCount.textContent = String(Math.round(counter.v)).padStart(2, "0")),
  })
  .to(".preloader__word", { yPercent: -30, opacity: 0, duration: 0.5 }, "-=0.1")
  .to("#preloader", {
    yPercent: -100,
    duration: 0.9,
    onComplete: () => document.getElementById("preloader").remove(),
  }, "-=0.15")
  .to(gl.uniforms.uBoost, { value: 1.6, duration: 1.4, ease: "power2.out" }, "<")
  .to(gl.uniforms.uBoost, { value: 1, duration: 2.2, ease: "power2.inOut" }, ">-0.4")
  .to(heroSplitFable.chars, {
    yPercent: 0, duration: 1.1, stagger: 0.045, ease: "power4.out",
  }, "-=3.2")
  .to(heroSplitFive.chars, {
    yPercent: 0, duration: 1.1, stagger: 0.05, ease: "power4.out",
  }, "<0.25")
  .from(".hero__eyebrow, .hero__lede, .hero__meta, .hero__scroll", {
    opacity: 0, y: 24, duration: 0.9, stagger: 0.09, ease: "power3.out", clearProps: "opacity,transform",
  }, "<0.3")
  .from("#nav", { yPercent: -120, opacity: 0, duration: 0.8, ease: "power3.out", clearProps: "all" }, "<");

/* ───────────────────────── SCROLL · barra + galáxia ─────── */

gsap.to("#progressBar", {
  scaleX: 1,
  ease: "none",
  scrollTrigger: { start: 0, end: "max", scrub: 0.4 },
});
gsap.set("#progressBar", { scaleX: 0 });

// a galáxia gira e mergulha conforme a página avança
gsap.to(gl.uniforms.uScroll, {
  value: Math.PI * 1.35,
  ease: "none",
  scrollTrigger: { start: 0, end: "max", scrub: 1.2 },
});
gsap.to(gl.camera.position, {
  z: 5.6,
  ease: "none",
  scrollTrigger: { start: 0, end: "max", scrub: 1.2 },
});
gsap.to(gl.canvas, {
  opacity: 0.42,
  ease: "none",
  scrollTrigger: { trigger: "#manifesto", start: "top 90%", end: "top 30%", scrub: true },
});

// hero se despede em paralaxe
gsap.to(".hero__title", {
  yPercent: -18, opacity: 0.25, ease: "none",
  scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
});

/* ───────────────────────── marquee infinito ─────────────── */

if (!reduceMotion) {
  gsap.to("#marqueeTrack", { xPercent: -50, duration: 26, ease: "none", repeat: -1 });
}

/* ───────────────────────── manifesto: palavra a palavra ─── */

const manifestoSplit = new SplitText("#manifestoText", { type: "words", wordsClass: "w" });
gsap.to(manifestoSplit.words, {
  opacity: 1,
  stagger: 0.06,
  ease: "none",
  scrollTrigger: {
    trigger: "#manifestoText",
    start: "top 78%",
    end: "bottom 45%",
    scrub: 0.6,
  },
});

/* ───────────────────────── escada de classes ────────────── */

document.querySelectorAll(".ladder__step").forEach((step, i) => {
  gsap.to(step.querySelector("i"), {
    height: step.dataset.h + "%",
    duration: 1.2,
    delay: i * 0.12,
    ease: "power4.out",
    scrollTrigger: { trigger: "#ladder", start: "top 82%" },
  });
});

/* ───────────────────────── contadores ───────────────────── */

document.querySelectorAll(".stat").forEach((stat) => {
  const numEl = stat.querySelector(".stat__num");
  const suffix = stat.dataset.suffix;
  const target = Number(stat.dataset.count);
  const obj = { v: 0 };
  gsap.to(obj, {
    v: target,
    duration: 1.6,
    ease: "power3.out",
    snap: { v: 1 },
    scrollTrigger: { trigger: stat, start: "top 86%" },
    onUpdate: () => (numEl.innerHTML = `${obj.v}<i>${suffix}</i>`),
  });
  gsap.from(stat, {
    opacity: 0, y: 34, duration: 0.8, ease: "power3.out",
    scrollTrigger: { trigger: stat, start: "top 88%" },
  });
});

/* ───────────────────────── cards: reveal + tilt + glow ──── */

gsap.utils.toArray(".card").forEach((card, i) => {
  gsap.from(card, {
    opacity: 0, y: 48, duration: 0.9, delay: (i % 3) * 0.1, ease: "power3.out",
    scrollTrigger: { trigger: card, start: "top 88%" },
  });

  if (isTouch || reduceMotion) return;

  const setRX = gsap.quickTo(card, "rotationX", { duration: 0.5, ease: "power2" });
  const setRY = gsap.quickTo(card, "rotationY", { duration: 0.5, ease: "power2" });
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    card.style.setProperty("--mx", `${px * 100}%`);
    card.style.setProperty("--my", `${py * 100}%`);
    setRX((0.5 - py) * 7);
    setRY((px - 0.5) * 7);
  });
  card.addEventListener("pointerleave", () => { setRX(0); setRY(0); });
});

/* ───────────────────────── gêmeos: entrada lateral ──────── */

gsap.from(".twin--fable", {
  x: -70, opacity: 0, duration: 1, ease: "power3.out",
  scrollTrigger: { trigger: ".twins__grid", start: "top 80%" },
});
gsap.from(".twin--mythos", {
  x: 70, opacity: 0, duration: 1, ease: "power3.out",
  scrollTrigger: { trigger: ".twins__grid", start: "top 80%" },
});
gsap.from(".twins__equals", {
  scale: 0, opacity: 0, duration: 0.7, delay: 0.4, ease: "back.out(2.2)",
  scrollTrigger: { trigger: ".twins__grid", start: "top 80%" },
});

/* ───────────────────────── código: linha a linha ────────── */

gsap.from(".code__line", {
  opacity: 0, x: -14, duration: 0.45, stagger: 0.09, ease: "power2.out",
  scrollTrigger: { trigger: "#codeBlock", start: "top 78%" },
});
gsap.from(".api__notes li", {
  opacity: 0, y: 26, duration: 0.7, stagger: 0.12, ease: "power3.out",
  scrollTrigger: { trigger: ".api__notes", start: "top 82%" },
});

document.getElementById("copyBtn").addEventListener("click", async function () {
  try { await navigator.clipboard.writeText("claude-fable-5"); } catch (_) { /* clipboard indisponível */ }
  const old = this.textContent;
  this.textContent = "copiado ✦";
  setTimeout(() => (this.textContent = old), 1400);
});

/* ───────────────────────── títulos de seção ─────────────── */

gsap.utils.toArray(".section__tag, .features__title, .twins__title, .api__title").forEach((el) => {
  gsap.from(el, {
    opacity: 0, y: 30, duration: 0.9, ease: "power3.out",
    scrollTrigger: { trigger: el, start: "top 88%" },
  });
});

/* ───────────────────────── CTA: brasas se reacendem ─────── */

const ctaSplit = new SplitText("#ctaTitle", { type: "lines", linesClass: "cta-line" });
gsap.from(ctaSplit.lines, {
  opacity: 0, y: 60, duration: 1, stagger: 0.14, ease: "power4.out",
  scrollTrigger: { trigger: "#ctaTitle", start: "top 82%" },
});
ScrollTrigger.create({
  trigger: ".cta",
  start: "top 65%",
  onEnter: () => {
    gsap.to(gl.canvas, { opacity: 0.85, duration: 1.2, ease: "power2.out" });
    gsap.to(gl.uniforms.uBoost, { value: 1.45, duration: 1.4, ease: "power2.out" });
  },
  onLeaveBack: () => {
    gsap.to(gl.canvas, { opacity: 0.42, duration: 1, ease: "power2.out" });
    gsap.to(gl.uniforms.uBoost, { value: 1, duration: 1, ease: "power2.out" });
  },
});

/* ───────────────────────── âncoras suaves ───────────────── */

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const target = document.querySelector(a.getAttribute("href"));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  });
});
