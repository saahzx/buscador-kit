/**
 * FUNDO INTERATIVO DE PARTÍCULAS (CONSTELAÇÃO) — KIT DO ATENDENTE
 *
 * Canvas nativo leve (sem CDN externa, funciona 100% offline no PWA):
 * - Partículas em movimento contínuo conectadas por linhas suaves.
 * - Interativo com o mouse: repele partículas ao passar o cursor e cria novas ao clicar.
 * - Adapta cores automaticamente ao Modo Escuro, Modo Claro e Cor Personalizada.
 * - Pausa automaticamente quando a aba fica oculta para economizar CPU/bateria.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'buscador-kit-bg-anim-v1';
  const canvas = document.getElementById('bgParticlesCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const toggleBtn = document.getElementById('bgAnimToggleBtn');

  let enabled = true;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'off') enabled = false;
  } catch {}

  const CONFIG = {
    linkDistance: 150,
    repulseDistance: 115,
    repulseStrength: 7.2,
    pushCount: 4,
    maxExtraParticles: 36,
    minSpeed: 0.24,
    maxSpeed: 0.72
  };

  let width = 0;
  let height = 0;
  let dpr = 1;
  let baseCount = 80;
  let particles = [];
  let rafId = null;
  let lastTime = 0;

  const mouse = {
    x: -9999,
    y: -9999,
    active: false
  };

  let palette = {
    dotRgb: '255, 255, 255',
    accentRgb: '125, 211, 252',
    lineRgb: '255, 255, 255',
    lineMaxAlpha: 0.36,
    dotAlphaScale: 1
  };

  function parseCssColorToRgb(str) {
    if (!str) return null;
    const clean = str.trim();
    if (clean.startsWith('#')) {
      const hex = clean.slice(1);
      const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex;
      if (/^[0-9a-f]{6}$/i.test(full)) {
        const n = parseInt(full, 16);
        return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
      }
    }
    const m = clean.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) return `${m[1]}, ${m[2]}, ${m[3]}`;
    return null;
  }

  function refreshPalette() {
    const root = document.documentElement;
    const isLight = root.classList.contains('light-mode');
    const customHex = root.style.getPropertyValue('--user-color').trim();
    const customLight = root.style.getPropertyValue('--user-color-light-readable').trim();
    const customRgb = parseCssColorToRgb(isLight ? (customLight || customHex) : customHex);

    if (isLight) {
      palette = {
        dotRgb: customRgb || '2, 132, 199',
        accentRgb: customRgb || '14, 116, 144',
        lineRgb: customRgb || '51, 65, 85',
        lineMaxAlpha: 0.24,
        dotAlphaScale: 0.72
      };
    } else {
      palette = {
        dotRgb: '255, 255, 255',
        accentRgb: customRgb || '125, 211, 252',
        lineRgb: customRgb || '255, 255, 255',
        lineMaxAlpha: customRgb ? 0.40 : 0.36,
        dotAlphaScale: 1
      };
    }
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function createParticle(x = null, y = null, burst = false) {
    const angle = Math.random() * Math.PI * 2;
    const speed = randomBetween(CONFIG.minSpeed, CONFIG.maxSpeed);
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;

    return {
      x: x !== null ? x : Math.random() * width,
      y: y !== null ? y : Math.random() * height,
      vx: burst ? vx * 1.25 : vx,
      vy: burst ? vy * 1.25 : vy,
      baseVx: vx,
      baseVy: vy,
      r: randomBetween(1.3, 3.2),
      alpha: randomBetween(0.28, 0.68),
      useAccent: Math.random() < 0.32
    };
  }

  function computeBaseCount() {
    const area = width * height;
    return Math.max(46, Math.min(92, Math.round(area / 14500)));
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    baseCount = computeBaseCount();
    if (particles.length === 0) {
      particles = Array.from({ length: baseCount }, () => createParticle());
    } else if (particles.length < baseCount) {
      while (particles.length < baseCount) particles.push(createParticle());
    } else if (particles.length > baseCount + CONFIG.maxExtraParticles) {
      particles.length = baseCount + CONFIG.maxExtraParticles;
    }
  }

  function step(now) {
    if (!enabled || document.hidden) {
      rafId = null;
      return;
    }

    const dt = lastTime ? Math.min(2.2, (now - lastTime) / 16.6667) : 1;
    lastTime = now;

    ctx.clearRect(0, 0, width, height);

    const len = particles.length;
    const repulseDist = CONFIG.repulseDistance;
    const repulseDistSq = repulseDist * repulseDist;
    const linkDist = CONFIG.linkDistance;
    const linkDistSq = linkDist * linkDist;

    // 1. Atualiza posição e aplica repulsão suave ao passar o mouse
    for (let i = 0; i < len; i += 1) {
      const p = particles[i];

      // Retorna suavemente para a velocidade natural após repulsão ou clique
      p.vx += (p.baseVx - p.vx) * 0.045 * dt;
      p.vy += (p.baseVy - p.vy) * 0.045 * dt;

      if (mouse.active) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const distSq = dx * dx + dy * dy;

        if (distSq < repulseDistSq && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / repulseDist);
          const push = force * force * CONFIG.repulseStrength * dt;
          p.x += (dx / dist) * push;
          p.y += (dy / dist) * push;
          p.vx += (dx / dist) * force * 0.28 * dt;
          p.vy += (dy / dist) * force * 0.28 * dt;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Wrap suave nas bordas (out_mode: 'out')
      if (p.x < -12) p.x = width + 12;
      else if (p.x > width + 12) p.x = -12;
      if (p.y < -12) p.y = height + 12;
      else if (p.y > height + 12) p.y = -12;
    }

    // 2. Desenha linhas conectando partículas próximas
    ctx.lineWidth = 1;
    for (let i = 0; i < len; i += 1) {
      const a = particles[i];
      for (let j = i + 1; j < len; j += 1) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distSq = dx * dx + dy * dy;

        if (distSq < linkDistSq) {
          const dist = Math.sqrt(distSq);
          const alpha = (1 - dist / linkDist) * palette.lineMaxAlpha;
          ctx.strokeStyle = `rgba(${palette.lineRgb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // 3. Desenha partículas
    for (let i = 0; i < len; i += 1) {
      const p = particles[i];
      const rgb = p.useAccent ? palette.accentRgb : palette.dotRgb;
      const alpha = Math.min(1, p.alpha * palette.dotAlphaScale);
      ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = requestAnimationFrame(step);
  }

  function start() {
    if (!enabled || document.hidden || rafId !== null) return;
    lastTime = 0;
    rafId = requestAnimationFrame(step);
  }

  function stop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function updateToggleUI() {
    canvas.classList.toggle('is-off', !enabled);
    if (!toggleBtn) return;
    toggleBtn.classList.toggle('active', enabled);
    toggleBtn.setAttribute('aria-pressed', String(enabled));
    toggleBtn.innerHTML = enabled
      ? '<i class="bi bi-stars" aria-hidden="true"></i> Fundo animado: Ligado'
      : '<i class="bi bi-stars" aria-hidden="true"></i> Fundo animado: Desligado';
  }

  function setEnabled(next, save = true) {
    enabled = Boolean(next);
    if (save) {
      try { localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off'); } catch {}
    }
    updateToggleUI();
    if (enabled) {
      resize();
      start();
    } else {
      stop();
      ctx.clearRect(0, 0, width, height);
    }
  }

  // Interatividade no window inteiro (mesmo com cards por cima)
  window.addEventListener('pointermove', event => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
    mouse.active = true;
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    mouse.active = false;
  });

  window.addEventListener('blur', () => {
    mouse.active = false;
  });

  window.addEventListener('click', event => {
    if (!enabled) return;
    // Evita multiplicar partículas enquanto digita em campos ou clica em botões de ação
    if (event.target.closest('button, a, input, textarea, select, label, .modal')) return;
    const maxAllowed = baseCount + CONFIG.maxExtraParticles;
    for (let i = 0; i < CONFIG.pushCount; i += 1) {
      particles.push(createParticle(event.clientX, event.clientY, true));
    }
    if (particles.length > maxAllowed) {
      particles.splice(0, particles.length - maxAllowed);
    }
  });

  window.addEventListener('resize', () => {
    if (!enabled) return;
    resize();
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  toggleBtn?.addEventListener('click', () => {
    setEnabled(!enabled, true);
  });

  // Observa trocas de Modo Claro/Escuro e Cor Personalizada em tempo real
  const themeObserver = new MutationObserver(refreshPalette);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });

  refreshPalette();
  resize();
  updateToggleUI();
  if (enabled) start();
})();
