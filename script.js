// Loads content from data/portfolio.json, then runs the scroll, 3D and hover effects.
// To update the site's text, edit data/portfolio.json — no HTML changes needed.

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

const esc = (str = "") =>
  String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Values still starting with "EDIT" in the JSON are treated as empty, so they never show on the site.
const filled = (v) => (v && !String(v).startsWith("EDIT") ? v : "");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
document.documentElement.classList.toggle("motion", !reduceMotion);

const ICONS = {
  gaming: '<path d="M20 22h24a14 14 0 0 1 13.600 17.300l-1.600 6.200a6.500 6.500 0 0 1-11.300 2.300L40 42H24l-4.700 5.800A6.500 6.500 0 0 1 8 45.500l-1.600-6.200A14 14 0 0 1 20 22Z"/><path d="M22 28v8M18 32h8M41 29.500v.1M46 34.500v.1"/>',
  cooking: '<path d="M10 30h38v8a12 12 0 0 1-12 12H22a12 12 0 0 1-12-12v-8ZM48 33h10M22 22c-3-4 3-6 0-10M30 22c-3-4 3-6 0-10M38 22c-3-4 3-6 0-10"/>',
  fitness: '<path d="M22 32h20M16 20v24M22 16v32M42 16v32M48 20v24M10 27v10M54 27v10"/>',
};

// Small pictures for the interests list. They move on hover (see "INTERESTS" in styles.css).
const ART = {
  shield: `<rect class="ln" x="14" y="12" width="92" height="56" rx="6"/><path class="ln" d="M14 24h92"/>
    <circle class="dim" cx="22" cy="18" r="1.800"/><circle class="dim" cx="28" cy="18" r="1.800"/><circle class="dim" cx="34" cy="18" r="1.800"/>
    <path class="ln" d="M22 34h18M22 42h12M22 50h16M82 34h16M86 42h12M82 50h16"/>
    <path class="hot fill a-shield" d="M60 28l15 5v11c0 9-6 15-15 19-9-4-15-10-15-19V33z"/><path class="hot a-check" pathLength="1" d="M53 45l5 5 9-10"/>`,
  network: `<g class="ln">${[16, 38, 60].map((a) => [12, 30, 48, 66].map((b) => `<path d="M24 ${a}L60 ${b}L96 ${a}"/>`).join("")).join("")}</g>
    <path class="hot a-flow" pathLength="1" d="M24 38L60 12L96 60"/><path class="hot a-flow late" pathLength="1" d="M24 16L60 48L96 16"/>
    ${[[24, 16], [24, 38], [24, 60], [60, 12], [60, 30], [60, 48], [60, 66], [96, 16], [96, 38], [96, 60]].map(([x, y]) => `<circle class="node" cx="${x}" cy="${y}" r="4.500"/>`).join("")}`,
  radar: `<circle class="ln" cx="60" cy="38" r="30"/><circle class="ln" cx="60" cy="38" r="19"/><circle class="ln" cx="60" cy="38" r="8"/><path class="ln" d="M60 8v60M30 38h60"/>
    <g class="a-sweep"><path class="beam" d="M60 38L60 8A30 30 0 0 1 86 23Z"/><path class="hot" d="M60 38L86 23"/></g>
    <circle class="alert a-blip" cx="74" cy="50" r="3.500"/><circle class="dim" cx="46" cy="28" r="2.500"/><circle class="dim" cx="50" cy="54" r="2.500"/>`,
  layers: `<path class="layer a-low" d="M60 42l34 14-34 14-34-14z"/><path class="layer mid" d="M60 24l34 14-34 14-34-14z"/><path class="layer top a-top" d="M60 6l34 14-34 14-34-14z"/>`,
  servers: `${[10, 30, 50].map((y, i) => `<rect class="ln" x="22" y="${y}" width="76" height="16" rx="4"/><path class="ln" d="M54 ${y + 8}h36"/>
    <circle class="led a-led l${i}" cx="32" cy="${y + 8}" r="2.800"/><circle class="led blue a-led l${i + 1}" cx="42" cy="${y + 8}" r="2.800"/>`).join("")}`,
};

// Every visit and refresh starts at Home.
history.scrollRestoration = "manual";
if (location.hash) history.replaceState(null, "", location.pathname + location.search);
scrollTo(0, 0);

let contactEmail = "";

async function loadPortfolio() {
  try {
    const res = await fetch("data/portfolio.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    render(await res.json());
  } catch (err) {
    console.error("Could not load portfolio.json. If you opened index.html directly, run a local server instead.", err);
  }
}

function render(d) {
  $$("[data-field]").forEach((el) => { if (d[el.dataset.field]) el.textContent = d[el.dataset.field]; });
  $("#role").innerHTML = (d.role || "").split(" · ").map((r) => `<span>${esc(r)}</span>`).join("");
  $("#languages").textContent = (d.languages || []).join(" · ");
  $("#about-text").innerHTML = (d.about || []).map((p) => `<p data-zoom>${esc(p)}</p>`).join("");

  const timeline = (list) => (list || []).map((e) => `
    <li data-zoom>
      ${filled(e.period) ? `<span class="period">${esc(e.period)}</span>` : ""}
      <h4>${esc(e.title)}</h4>
      ${filled(e.org) ? `<p class="org">${esc(e.org)}</p>` : ""}
      ${e.points ? `<ul>${e.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
    </li>`).join("");
  $("#experience-list").innerHTML = timeline(d.experience);
  $("#leadership-list").innerHTML = timeline(d.leadership);

  $("#skills").innerHTML = (d.skills || []).map((s) => `<li>${esc(s)}</li>`).join("");

  $("#project-list").innerHTML = (d.projects || []).filter((p) => filled(p.description)).map((p) => {
    const tech = (p.tech || []).filter(filled);
    return `<div data-zoom><article class="project card3d">
      <h4>${p.github ? `<a class="card-link" href="${esc(p.github)}" target="_blank" rel="noopener">${esc(p.name)}</a>` : esc(p.name)}</h4>
      ${filled(p.description) ? `<p>${esc(p.description)}</p>` : ""}
      ${tech.length ? `<ul class="chips">${tech.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
      ${p.github || p.demo ? `<div class="project-links">
        ${p.github ? `<span class="go" aria-hidden="true">View on GitHub →</span>` : ""}
        ${p.demo ? `<a href="${esc(p.demo)}" target="_blank" rel="noopener">Live demo →</a>` : ""}
      </div>` : ""}
    </article></div>`;
  }).join("");

  $("#interest-list").innerHTML = (d.interests || []).map((i) => `
    <li data-zoom>
      <svg class="art" viewBox="0 0 120 76" aria-hidden="true">${ART[i.art] || ""}</svg>
      <div><h3>${esc(i.name)}</h3><p>${esc(i.text)}</p></div>
    </li>`).join("");

  $("#hobby-list").innerHTML = (d.hobbies || []).map((h) => `
    <div data-zoom><article class="hobby card3d">
      <svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[h.icon] || ""}</svg>
      <h4>${esc(h.name)}</h4>
    </article></div>`).join("");

  $("#travel-list").innerHTML = (d.travel || []).map((t) => `
    <figure><img src="${esc(t.src)}" alt="${esc(t.alt)}"><figcaption>${esc(t.caption)}</figcaption></figure>`).join("");

  $$("[data-photo]").forEach((fig) => {
    const p = (d.photos || {})[fig.dataset.photo];
    if (!p) return;
    const img = new Image();
    img.alt = p.alt || "";
    if (p.focus) img.style.objectPosition = p.focus;
    img.src = p.src;
    fig.append(img);
  });

  const c = d.contact || {};
  contactEmail = c.email;
  $("#c-email").href = `mailto:${c.email}`;
  $("#c-email").textContent = c.email;
  $("#c-phone").href = `tel:${(c.phone || "").replace(/[^\d+]/g, "")}`;
  $("#c-phone").textContent = c.phone;
  $("#c-linkedin").href = c.linkedin;
  $("#c-github").href = c.github;

  // "resume" in the JSON is the PDF's path. Leave it empty to show a request button instead.
  $("#resume-actions").innerHTML = d.resume
    ? `<a class="btn btn-primary" href="${esc(d.resume)}" target="_blank" rel="noopener">View resume</a>
       <a class="btn btn-ghost" href="${esc(d.resume)}" download>Download PDF</a>`
    : `<a class="btn btn-primary" href="mailto:${esc(c.email)}?subject=${encodeURIComponent("Resume request")}">Request my resume</a>`;

  setUpScenes();
  if (!reduceMotion) spinSphere();
  addHoverEffects();
}

/* ---------- SCROLL SCENES ---------- */
let scenes = [];
let vh = innerHeight;
let smoothY = scrollY;
let looping = false;
let peak = scrollY;   // furthest point of the current downward scroll
let starY = 0;        // distance scrolled down only; moves the background dots

function measure() {
  vh = innerHeight;
  scenes.forEach((s) => {
    const first = s.el.id === "home";
    s.hold = reduceMotion || first || s.done ? 0 : vh * (innerWidth < 900 ? 0.6 : 0.85);   // pinned while zooming in
    s.extra = s.flow && !reduceMotion ? vh * 0.6 * (s.flow.length - 1) : 0;      // pinned while photos turn
    s.el.style.setProperty("--hold", `${s.hold + s.extra}px`);
  });
  scenes.forEach((s) => {
    s.top = s.el.offsetTop;
    s.height = s.stage.offsetHeight;
    s.items.forEach((it) => {
      let y = 0;
      for (let n = it.el; n && n !== s.stage; n = n.offsetParent) y += n.offsetTop;
      it.y = y;
      it.low = y > vh * 0.85;   // starts below the fold, so it zooms when it is reached instead
    });
    const high = s.items.filter((it) => !it.low);
    high.forEach((it, i) => { it.delay = high.length > 1 ? (i / (high.length - 1)) * 0.5 : 0; });
  });
  draw();
}

function setUpScenes() {
  scenes = $$(".scene").map((el) => ({
    el,
    stage: el.querySelector(".stage"),
    inner: el.querySelector(".inner"),
    items: [...el.querySelectorAll("[data-zoom]")].map((e) => ({ el: e })),
    flow: el.id === "travel" ? [...el.querySelectorAll(".flow figure")] : null,
  }));
  measure();
  new ResizeObserver(measure).observe($("main"));
  addEventListener("resize", measure);
  addEventListener("scroll", kick, { passive: true });
}

// Effects only play on the way down. Scrolling back up switches off every section reached so far:
// full size, flat, and no pinned distance to scroll through. Sections further down keep theirs,
// and everything is ready to play again once the visitor is back at the top.
// The exception is Travel: its photos stay full size but keep turning in both directions.
function settle() {
  const y = scrollY;
  const reached = scenes.filter((s) => !s.done && s.top < y + vh);
  if (!reached.length) return;
  const anchor = scenes.filter((s) => s.top <= y).pop() || scenes[0];
  const offset = Math.max(0, y - anchor.top - anchor.hold);
  reached.forEach((s) => {
    s.done = true;
    s.el.classList.add("still");
    s.inner.style.transform = s.inner.style.opacity = "";
    s.items.forEach((it) => { it.t = 1; it.el.style.transform = it.el.style.opacity = ""; });
  });
  measure();
  // The page just got shorter above, so keep the visitor looking at the same spot.
  scrollTo({ top: anchor.top + offset, behavior: "instant" });
  smoothY = peak = scrollY;
  draw();
}

function rearm() {
  if (!scenes.some((s) => s.done)) return;
  scenes.forEach((s) => {
    s.done = false;
    s.el.classList.remove("still");
    s.items.forEach((it) => { it.t = undefined; });
  });
  measure();
}

function kick() {
  if (!reduceMotion) {
    if (scrollY <= 1) { rearm(); peak = scrollY; }
    else if (scrollY > peak) peak = scrollY;
    else if (peak - scrollY > 24) settle();   // ignores tiny wobbles
  }
  if (!looping) { looping = true; requestAnimationFrame(tick); }
}

// Follows the real scroll position with a slight glide, so mouse-wheel steps look smooth.
function tick() {
  const before = smoothY;
  smoothY += (scrollY - smoothY) * (reduceMotion ? 1 : 0.16);
  if (Math.abs(scrollY - smoothY) < 0.4) { smoothY = scrollY; looping = false; }
  starY += Math.max(0, smoothY - before);
  draw();
  if (looping) requestAnimationFrame(tick);
}

const ease = (t) => 1 - Math.pow(1 - t, 3);

function draw() {
  const y = smoothY;
  const here = scenes.filter((s) => y + vh * 0.5 >= s.top).pop();
  if (here) navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${here.el.id}`));
  if (reduceMotion) return;

  scenes.forEach((s) => {
    const pinned = s.hold + s.extra;
    if (y + vh < s.top || y > s.top + pinned + s.height) return;   // off screen

    // Enter: each item grows from 0 to full size, tipping upright in 3D.
    const p = clamp((y - (s.top - vh * 0.45)) / (vh * 0.45 + s.hold * 0.8));
    const stageTop = y < s.top ? s.top - y : Math.min(0, s.top + pinned - y);
    if (!s.done) s.items.forEach((it, i) => {
      const t = it.low ? clamp((vh - (stageTop + it.y)) / (vh * 0.3)) : clamp((p - it.delay) / 0.5);
      if (t === it.t) return;
      it.t = t;
      const e = ease(t);
      it.el.style.transform = t === 1 ? "" :
        `perspective(1000px) rotateX(${(1 - e) * 55}deg) rotateY(${(1 - e) * (i % 2 ? 25 : -25)}deg) scale(${e})`;
      it.el.style.opacity = t === 1 ? "" : clamp(t * 2);
    });

    // Travel: photos turn past like a 3D carousel.
    if (s.flow) {
      const at = clamp((y - s.top - s.hold) / (s.extra || 1)) * (s.flow.length - 1);
      s.flow.forEach((f, i) => {
        const o = i - at;
        const near = clamp(o, -1.6, 1.6);
        f.style.transform = `translateX(${near * 62}%) translateZ(${-Math.abs(near) * 260}px) rotateY(${near * -42}deg)`;
        f.style.opacity = clamp(1.9 - Math.abs(o));
        f.style.zIndex = 10 - Math.round(Math.abs(o) * 2);
        f.classList.toggle("front", Math.abs(o) < 0.5);
      });
    }

    // Leave: the whole section tips back and fades.
    if (!s.done && s.el.id !== "contact") {
      const q = clamp((vh * 0.85 - (stageTop + s.height)) / (vh * 0.85));
      s.inner.style.transform = q ? `perspective(1100px) rotateX(${q * 38}deg) scale(${1 - q * 0.35})` : "";
      s.inner.style.opacity = q ? clamp(1 - q * 1.3) : "";
    }
  });
}

// Menu links land where the section has finished zooming in.
function goTo(hash, behavior = reduceMotion ? "instant" : "smooth") {
  const el = hash.length > 1 && $(hash);
  const s = el && scenes.find((x) => x.el.contains(el));
  if (!s) return false;
  let inside = 0;   // how far down its section the target sits (About, Projects)
  if (el !== s.el) {
    for (let n = el; n && n !== s.stage; n = n.offsetParent) inside += n.offsetTop;
    inside -= 70;
  }
  if (!reduceMotion && s.top + s.hold + inside < scrollY - 24) settle();
  scrollTo({ top: s.top + s.hold + inside, behavior });
  return true;
}
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a && goTo(a.getAttribute("href"))) e.preventDefault();
});
// Keyboard users: tabbing into a section that hasn't zoomed in yet scrolls it into place.
document.addEventListener("focusin", (e) => {
  const item = e.target.closest("[data-zoom]");
  const s = item && scenes.find((x) => x.el.contains(item));
  const it = s && s.items.find((x) => x.el === item);
  if (it && it.t !== 1 && !it.low && !reduceMotion) goTo(`#${s.el.id}`, "instant");
});

/* ---------- 3D EXTRAS ---------- */
// Skills turn slowly on a sphere; hovering pauses it.
function spinSphere() {
  const box = $("#skills");
  const tags = [...box.children];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const pts = tags.map((_, i) => {
    const v = 1 - ((i + 0.5) / tags.length) * 2;
    const r = Math.sqrt(1 - v * v);
    return [Math.cos(golden * i) * r, v, Math.sin(golden * i) * r];
  });
  let angle = 0, paused = false, onScreen = false, last = 0;
  box.addEventListener("pointerenter", () => { paused = true; });
  box.addEventListener("pointerleave", () => { paused = false; });
  const frame = (now) => {
    if (!onScreen) return;
    if (!paused) angle += Math.min(50, now - last) * 0.00035;
    last = now;
    const R = box.clientWidth * 0.36;
    tags.forEach((t, i) => {
      const [x, v, z] = pts[i];
      const X = x * Math.cos(angle) + z * Math.sin(angle);
      const Z = z * Math.cos(angle) - x * Math.sin(angle);
      const depth = (Z + 1) / 2;
      t.style.transform = `translate(-50%, -50%) translate(${X * R}px, ${v * R * 1.1}px) scale(${0.7 + depth * 0.45})`;
      t.style.opacity = 0.4 + depth * 0.6;
      t.style.zIndex = Math.round(depth * 10);
    });
    requestAnimationFrame(frame);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !onScreen) { onScreen = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!e.isIntersecting) onScreen = false;
  }).observe(box);
}

// Galaxy background: a Milky Way band with nebula clouds, twinkling stars, stars that fly
// toward you as you scroll down, and a shooting star now and then.
function galaxy() {
  const cv = $("#stars"), g = cv.getContext("2d");
  const COLORS = ["#ffffff", "#ffffff", "#dbe7ff", "#a9c7ff", "#ffe6c4", "#ffc9a3"];
  const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
  const bell = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2;   // -1 to 1, mostly near 0
  const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];
  const flyers = Array.from({ length: 110 }, () => [rnd(-1, 1), rnd(-1, 1), Math.random(), pick()]);
  let W = 0, H = 0, D = 1, sky, twinklers = [], shot = null, nextShot = 4000, last = 0;

  // The sky itself never changes, so it is painted once and reused for every frame.
  function paintSky() {
    sky = document.createElement("canvas");
    const h = H * 1.25;
    sky.width = W * D; sky.height = h * D;
    const s = sky.getContext("2d");
    s.scale(D, D);
    const len = Math.hypot(W, h);
    const tilt = -Math.atan2(h, W) * 0.8;
    // Turns a place along (-1 to 1) and across the band into a point on screen.
    const band = (along, across) => {
      const x = along * len * 0.55, y = across;
      return [W / 2 + x * Math.cos(tilt) - y * Math.sin(tilt), h / 2 + x * Math.sin(tilt) + y * Math.cos(tilt)];
    };
    const thick = Math.min(W, h) * 0.3;
    const cloud = (x, y, r, rgb, alpha) => {
      const c = s.createRadialGradient(x, y, 0, x, y, r);
      c.addColorStop(0, `rgba(${rgb},${alpha})`);
      c.addColorStop(0.5, `rgba(${rgb},${alpha * 0.4})`);
      c.addColorStop(1, `rgba(${rgb},0)`);
      s.fillStyle = c;
      s.fillRect(x - r, y - r, r * 2, r * 2);
    };
    s.globalCompositeOperation = "lighter";
    const hues = ["84,96,190", "122,72,176", "52,110,190", "176,84,140", "46,140,150"];
    for (let i = 0; i < 46; i++) {
      const [x, y] = band(rnd(-1, 1), bell() * thick * 0.9);
      cloud(x, y, rnd(0.5, 1.5) * thick, hues[i % hues.length], rnd(0.03, 0.085));
    }
    for (let i = 0; i < 12; i++) {   // warm, brighter heart of the band
      const [x, y] = band(bell() * 0.55, bell() * thick * 0.25);
      cloud(x, y, rnd(0.3, 0.75) * thick, "255,214,170", 0.05);
    }
    s.globalCompositeOperation = "source-over";
    for (let i = 0; i < 26; i++) {   // dark dust lanes
      const [x, y] = band(rnd(-0.9, 0.9), bell() * thick * 0.35);
      cloud(x, y, rnd(0.12, 0.4) * thick, "5,7,13", 0.3);
    }
    const dot = (x, y, r, alpha) => {
      s.globalAlpha = alpha; s.fillStyle = pick();
      s.beginPath(); s.arc(x, y, r, 0, 7); s.fill();
    };
    const area = W * h;
    for (let i = 0; i < area / 1100; i++) dot(rnd(0, W), rnd(0, h), rnd(0.25, 0.8), rnd(0.2, 0.75));
    for (let i = 0; i < area / 520; i++) {
      const [x, y] = band(rnd(-1, 1), bell() * thick);
      dot(x, y, rnd(0.2, 0.65), rnd(0.15, 0.7));
    }
    s.globalAlpha = 1;
  }

  function size() {
    if (innerWidth === W && Math.abs(innerHeight - H) < 120) return;   // ignore the phone's address bar sliding
    W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * D; cv.height = H * D;
    cv.style.height = `${H}px`;
    paintSky();
    twinklers = Array.from({ length: Math.round((W * H) / 9000) }, () => ({
      x: rnd(0, W), y: rnd(0, H * 1.25), r: rnd(0.7, 1.5), c: pick(), speed: rnd(0.4, 1.6), phase: rnd(0, 6.3), big: Math.random() < 0.1,
    }));
    frame(last);
  }

  function frame(now) {
    const t = now / 1000;
    const shift = H * 0.25 * (1 - Math.exp(-starY / 8000));   // the far sky drifts very slowly
    g.setTransform(D, 0, 0, D, 0, 0);
    g.clearRect(0, 0, W, H);
    g.drawImage(sky, 0, -shift, W, H * 1.25);

    twinklers.forEach((s) => {
      const glow = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
      const y = s.y - shift * 1.15;
      g.globalAlpha = 0.25 + glow * 0.75;
      g.fillStyle = g.strokeStyle = s.c;
      g.beginPath(); g.arc(s.x, y, s.r, 0, 7); g.fill();
      if (s.big) {   // a few bright stars get a soft halo and a cross-shaped sparkle
        g.globalAlpha = glow * 0.13;
        g.beginPath(); g.arc(s.x, y, s.r * 4.5, 0, 7); g.fill();
        g.globalAlpha = glow * 0.5; g.lineWidth = 0.6;
        const k = s.r * (3 + glow * 4);
        g.beginPath(); g.moveTo(s.x - k, y); g.lineTo(s.x + k, y); g.moveTo(s.x, y - k); g.lineTo(s.x, y + k); g.stroke();
      }
    });

    flyers.forEach(([x, y, z, c]) => {
      const d = (((z - starY / 5000) % 1) + 1) % 1;   // 1 = far away, 0 = at the screen
      const k = 0.5 / (d + 0.08);
      g.globalAlpha = (1 - d) * 0.8 * clamp(d * 8);
      g.fillStyle = c;
      g.beginPath(); g.arc(W / 2 + x * W * k * 0.6, H / 2 + y * H * k * 0.6, Math.min(2.2, k * 0.5), 0, 7); g.fill();
    });

    if (shot) {
      const p = (now - shot.at) / 900;
      if (p >= 1) { shot = null; nextShot = now + rnd(6000, 13000); }
      else {
        const x = shot.x + shot.dx * p, y = shot.y + shot.dy * p;
        const trail = g.createLinearGradient(x, y, x - shot.dx * 0.28, y - shot.dy * 0.28);
        trail.addColorStop(0, "#fff"); trail.addColorStop(1, "rgba(169,199,255,0)");
        g.globalAlpha = Math.sin(p * Math.PI) * 0.9; g.strokeStyle = trail; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - shot.dx * 0.28, y - shot.dy * 0.28); g.stroke();
      }
    } else if (!reduceMotion && now > nextShot) {
      const way = Math.random() < 0.5 ? 1 : -1;
      shot = { at: now, x: rnd(0.2, 0.8) * W, y: rnd(0.05, 0.4) * H, dx: way * rnd(260, 460), dy: rnd(110, 220) };
    }
    g.globalAlpha = 1;
  }

  size();
  addEventListener("resize", size);
  if (reduceMotion) return;   // a still sky
  requestAnimationFrame(function loop(now) {   // about 30 frames a second when still, full speed while scrolling
    if (looping || now - last > 32) { last = now; frame(now); }
    requestAnimationFrame(loop);
  });
}

/* ---------- HOVER (mouse and trackpad only) ---------- */
function addHoverEffects() {
  if (reduceMotion || !canHover) return;
  const at = (el, e) => {   // cursor position inside an element, -0.5 to 0.5
    const r = el.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 };
  };
  $$(".pic, .card3d").forEach((el) => {   // tilt toward the cursor, with a light that follows it
    el.addEventListener("pointermove", (e) => {
      const { x, y } = at(el, e);
      el.style.setProperty("--ry", `${x * 14}deg`);
      el.style.setProperty("--rx", `${y * -14}deg`);
      el.style.setProperty("--mx", `${(x + 0.5) * 100}%`);
      el.style.setProperty("--my", `${(y + 0.5) * 100}%`);
    });
    el.addEventListener("pointerleave", () => {
      el.style.removeProperty("--ry");
      el.style.removeProperty("--rx");
    });
  });
  $$(".btn").forEach((btn) => {   // buttons lean toward the cursor
    btn.addEventListener("pointermove", (e) => {
      const { x, y } = at(btn, e);
      btn.style.translate = `${x * 12}px ${y * 10}px`;
    });
    btn.addEventListener("pointerleave", () => { btn.style.translate = ""; });
  });
}

/* ---------- MOBILE MENU ---------- */
const navLinks = $$(".nav-links a");
const toggle = $(".nav-toggle");
const menu = $(".nav-links");
toggle.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
navLinks.forEach((a) => a.addEventListener("click", () => {
  menu.classList.remove("open");
  toggle.setAttribute("aria-expanded", "false");
}));

/* ---------- CONTACT FORM ---------- */
// Validates, then opens the visitor's email app with the message filled in.
// (A static site can't send email by itself. To receive messages without the visitor's
//  email app, swap this for a form service like Formspree — see README.)
$("#contact-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  const status = form.querySelector(".form-status");
  const fields = ["name", "email", "message"].map((n) => form.elements[n]);
  let ok = true;

  fields.forEach((f) => {
    const valid = f.value.trim() !== "" && (f.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
    f.classList.toggle("invalid", !valid);
    if (!valid) ok = false;
  });

  if (!ok) {
    status.textContent = "Please fill in every field with a valid email.";
    status.className = "form-status error";
    return;
  }

  const [name, email, message] = fields.map((f) => f.value.trim());
  const subject = encodeURIComponent(`Portfolio message from ${name}`);
  const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
  window.location.href = `mailto:${contactEmail}?subject=${subject}&body=${body}`;

  status.textContent = "Opening your email app to send the message…";
  status.className = "form-status success";
  form.reset();
});

$("#year").textContent = new Date().getFullYear();
galaxy();
loadPortfolio();
