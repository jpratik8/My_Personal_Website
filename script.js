// Loads content from data/portfolio.json and wires up navigation + contact form.
// To update the site's text, edit data/portfolio.json — no HTML changes needed.

const $ = (sel) => document.querySelector(sel);

const esc = (str = "") =>
  String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const chips = (items = []) => items.map((i) => `<li>${esc(i)}</li>`).join("");

let contactEmail = "";

async function loadPortfolio() {
  try {
    const res = await fetch("data/portfolio.json");
    if (!res.ok) throw new Error(res.status);
    render(await res.json());
  } catch (err) {
    console.error("Could not load portfolio.json. If you opened index.html directly, run a local server instead.", err);
  }
}

function render(d) {
  document.querySelectorAll("[data-field]").forEach((el) => {
    const v = d[el.dataset.field];
    if (v) el.textContent = v;
  });

  $("#languages").textContent = (d.languages || []).join(" · ");
  $("#about").innerHTML = (d.about || []).map((p) =>
    `<p>${esc(p).split(" ").map((w) => `<span class="w">${w}</span>`).join(" ")}</p>`).join("");
  $("#interests").innerHTML = chips(d.interests);
  // The list is repeated so the strip can loop without a gap; screen readers only get the first.
  $("#skills").innerHTML = [0, 1, 2, 3].map((n) =>
    `<ul${n ? ' aria-hidden="true"' : ""}>${chips(d.skills)}</ul>`).join("");

  $("#experience-list").innerHTML = (d.experience || []).map((e) => `
    <li class="reveal">
      <span class="period">${esc(e.period)}</span>
      <h3>${esc(e.title)}</h3>
      <p class="org">${esc(e.org)}</p>
      ${e.points ? `<ul>${e.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
    </li>`).join("");

  $("#leadership-list").innerHTML = (d.leadership || []).map((e) => `
    <li class="reveal">
      <span class="period">${esc(e.period)}</span>
      <h3>${esc(e.title)}</h3>
      <p class="org">${esc(e.org)}</p>
    </li>`).join("");

  $("#project-list").innerHTML = (d.projects || []).map((p) => `
    <article class="project reveal">
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.description)}</p>
      <ul class="chips">${chips(p.tech)}</ul>
      <div class="project-links">
        ${p.github ? `<a href="${esc(p.github)}" target="_blank" rel="noopener">GitHub →</a>` : ""}
        ${p.demo ? `<a href="${esc(p.demo)}" target="_blank" rel="noopener">Live demo →</a>` : ""}
      </div>
    </article>`).join("");

  // Photos placed beside sections. A frame shows "Photo coming soon" until its file exists.
  document.querySelectorAll("[data-photo]").forEach((fig) => {
    const p = (d.photos || {})[fig.dataset.photo];
    fig.innerHTML = `<span class="pic-placeholder mono">Photo coming soon</span>`;
    if (!p) return fig.classList.add("empty");
    const img = new Image();
    img.alt = p.alt || "";
    img.loading = fig.dataset.photo === "hero" ? "eager" : "lazy";
    if (p.focus) img.style.objectPosition = p.focus;
    img.onerror = () => { fig.classList.add("empty"); img.remove(); };
    img.src = p.src;
    fig.prepend(img);
  });

  $("#resume-view").href = d.resume;
  $("#resume-download").href = d.resume;

  const c = d.contact || {};
  contactEmail = c.email;
  $("#c-email").href = `mailto:${c.email}`;
  $("#c-email").textContent = c.email;
  $("#c-phone").href = `tel:${(c.phone || "").replace(/[^\d+]/g, "")}`;
  $("#c-phone").textContent = c.phone;
  $("#c-linkedin").href = c.linkedin;
  $("#c-github").href = c.github;

  observeReveals();
  addHoverEffects();
  onScroll();
}

// Highlight the nav link for the section on screen, and fade items in on scroll.
function observeReveals() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal, .pic").forEach((el) => io.observe(el));
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// Scroll effects: photos drift slightly, and the About text lights up word by word.
let ticking = false;
function onScroll() {
  if (reduceMotion || ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const vh = window.innerHeight;
    document.querySelectorAll(".pic.visible img").forEach((img) => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const progress = (r.top + r.height / 2 - vh / 2) / vh; // -1 … 1
      // Never drift further than the photo's 12% zoom hides (6% on each side).
      const limit = r.height * 0.05;
      img.style.translate = `0 ${Math.max(-limit, Math.min(limit, progress * -30))}px`;
    });

    const about = $("#about").getBoundingClientRect();
    const words = document.querySelectorAll("#about .w");
    // Starts when the text enters the lower screen, finishes before it reaches the middle.
    const done = (vh * 0.9 - about.top) / (about.height + vh * 0.2);
    words.forEach((w, i) => w.classList.toggle("lit", i / words.length < done));
    ticking = false;
  });
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);

// Hover effects. Skipped on touch screens and when the visitor prefers less motion.
function addHoverEffects() {
  if (reduceMotion || !canHover) return;

  // Cursor position inside an element, from -0.5 to 0.5 on each axis.
  const at = (el, e) => {
    const r = el.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 };
  };

  // Photos tilt toward the cursor.
  document.querySelectorAll(".pic:not(.pic-banner)").forEach((fig) => {
    fig.addEventListener("pointermove", (e) => {
      const { x, y } = at(fig, e);
      fig.style.setProperty("--ry", `${x * 12}deg`);
      fig.style.setProperty("--rx", `${y * -12}deg`);
    });
    fig.addEventListener("pointerleave", () => {
      fig.style.removeProperty("--ry");
      fig.style.removeProperty("--rx");
    });
  });

  // A soft light follows the cursor across project cards.
  document.querySelectorAll(".project").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const { x, y } = at(card, e);
      card.style.setProperty("--mx", `${(x + 0.5) * 100}%`);
      card.style.setProperty("--my", `${(y + 0.5) * 100}%`);
    });
  });

  // Buttons lean toward the cursor.
  document.querySelectorAll(".btn").forEach((btn) => {
    btn.addEventListener("pointermove", (e) => {
      const { x, y } = at(btn, e);
      btn.style.translate = `${x * 12}px ${y * 10}px`;
    });
    btn.addEventListener("pointerleave", () => { btn.style.translate = ""; });
  });
}

const navLinks = document.querySelectorAll(".nav-links a");
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${e.target.id}`));
    }
  });
}, { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("main section").forEach((s) => sectionObserver.observe(s));

// Mobile menu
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

// Contact form: validates, then opens the visitor's email app with the message filled in.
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
loadPortfolio();
