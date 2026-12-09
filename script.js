// Cryo Kysi — snowfall, ice shards, nav and scroll reveal
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Nav background on scroll ---------- */
  const nav = document.querySelector(".nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    revealEls.forEach((el, i) => {
      el.style.transitionDelay = el.classList.contains("card") ? `${(i % 3) * 0.12}s` : "0s";
      io.observe(el);
    });
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Frost particles ---------- */
  const canvas = document.getElementById("frost-canvas");
  const ctx = canvas.getContext("2d");
  let w, h, dpr, flakes = [];
  const mouse = { x: -9999, y: -9999 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = window.innerWidth * dpr;
    h = canvas.height = window.innerHeight * dpr;
    const count = Math.round(Math.min(140, (window.innerWidth * window.innerHeight) / 11000));
    flakes = Array.from({ length: count }, () => makeFlake(true));
  }

  function makeFlake(randomY) {
    const depth = Math.random(); // 0 = far, 1 = near
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -20 * dpr,
      r: (0.6 + depth * 2.2) * dpr,
      vy: (0.25 + depth * 0.9) * dpr,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.004 + Math.random() * 0.01,
      alpha: 0.25 + depth * 0.55,
      crystal: depth > 0.88, // a few larger six-armed crystals
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.01,
    };
  }

  function drawCrystal(f) {
    const s = f.r * 2.6;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);
    ctx.strokeStyle = `rgba(200, 225, 235, ${f.alpha})`;
    ctx.lineWidth = 0.8 * dpr;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const cx = Math.cos(a), cy = Math.sin(a);
      ctx.moveTo(0, 0);
      ctx.lineTo(cx * s, cy * s);
      // small branches
      const bx = cx * s * 0.55, by = cy * s * 0.55;
      const b = s * 0.3;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a + 0.7) * b, by + Math.sin(a + 0.7) * b);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a - 0.7) * b, by + Math.sin(a - 0.7) * b);
    }
    ctx.stroke();
    ctx.restore();
  }

  function tick() {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.sway += f.swaySpeed;
      f.y += f.vy;
      f.x += Math.sin(f.sway) * 0.35 * dpr;
      f.rot += f.vr;

      // gentle push away from the cursor, like a warding spell
      const dx = f.x - mouse.x, dy = f.y - mouse.y;
      const dist2 = dx * dx + dy * dy;
      const radius = 110 * dpr;
      if (dist2 < radius * radius) {
        const d = Math.sqrt(dist2) || 1;
        const force = (1 - d / radius) * 2.2 * dpr;
        f.x += (dx / d) * force;
        f.y += (dy / d) * force;
      }

      if (f.y > h + 20 * dpr || f.x < -30 * dpr || f.x > w + 30 * dpr) {
        Object.assign(f, makeFlake(false));
      }

      if (f.crystal) {
        drawCrystal(f);
      } else {
        ctx.beginPath();
        ctx.fillStyle = `rgba(210, 230, 238, ${f.alpha})`;
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    mouse.x = e.clientX * dpr;
    mouse.y = e.clientY * dpr;
  });
  window.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });

  resize();
  if (!reduceMotion) requestAnimationFrame(tick);

  /* ---------- Ice shards burst on click ---------- */
  if (!reduceMotion) {
    document.addEventListener("click", (e) => {
      if (e.target.closest("a, button")) return;
      for (let i = 0; i < 8; i++) {
        const shard = document.createElement("span");
        const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
        const dist = 40 + Math.random() * 40;
        Object.assign(shard.style, {
          position: "fixed",
          left: `${e.clientX}px`,
          top: `${e.clientY}px`,
          width: "2px",
          height: `${8 + Math.random() * 10}px`,
          background: "linear-gradient(#e6f2f6, rgba(143,179,199,0))",
          pointerEvents: "none",
          zIndex: 50,
          transform: `translate(-50%, -50%) rotate(${angle + Math.PI / 2}rad)`,
          transition: "transform 0.7s cubic-bezier(.2,.7,.3,1), opacity 0.7s",
          opacity: "1",
        });
        document.body.appendChild(shard);
        requestAnimationFrame(() => {
          shard.style.transform = `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist}px)) rotate(${angle + Math.PI / 2}rad)`;
          shard.style.opacity = "0";
        });
        setTimeout(() => shard.remove(), 750);
      }
    });
  }
})();
