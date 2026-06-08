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

  // —— Inquiry Form & Webhook Submission ——
  const WEBHOOK_URL = "https://noahbenlamech.app.n8n.cloud/webhook-test/anfrage-forumla"; // Trage hier deine Webhook-URL ein (z. B. von n8n oder Make)

  const inquiryForm = document.getElementById("inquiry-form");
  const inquiryName = document.getElementById("inquiry-name");
  const inquiryEmail = document.getElementById("inquiry-email");
  const inquiryCompany = document.getElementById("inquiry-company");
  const inquiryInterest = document.getElementById("inquiry-interest");
  const inquiryFeedback = document.getElementById("inquiry-feedback");
  const adminTrigger = document.getElementById("inquiry-admin-trigger");

  inquiryForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = inquiryName.value.trim();
    const email = inquiryEmail.value.trim();
    const company = inquiryCompany.value.trim();
    const interest = inquiryInterest.value.trim();

    if (!name || !email || !interest) return;

    inquiryFeedback.textContent = "Anfrage wird gesendet...";
    inquiryFeedback.className = "form-feedback";

    const timestamp = new Date().toISOString();
    const newEntry = { name, email, company, interest, timestamp };

    let webhookSuccess = false;

    // A. Webhook (z.B. n8n) triggern
    if (WEBHOOK_URL) {
      try {
        const response = await fetch(WEBHOOK_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(newEntry)
        });
        if (response.ok) {
          webhookSuccess = true;
        } else {
          console.error("Webhook returned error status:", response.status);
        }
      } catch (err) {
        console.error("Webhook submission failed:", err);
      }
    }

    // B. Lokales Backup im LocalStorage speichern (nützlich für Offline-Betrieb & Tests)
    try {
      let list = JSON.parse(localStorage.getItem("project_inquiries")) || [];
      list.push(newEntry);
      localStorage.setItem("project_inquiries", JSON.stringify(list));
    } catch (err) {
      console.error("Failed to save to localStorage:", err);
    }

    // Feedback an den Nutzer ausgeben
    if (WEBHOOK_URL) {
      if (webhookSuccess) {
        inquiryFeedback.textContent = "Erfolgreich gesendet! Ich melde mich in Kürze bei dir.";
        inquiryFeedback.className = "form-feedback success";
        inquiryForm.reset();
      } else {
        inquiryFeedback.textContent = "Fehler beim Senden. Deine Anfrage wurde jedoch als lokales Backup gesichert.";
        inquiryFeedback.className = "form-feedback error";
      }
    } else {
      // Info, dass der Eintrag lokal gespeichert wurde (Webhook fehlt noch)
      inquiryFeedback.textContent = "Erfolgreich lokal gespeichert! Bitte trage deine Webhook-URL in js/main.js ein.";
      inquiryFeedback.className = "form-feedback success";
      inquiryForm.reset();
    }
  });

  // Admin-Feature: Download aller Anfragen als CSV nach 5 Klicks auf das Sektions-Label
  let clickCount = 0;
  adminTrigger?.addEventListener("click", () => {
    clickCount++;
    if (clickCount >= 5) {
      clickCount = 0;
      exportInquiriesToCSV();
    }
  });

  function exportInquiriesToCSV() {
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem("project_inquiries")) || [];
    } catch (err) {
      list = [];
    }

    if (list.length === 0) {
      alert("Es sind noch keine lokalen Anfragen registriert!");
      return;
    }

    let csvContent = "data:text/csv;charset=utf-8,Name,E-Mail,Firma,Interesse,Datum\n";
    list.forEach(entry => {
      const nameEsc = (entry.name || "").replace(/"/g, '""');
      const emailEsc = (entry.email || "").replace(/"/g, '""');
      const companyEsc = (entry.company || "").replace(/"/g, '""');
      const interestEsc = (entry.interest || "").replace(/\n/g, " ").replace(/"/g, '""');
      csvContent += `"${nameEsc}","${emailEsc}","${companyEsc}","${interestEsc}","${entry.timestamp}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `anfragen_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // —— Registrierungsschranke (Scroll-Sperre) Logik ——
  const gateOverlay = document.querySelector(".gate-overlay");
  const gateForm = document.getElementById("gate-form");
  const gateEmail = document.getElementById("gate-email");
  const gateFeedback = document.getElementById("gate-feedback");
  const googleLoginBtn = document.getElementById("google-login-btn");

  // Supabase initialisieren (für Google Login)
  const SUPABASE_URL = "https://vfftsnmecqrbpjvqjads.supabase.co"; // Trage hier deine Supabase-Projekt-URL ein
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZmZnRzbm1lY3FyYnBqdnFqYWRzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA0OTE5NjMsImV4cCI6MjA5NjA2Nzk2M30.vUQNwUs8WoZGKFb286AZxT8CZOmIdsITxKUf1YIix-8"; // Trage hier deinen Supabase Public Anon Key ein
  let supabaseClient = null;

  if (SUPABASE_URL && SUPABASE_ANON_KEY && typeof window.supabase !== "undefined") {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  // Auf Page-Load prüfen, ob bereits ein aktiver Supabase Google-Login vorliegt
  if (supabaseClient) {
    supabaseClient.auth.getSession().then(({ data: { session } }) => {
      if (session && session.user) {
        localStorage.setItem("portfolio_unlocked", "true");
        document.body.classList.remove("gated-active");
      }
    });
  }

  // Navigationslinks blockieren, wenn gesperrt
  document.querySelectorAll(".nav-link, .header-cta, .hero-cta .btn").forEach(link => {
    link.addEventListener("click", (e) => {
      if (document.body.classList.contains("gated-active")) {
        const targetId = link.getAttribute("href");
        // Nur Klicks blockieren, die nicht zum Hero scrollen (denn das Hero ist immer sichtbar)
        if (targetId !== "#hero" && targetId !== "#") {
          e.preventDefault();
          // Overlay schütteln
          if (gateOverlay) {
            gateOverlay.classList.add("shake-animation");
            setTimeout(() => {
              gateOverlay.classList.remove("shake-animation");
            }, 500);
            gateEmail?.focus();
          }
        }
      }
    });
  });

  // Google OAuth Login
  googleLoginBtn?.addEventListener("click", async () => {
    // A. Falls Supabase konfiguriert ist, Google OAuth starten
    if (supabaseClient && SUPABASE_URL && !SUPABASE_URL.includes("xxxx")) {
      gateFeedback.textContent = "Google-Anmeldung wird gestartet...";
      gateFeedback.className = "gate-feedback";
      
      const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.href // Kehre nach Login zur aktuellen Seite zurück
        }
      });
      
      if (error) {
        console.error("Google OAuth error:", error.message);
        gateFeedback.textContent = `Login-Fehler: ${error.message}`;
        gateFeedback.className = "gate-feedback error";
      }
    } else {
      // B. Fallback Simulations-Modus (für Tests ohne konfigurierte Provider)
      gateFeedback.textContent = "Google-Login simuliert (Test-Modus)...";
      gateFeedback.className = "gate-feedback success";
      
      const timestamp = new Date().toISOString();
      const mockEmail = "google-test-user@domain.de";
      const payload = {
        email: mockEmail,
        event: "portfolio_unlock_google_mock",
        timestamp: timestamp
      };

      // Webhook triggern
      if (WEBHOOK_URL) {
        try {
          await fetch(WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
        } catch (err) {
          console.error("Webhook trigger failed:", err);
        }
      }

      // Speichern & freischalten
      try {
        localStorage.setItem("portfolio_unlocked", "true");
        let list = JSON.parse(localStorage.getItem("gate_signups")) || [];
        list.push({ email: mockEmail, timestamp });
        localStorage.setItem("gate_signups", JSON.stringify(list));
      } catch (err) {
        console.error("localStorage save failed:", err);
      }

      setTimeout(() => {
        document.body.classList.remove("gated-active");
        window.dispatchEvent(new Event("resize"));
      }, 800);
    }
  });

  // Formular absenden & per E-Mail freischalten
  gateForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = gateEmail.value.trim();
    if (!email) return;

    gateFeedback.textContent = "Verbindung wird hergestellt...";
    gateFeedback.className = "gate-feedback";

    const timestamp = new Date().toISOString();
    const payload = {
      email: email,
      event: "portfolio_unlock",
      timestamp: timestamp
    };

    // Webhook triggern
    if (WEBHOOK_URL) {
      try {
        await fetch(WEBHOOK_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        });
      } catch (err) {
        console.error("Gated webhook failed:", err);
      }
    }

    // Unlocked Status in localStorage speichern
    try {
      localStorage.setItem("portfolio_unlocked", "true");
      let list = JSON.parse(localStorage.getItem("gate_signups")) || [];
      list.push({ email, timestamp });
      localStorage.setItem("gate_signups", JSON.stringify(list));
    } catch (err) {
      console.error("localStorage save failed:", err);
    }

    // Freischalten
    gateFeedback.textContent = "Freigeschaltet! Viel Spaß beim Lesen.";
    gateFeedback.className = "gate-feedback success";

    setTimeout(() => {
      document.body.classList.remove("gated-active");
      // Layout-Anpassungen erzwingen (z. B. Resize Trigger für Canvas und Parallax)
      window.dispatchEvent(new Event("resize"));
    }, 800);
  });
})();
