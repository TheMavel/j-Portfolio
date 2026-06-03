(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Year in footer
  document.getElementById("year").textContent = new Date().getFullYear();

  // Header scroll shadow
  const header = document.querySelector(".site-header");
  window.addEventListener(
    "scroll",
    () => header.classList.toggle("scrolled", window.scrollY > 20),
    { passive: true }
  );

  // Mobile nav
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".nav");
  navToggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  nav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });

  // —— Interactive canvas background (mouse hover) ——
  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let mouseX = 0.5;
  let mouseY = 0.5;
  let targetX = 0.5;
  let targetY = 0.5;
  const particles = [];

  function resizeCanvas() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    const count = Math.min(80, Math.floor((width * height) / 18000));
    particles.length = 0;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1 + Math.random() * 2.5,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        hue: Math.random() > 0.5 ? 217 : 48,
      });
    }
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  document.addEventListener(
    "mousemove",
    (e) => {
      targetX = e.clientX / width;
      targetY = e.clientY / height;
    },
    { passive: true }
  );

  function drawBackground() {
    if (prefersReducedMotion) return;

    mouseX += (targetX - mouseX) * 0.06;
    mouseY += (targetY - mouseY) * 0.06;

    ctx.clearRect(0, 0, width, height);

    const gx = mouseX * width;
    const gy = mouseY * height;
    const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(width, height) * 0.45);
    grad.addColorStop(0, "rgba(59, 130, 246, 0.12)");
    grad.addColorStop(0.4, "rgba(250, 204, 21, 0.06)");
    grad.addColorStop(1, "transparent");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const attractStrength = 0.015;
    particles.forEach((p) => {
      const dx = gx - p.x;
      const dy = gy - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      if (dist < 280) {
        p.vx += (dx / dist) * attractStrength;
        p.vy += (dy / dist) * attractStrength;
      }
      p.vx *= 0.98;
      p.vy *= 0.98;
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > width) p.vx *= -1;
      if (p.y < 0 || p.y > height) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.hue === 217 ? "rgba(37, 99, 235, 0.35)" : "rgba(234, 179, 8, 0.4)";
      ctx.fill();
    });

    requestAnimationFrame(drawBackground);
  }

  if (!prefersReducedMotion) drawBackground();

  // —— Topografische Linien: Scroll-Fluss & wandernde Pfeile ——
  const topoMap = document.getElementById("topo-map");
  const topoLines = document.querySelectorAll(".topo-line, .topo-flow");
  const topoRunners = document.querySelectorAll(".topo-runner");
  const flowPaths = new Map();

  topoRunners.forEach((runner) => {
    const id = runner.dataset.path;
    const path = document.getElementById(id);
    if (path) flowPaths.set(runner, path);
  });

  function getScrollProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? window.scrollY / max : 0;
  }

  function angleAt(path, length) {
    const len = path.getTotalLength();
    const t = Math.min(length + 3, len);
    const a = path.getPointAtLength(Math.max(0, length - 3));
    const b = path.getPointAtLength(t);
    return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  }

  function updateTopoMap() {
    if (!topoMap) return;

    const progress = getScrollProgress();
    const parallaxY = progress * 120 - 60;
    const parallaxX = (mouseX - 0.5) * 24;
    topoMap.style.transform = `translate3d(${parallaxX}px, ${parallaxY}px, 0)`;

    topoLines.forEach((path) => {
      const len = path.getTotalLength();
      if (!len) return;
      const speed = parseFloat(path.dataset.speed || "1");
      const phase = (progress * speed) % 1;
      const offset = len * (1 - phase);
      if (path.classList.contains("topo-flow")) {
        path.style.strokeDasharray = `${14 + speed * 4} ${10 + speed * 2}`;
      } else {
        path.style.strokeDasharray = "20 28";
      }
      path.style.strokeDashoffset = String(offset);
    });

    flowPaths.forEach((path, runner) => {
      const len = path.getTotalLength();
      if (!len) return;
      const speed = parseFloat(path.dataset.speed || "1");
      const eased = progress * speed;
      const pos = (eased % 1) * len;
      const pt = path.getPointAtLength(pos);
      const deg = angleAt(path, pos);
      runner.setAttribute("transform", `translate(${pt.x}, ${pt.y}) rotate(${deg})`);
    });
  }

  // —— Parallax: scroll + mouse on orbs & layers ——
  const orbs = document.querySelectorAll(".orb");
  const layers = document.querySelectorAll(".parallax-layer");

  function updateParallax() {
    const scrollY = window.scrollY;
    const mx = (mouseX - 0.5) * 2;
    const my = (mouseY - 0.5) * 2;

    orbs.forEach((orb) => {
      const depth = parseFloat(orb.dataset.depth || "0.2");
      const tx = mx * 40 * depth;
      const ty = my * 40 * depth + scrollY * depth * 0.15;
      orb.style.transform = `translate(${tx}px, ${ty}px)`;
    });

    layers.forEach((layer) => {
      const depth = parseFloat(layer.dataset.depth || "0.1");
      const rect = layer.getBoundingClientRect();
      const centerOffset = (rect.top + rect.height / 2 - window.innerHeight / 2) * depth * 0.08;
      const tx = mx * 24 * depth;
      const ty = centerOffset + my * 16 * depth;
      layer.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    });
  }

  if (!prefersReducedMotion) {
    window.addEventListener("scroll", () => {
      updateParallax();
      updateTopoMap();
    }, { passive: true });
    document.addEventListener("mousemove", () => {
      updateParallax();
      updateTopoMap();
    }, { passive: true });
    updateParallax();
    updateTopoMap();
  } else if (topoMap) {
    topoMap.style.transform = "none";
  }

  window.addEventListener("resize", () => {
    if (!prefersReducedMotion) updateTopoMap();
  });

  // —— Playground tabs ——
  const tabs = document.querySelectorAll(".playground-tabs .tab");
  const panels = {
    prompt: document.getElementById("panel-prompt"),
    summarize: document.getElementById("panel-summarize"),
    workflow: document.getElementById("panel-workflow"),
    tips: document.getElementById("panel-tips"),
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const id = tab.dataset.tab;
      tabs.forEach((t) => {
        t.classList.toggle("active", t === tab);
        t.setAttribute("aria-selected", t === tab ? "true" : "false");
      });
      Object.entries(panels).forEach(([key, panel]) => {
        const show = key === id;
        panel.classList.toggle("active", show);
        panel.hidden = !show;
      });
    });
  });

  // Prompt Studio
  document.getElementById("btn-generate-prompt")?.addEventListener("click", () => {
    const topic = document.getElementById("prompt-topic").value.trim() || "ein KI-Thema";
    const audience = document.getElementById("prompt-audience").value.trim() || "Einsteiger";
    const out = document.getElementById("prompt-output");
    out.textContent = `Du bist ein geduldiger KI-Dozent. Erkläre "${topic}" für ${audience}.

Struktur:
1. Kurzes Warum (1 Absatz)
2. Drei konkrete Schritte mit Tool-Namen (n8n, Claude, LangChain — wo passend)
3. Ein Mini-Beispiel (max. 5 Zeilen)
4. Häufiger Fehler + wie man ihn vermeidet

Ton: klar, motivierend, ohne Buzzword-Bingo. Sprache: Deutsch.`;
  });

  // Text summarizer (rule-based demo)
  const ratioInput = document.getElementById("summarize-ratio");
  const ratioLabel = document.getElementById("ratio-label");
  ratioInput?.addEventListener("input", () => {
    ratioLabel.textContent = `${ratioInput.value}%`;
  });

  document.getElementById("btn-summarize")?.addEventListener("click", () => {
    const text = document.getElementById("summarize-input").value.trim();
    const out = document.getElementById("summarize-output");
    if (!text) {
      out.textContent = "Bitte zuerst Text einfügen.";
      return;
    }
    const ratio = parseInt(ratioInput.value, 10) / 100;
    const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
    const keep = Math.max(1, Math.ceil(sentences.length * ratio));
    const scored = sentences.map((s, i) => ({
      s,
      score: s.length + (i === 0 ? 20 : 0) + (/\d+/.test(s) ? 5 : 0),
    }));
    scored.sort((a, b) => b.score - a.score);
    const picked = scored.slice(0, keep).sort((a, b) => sentences.indexOf(a.s) - sentences.indexOf(b.s));
    out.textContent = picked.map((x) => x.s).join(" ");
  });

  // Workflow nodes
  const wfMessages = {
    trigger: "Trigger: z.B. neue E-Mail, Formular oder Schedule — startet den Flow automatisch.",
    ai: "KI-Schritt: Claude analysiert den Inhalt, extrahiert Felder oder schreibt eine Antwort.",
    action: "Aktion: Ergebnis nach Slack, CRM oder Google Sheet — ohne Copy-Paste.",
  };
  document.querySelectorAll(".wf-node").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".wf-node").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const key = btn.dataset.node;
      document.getElementById("workflow-output").textContent = wfMessages[key] || "";
    });
  });

  // KI tips
  const tips = [
    "Starte mit einem Workflow, der eine echte nervige Aufgabe löst — nicht mit der komplexesten KI.",
    "In n8n: immer einen Test-Trigger und Error-Branch einplanen, bevor du live gehst.",
    "Claude funktioniert am besten mit klaren Rollen, Beispielen und einer festen Ausgabe-Struktur.",
    "LangChain lohnt sich, wenn du Datenquellen und Schritte wiederverwenden willst — nicht für jeden Einzeiler.",
    "Zeig deinem Team ein Tool an einem Freitag-Nachmittag-Use-Case — Enthusiasmus ist ansteckend.",
    "Deutsche KI-Kompetenz entsteht durch Ausprobieren in sicheren Sandboxen — genau dafür ist dieser Playground.",
    "Messbarkeit: Definiere vor dem Projekt, was „Erfolg“ in 4 Wochen bedeutet.",
  ];
  let tipIndex = 0;
  document.getElementById("btn-new-tip")?.addEventListener("click", () => {
    tipIndex = (tipIndex + 1) % tips.length;
    document.querySelector("#tip-display .tip-text").textContent = tips[tipIndex];
  });

  // —— Waitlist Newsletter form & storage ——
  const SUPABASE_URL = "https://vfftsnmecqrbpjvqjads.supabase.co"; // Trage hier deine Supabase-Projekt-URL ein (z. B. https://xxxx.supabase.co)
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZmZnRzbm1lY3FyYnBqdnFqYWRzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA0OTE5NjMsImV4cCI6MjA5NjA2Nzk2M30.vUQNwUs8WoZGKFb286AZxT8CZOmIdsITxKUf1YIix-8"; // Trage hier deinen Supabase Public Anon Key ein
  const WEBHOOK_URL = ""; // Optional: n8n Webhook URL

  // Supabase Client initialisieren
  let supabase = null;
  if (SUPABASE_URL && SUPABASE_ANON_KEY && typeof window.supabase !== "undefined") {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  const waitlistForm = document.getElementById("waitlist-form");
  const waitlistEmail = document.getElementById("waitlist-email");
  const waitlistFeedback = document.getElementById("waitlist-feedback");
  const adminTrigger = document.getElementById("waitlist-admin-trigger");

  waitlistForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = waitlistEmail.value.trim();
    if (!email) return;

    waitlistFeedback.textContent = "";
    waitlistFeedback.className = "form-feedback";

    const timestamp = new Date().toISOString();
    const newEntry = { email, timestamp };

    // A. Falls Supabase konfiguriert ist, in SQL-Datenbank schreiben
    if (supabase) {
      waitlistFeedback.textContent = "Eintragung läuft...";
      waitlistFeedback.className = "form-feedback";

      const { data, error } = await supabase
        .from("waitlist")
        .insert([{ email: email }]);

      if (error) {
        waitlistFeedback.textContent = "";
        waitlistFeedback.className = "form-feedback error";
        if (error.code === "23505") { // PostgreSQL Unique Constraint Error
          waitlistFeedback.textContent = "Du bist bereits auf der Warteliste eingetragen!";
        } else {
          waitlistFeedback.textContent = `Datenbank-Fehler: ${error.message}`;
        }
        return;
      }

      // Queue-Nummer ermitteln (Anzahl Zeilen)
      let queuePos = 128;
      const { count, error: countError } = await supabase
        .from("waitlist")
        .select("*", { count: "exact", head: true });
      
      if (!countError && count !== null) {
        queuePos = 127 + count;
      }

      waitlistFeedback.textContent = `Erfolgreich eingetragen! Du bist auf Platz #${queuePos} der SQL-Warteliste.`;
      waitlistFeedback.className = "form-feedback success";
      waitlistEmail.value = "";

    } else {
      // B. Fallback: Lokal im LocalStorage speichern (falls Supabase-Keys noch fehlen)
      console.warn("Supabase ist nicht konfiguriert. Verwende localStorage als Fallback.");
      let list = [];
      try {
        list = JSON.parse(localStorage.getItem("newsletter_waitlist")) || [];
      } catch (err) {
        list = [];
      }

      const exists = list.some(item => item.email.toLowerCase() === email.toLowerCase());
      if (exists) {
        waitlistFeedback.textContent = "Du bist bereits auf der Warteliste eingetragen!";
        waitlistFeedback.classList.add("error");
        return;
      }

      list.push(newEntry);
      localStorage.setItem("newsletter_waitlist", JSON.stringify(list));

      const queuePos = 127 + list.length;
      waitlistFeedback.textContent = `Erfolgreich eingetragen (Lokal)! Du bist auf Platz #${queuePos}. (Bitte Supabase Keys in js/main.js eintragen!)`;
      waitlistFeedback.classList.add("success");
      waitlistEmail.value = "";
    }

    // C. Optional: Webhook (z.B. n8n) triggern
    if (WEBHOOK_URL) {
      fetch(WEBHOOK_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(newEntry)
      }).catch(err => {
        console.error("Webhook submission failed:", err);
      });
    }
  });

  // Admin feature: download waitlist as CSV after 5 clicks on Section Label
  let clickCount = 0;
  adminTrigger?.addEventListener("click", () => {
    clickCount++;
    if (clickCount >= 5) {
      clickCount = 0;
      exportWaitlistToCSV();
    }
  });

  function exportWaitlistToCSV() {
    // Wenn Supabase aktiv ist, aus Datenschutz- und Sicherheitsgründen das Frontend-Scraping verhindern
    if (supabase) {
      alert("Sicherheits-Hinweis:\n\nUm die E-Mail-Adressen deiner Abonnenten vor Missbrauch zu schützen, ist das Herunterladen der SQL-Datenbank über das Frontend gesperrt.\n\nDu kannst die Liste jederzeit sicher als CSV aus deinem Supabase-Dashboard (unter 'Table Editor' -> Tabelle auswählen -> 'Export CSV') exportieren.");
      return;
    }

    // Fallback: LocalStorage-Liste herunterladen
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem("newsletter_waitlist")) || [];
    } catch (err) {
      list = [];
    }

    if (list.length === 0) {
      alert("Es sind noch keine lokalen E-Mail-Adressen auf der Warteliste registriert!");
      return;
    }

    let csvContent = "data:text/csv;charset=utf-8,E-Mail,Eintragungsdatum\n";
    list.forEach(entry => {
      csvContent += `"${entry.email.replace(/"/g, '""')}","${entry.timestamp}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `warteliste_newsletter_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
})();
