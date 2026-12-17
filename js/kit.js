(() => {
  'use strict';

  const THEME_STORAGE_KEY = 'buscador-theme-mode-v1';
  const COLOR_STORAGE_KEY = 'agencias-custom-color-v1';
  const DEFAULT_COLOR = '#7dd3fc';

  const PRESET_COLORS = [
    { name: 'Azul claro', hex: '#7dd3fc' },
    { name: 'Azul royal', hex: '#60a5fa' },
    { name: 'Esmeralda', hex: '#34d399' },
    { name: 'Âmbar', hex: '#fbbf24' },
    { name: 'Coral', hex: '#fb7185' },
    { name: 'Violeta', hex: '#a78bfa' },
    { name: 'Turquesa', hex: '#2dd4bf' },
    { name: 'Laranja', hex: '#fb923c' }
  ];

  const els = {
    metaThemeColor: document.getElementById('metaThemeColor'),
    appearanceWrap: document.getElementById('appearanceWrap'),
    colorPickerButton: document.getElementById('colorPickerButton'),
    colorPreview: document.getElementById('colorPreview'),
    siteColorPicker: document.getElementById('siteColorPicker'),
    appearancePopover: document.getElementById('appearancePopover'),
    appearanceCloseBtn: document.getElementById('appearanceCloseBtn'),
    themeDarkBtn: document.getElementById('themeDarkBtn'),
    themeLightBtn: document.getElementById('themeLightBtn'),
    appearanceSwatches: document.getElementById('appearanceSwatches'),
    appearanceCustomColorBtn: document.getElementById('appearanceCustomColorBtn'),
    resetColorButton: document.getElementById('resetColorButton'),
    clockPauseButton: document.getElementById('clockPauseButton'),
    pausasPanel: document.getElementById('kitPausasPanel')
  };

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
    if (!/^[0-9a-f]{6}$/i.test(full)) return null;
    const n = parseInt(full, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function applyCustomColor(hex, save = true) {
    const rgb = hexToRgb(hex);
    if (!rgb) return;
    const root = document.documentElement;
    const { r, g, b } = rgb;

    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const readable = lum < 0.45
      ? `rgb(${Math.min(255, r + 80)}, ${Math.min(255, g + 80)}, ${Math.min(255, b + 80)})`
      : hex;
    const lightReadable = lum > 0.62
      ? `rgb(${Math.max(0, Math.round(r * 0.58))}, ${Math.max(0, Math.round(g * 0.58))}, ${Math.max(0, Math.round(b * 0.58))})`
      : hex;

    root.style.setProperty('--user-color', hex);
    root.style.setProperty('--user-color-soft', `rgba(${r}, ${g}, ${b}, .14)`);
    root.style.setProperty('--user-color-border', `rgba(${r}, ${g}, ${b}, .34)`);
    root.style.setProperty('--user-color-border-strong', `rgba(${r}, ${g}, ${b}, .60)`);
    root.style.setProperty('--user-color-glow', `rgba(${r}, ${g}, ${b}, .22)`);
    root.style.setProperty('--user-color-readable', readable);
    root.style.setProperty('--user-color-light-readable', lightReadable);
    document.body.classList.add('user-color-active');

    if (els.colorPreview) els.colorPreview.style.backgroundColor = hex;
    if (els.siteColorPicker) els.siteColorPicker.value = hex;
    els.resetColorButton?.classList.remove('d-none');

    els.appearanceSwatches?.querySelectorAll('.appearance-swatch').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.color?.toLowerCase() === hex.toLowerCase());
    });

    if (save) {
      try { localStorage.setItem(COLOR_STORAGE_KEY, hex); } catch {}
    }
  }

  function resetCustomColor() {
    const root = document.documentElement;
    document.body.classList.remove('user-color-active');
    [
      '--user-color', '--user-color-soft', '--user-color-border',
      '--user-color-border-strong', '--user-color-glow',
      '--user-color-readable', '--user-color-light-readable'
    ].forEach(prop => root.style.removeProperty(prop));
    if (els.colorPreview) els.colorPreview.style.backgroundColor = DEFAULT_COLOR;
    if (els.siteColorPicker) els.siteColorPicker.value = DEFAULT_COLOR;
    els.resetColorButton?.classList.add('d-none');
    els.appearanceSwatches?.querySelectorAll('.appearance-swatch').forEach(btn => btn.classList.remove('active'));
    try { localStorage.removeItem(COLOR_STORAGE_KEY); } catch {}
  }

  function applyThemeMode(mode, save = true) {
    const isLight = mode === 'light';
    document.documentElement.classList.toggle('light-mode', isLight);
    els.themeDarkBtn?.classList.toggle('active', !isLight);
    els.themeDarkBtn?.setAttribute('aria-pressed', String(!isLight));
    els.themeLightBtn?.classList.toggle('active', isLight);
    els.themeLightBtn?.setAttribute('aria-pressed', String(isLight));
    if (els.metaThemeColor) {
      els.metaThemeColor.setAttribute('content', isLight ? '#f8fafc' : '#0f172a');
    }
    if (save) {
      try { localStorage.setItem(THEME_STORAGE_KEY, isLight ? 'light' : 'dark'); } catch {}
    }
  }

  function setAppearanceOpen(open) {
    if (!els.appearancePopover) return;
    els.appearancePopover.classList.toggle('show', open);
    els.appearancePopover.setAttribute('aria-hidden', String(!open));
    els.colorPickerButton?.setAttribute('aria-expanded', String(open));
  }

  // Monta paleta de cores
  if (els.appearanceSwatches) {
    PRESET_COLORS.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'appearance-swatch';
      btn.dataset.color = item.hex;
      btn.title = item.name;
      btn.setAttribute('aria-label', item.name);
      btn.style.backgroundColor = item.hex;
      btn.addEventListener('click', () => applyCustomColor(item.hex, true));
      els.appearanceSwatches.append(btn);
    });
  }

  els.colorPickerButton?.addEventListener('click', event => {
    event.stopPropagation();
    const isOpen = Boolean(els.appearancePopover?.classList.contains('show'));
    setAppearanceOpen(!isOpen);
  });

  els.appearanceCloseBtn?.addEventListener('click', () => setAppearanceOpen(false));
  els.themeDarkBtn?.addEventListener('click', () => applyThemeMode('dark', true));
  els.themeLightBtn?.addEventListener('click', () => applyThemeMode('light', true));
  els.appearanceCustomColorBtn?.addEventListener('click', () => els.siteColorPicker?.click());
  els.siteColorPicker?.addEventListener('input', event => applyCustomColor(event.target.value, true));
  els.resetColorButton?.addEventListener('click', resetCustomColor);

  document.addEventListener('click', event => {
    if (!els.appearancePopover?.classList.contains('show')) return;
    if (els.appearanceWrap && !els.appearanceWrap.contains(event.target)) {
      setAppearanceOpen(false);
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && els.appearancePopover?.classList.contains('show')) {
      setAppearanceOpen(false);
    }
  });

  els.clockPauseButton?.addEventListener('click', () => {
    els.pausasPanel?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Inicialização de tema e cor salvos
  let savedTheme = 'dark';
  let savedColor = '';
  try {
    savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
    savedColor = localStorage.getItem(COLOR_STORAGE_KEY) || '';
  } catch {}
  applyThemeMode(savedTheme, false);
  if (savedColor) applyCustomColor(savedColor, false);
})();
