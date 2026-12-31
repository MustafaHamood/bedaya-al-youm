// Bedaya UI: Nest and Today screens. Data rules live in store.js.
(function () {
  const S = window.BedayaStore;
  const MAX = S.MAX_PRIORITIES;
  let api = null;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function init(container, options = {}) {
    const i18n = window.BedayaI18n;
    const t = i18n.t;
    const lang = i18n.getLang();
    const summaryEl = options.summaryEl || null;
    const dateFmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const timeFmt = (value) => {
      const [h, m] = value.split(':').map(Number);
      const d = new Date(2000, 0, 1, h, m);
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', { hour: 'numeric', minute: '2-digit' }).format(d);
    };
    const dayLabel = (key) => dateFmt.format(new Date(...key.split('-').map((n, i) => (i === 1 ? Number(n) - 1 : Number(n)))));

    let store = S.rollOver(S.loadStore());
    S.backupIfMigrated();
    S.saveStore(store);
    const damaged = S.state.damaged;

    let view = 'nest';
    let editingId = null;
    let openMenuId = null;
    let lastDay = S.todayKey();
    let undoAction = null;
    let toastTimer = null;
    let voiceUsed = false;

    const persist = () => S.saveStore(store);
    const find = (id) => store.tasks.find((item) => item.id === id);

    // ---------- Toast with optional Undo ----------
    const toast = el('div', 'bd-toast');
    toast.hidden = true;
    const toastMsg = el('span', 'bd-toast-msg');
    const toastUndo = el('button', 'bd-toast-undo', t('undoButton'));
    toastUndo.type = 'button';
    toast.append(toastMsg, toastUndo);
    document.body.appendChild(toast);

    function showToast(message, onUndo, duration = 5000) {
      clearTimeout(toastTimer);
      toastMsg.textContent = message;
      undoAction = onUndo || null;
      toastUndo.hidden = !onUndo;
      toast.hidden = false;
      toastTimer = setTimeout(() => { toast.hidden = true; undoAction = null; }, duration);
    }
    toastUndo.addEventListener('click', () => {
      const action = undoAction;
      toast.hidden = true;
      undoAction = null;
      if (action) action();
    });

    // ---------- Bottom sheet: details and move ----------
    const sheetWrap = el('div', 'bd-sheet-wrap');
    sheetWrap.hidden = true;
    const sheet = el('div', 'bd-sheet');
    sheetWrap.appendChild(sheet);
    document.body.appendChild(sheetWrap);
    sheetWrap.addEventListener('click', (event) => { if (event.target === sheetWrap) closeSheet(); });

    function openSheet(title, nodes) {
      sheet.replaceChildren(el('h2', 'bd-sheet-title', title), ...nodes);
      sheetWrap.hidden = false;
    }
    function closeSheet() {
      sheetWrap.hidden = true;
    }

    function openDetails(id) {
      const task = find(id);
      if (!task) return;
      const rows = [
        [t('timeLabel'), task.time ? timeFmt(task.time) : t('noTime')],
        [t('scheduledLabel'), task.scheduledFor ? dayLabel(task.scheduledFor) : t('nestLabel')],
        [t('priorityLabel'), task.pinned ? t('priorityBadge') : '—'],
        [t('createdLabel'), dateFmt.format(new Date(task.createdAt))],
        [t('sourceLabel'), task.source === 'voice' ? t('voiceLabel') : t('typedLabel')],
      ];
      const list = el('dl', 'bd-details');
      rows.forEach(([k, v]) => list.append(el('dt', '', k), el('dd', '', v)));
      const body = el('p', 'bd-sheet-text', task.text);
      const edit = el('button', 'bd-btn', t('menuEdit'));
      edit.type = 'button';
      edit.addEventListener('click', () => { closeSheet(); startEdit(id); });
      const close = el('button', 'bd-btn bd-btn-ghost', t('closeLabel'));
      close.type = 'button';
      close.addEventListener('click', closeSheet);
      openSheet(t('detailsTitle'), [body, list, el('div', 'bd-sheet-actions')]);
      sheet.lastChild.append(edit, close);
    }

    function openMove(id) {
      const options = [
        ['nest', t('moveNest')],
        ['today', t('moveToday')],
        ['tomorrow', t('moveTomorrow')],
      ];
      const buttons = options.map(([where, label]) => {
        const btn = el('button', 'bd-btn bd-btn-wide', label);
        btn.type = 'button';
        btn.addEventListener('click', () => { closeSheet(); moveTask(id, where); });
        return btn;
      });
      openSheet(t('moveTitle'), buttons);
    }

    // ---------- Actions ----------
    function addTask(raw, source = 'text') {
      const text = raw.trim();
      if (!text) return;
      const task = S.normalizeTask({
        text,
        createdAt: S.nowIso(),
        scheduledFor: view === 'today' ? S.todayKey() : null,
        source: source === 'voice' ? 'voice' : 'text',
      });
      store.tasks.unshift(task);
      persist();
      render();
    }

    function toggleTask(id) {
      const task = find(id);
      if (!task) return;
      if (task.completedAt) {
        task.completedAt = null;
        persist();
        render();
        return;
      }
      const wasPinned = task.pinned;
      task.completedAt = S.nowIso();
      task.pinned = false;
      persist();
      render();
      showToast(t('doneToastMessage'), () => {
        const back = find(id);
        if (!back) return;
        back.completedAt = null;
        back.pinned = wasPinned && S.activePinnedCount(store.tasks) < MAX;
        persist();
        render();
      });
    }

    function deleteTask(id) {
      const index = store.tasks.findIndex((item) => item.id === id);
      if (index === -1) return;
      const [removed] = store.tasks.splice(index, 1);
      if (editingId === id) editingId = null;
      openMenuId = null;
      persist();
      render();
      showToast(t('deletedToastMessage'), () => {
        store.tasks.splice(Math.min(index, store.tasks.length), 0, removed);
        persist();
        render();
      });
    }

    function togglePriority(id) {
      const task = find(id);
      if (!task || task.completedAt) return;
      openMenuId = null;
      if (task.pinned) {
        task.pinned = false;
      } else if (S.activePinnedCount(store.tasks) >= MAX) {
        showToast(t('priorityLimitReached'));
        render();
        return;
      } else {
        task.pinned = true;
      }
      persist();
      render();
    }

    function moveTask(id, where) {
      const task = find(id);
      if (!task) return;
      const today = S.todayKey();
      task.scheduledFor = where === 'nest' ? null : where === 'today' ? today : S.shiftDay(today, 1);
      openMenuId = null;
      persist();
      render();
      showToast(t('movedToast').replace('{where}', where === 'nest' ? t('moveNest') : where === 'today' ? t('moveToday') : t('moveTomorrow')));
    }

    function startEdit(id) {
      editingId = id;
      openMenuId = null;
      render();
    }

    function saveEdit(id, text, time) {
      const task = find(id);
      editingId = null;
      if (task && text.trim()) {
        task.text = text.trim();
        task.time = S.normalizeTime(time);
        persist();
      }
      render();
    }

    // ---------- Item rendering ----------
    function editForm(task) {
      const li = el('li', 'bd-item is-editing');
      const form = el('form', 'bd-edit');
      const input = el('input', 'bd-edit-text');
      input.value = task.text;
      input.setAttribute('aria-label', t('editInputLabel'));
      const time = el('input', 'bd-edit-time');
      time.type = 'time';
      time.value = task.time || '';
      time.setAttribute('aria-label', t('timeLabel'));
      const save = el('button', 'bd-btn', t('saveEdit'));
      save.type = 'submit';
      const cancel = el('button', 'bd-btn bd-btn-ghost', t('cancelEdit'));
      cancel.type = 'button';
      cancel.addEventListener('click', () => { editingId = null; render(); });
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        saveEdit(task.id, input.value, time.value);
      });
      form.append(input, time, el('div', 'bd-edit-actions'));
      form.lastChild.append(save, cancel);
      li.appendChild(form);
      return li;
    }

    function menu(task) {
      const box = el('div', 'bd-menu');
      box.setAttribute('role', 'menu');
      const items = [
        [t('menuEdit'), () => startEdit(task.id)],
        [task.pinned ? t('menuUnpin') : t('menuPriority'), () => togglePriority(task.id)],
        [t('menuMove'), () => { openMenuId = null; openMove(task.id); }],
        [t('menuDelete'), () => deleteTask(task.id)],
      ];
      items.forEach(([label, action]) => {
        const btn = el('button', 'bd-menu-item', label);
        btn.type = 'button';
        btn.setAttribute('role', 'menuitem');
        btn.addEventListener('click', (event) => { event.stopPropagation(); action(); });
        box.appendChild(btn);
      });
      return box;
    }

    function taskItem(task, section) {
      if (editingId === task.id && !task.completedAt) return editForm(task);
      const done = Boolean(task.completedAt);
      const li = el('li', `bd-item${done ? ' is-done' : ''}${task.pinned && !done ? ' is-priority' : ''}${section === 'overdue' ? ' is-overdue' : ''}`);
      li.dataset.id = task.id;

      const check = el('button', 'bd-check');
      check.type = 'button';
      check.setAttribute('aria-label', done ? t('markIncomplete') : t('markComplete'));
      check.setAttribute('aria-pressed', String(done));
      check.addEventListener('click', () => toggleTask(task.id));

      const body = el('div', 'bd-body');
      const title = el('button', 'bd-title', task.text);
      title.type = 'button';
      if (task.source === 'voice') title.dataset.voice = t('voiceLabel');
      title.addEventListener('click', () => openDetails(task.id));

      const meta = el('div', 'bd-meta');
      if (task.time) meta.appendChild(el('span', 'bd-time', timeFmt(task.time)));
      if (section === 'overdue' && task.scheduledFor) meta.appendChild(el('span', 'bd-date', dayLabel(task.scheduledFor)));
      if (task.pinned && !done) meta.appendChild(el('span', 'bd-badge', t('priorityBadge')));
      body.append(title, meta);
      li.append(check, body);

      if (!done) {
        const more = el('button', 'bd-more', '⋯');
        more.type = 'button';
        more.setAttribute('aria-label', t('taskActions'));
        more.setAttribute('aria-expanded', String(openMenuId === task.id));
        more.addEventListener('click', (event) => {
          event.stopPropagation();
          openMenuId = openMenuId === task.id ? null : task.id;
          render();
        });
        li.appendChild(more);
        if (openMenuId === task.id) li.appendChild(menu(task));
      }
      return li;
    }

    function section(label, hint, items, section) {
      const wrap = el('section', `bd-section bd-section-${section}`);
      const head = el('header', 'bd-section-head');
      head.appendChild(el('h3', 'bd-section-title', label));
      head.appendChild(el('span', 'bd-section-count', String(items.length)));
      wrap.appendChild(head);
      if (hint) wrap.appendChild(el('p', 'bd-section-hint', hint));
      const ul = el('ul', 'bd-list');
      items.forEach((task) => ul.appendChild(taskItem(task, section)));
      wrap.appendChild(ul);
      return wrap;
    }

    function empty(titleKey, bodyKey) {
      const box = el('div', 'bd-empty');
      box.append(el('h3', 'bd-empty-title', t(titleKey)), el('p', 'bd-empty-body', t(bodyKey)));
      return box;
    }

    // ---------- Screens ----------
    const listArea = el('div', 'bd-screen');

    function renderNest() {
      const items = store.tasks.filter((task) => !task.completedAt && !task.scheduledFor);
      listArea.replaceChildren();
      listArea.className = 'bd-screen bd-density-spacious';
      if (items.length === 0) {
        listArea.appendChild(empty('nestEmptyTitle', 'nestEmptyBody'));
      } else {
        listArea.appendChild(section(t('sectionNest'), '', items, 'nest'));
      }
      if (summaryEl) summaryEl.textContent = items.length === 0 ? t('summaryEmpty') : t('summaryRemaining').replace('{count}', String(items.length));
    }

    function renderToday() {
      const today = S.byTime(S.selectToday(store.tasks));
      const overdue = S.selectOverdue(store.tasks);
      const completed = S.selectCompletedToday(store.tasks);
      const total = today.length + completed.length;
      const visible = today.length + overdue.length + completed.length;
      const density = visible <= 3 ? 'spacious' : visible <= 8 ? 'balanced' : visible <= 15 ? 'compact' : 'grouped';

      listArea.replaceChildren();
      listArea.className = `bd-screen bd-density-${density}`;

      // Daily progress
      const progress = el('div', 'bd-progress');
      const pct = total === 0 ? 0 : Math.round((completed.length / total) * 100);
      const label = el('p', 'bd-progress-label', t('progressText').replace('{done}', String(completed.length)).replace('{total}', String(total)));
      const bar = el('div', 'bd-progress-bar');
      const fill = el('div', 'bd-progress-fill');
      fill.style.width = `${pct}%`;
      bar.appendChild(fill);
      progress.append(label, bar);
      listArea.appendChild(progress);

      if (visible === 0) {
        listArea.appendChild(empty('todayEmptyTitle', 'todayEmptyBody'));
      } else {
        if (today.length) listArea.appendChild(section(t('sectionToday'), '', today, 'today'));
        if (overdue.length) listArea.appendChild(section(t('sectionOverdue'), t('overdueHint'), overdue, 'overdue'));
        if (completed.length) listArea.appendChild(section(t('sectionCompleted'), '', completed, 'completed'));
      }
      if (summaryEl) summaryEl.textContent = '';
    }

    function render() {
      if (openMenuId && !find(openMenuId)) openMenuId = null;
      if (view === 'today') renderToday();
      else renderNest();
      const existing = container.querySelector('.bd-screen');
      if (!existing) container.prepend(listArea);
    }

    // Close the ⋯ menu on any outside tap
    document.addEventListener('click', () => {
      if (openMenuId) { openMenuId = null; render(); }
    });

    // Day change while the app stays open
    setInterval(() => {
      if (S.todayKey() !== lastDay) {
        lastDay = S.todayKey();
        store = S.rollOver(store);
        persist();
        render();
      }
    }, 60000);

    // ---------- Composer (Speak / Type / Capture) ----------
    let composer = document.querySelector('.task-composer');
    if (!composer) {
      composer = el('div', 'task-composer');
      document.body.appendChild(composer);
    }
    const form = el('form', 'task-composer__form');
    const input = el('input', 'task-input');
    input.id = 'task-input';
    input.placeholder = t('addPlaceholder');
    input.setAttribute('aria-label', t('addInputLabel'));
    const addBtn = el('button', 'task-add-btn', t('captureButton'));
    addBtn.id = 'task-add-btn';
    addBtn.type = 'submit';
    const chipRow = el('div', 'task-chips');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognizer = null;
    const micBtn = el('button', 'task-chip-btn', t('speakButton'));
    micBtn.type = 'button';
    if (!SpeechRec) micBtn.hidden = true;
    function resetMic() {
      recognizer = null;
      micBtn.classList.remove('is-listening');
      micBtn.textContent = t('speakButton');
    }
    micBtn.addEventListener('click', () => {
      if (recognizer) {
        try { recognizer.abort(); } catch { /* already stopped */ }
        resetMic();
        return;
      }
      const rec = new SpeechRec();
      rec.lang = lang === 'ar' ? 'ar-EG' : 'en-US';
      rec.interimResults = true;
      rec.continuous = false;
      const base = input.value ? `${input.value} ` : '';
      let finalText = '';
      rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i];
          if (piece.isFinal) finalText += piece[0].transcript;
          else interim += piece[0].transcript;
        }
        input.value = base + finalText + interim;
        voiceUsed = true;
      };
      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') showToast(t('micDenied'), null, 5000);
        else if (event.error === 'network') showToast(t('voiceNeedsInternet'), null, 5000);
        else if (event.error === 'no-speech' || event.error === 'audio-capture') showToast(t('voiceNoSpeech'), null, 4000);
      };
      rec.onend = () => resetMic();
      recognizer = rec;
      micBtn.classList.add('is-listening');
      micBtn.textContent = t('stopButton');
      rec.start();
    });
    const typeBtn = el('button', 'task-chip-btn', t('typeButton'));
    typeBtn.type = 'button';
    typeBtn.addEventListener('click', () => input.focus());
    chipRow.append(micBtn, typeBtn);

    composer.replaceChildren(chipRow, form);
    form.replaceChildren(input, addBtn);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      addTask(input.value, voiceUsed ? 'voice' : 'text');
      input.value = '';
      voiceUsed = false;
    });

    // ---------- Backup bar (Export / Import) ----------
    const backupBar = el('div', 'backup-bar');
    const exportBtn = el('button', 'backup-btn', t('exportButton'));
    exportBtn.type = 'button';
    const importBtn = el('button', 'backup-btn', t('importButton'));
    importBtn.type = 'button';
    const importInput = el('input');
    importInput.type = 'file';
    importInput.accept = 'application/json,.json';
    importInput.hidden = true;
    exportBtn.addEventListener('click', () => {
      const data = JSON.stringify({ app: 'bedaya', version: 3, exportedAt: S.nowIso(), tasks: store.tasks, archive: store.archive }, null, 2);
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `bedaya-backup-${S.todayKey()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(t('exportedToastMessage'));
    });
    importBtn.addEventListener('click', () => importInput.click());
    importInput.addEventListener('change', (event) => {
      importTasks(event.target.files[0]);
      event.target.value = '';
    });
    backupBar.append(exportBtn, importBtn, importInput);

    function importTasks(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        let parsed = null;
        try { parsed = JSON.parse(reader.result); } catch { parsed = null; }
        const list = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.tasks) ? parsed.tasks : null;
        const valid = (item) => item && typeof item.text === 'string';
        if (!list || !list.every(valid)) {
          showToast(t('importInvalid'), null, 4000);
          return;
        }
        if (!window.confirm(t('importConfirm'))) return;
        const archive = parsed && Array.isArray(parsed.archive) ? parsed.archive.filter(valid).map(S.normalizeTask) : [];
        const tasks = list.map((item) => S.normalizeTask(item));
        let pinned = 0;
        tasks.forEach((task) => {
          if (!task.pinned) return;
          if (pinned >= MAX) task.pinned = false;
          else pinned += 1;
        });
        store = S.rollOver({ tasks, archive });
        editingId = null;
        openMenuId = null;
        persist();
        render();
        showToast(t('importedToastMessage'));
      };
      reader.readAsText(file);
    }

    container.after(backupBar);
    render();
    if (damaged) showToast(t('dataDamaged'), null, 8000);
    api = { setView };
    function setView(next) {
      view = next;
      editingId = null;
      openMenuId = null;
      render();
    }
  }

  window.BedayaTasks = {
    init,
    setView: (next) => {
      if (api) api.setView(next);
    },
  };
})();
