(() => {
  'use strict';

  const STORAGE_KEY = 'buscador-notes-v1';
  const UI_STORAGE_KEY = 'buscador-notes-ui-v1';
  const CLIENT_COUNT = 3;

  const els = {
    toggleBtn: document.getElementById('notesToggleButton'),
    countBadge: document.getElementById('notesCountBadge'),
    widget: document.getElementById('notesWidget'),
    head: document.getElementById('notesHead'),
    headLabel: document.getElementById('notesHeadLabel'),
    quickCopyBtn: document.getElementById('notesQuickCopyBtn'),
    wakeBtn: document.getElementById('notesWakeBtn'),
    pipBtn: document.getElementById('notesPipBtn'),
    minBtn: document.getElementById('notesMinBtn'),
    closeBtn: document.getElementById('notesCloseBtn'),
    pipClockBar: document.getElementById('notesPipClockBar'),
    pipClockTime: document.getElementById('notesPipClockTime'),
    pipClockDate: document.getElementById('notesPipClockDate'),
    pipClockHint: document.getElementById('notesPipClockHint'),
    pipClockExpandBtn: document.getElementById('notesPipClockExpandBtn'),
    pipCollapseBtn: document.getElementById('notesPipCollapseBtn'),
    pipAlarmBar: document.getElementById('notesPipAlarmBar'),
    pipAlarmIcon: document.getElementById('notesPipAlarmIcon'),
    pipAlarmTitle: document.getElementById('notesPipAlarmTitle'),
    pipAlarmSnoozeBtn: document.getElementById('notesPipAlarmSnoozeBtn'),
    pipAlarmOkBtn: document.getElementById('notesPipAlarmOkBtn'),
    pipMiniBar: document.getElementById('notesPipMiniBar'),
    pipMiniExpandArea: document.getElementById('notesPipMiniExpandArea'),
    pipMiniDot: document.getElementById('notesPipMiniDot'),
    pipMiniLabel: document.getElementById('notesPipMiniLabel'),
    pipMiniCopyBtn: document.getElementById('notesPipMiniCopyBtn'),
    pipMiniWakeBtn: document.getElementById('notesPipMiniWakeBtn'),
    pipMiniExpandBtn: document.getElementById('notesPipMiniExpandBtn'),

    tabDraftBtn: document.getElementById('notesTabDraft'),
    tabSavedBtn: document.getElementById('notesTabSaved'),
    tabToolsBtn: document.getElementById('notesTabTools'),
    tabSavedCount: document.getElementById('notesTabSavedCount'),
    paneDraft: document.getElementById('notesPaneDraft'),
    paneSaved: document.getElementById('notesPaneSaved'),
    paneTools: document.getElementById('notesPaneTools'),

    varChips: Array.from(document.querySelectorAll('.notes-var-chip')),
    numInput: document.getElementById('notesNumInput'),
    numPasteBtn: document.getElementById('notesNumPasteBtn'),
    numClearBtn: document.getElementById('notesNumClearBtn'),
    numAutoCopy: document.getElementById('notesNumAutoCopy'),
    numEmpty: document.getElementById('notesNumEmpty'),
    numResultWrap: document.getElementById('notesNumResultWrap'),
    numBadges: document.getElementById('notesNumBadges'),
    numCleanVal: document.getElementById('notesNumCleanVal'),
    numCopyCleanBtn: document.getElementById('notesNumCopyCleanBtn'),
    numFormattedCard: document.getElementById('notesNumFormattedCard'),
    numFormattedLabel: document.getElementById('notesNumFormattedLabel'),
    numFormattedVal: document.getElementById('notesNumFormattedVal'),
    numCopyFormattedBtn: document.getElementById('notesNumCopyFormattedBtn'),
    numNoDddCard: document.getElementById('notesNumNoDddCard'),
    numNoDddLabel: document.getElementById('notesNumNoDddLabel'),
    numNoDddVal: document.getElementById('notesNumNoDddVal'),
    numCopyNoDddBtn: document.getElementById('notesNumCopyNoDddBtn'),
    numRecentWrap: document.getElementById('notesNumRecentWrap'),
    numRecentList: document.getElementById('notesNumRecentList'),

    clientTabs: Array.from(document.querySelectorAll('.notes-client-tab')),
    clientLabel: document.getElementById('notesClientLabel'),
    clientLabelCopyBtn: document.getElementById('notesClientLabelCopyBtn'),
    draftTextarea: document.getElementById('notesDraftTextarea'),
    draftChars: document.getElementById('notesDraftChars'),
    draftCopyBtn: document.getElementById('notesDraftCopyBtn'),
    draftPromoteBtn: document.getElementById('notesDraftPromoteBtn'),
    draftClearBtn: document.getElementById('notesDraftClearBtn'),

    savedSearch: document.getElementById('notesSavedSearch'),
    newNoteBtn: document.getElementById('notesNewBtn'),
    editorCard: document.getElementById('notesEditorCard'),
    editorTitle: document.getElementById('notesEditorTitle'),
    editorBody: document.getElementById('notesEditorBody'),
    editorCancelBtn: document.getElementById('notesEditorCancelBtn'),
    editorSaveBtn: document.getElementById('notesEditorSaveBtn'),
    savedList: document.getElementById('notesSavedList'),

    saveStatusText: document.getElementById('notesSaveStatusText'),
    exportBtn: document.getElementById('notesExportBtn'),
    importBtn: document.getElementById('notesImportBtn'),
    importInput: document.getElementById('notesImportInput'),
    dockedPlaceholder: document.getElementById('notesDockedPlaceholder'),
    bringBackBtn: document.getElementById('notesBringBackBtn')
  };

  if (!els.widget || !els.toggleBtn) return;

  const isDockedMode = els.widget.dataset.mode === 'docked';

  const PIP_DEFAULT_WIDTH = 376;
  const PIP_DEFAULT_HEIGHT_WITH_CLOCK = 548;
  const PIP_DEFAULT_HEIGHT_NO_CLOCK = 500;
  const PIP_COLLAPSED_INNER_HEIGHT = 52;

  let state = loadState();
  let ui = loadUIState();
  let editingId = null;
  let clearConfirmPending = false;
  let clearConfirmTimer = null;
  let saveFeedbackTimer = null;
  let pipWindow = null;
  let pipThemeObserver = null;
  let pipCollapsed = false;
  let pipClockVisible = false;
  let pipAlarmState = null;
  let pipSavedInnerSize = null;
  let pipResizeGuardUntil = 0;
  const widgetHomeParent = els.widget.parentElement;
  const widgetHomeAnchor = document.createComment('notes-widget-home');
  widgetHomeParent?.insertBefore(widgetHomeAnchor, els.widget);

  function createEmptyDrafts() {
    return Array.from({ length: CLIENT_COUNT }, () => ({ label: '', text: '' }));
  }

  function loadState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (parsed && typeof parsed === 'object') {
        const drafts = createEmptyDrafts();
        if (Array.isArray(parsed.drafts)) {
          for (let i = 0; i < CLIENT_COUNT; i += 1) {
            const d = parsed.drafts[i];
            if (d && typeof d === 'object') {
              drafts[i] = {
                label: typeof d.label === 'string' ? d.label.slice(0, 60) : '',
                text: typeof d.text === 'string' ? d.text : ''
              };
            }
          }
        } else if (typeof parsed.draft === 'string' && parsed.draft) {
          // Migra rascunho único antigo para o Cliente 1 sem perder nada
          drafts[0].text = parsed.draft;
        }

        return {
          drafts,
          items: Array.isArray(parsed.items)
            ? parsed.items
              .filter(item => item && typeof item.text === 'string')
              .map(item => ({
                id: String(item.id || makeId()),
                title: String(item.title || 'Sem título').slice(0, 80),
                text: String(item.text),
                pinned: Boolean(item.pinned),
                updatedAt: Number(item.updatedAt) || Date.now()
              }))
            : []
        };
      }
    } catch {}
    return { drafts: createEmptyDrafts(), items: [] };
  }

  function loadUIState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(UI_STORAGE_KEY) || 'null');
      if (parsed && typeof parsed === 'object') {
        const activeClient = Number.isInteger(parsed.activeClient) && parsed.activeClient >= 0 && parsed.activeClient < CLIENT_COUNT
          ? parsed.activeClient
          : 0;
        return {
          open: Boolean(parsed.open),
          minimized: Boolean(parsed.minimized),
          tab: ['saved', 'tools'].includes(parsed.tab) ? parsed.tab : 'draft',
          activeClient,
          left: typeof parsed.left === 'number' ? parsed.left : null,
          top: typeof parsed.top === 'number' ? parsed.top : null
        };
      }
    } catch {}
    return { open: false, minimized: false, tab: 'draft', activeClient: 0, left: null, top: null };
  }

  function getActiveDraft() {
    const idx = Math.max(0, Math.min(CLIENT_COUNT - 1, ui.activeClient || 0));
    if (!state.drafts[idx]) state.drafts[idx] = { label: '', text: '' };
    return state.drafts[idx];
  }

  function getActiveDraftCombinedText() {
    const d = getActiveDraft();
    const label = d.label.trim();
    const text = d.text.trim();
    if (label && text) return `${label}\n${text}`;
    return text || label;
  }

  function flashStatus(message) {
    if (!els.saveStatusText) return;
    els.saveStatusText.textContent = message;
    clearTimeout(saveFeedbackTimer);
    saveFeedbackTimer = setTimeout(() => {
      if (els.saveStatusText) {
        els.saveStatusText.textContent = pipWindow ? 'Sempre no topo • Salvo' : 'Salvo neste navegador';
      }
    }, 1800);
  }

  function persistState(feedback = 'Salvo agora') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      flashStatus(feedback);
    } catch {
      if (els.saveStatusText) els.saveStatusText.textContent = 'Armazenamento local cheio';
    }
  }

  function persistUI() {
    try {
      localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(ui));
    } catch {}
  }

  function makeId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function showToast(message) {
    const toastEl = document.getElementById('appToast');
    const msgEl = document.getElementById('toastMessage');
    if (toastEl && msgEl && window.bootstrap?.Toast) {
      msgEl.textContent = message;
      window.bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 2000 }).show();
    }
  }

  async function copyToClipboard(text, successMsg = 'Texto copiado!') {
    const content = String(text || '');
    if (!content.trim()) {
      showToast('Nada para copiar.');
      flashStatus('Nada para copiar');
      return false;
    }
    const activeWin = (pipWindow && !pipWindow.closed) ? pipWindow : window;
    const activeDoc = activeWin.document;
    try {
      await activeWin.navigator.clipboard.writeText(content);
      showToast(successMsg);
      flashStatus('Copiado ✓');
      return true;
    } catch {
      try {
        const helper = activeDoc.createElement('textarea');
        helper.value = content;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        activeDoc.body.append(helper);
        helper.select();
        activeDoc.execCommand('copy');
        helper.remove();
        showToast(successMsg);
        flashStatus('Copiado ✓');
        return true;
      } catch {
        showToast('Não foi possível copiar automaticamente.');
        flashStatus('Falha ao copiar');
        return false;
      }
    }
  }

  function normalizeText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function clampPosition(left, top) {
    const rect = els.widget.getBoundingClientRect();
    const w = rect.width || 340;
    const h = rect.height || 64;
    const maxLeft = Math.max(8, window.innerWidth - w - 8);
    const maxTop = Math.max(8, window.innerHeight - h - 8);
    return {
      left: Math.min(Math.max(8, left), maxLeft),
      top: Math.min(Math.max(8, top), maxTop)
    };
  }

  function applySavedPosition() {
    if (typeof ui.left === 'number' && typeof ui.top === 'number') {
      const clamped = clampPosition(ui.left, ui.top);
      els.widget.style.left = `${clamped.left}px`;
      els.widget.style.top = `${clamped.top}px`;
      els.widget.style.right = 'auto';
      els.widget.style.bottom = 'auto';
      ui.left = clamped.left;
      ui.top = clamped.top;
    } else {
      els.widget.style.left = '';
      els.widget.style.top = '';
      els.widget.style.right = '';
      els.widget.style.bottom = '';
    }
  }

  function resetClearConfirm() {
    clearConfirmPending = false;
    clearTimeout(clearConfirmTimer);
    if (els.draftClearBtn) {
      els.draftClearBtn.innerHTML = '<i class="bi bi-eraser" aria-hidden="true"></i> Limpar';
    }
  }

  function renderClientTabs() {
    const idx = ui.activeClient || 0;
    els.paneDraft?.setAttribute('data-active-client', String(idx));

    els.clientTabs.forEach((btn, i) => {
      const slot = state.drafts[i] || { label: '', text: '' };
      const hasContent = Boolean(slot.label.trim() || slot.text.trim());
      const isActive = i === idx;
      btn.classList.toggle('active', isActive);
      btn.classList.toggle('has-content', hasContent);
      btn.setAttribute('aria-selected', String(isActive));

      const nameEl = btn.querySelector('.client-tab-name');
      if (nameEl) {
        const cleanLabel = slot.label.trim();
        nameEl.textContent = cleanLabel || `Cliente ${i + 1}`;
      }
    });

    const active = getActiveDraft();
    if (els.clientLabel && els.clientLabel.value !== active.label) {
      els.clientLabel.value = active.label;
    }
    if (els.draftTextarea) {
      if (els.draftTextarea.value !== active.text) {
        els.draftTextarea.value = active.text;
      }
      const slotName = active.label.trim() || `Cliente ${idx + 1}`;
      els.draftTextarea.placeholder = `Anote protocolo, UC, resumo do atendimento (${slotName})... Tudo salva automaticamente.`;
    }
  }

  function setActiveClient(index, focusInput = false) {
    const next = Math.max(0, Math.min(CLIENT_COUNT - 1, Number(index) || 0));
    ui.activeClient = next;
    resetClearConfirm();
    renderClientTabs();
    updateCountersAndHeader();
    persistUI();
    if (focusInput) {
      els.draftTextarea?.focus();
    }
  }

  function updateCountersAndHeader() {
    const savedCount = state.items.length;
    const filledClientsCount = state.drafts.filter(d => d.label.trim() || d.text.trim()).length;
    const totalCount = savedCount + filledClientsCount;
    const active = getActiveDraft();

    if (els.countBadge) {
      els.countBadge.textContent = String(totalCount);
      els.countBadge.classList.toggle('d-none', totalCount === 0);
    }
    if (els.tabSavedCount) {
      els.tabSavedCount.textContent = String(savedCount);
    }
    if (els.draftChars) {
      const len = active.text.length;
      els.draftChars.textContent = len === 1 ? '1 caractere' : `${len} caracteres`;
    }
    if (els.headLabel) {
      if (ui.minimized) {
        const label = active.label.trim();
        const firstLine = label || active.text.trim().split(/\r?\n/)[0] || '';
        const preview = firstLine
          ? `C${ui.activeClient + 1}: ${firstLine.length > 18 ? `${firstLine.slice(0, 18)}…` : firstLine}`
          : (savedCount > 0 ? `${savedCount} ${savedCount === 1 ? 'texto salvo' : 'textos salvos'}` : 'Notas rápidas');
        els.headLabel.textContent = preview;
      } else {
        els.headLabel.textContent = 'Notas rápidas';
      }
    }
    updatePipMiniBarPreview();
  }

  function updatePipMiniBarPreview() {
    const idx = Math.max(0, Math.min(CLIENT_COUNT - 1, ui.activeClient || 0));
    const active = getActiveDraft();
    if (els.pipMiniDot) {
      els.pipMiniDot.className = `client-dot client-dot-${idx}`;
    }
    if (els.pipMiniLabel) {
      const label = active.label.trim();
      const firstLine = label || active.text.trim().split(/\r?\n/)[0] || '';
      if (firstLine) {
        els.pipMiniLabel.textContent = `C${idx + 1} • ${firstLine}`;
      } else {
        els.pipMiniLabel.textContent = `Notas • Cliente ${idx + 1}`;
      }
    }
  }

  function syncPipCollapsedUI() {
    const inPip = Boolean(pipWindow && !pipWindow.closed);
    const collapsed = inPip && pipCollapsed;
    const ringing = Boolean(inPip && pipAlarmState?.active);
    els.widget.classList.toggle('pip-collapsed', collapsed);
    els.widget.classList.toggle('pip-alarm-ringing', ringing);
    if (els.pipAlarmBar) {
      els.pipAlarmBar.classList.toggle('d-none', !ringing);
      els.pipAlarmBar.classList.toggle('mode-end', Boolean(pipAlarmState?.isEnd));
      if (ringing) {
        if (els.pipAlarmIcon) els.pipAlarmIcon.textContent = pipAlarmState.icon || '🔔';
        if (els.pipAlarmTitle) els.pipAlarmTitle.textContent = pipAlarmState.shortTitle || pipAlarmState.title || 'Hora da Pausa!';
      }
    }
    if (els.pipMiniBar) {
      els.pipMiniBar.classList.toggle('d-none', !(collapsed && !pipClockVisible && !ringing));
    }
    updatePipMiniBarPreview();
  }

  function setAlarmBanner(alarmInfo) {
    pipAlarmState = alarmInfo && alarmInfo.active ? alarmInfo : null;
    syncPipCollapsedUI();
  }

  function setPipCollapsed(collapsed, triggerResize = true) {
    if (!pipWindow || pipWindow.closed) return;
    const next = Boolean(collapsed);

    const curInnerW = pipWindow.innerWidth || PIP_DEFAULT_WIDTH;
    const curInnerH = pipWindow.innerHeight || (pipClockVisible ? PIP_DEFAULT_HEIGHT_WITH_CLOCK : PIP_DEFAULT_HEIGHT_NO_CLOCK);
    const frameW = Math.max(0, (pipWindow.outerWidth || curInnerW) - curInnerW);
    const frameH = Math.max(0, (pipWindow.outerHeight || curInnerH) - curInnerH);

    if (next && !pipCollapsed && curInnerH >= 150) {
      pipSavedInnerSize = {
        width: Math.max(280, curInnerW),
        height: Math.max(360, curInnerH)
      };
    }

    pipCollapsed = next;
    syncPipCollapsedUI();

    if (!triggerResize) return;

    try {
      pipResizeGuardUntil = Date.now() + 450;
      if (next) {
        const targetOuterW = Math.round(curInnerW + frameW);
        const targetOuterH = Math.round(PIP_COLLAPSED_INNER_HEIGHT + frameH);
        pipWindow.resizeTo(targetOuterW, targetOuterH);
      } else {
        const fallbackH = pipClockVisible ? PIP_DEFAULT_HEIGHT_WITH_CLOCK : PIP_DEFAULT_HEIGHT_NO_CLOCK;
        const targetInnerW = pipSavedInnerSize?.width || curInnerW || PIP_DEFAULT_WIDTH;
        const targetInnerH = Math.max(380, pipSavedInnerSize?.height || fallbackH);
        const targetOuterW = Math.round(targetInnerW + frameW);
        const targetOuterH = Math.round(targetInnerH + frameH);
        pipWindow.resizeTo(targetOuterW, targetOuterH);
      }
    } catch {}
  }

  function setTab(tab) {
    ui.tab = ['saved', 'tools'].includes(tab) ? tab : 'draft';
    const isDraft = ui.tab === 'draft';
    const isSaved = ui.tab === 'saved';
    const isTools = ui.tab === 'tools';
    els.tabDraftBtn?.classList.toggle('active', isDraft);
    els.tabDraftBtn?.setAttribute('aria-selected', String(isDraft));
    els.tabSavedBtn?.classList.toggle('active', isSaved);
    els.tabSavedBtn?.setAttribute('aria-selected', String(isSaved));
    els.tabToolsBtn?.classList.toggle('active', isTools);
    els.tabToolsBtn?.setAttribute('aria-selected', String(isTools));
    els.paneDraft?.classList.toggle('d-none', !isDraft);
    els.paneSaved?.classList.toggle('d-none', !isSaved);
    els.paneTools?.classList.toggle('d-none', !isTools);
    persistUI();
  }

  // --- Variáveis automáticas nos Textos Salvos ({saudacao}, {cliente}, {data}, {hora}) ---
  const DYNAMIC_VAR_REGEX = /\{(sauda[cç][aã]o|cliente|data|hora)\}/i;

  function getGreetingForNow() {
    const h = new Date().getHours();
    if (h >= 5 && h < 12) return 'bom dia';
    if (h >= 12 && h < 18) return 'boa tarde';
    return 'boa noite';
  }

  function getActiveClientNameForVar() {
    const raw = (getActiveDraft().label || '').trim();
    if (!raw) return '';
    // Se escreveu "Maria Silva - UC 12345", pega apenas "Maria Silva"
    const part = raw.split(/\s+[-|/]\s+/)[0].trim();
    return part || raw;
  }

  function resolveDynamicVariables(text) {
    const raw = String(text || '');
    if (!DYNAMIC_VAR_REGEX.test(raw)) return raw;

    const now = new Date();
    const greetingLower = getGreetingForNow();
    const greetingCap = greetingLower.charAt(0).toUpperCase() + greetingLower.slice(1);
    const clientName = getActiveClientNameForVar();
    const dateStr = now.toLocaleDateString('pt-BR');
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    let result = raw.replace(/\{(sauda[cç][aã]o)\}/gi, (match, _grp, offset, full) => {
      const explicitUpper = match.charAt(1) === match.charAt(1).toUpperCase() && match.charAt(1) !== match.charAt(1).toLowerCase();
      const before = full.slice(0, offset);
      const isSentenceStart = offset === 0 || /(?:^|[\n.!?]\s*)$/.test(before);
      return (explicitUpper || isSentenceStart) ? greetingCap : greetingLower;
    });

    if (clientName) {
      result = result.replace(/\{cliente\}/gi, clientName);
    } else {
      // Remove {cliente} sem deixar espaços duplos ou vírgulas sobrando
      result = result
        .replace(/,\s*\{cliente\}/gi, '')
        .replace(/\s+\{cliente\}/gi, '')
        .replace(/\{cliente\}\s*,?/gi, '');
    }

    result = result
      .replace(/\{data\}/gi, dateStr)
      .replace(/\{hora\}/gi, timeStr)
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/ ([,.!?])/g, '$1');

    return result.trim();
  }

  function insertVarIntoEditor(token) {
    const area = els.editorBody;
    if (!area) return;
    const start = typeof area.selectionStart === 'number' ? area.selectionStart : area.value.length;
    const end = typeof area.selectionEnd === 'number' ? area.selectionEnd : area.value.length;
    const before = area.value.slice(0, start);
    const after = area.value.slice(end);
    area.value = `${before}${token}${after}`;
    const cursor = start + token.length;
    area.focus();
    try { area.setSelectionRange(cursor, cursor); } catch {}
  }

  // --- Limpador / Formatador de CPF, CNPJ, UC, CEP e Telefone ---
  const numRecentHistory = [];
  let lastNumResult = null;

  function isValidCPF(digits) {
    if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i += 1) sum += Number(digits[i]) * (10 - i);
    let check1 = (sum * 10) % 11;
    if (check1 === 10) check1 = 0;
    if (check1 !== Number(digits[9])) return false;

    sum = 0;
    for (let i = 0; i < 10; i += 1) sum += Number(digits[i]) * (11 - i);
    let check2 = (sum * 10) % 11;
    if (check2 === 10) check2 = 0;
    return check2 === Number(digits[10]);
  }

  function isValidCNPJ(digits) {
    if (!/^\d{14}$/.test(digits) || /^(\d)\1{13}$/.test(digits)) return false;
    const calc = (base, weights) => {
      let sum = 0;
      for (let i = 0; i < weights.length; i += 1) sum += Number(base[i]) * weights[i];
      const rem = sum % 11;
      return rem < 2 ? 0 : 11 - rem;
    };
    const d1 = calc(digits, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    const d2 = calc(digits, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    return d1 === Number(digits[12]) && d2 === Number(digits[13]);
  }

  function isLikelyBrazilianDDD(twoDigits) {
    const ddd = Number(twoDigits);
    return ddd >= 11 && ddd <= 99 && twoDigits[1] !== '0';
  }

  function analyzeNumberInput(rawValue) {
    const raw = String(rawValue || '').trim();
    const digits = raw.replace(/\D/g, '');
    if (!digits) return null;

    // Telefone com DDI +55 (12 ou 13 dígitos)
    if ((digits.length === 13 || digits.length === 12) && digits.startsWith('55') && isLikelyBrazilianDDD(digits.slice(2, 4))) {
      const local = digits.slice(2);
      const isCell = local.length === 11;
      const formatted = isCell
        ? `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`
        : `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
      return {
        kind: isCell ? 'Celular (+55)' : 'Telefone (+55)',
        clean: local,
        formatted,
        formattedLabel: 'Formatado (sem +55)',
        noDdd: local.slice(2),
        ddd: local.slice(0, 2),
        validity: null,
        digitCount: local.length
      };
    }

    if (digits.length === 14) {
      const valid = isValidCNPJ(digits);
      return {
        kind: 'CNPJ',
        clean: digits,
        formatted: `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`,
        formattedLabel: 'CNPJ formatado',
        noDdd: null,
        ddd: null,
        validity: valid ? 'valid' : 'invalid',
        digitCount: 14
      };
    }

    if (digits.length === 11) {
      const cpfValid = isValidCPF(digits);
      const looksLikePhone = /[()]/.test(raw) || (!cpfValid && isLikelyBrazilianDDD(digits.slice(0, 2)) && digits[2] === '9');
      if (looksLikePhone && !cpfValid) {
        return {
          kind: 'Celular',
          clean: digits,
          formatted: `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`,
          formattedLabel: 'Celular formatado',
          noDdd: digits.slice(2),
          ddd: digits.slice(0, 2),
          validity: null,
          digitCount: 11
        };
      }
      return {
        kind: 'CPF',
        clean: digits,
        formatted: `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`,
        formattedLabel: 'CPF formatado',
        noDdd: null,
        ddd: null,
        validity: cpfValid ? 'valid' : 'invalid',
        digitCount: 11
      };
    }

    if (digits.length === 10 && isLikelyBrazilianDDD(digits.slice(0, 2)) && (/[().\- ]/.test(raw) || /^[2-9]/.test(digits[2]))) {
      return {
        kind: 'Telefone',
        clean: digits,
        formatted: `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`,
        formattedLabel: 'Telefone formatado',
        noDdd: digits.slice(2),
        ddd: digits.slice(0, 2),
        validity: null,
        digitCount: 10
      };
    }

    if (digits.length === 8 && /-/.test(raw)) {
      return {
        kind: 'CEP',
        clean: digits,
        formatted: `${digits.slice(0, 5)}-${digits.slice(5)}`,
        formattedLabel: 'CEP formatado',
        noDdd: null,
        ddd: null,
        validity: null,
        digitCount: 8
      };
    }

    return {
      kind: digits.length >= 6 && digits.length <= 10 ? 'UC / Número' : 'Número',
      clean: digits,
      formatted: digits.length === 8 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : null,
      formattedLabel: digits.length === 8 ? 'Como CEP' : 'Formatado',
      noDdd: null,
      ddd: null,
      validity: null,
      digitCount: digits.length
    };
  }

  function pushRecentNumber(entry) {
    if (!entry || !entry.clean) return;
    const idx = numRecentHistory.findIndex(item => item.clean === entry.clean);
    if (idx >= 0) numRecentHistory.splice(idx, 1);
    numRecentHistory.unshift({ clean: entry.clean, kind: entry.kind });
    if (numRecentHistory.length > 5) numRecentHistory.length = 5;
    renderRecentNumbers();
  }

  function renderRecentNumbers() {
    if (!els.numRecentWrap || !els.numRecentList) return;
    els.numRecentWrap.classList.toggle('d-none', numRecentHistory.length === 0);
    els.numRecentList.replaceChildren();
    numRecentHistory.forEach(item => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'num-recent-chip';
      chip.title = `Copiar ${item.clean}`;
      chip.innerHTML = `<span>${item.clean}</span><span class="num-recent-kind">${item.kind}</span>`;
      chip.addEventListener('click', () => {
        copyToClipboard(item.clean, `Copiado: ${item.clean}`);
      });
      els.numRecentList.append(chip);
    });
  }

  function renderNumberTool(rawValue, autoCopyIfEnabled = false) {
    const hasRaw = Boolean(String(rawValue || '').trim());
    els.numClearBtn?.classList.toggle('d-none', !hasRaw);

    const parsed = analyzeNumberInput(rawValue);
    lastNumResult = parsed;

    if (!parsed) {
      els.numEmpty?.classList.remove('d-none');
      els.numResultWrap?.classList.add('d-none');
      return;
    }

    els.numEmpty?.classList.add('d-none');
    els.numResultWrap?.classList.remove('d-none');

    if (els.numBadges) {
      const badges = [
        `<span class="num-badge">${parsed.kind} • ${parsed.digitCount} dígitos</span>`
      ];
      if (parsed.validity === 'valid') {
        badges.push('<span class="num-badge valid"><i class="bi bi-check-circle-fill" aria-hidden="true"></i> Válido</span>');
      } else if (parsed.validity === 'invalid') {
        badges.push('<span class="num-badge invalid"><i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i> Dígito inválido</span>');
      }
      els.numBadges.innerHTML = badges.join('');
    }

    if (els.numCleanVal) els.numCleanVal.textContent = parsed.clean;
    if (els.numFormattedCard) {
      els.numFormattedCard.classList.toggle('d-none', !parsed.formatted);
    }
    if (parsed.formatted) {
      if (els.numFormattedLabel) els.numFormattedLabel.textContent = parsed.formattedLabel || 'Formatado';
      if (els.numFormattedVal) els.numFormattedVal.textContent = parsed.formatted;
    }

    if (els.numNoDddCard) {
      els.numNoDddCard.classList.toggle('d-none', !parsed.noDdd);
    }
    if (parsed.noDdd) {
      if (els.numNoDddLabel) {
        els.numNoDddLabel.textContent = parsed.ddd ? `Sem DDD (DDD ${parsed.ddd})` : 'Sem DDD (só número)';
      }
      if (els.numNoDddVal) els.numNoDddVal.textContent = parsed.noDdd;
    }

    if (autoCopyIfEnabled) {
      pushRecentNumber(parsed);
      if (els.numAutoCopy?.checked) {
        copyToClipboard(parsed.clean, `Limpo e copiado: ${parsed.clean}`);
      }
    }
  }

  function updatePipButtonUI() {
    if (!els.pipBtn) return;
    const inPip = Boolean(pipWindow && !pipWindow.closed);
    els.pipBtn.classList.toggle('active', inPip);
    if (isDockedMode && !inPip) {
      els.pipBtn.innerHTML = '<i class="bi bi-pip" aria-hidden="true"></i><span class="notes-pip-label">Destacar janela</span>';
    } else {
      els.pipBtn.innerHTML = inPip
        ? '<i class="bi bi-box-arrow-in-down-left" aria-hidden="true"></i>'
        : '<i class="bi bi-pip" aria-hidden="true"></i>';
    }
    els.pipBtn.title = inPip
      ? 'Voltar o bloco de notas para dentro do site'
      : 'Destacar janela externa (sempre no topo sobre outros apps)';
    els.pipBtn.setAttribute('aria-label', els.pipBtn.title);
    els.dockedPlaceholder?.classList.toggle('d-none', !(isDockedMode && inPip));
  }

  function syncThemeToPip() {
    if (!pipWindow || pipWindow.closed) return;
    const pipRoot = pipWindow.document.documentElement;
    pipRoot.className = document.documentElement.className;
    pipRoot.style.cssText = document.documentElement.style.cssText;
  }

  function setClockBarState(visible, snapshot = null) {
    pipClockVisible = Boolean(visible);
    if (els.pipClockBar) {
      els.pipClockBar.classList.toggle('d-none', !pipClockVisible);
      if (snapshot) {
        if (els.pipClockTime) els.pipClockTime.textContent = snapshot.timeStr || '--:--:--';
        if (els.pipClockDate) els.pipClockDate.textContent = snapshot.dateStr || '--/--';
        if (els.pipClockHint) els.pipClockHint.textContent = snapshot.pauseLine || 'Tela ativa';
        els.pipClockBar.classList.toggle('timer', Boolean(snapshot.isTimerRunning));
      }
    }
    if (els.wakeBtn) {
      els.wakeBtn.classList.toggle('is-active', pipClockVisible);
      els.wakeBtn.setAttribute('aria-pressed', String(pipClockVisible));
      els.wakeBtn.title = pipClockVisible
        ? 'Relógio + Tela ativa LIGADO (clique para desligar)'
        : 'Ligar Relógio + Tela ativa nesta janela';
    }
    syncPipCollapsedUI();
  }

  function restoreFromPiP(keepOpen = true, reopenClockIfActive = false) {
    if (pipThemeObserver) {
      pipThemeObserver.disconnect();
      pipThemeObserver = null;
    }
    const winToClose = pipWindow;
    pipWindow = null;
    pipCollapsed = false;
    pipSavedInnerSize = null;

    setClockBarState(false);
    els.widget.classList.remove('in-pip', 'pip-collapsed');
    els.pipMiniBar?.classList.add('d-none');
    if (widgetHomeParent && widgetHomeAnchor.parentNode === widgetHomeParent) {
      widgetHomeParent.insertBefore(els.widget, widgetHomeAnchor.nextSibling);
    } else {
      document.body.append(els.widget);
    }

    const willReopenClock = reopenClockIfActive && Boolean(window.BuscadorTelaAtiva?.isActive?.());
    if (willReopenClock) {
      // Substitui a janela PiP diretamente dentro do gesto de clique do usuário
      window.BuscadorTelaAtiva.onExternalPipClosed(true);
    } else {
      if (winToClose && !winToClose.closed) {
        try { winToClose.close(); } catch {}
      }
      window.BuscadorTelaAtiva?.onExternalPipClosed?.(false);
    }

    ui.open = isDockedMode ? true : keepOpen;
    if (els.saveStatusText) els.saveStatusText.textContent = 'Salvo neste navegador';
    updatePipButtonUI();
    syncWidgetVisibility();
  }

  async function openInPiP() {
    if (!('documentPictureInPicture' in window)) {
      showToast('Janela externa sempre no topo requer Google Chrome ou Microsoft Edge atualizado.');
      flashStatus('Disponível no Chrome/Edge');
      return;
    }

    if (pipWindow && !pipWindow.closed) {
      restoreFromPiP(true, true);
      return;
    }

    const hadWakeLock = Boolean(window.BuscadorTelaAtiva?.isActive?.());
    try {
      // Prepara transição sem await antes de requestWindow para preservar a ativação do clique
      if (hadWakeLock) {
        window.BuscadorTelaAtiva.prepareHandoffSync();
      }

      const win = await window.documentPictureInPicture.requestWindow({
        width: PIP_DEFAULT_WIDTH,
        height: hadWakeLock ? PIP_DEFAULT_HEIGHT_WITH_CLOCK : PIP_DEFAULT_HEIGHT_NO_CLOCK
      });
      pipWindow = win;
      pipCollapsed = false;
      pipSavedInnerSize = {
        width: PIP_DEFAULT_WIDTH,
        height: hadWakeLock ? PIP_DEFAULT_HEIGHT_WITH_CLOCK : PIP_DEFAULT_HEIGHT_NO_CLOCK
      };
      win.document.title = hadWakeLock ? 'Relógio + Notas • Buscador' : 'Notas Rápidas • Buscador';

      // Copia tema atual (claro/escuro + cor personalizada) e folhas de estilo absolutas
      syncThemeToPip();
      document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
        if (!link.href) return;
        const clone = win.document.createElement('link');
        clone.rel = 'stylesheet';
        clone.href = link.href;
        win.document.head.append(clone);
      });

      win.document.body.className = 'notes-pip-body';
      ui.open = true;
      ui.minimized = false;
      els.widget.classList.remove('minimized', 'dragging', 'pip-collapsed');
      els.pipMiniBar?.classList.add('d-none');
      els.widget.classList.add('show', 'in-pip');
      els.widget.setAttribute('aria-hidden', 'false');
      win.document.body.append(els.widget);
      window.__attachInspectionGuard?.(win.document);

      pipThemeObserver = new MutationObserver(syncThemeToPip);
      pipThemeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });

      win.addEventListener('resize', () => {
        if (pipWindow !== win || Date.now() < pipResizeGuardUntil) return;
        const h = win.innerHeight || 0;
        if (pipCollapsed && h >= 150) {
          setPipCollapsed(false, false);
        } else if (!pipCollapsed && h > 0 && h <= 86) {
          setPipCollapsed(true, false);
        } else if (!pipCollapsed && h >= 220) {
          pipSavedInnerSize = {
            width: Math.max(280, win.innerWidth || PIP_DEFAULT_WIDTH),
            height: h
          };
        }
      });

      win.addEventListener('pagehide', () => {
        if (pipWindow === win) {
          restoreFromPiP(false, false);
        }
      });

      if (hadWakeLock) {
        await window.BuscadorTelaAtiva.attachToExternalPip(win);
      } else {
        setClockBarState(false);
      }

      const activeAlarm = window.BuscadorPausas?.getActiveAlarm?.();
      if (activeAlarm) {
        setAlarmBanner(activeAlarm);
      } else {
        syncPipCollapsedUI();
      }

      els.toggleBtn.classList.add('active');
      els.toggleBtn.setAttribute('aria-expanded', 'true');
      updatePipButtonUI();
      updateCountersAndHeader();
      flashStatus(hadWakeLock ? 'Tela ativa + Notas • Salvo' : 'Sempre no topo • Salvo');
    } catch {
      showToast('Não foi possível abrir a janela externa.');
    }
  }

  function syncWidgetVisibility() {
    if (pipWindow && !pipWindow.closed) {
      updatePipButtonUI();
      updateCountersAndHeader();
      return;
    }
    if (isDockedMode) {
      ui.open = true;
      ui.minimized = false;
      els.widget.classList.add('show');
      els.widget.classList.remove('minimized');
      els.widget.setAttribute('aria-hidden', 'false');
      updatePipButtonUI();
      updateCountersAndHeader();
      return;
    }
    els.widget.classList.toggle('show', ui.open);
    els.widget.classList.toggle('minimized', ui.minimized);
    els.widget.setAttribute('aria-hidden', String(!ui.open));
    els.toggleBtn.classList.toggle('active', ui.open);
    els.toggleBtn.setAttribute('aria-expanded', String(ui.open));

    if (els.minBtn) {
      els.minBtn.innerHTML = ui.minimized
        ? '<i class="bi bi-arrows-angle-expand" aria-hidden="true"></i>'
        : '<i class="bi bi-dash-lg" aria-hidden="true"></i>';
      els.minBtn.title = ui.minimized ? 'Expandir notas' : 'Minimizar para pílula';
      els.minBtn.setAttribute('aria-label', els.minBtn.title);
    }

    if (ui.open) {
      requestAnimationFrame(applySavedPosition);
    }
    updatePipButtonUI();
    updateCountersAndHeader();
    persistUI();
  }

  function openEditor(item = null, prefillText = '') {
    editingId = item ? item.id : null;
    if (els.editorTitle) {
      els.editorTitle.value = item ? item.title : '';
    }
    if (els.editorBody) {
      els.editorBody.value = item ? item.text : prefillText;
    }
    if (els.editorSaveBtn) {
      els.editorSaveBtn.innerHTML = item
        ? '<i class="bi bi-check2" aria-hidden="true"></i> Atualizar'
        : '<i class="bi bi-check2" aria-hidden="true"></i> Salvar texto';
    }
    els.editorCard?.classList.remove('d-none');
    setTab('saved');
    setTimeout(() => (item ? els.editorBody : els.editorTitle)?.focus(), 30);
  }

  function closeEditor() {
    editingId = null;
    els.editorCard?.classList.add('d-none');
    if (els.editorTitle) els.editorTitle.value = '';
    if (els.editorBody) els.editorBody.value = '';
  }

  function renderSavedList() {
    if (!els.savedList) return;
    const query = normalizeText(els.savedSearch?.value.trim() || '');

    const sorted = [...state.items].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });

    const filtered = query
      ? sorted.filter(item => normalizeText(item.title).includes(query))
      : sorted;

    els.savedList.replaceChildren();

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'notes-empty';
      empty.innerHTML = query
        ? '<i class="bi bi-search" aria-hidden="true"></i>Nenhuma nota encontrada com esse título.'
        : '<i class="bi bi-bookmark-plus" aria-hidden="true"></i>Salve aqui respostas prontas, saudações ou protocolos para copiar em 1 clique.';
      els.savedList.append(empty);
      return;
    }

    filtered.forEach(item => {
      const card = document.createElement('article');
      card.className = `note-item${item.pinned ? ' pinned' : ''}`;

      const top = document.createElement('div');
      top.className = 'note-item-top';

      const title = document.createElement('div');
      title.className = 'note-item-title';
      if (item.pinned) {
        const star = document.createElement('i');
        star.className = 'bi bi-pin-angle-fill note-pin-star';
        star.setAttribute('aria-hidden', 'true');
        title.append(star);
      }
      const titleSpan = document.createElement('span');
      titleSpan.textContent = item.title;
      title.append(titleSpan);
      if (DYNAMIC_VAR_REGEX.test(item.text)) {
        const autoBadge = document.createElement('span');
        autoBadge.className = 'note-auto-badge';
        autoBadge.title = 'Preenche variáveis automáticas ({saudacao}, {cliente}, {data}, {hora}) ao copiar';
        autoBadge.textContent = '⚡ Auto';
        title.append(autoBadge);
      }

      const actions = document.createElement('div');
      actions.className = 'note-item-actions';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'note-mini-btn';
      copyBtn.title = DYNAMIC_VAR_REGEX.test(item.text)
        ? 'Copiar com variáveis preenchidas automaticamente'
        : 'Copiar texto';
      copyBtn.innerHTML = '<i class="bi bi-clipboard" aria-hidden="true"></i> Copiar';
      copyBtn.addEventListener('click', async () => {
        const resolved = resolveDynamicVariables(item.text);
        const ok = await copyToClipboard(resolved, `Copiado: ${item.title}`);
        if (ok) {
          copyBtn.classList.add('copy-ok');
          copyBtn.innerHTML = '<i class="bi bi-check2" aria-hidden="true"></i> Copiado';
          setTimeout(() => {
            copyBtn.classList.remove('copy-ok');
            copyBtn.innerHTML = '<i class="bi bi-clipboard" aria-hidden="true"></i> Copiar';
          }, 1400);
        }
      });

      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = `note-mini-btn${item.pinned ? ' pin-active' : ''}`;
      pinBtn.title = item.pinned ? 'Desafixar do topo' : 'Fixar no topo';
      pinBtn.setAttribute('aria-label', pinBtn.title);
      pinBtn.innerHTML = '<i class="bi bi-pin-angle-fill" aria-hidden="true"></i>';
      pinBtn.addEventListener('click', () => {
        item.pinned = !item.pinned;
        persistState(item.pinned ? 'Texto fixado no topo' : 'Texto desafixado');
        renderSavedList();
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'note-mini-btn';
      editBtn.title = 'Editar texto';
      editBtn.setAttribute('aria-label', 'Editar texto');
      editBtn.innerHTML = '<i class="bi bi-pencil" aria-hidden="true"></i>';
      editBtn.addEventListener('click', () => openEditor(item));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'note-mini-btn danger';
      delBtn.title = 'Excluir texto';
      delBtn.setAttribute('aria-label', 'Excluir texto');
      delBtn.innerHTML = '<i class="bi bi-trash3" aria-hidden="true"></i>';
      delBtn.addEventListener('click', () => {
        state.items = state.items.filter(n => n.id !== item.id);
        if (editingId === item.id) closeEditor();
        persistState('Texto removido');
        updateCountersAndHeader();
        renderSavedList();
      });

      actions.append(copyBtn, pinBtn, editBtn, delBtn);
      top.append(title, actions);

      const preview = document.createElement('p');
      preview.className = 'note-item-preview';
      preview.title = 'Clique para expandir ou recolher';
      preview.textContent = item.text;
      preview.addEventListener('click', () => card.classList.toggle('expanded'));

      card.append(top, preview);
      els.savedList.append(card);
    });
  }

  // --- Arraste suave da janela pelo cabeçalho ---
  let dragState = null;

  els.head?.addEventListener('pointerdown', event => {
    if (isDockedMode || (pipWindow && !pipWindow.closed)) return;
    if (event.target.closest('button')) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    const rect = els.widget.getBoundingClientRect();
    dragState = {
      pointerId: event.pointerId,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top
    };
    els.widget.classList.add('dragging');
    els.head.setPointerCapture?.(event.pointerId);
  });

  els.head?.addEventListener('pointermove', event => {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    const clamped = clampPosition(
      event.clientX - dragState.offsetX,
      event.clientY - dragState.offsetY
    );
    els.widget.style.left = `${clamped.left}px`;
    els.widget.style.top = `${clamped.top}px`;
    els.widget.style.right = 'auto';
    els.widget.style.bottom = 'auto';
    ui.left = clamped.left;
    ui.top = clamped.top;
  });

  function finishDrag(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    dragState = null;
    els.widget.classList.remove('dragging');
    els.head?.releasePointerCapture?.(event.pointerId);
    persistUI();
  }

  els.head?.addEventListener('pointerup', finishDrag);
  els.head?.addEventListener('pointercancel', finishDrag);

  // Duplo clique no cabeçalho restaura/minimiza
  els.head?.addEventListener('dblclick', event => {
    if (isDockedMode || (pipWindow && !pipWindow.closed)) return;
    if (event.target.closest('button')) return;
    ui.minimized = !ui.minimized;
    syncWidgetVisibility();
  });

  // --- Eventos dos botões ---
  els.toggleBtn.addEventListener('click', () => {
    if (pipWindow && !pipWindow.closed) {
      pipWindow.focus();
      return;
    }
    if (ui.open && ui.minimized) {
      ui.minimized = false;
    } else {
      ui.open = !ui.open;
      if (ui.open) ui.minimized = false;
    }
    syncWidgetVisibility();
    if (ui.open && !ui.minimized && ui.tab === 'draft') {
      setTimeout(() => els.draftTextarea?.focus(), 40);
    }
  });

  els.wakeBtn?.addEventListener('click', () => {
    window.BuscadorTelaAtiva?.toggle?.();
  });

  els.pipCollapseBtn?.addEventListener('click', () => {
    setPipCollapsed(true, true);
  });

  els.pipClockExpandBtn?.addEventListener('click', () => {
    setPipCollapsed(false, true);
  });

  els.pipClockBar?.addEventListener('dblclick', event => {
    if (event.target.closest('button')) return;
    setPipCollapsed(!pipCollapsed, true);
  });

  els.pipMiniExpandArea?.addEventListener('click', () => {
    setPipCollapsed(false, true);
  });

  els.pipMiniExpandBtn?.addEventListener('click', () => {
    setPipCollapsed(false, true);
  });

  els.pipMiniCopyBtn?.addEventListener('click', async () => {
    const activeText = getActiveDraftCombinedText();
    const text = activeText || (state.items.find(i => i.pinned)?.text || state.items[0]?.text || '');
    const ok = await copyToClipboard(text, 'Nota copiada!');
    if (ok && els.pipMiniCopyBtn) {
      els.pipMiniCopyBtn.classList.add('copy-ok');
      els.pipMiniCopyBtn.innerHTML = '<i class="bi bi-check2" aria-hidden="true"></i>';
      setTimeout(() => {
        if (!els.pipMiniCopyBtn) return;
        els.pipMiniCopyBtn.classList.remove('copy-ok');
        els.pipMiniCopyBtn.innerHTML = '<i class="bi bi-clipboard" aria-hidden="true"></i>';
      }, 1400);
    }
  });

  els.pipMiniWakeBtn?.addEventListener('click', () => {
    window.BuscadorTelaAtiva?.toggle?.();
  });

  els.pipAlarmOkBtn?.addEventListener('click', () => {
    window.BuscadorPausas?.dismissAlarm?.();
  });

  els.pipAlarmSnoozeBtn?.addEventListener('click', () => {
    window.BuscadorPausas?.snoozeAlarm?.();
  });

  els.pipBtn?.addEventListener('click', openInPiP);
  els.bringBackBtn?.addEventListener('click', () => {
    if (pipWindow && !pipWindow.closed) restoreFromPiP(true, true);
  });

  els.minBtn?.addEventListener('click', () => {
    if (pipWindow && !pipWindow.closed) return;
    ui.minimized = !ui.minimized;
    syncWidgetVisibility();
  });

  els.closeBtn?.addEventListener('click', () => {
    if (pipWindow && !pipWindow.closed) {
      restoreFromPiP(false, true);
      return;
    }
    ui.open = false;
    syncWidgetVisibility();
  });

  els.quickCopyBtn?.addEventListener('click', () => {
    const activeText = getActiveDraftCombinedText();
    const text = activeText || (state.items.find(i => i.pinned)?.text || state.items[0]?.text || '');
    copyToClipboard(text, 'Nota copiada!');
  });

  els.tabDraftBtn?.addEventListener('click', () => setTab('draft'));
  els.tabSavedBtn?.addEventListener('click', () => setTab('saved'));
  els.tabToolsBtn?.addEventListener('click', () => {
    setTab('tools');
    setTimeout(() => els.numInput?.focus(), 30);
  });

  els.varChips.forEach(chip => {
    chip.addEventListener('click', () => {
      insertVarIntoEditor(chip.dataset.var || '');
    });
  });

  els.numInput?.addEventListener('input', () => {
    renderNumberTool(els.numInput.value, false);
  });

  els.numInput?.addEventListener('paste', () => {
    setTimeout(() => renderNumberTool(els.numInput?.value || '', true), 0);
  });

  els.numPasteBtn?.addEventListener('click', async () => {
    const activeWin = (pipWindow && !pipWindow.closed) ? pipWindow : window;
    try {
      const clipText = await activeWin.navigator.clipboard.readText();
      if (!clipText || !clipText.trim()) {
        showToast('Nada copiado na área de transferência.');
        els.numInput?.focus();
        return;
      }
      if (els.numInput) els.numInput.value = clipText.trim();
      renderNumberTool(clipText.trim(), true);
    } catch {
      showToast('Use Ctrl+V dentro do campo para colar!');
      els.numInput?.focus();
    }
  });

  els.numClearBtn?.addEventListener('click', () => {
    if (els.numInput) {
      els.numInput.value = '';
      els.numInput.focus();
    }
    renderNumberTool('', false);
  });

  function flashCopyMiniBtn(btn) {
    if (!btn) return;
    btn.classList.add('copy-ok');
    btn.innerHTML = '<i class="bi bi-check2" aria-hidden="true"></i> Copiado';
    setTimeout(() => {
      btn.classList.remove('copy-ok');
      btn.innerHTML = '<i class="bi bi-clipboard" aria-hidden="true"></i> Copiar';
    }, 1400);
  }

  els.numCopyCleanBtn?.addEventListener('click', async () => {
    if (!lastNumResult?.clean) return;
    pushRecentNumber(lastNumResult);
    const ok = await copyToClipboard(lastNumResult.clean, `Copiado limpo: ${lastNumResult.clean}`);
    if (ok) flashCopyMiniBtn(els.numCopyCleanBtn);
  });

  els.numCopyFormattedBtn?.addEventListener('click', async () => {
    if (!lastNumResult?.formatted) return;
    pushRecentNumber(lastNumResult);
    const ok = await copyToClipboard(lastNumResult.formatted, `Copiado: ${lastNumResult.formatted}`);
    if (ok) flashCopyMiniBtn(els.numCopyFormattedBtn);
  });

  els.numCopyNoDddBtn?.addEventListener('click', async () => {
    if (!lastNumResult?.noDdd) return;
    pushRecentNumber(lastNumResult);
    const ok = await copyToClipboard(lastNumResult.noDdd, `Copiado sem DDD: ${lastNumResult.noDdd}`);
    if (ok) flashCopyMiniBtn(els.numCopyNoDddBtn);
  });

  els.clientTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      setActiveClient(Number(btn.dataset.client), true);
    });
  });

  els.widget.addEventListener('keydown', event => {
    if (event.altKey && !event.ctrlKey && !event.metaKey && ['1', '2', '3'].includes(event.key)) {
      event.preventDefault();
      setTab('draft');
      setActiveClient(Number(event.key) - 1, true);
    }
  });

  els.clientLabel?.addEventListener('input', () => {
    const active = getActiveDraft();
    active.label = els.clientLabel.value.slice(0, 60);
    renderClientTabs();
    updateCountersAndHeader();
    persistState(`Cliente ${ui.activeClient + 1} salvo`);
  });

  els.clientLabelCopyBtn?.addEventListener('click', () => {
    copyToClipboard(getActiveDraft().label, 'Identificação copiada!');
  });

  els.draftTextarea?.addEventListener('input', () => {
    const active = getActiveDraft();
    active.text = els.draftTextarea.value;
    renderClientTabs();
    updateCountersAndHeader();
    persistState(`Cliente ${ui.activeClient + 1} salvo`);
  });

  els.draftCopyBtn?.addEventListener('click', () => {
    const combined = getActiveDraftCombinedText();
    copyToClipboard(combined, `Cliente ${ui.activeClient + 1} copiado!`);
  });

  els.draftPromoteBtn?.addEventListener('click', () => {
    const active = getActiveDraft();
    const content = active.text.trim() || active.label.trim();
    if (!content) {
      showToast('Digite algo neste atendimento primeiro.');
      els.draftTextarea?.focus();
      return;
    }
    openEditor(null, content);
    if (active.label.trim() && els.editorTitle) {
      els.editorTitle.value = active.label.trim();
    }
  });

  els.draftClearBtn?.addEventListener('click', () => {
    const active = getActiveDraft();
    if (!active.text.trim() && !active.label.trim()) return;
    if (!clearConfirmPending) {
      clearConfirmPending = true;
      els.draftClearBtn.innerHTML = `<i class="bi bi-exclamation-circle" aria-hidden="true"></i> Limpar C${ui.activeClient + 1}?`;
      clearTimeout(clearConfirmTimer);
      clearConfirmTimer = setTimeout(resetClearConfirm, 2800);
      return;
    }
    resetClearConfirm();
    active.label = '';
    active.text = '';
    renderClientTabs();
    updateCountersAndHeader();
    persistState(`Cliente ${ui.activeClient + 1} limpo`);
    showToast(`Atendimento Cliente ${ui.activeClient + 1} limpo.`);
  });

  els.newNoteBtn?.addEventListener('click', () => openEditor(null, ''));
  els.editorCancelBtn?.addEventListener('click', closeEditor);

  els.editorSaveBtn?.addEventListener('click', () => {
    const text = (els.editorBody?.value || '').trim();
    if (!text) {
      showToast('Escreva o texto antes de salvar.');
      els.editorBody?.focus();
      return;
    }
    const rawTitle = (els.editorTitle?.value || '').trim();
    const fallbackTitle = text.split(/\r?\n/)[0].slice(0, 36) || 'Texto salvo';
    const title = (rawTitle || fallbackTitle).slice(0, 80);

    if (editingId) {
      const target = state.items.find(item => item.id === editingId);
      if (target) {
        target.title = title;
        target.text = text;
        target.updatedAt = Date.now();
      }
      persistState('Texto atualizado');
      showToast('Texto atualizado!');
    } else {
      state.items.unshift({
        id: makeId(),
        title,
        text,
        pinned: false,
        updatedAt: Date.now()
      });
      persistState('Texto salvo');
      showToast('Texto salvo!');
    }

    closeEditor();
    updateCountersAndHeader();
    renderSavedList();
  });

  els.savedSearch?.addEventListener('input', renderSavedList);

  // Backup em .txt legível no Bloco de Notas (salva os 3 clientes + textos salvos)
  function serializeNotesToTxt() {
    const nowStr = new Date().toLocaleString('pt-BR');
    const lines = [
      '=== BUSCADOR V2 - BACKUP DE NOTAS ===',
      `Exportado em: ${nowStr}`,
      ''
    ];

    state.drafts.forEach((slot, idx) => {
      if (!slot.label.trim() && !slot.text.trim()) return;
      lines.push(`--- CLIENTE ${idx + 1} ---`);
      if (slot.label.trim()) {
        lines.push(`Identificacao: ${slot.label.replace(/[\r\n]+/g, ' ')}`);
      }
      if (slot.text.trim()) {
        lines.push('Texto:');
        lines.push(slot.text.trimEnd());
      }
      lines.push('');
    });

    state.items.forEach(item => {
      lines.push('--- NOTA ---');
      lines.push(`Titulo: ${item.title.replace(/[\r\n]+/g, ' ')}`);
      lines.push(`Fixada: ${item.pinned ? 'sim' : 'nao'}`);
      lines.push('Texto:');
      lines.push(item.text);
      lines.push('');
    });

    lines.push('=== FIM DO BACKUP ===');
    return `${lines.join('\r\n')}\r\n`;
  }

  function parseNotesFromTxt(rawText, fallbackFileName = 'Texto importado') {
    const normalized = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    // Mantém compatibilidade caso alguém importe um backup antigo em JSON
    if (normalized.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(normalized);
        if (parsed && (typeof parsed.draft === 'string' || Array.isArray(parsed.drafts) || Array.isArray(parsed.items))) {
          const drafts = createEmptyDrafts();
          if (Array.isArray(parsed.drafts)) {
            for (let i = 0; i < CLIENT_COUNT; i += 1) {
              const d = parsed.drafts[i];
              if (d && typeof d === 'object') {
                drafts[i] = {
                  label: typeof d.label === 'string' ? d.label.slice(0, 60) : '',
                  text: typeof d.text === 'string' ? d.text : ''
                };
              }
            }
          } else if (typeof parsed.draft === 'string') {
            drafts[0].text = parsed.draft;
          }
          return {
            drafts,
            items: Array.isArray(parsed.items) ? parsed.items : []
          };
        }
      } catch {}
    }

    const hasStructuredMarkers = /^---\s*(CLIENTE [1-3]|RASCUNHO|NOTA)\s*---$/m.test(normalized);
    if (!hasStructuredMarkers) {
      const cleaned = normalized.trim();
      if (!cleaned) return { drafts: createEmptyDrafts(), items: [] };
      const title = fallbackFileName.replace(/\.[^.]+$/, '').slice(0, 80) || 'Texto importado';
      return {
        drafts: createEmptyDrafts(),
        items: [{ title, text: cleaned, pinned: false }]
      };
    }

    const bodyWithoutEnd = normalized.replace(/\n*===\s*FIM DO BACKUP\s*===[\s\S]*$/m, '');
    const sections = bodyWithoutEnd.split(/^---\s*(CLIENTE [1-3]|RASCUNHO|NOTA)\s*---$/m);

    const drafts = createEmptyDrafts();
    const items = [];

    for (let i = 1; i < sections.length; i += 2) {
      const kind = sections[i];
      const block = (sections[i + 1] || '').replace(/^\n+/, '').replace(/\n+$/, '');
      if (!block.trim()) continue;

      if (kind === 'RASCUNHO') {
        drafts[0].text = drafts[0].text ? `${drafts[0].text}\n\n${block}` : block;
      } else if (kind.startsWith('CLIENTE ')) {
        const slotIdx = Math.max(0, Math.min(CLIENT_COUNT - 1, Number(kind.replace('CLIENTE ', '')) - 1));
        const lines = block.split('\n');
        let label = '';
        let textStartIdx = 0;

        for (let idx = 0; idx < lines.length; idx += 1) {
          const line = lines[idx];
          if (/^Identifica[cç][aã]o:\s*/i.test(line)) {
            label = line.replace(/^Identifica[cç][aã]o:\s*/i, '').trim().slice(0, 60);
            textStartIdx = idx + 1;
          } else if (/^Texto:\s*$/i.test(line)) {
            textStartIdx = idx + 1;
            break;
          } else if (/^Texto:\s+/i.test(line)) {
            lines[idx] = line.replace(/^Texto:\s+/i, '');
            textStartIdx = idx;
            break;
          } else {
            textStartIdx = idx;
            break;
          }
        }

        const text = lines.slice(textStartIdx).join('\n').trim();
        if (label && !drafts[slotIdx].label) drafts[slotIdx].label = label;
        if (text) drafts[slotIdx].text = drafts[slotIdx].text ? `${drafts[slotIdx].text}\n\n${text}` : text;
      } else if (kind === 'NOTA') {
        const lines = block.split('\n');
        let title = '';
        let pinned = false;
        let textStartIdx = 0;

        for (let idx = 0; idx < lines.length; idx += 1) {
          const line = lines[idx];
          if (/^T[ií]tulo:\s*/i.test(line)) {
            title = line.replace(/^T[ií]tulo:\s*/i, '').trim();
          } else if (/^Fixada:\s*/i.test(line)) {
            pinned = /^Fixada:\s*(sim|true|1)/i.test(line);
          } else if (/^Texto:\s*$/i.test(line)) {
            textStartIdx = idx + 1;
            break;
          } else if (/^Texto:\s+/i.test(line)) {
            lines[idx] = line.replace(/^Texto:\s+/i, '');
            textStartIdx = idx;
            break;
          } else {
            textStartIdx = idx;
            break;
          }
        }

        const text = lines.slice(textStartIdx).join('\n').trim();
        if (text) {
          items.push({
            title: (title || text.split('\n')[0].slice(0, 36) || 'Texto importado').slice(0, 80),
            text,
            pinned
          });
        }
      }
    }

    return { drafts, items };
  }

  els.exportBtn?.addEventListener('click', () => {
    const content = serializeNotesToTxt();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `minhas-notas-buscador-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Backup em .txt baixado!');
    flashStatus('Backup .txt baixado');
  });

  els.importBtn?.addEventListener('click', () => els.importInput?.click());

  els.importInput?.addEventListener('change', async () => {
    const file = els.importInput.files?.[0];
    els.importInput.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = parseNotesFromTxt(raw, file.name);
      let changed = false;

      (parsed.drafts || []).forEach((incoming, idx) => {
        if (!incoming || !state.drafts[idx]) return;
        const incLabel = (incoming.label || '').trim();
        const incText = (incoming.text || '').trim();
        if (incLabel && !state.drafts[idx].label.trim()) {
          state.drafts[idx].label = incLabel;
          changed = true;
        }
        if (incText && !state.drafts[idx].text.includes(incText)) {
          state.drafts[idx].text = state.drafts[idx].text.trim()
            ? `${state.drafts[idx].text}\n\n${incText}`
            : incText;
          changed = true;
        }
      });

      const existingKeys = new Set(state.items.map(i => `${i.title}::${i.text}`));
      let imported = 0;
      (parsed.items || []).forEach(item => {
        if (!item || typeof item.text !== 'string' || !item.text.trim()) return;
        const title = String(item.title || 'Texto importado').slice(0, 80);
        const text = item.text.trim();
        const key = `${title}::${text}`;
        if (existingKeys.has(key)) return;
        existingKeys.add(key);
        state.items.push({
          id: makeId(),
          title,
          text,
          pinned: Boolean(item.pinned),
          updatedAt: Number(item.updatedAt) || Date.now()
        });
        imported += 1;
        changed = true;
      });

      if (changed) {
        renderClientTabs();
        persistState(`Importado (${imported} texto(s))`);
        showToast(imported > 0 ? `${imported} texto(s) importado(s)!` : 'Atendimentos importados!');
      } else {
        flashStatus('Tudo já estava importado');
        showToast('Essas notas já estavam salvas.');
      }

      updateCountersAndHeader();
      renderSavedList();
    } catch {
      showToast('Não foi possível ler o arquivo .txt.');
      flashStatus('Erro ao importar');
    }
  });

  window.addEventListener('resize', () => {
    if (ui.open) applySavedPosition();
  });

  window.BuscadorNotas = {
    getPipWindow: () => (pipWindow && !pipWindow.closed) ? pipWindow : null,
    openInPiP,
    setClockBarState,
    setAlarmBanner
  };

  // Inicialização
  renderClientTabs();
  setTab(ui.tab);
  renderSavedList();
  syncWidgetVisibility();
})();
