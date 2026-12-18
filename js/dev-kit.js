/**
 * CENTRAL DO DESENVOLVEDOR — KIT DO ATENDENTE
 * Abre com Konami Code: ↑ ↑ ↓ ↓ ← → ← → B A
 */
(() => {
  'use strict';

  const backdrop = document.getElementById('devBackdrop');
  const panel = document.getElementById('devPanel');
  const closeBtn = document.getElementById('devClose');
  const logEl = document.getElementById('devLog');

  if (!panel || !backdrop) return;

  const els = {
    savedCount: document.getElementById('devKitSavedCount'),
    draftsFilled: document.getElementById('devKitDraftsFilled'),
    pausesEnabled: document.getElementById('devKitPausesEnabled'),
    pipStatus: document.getElementById('devKitPipStatus'),
    browser: document.getElementById('devKitBrowser'),
    viewport: document.getElementById('devKitViewport'),
    downloadSpeakBtn: document.getElementById('devDownloadSpeakBtn'),
    backupBtn: document.getElementById('devBackupNotesBtn'),
    simStartBtn: document.getElementById('devSimPauseStart'),
    simEndBtn: document.getElementById('devSimPauseEnd'),
    simShiftBtn: document.getElementById('devSimShiftEnd'),
    reloadBtn: document.getElementById('devKitReload'),
    resetThemeBtn: document.getElementById('devKitResetTheme')
  };

  function log(msg) {
    if (!logEl) return;
    const t = new Date().toLocaleTimeString('pt-BR');
    logEl.textContent = `[${t}] ${msg}\n${logEl.textContent}`.slice(0, 2200);
  }

  function detectBrowser() {
    const ua = navigator.userAgent || '';
    if (ua.includes('Edg/')) return 'Microsoft Edge';
    if (ua.includes('OPR/') || ua.includes('Opera')) return 'Opera';
    if (ua.includes('Firefox/')) return 'Firefox';
    if (ua.includes('Chrome/')) return 'Chrome';
    if (ua.includes('Safari/')) return 'Safari';
    return 'Navegador';
  }

  function updateMetrics() {
    let saved = 0;
    let filledDrafts = 0;
    try {
      const notes = JSON.parse(localStorage.getItem('buscador-notes-v1') || 'null');
      if (notes) {
        saved = Array.isArray(notes.items) ? notes.items.length : 0;
        if (Array.isArray(notes.drafts)) {
          filledDrafts = notes.drafts.filter(d => d && (d.label?.trim() || d.text?.trim())).length;
        }
      }
    } catch {}

    let enabledPauses = 0;
    try {
      const pausas = JSON.parse(localStorage.getItem('buscador-pausas-v1') || 'null');
      if (pausas && Array.isArray(pausas.pauses)) {
        enabledPauses = pausas.pauses.filter(p => p && p.enabled).length;
        if (pausas.shiftEnd?.enabled) enabledPauses += 1;
      }
    } catch {}

    const inPip = Boolean(window.BuscadorNotas?.getPipWindow?.());

    if (els.savedCount) els.savedCount.textContent = String(saved);
    if (els.draftsFilled) els.draftsFilled.textContent = `${filledDrafts} / 3`;
    if (els.pausesEnabled) els.pausesEnabled.textContent = String(enabledPauses);
    if (els.pipStatus) els.pipStatus.textContent = inPip ? 'Ativo' : 'Fechado';
    if (els.browser) els.browser.textContent = detectBrowser();
    if (els.viewport) els.viewport.textContent = `${window.innerWidth} × ${window.innerHeight}`;
  }

  function openPanel() {
    updateMetrics();
    backdrop.classList.add('show');
    panel.classList.add('show');
    panel.focus();
    log('Central do Desenvolvedor aberta.');
  }

  function closePanel() {
    backdrop.classList.remove('show');
    panel.classList.remove('show');
  }

  closeBtn?.addEventListener('click', closePanel);
  backdrop.addEventListener('click', closePanel);

  els.downloadSpeakBtn?.addEventListener('click', () => {
    log('Download iniciado: Kit-do-Atendente-Speak.html (versão offline).');
  });

  els.backupBtn?.addEventListener('click', () => {
    document.getElementById('notesExportBtn')?.click();
    log('Backup .txt das notas exportado.');
  });

  els.simStartBtn?.addEventListener('click', () => {
    closePanel();
    window.BuscadorPausas?.triggerTestAlarm?.('start');
    log('Alarme simulado: Colocar Pausa 1.');
  });

  els.simEndBtn?.addEventListener('click', () => {
    closePanel();
    window.BuscadorPausas?.triggerTestAlarm?.('end');
    log('Alarme simulado: Tirar Pausa 1.');
  });

  els.simShiftBtn?.addEventListener('click', () => {
    closePanel();
    window.BuscadorPausas?.triggerTestAlarm?.('shiftEnd');
    log('Alarme simulado: Fim do Expediente.');
  });

  els.reloadBtn?.addEventListener('click', () => location.reload());

  els.resetThemeBtn?.addEventListener('click', () => {
    document.getElementById('themeDarkBtn')?.click();
    document.getElementById('resetColorButton')?.click();
    log('Tema escuro e cor padrão restaurados.');
  });

  // Konami Code: ↑ ↑ ↓ ↓ ← → ← → B A
  const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let position = 0;

  document.addEventListener('keydown', event => {
    if (panel.classList.contains('show') && event.key === 'Escape') {
      closePanel();
      return;
    }
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    position = key === konami[position] ? position + 1 : (key === konami[0] ? 1 : 0);
    if (position === konami.length) {
      openPanel();
      position = 0;
    }
  });

  window.addEventListener('resize', () => {
    if (panel.classList.contains('show')) updateMetrics();
  });
})();
