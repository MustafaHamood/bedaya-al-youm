(function () {
  const STORAGE_KEY = 'bedaya.tasks.v1';
  const MAX_PRIORITIES = 3;

  // Returns local calendar day as YYYY-MM-DD so "next day" matches the user's phone clock.
  function getDayKey(dateInput) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Whole local calendar days since a task was created (never negative).
  function getPendingAgeDays(createdAt) {
    if (!createdAt) return null;
    const created = new Date(createdAt);
    if (Number.isNaN(created.getTime())) return null;

    const now = new Date();
    const todayMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const createdMidnight = new Date(
      created.getFullYear(),
      created.getMonth(),
      created.getDate()
    );
    const diffMs = todayMidnight.getTime() - createdMidnight.getTime();
    return Math.max(0, Math.round(diffMs / 86400000));
  }

  function formatTaskAge(days, t) {
    if (days === null) return '';
    if (days === 0) return t('ageToday');
    if (days === 1) return t('ageOneDay');
    return t('ageDays', { count: days });
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  // Never overwrite stored data we could not read: keep a copy of it first.
  let canSave = true;
  let dataWasDamaged = false;

  function loadTasks() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch {
      canSave = false;
      return [];
    }
    if (!raw) return [];

    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }

    const isValid = (task) => Boolean(task) && typeof task.text === 'string';
    if (Array.isArray(parsed) && parsed.every(isValid)) return parsed;

    dataWasDamaged = true;
    try {
      localStorage.setItem(`${STORAGE_KEY}.damaged-${Date.now()}`, raw);
    } catch {
      canSave = false;
    }
    return Array.isArray(parsed) ? parsed.filter(isValid) : [];
  }

  function saveTasks(tasks) {
    if (!canSave) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage quota/privacy mode errors gracefully.
    }
  }

  // Keep unfinished tasks forever; keep completed tasks only for the day they were finished.
  function pruneExpiredCompleted(tasks) {
    const today = getDayKey(new Date());
    return tasks.filter((task) => {
      if (!task || typeof task.text !== 'string') return false;
      if (!task.completedAt) return true;
      return getDayKey(task.completedAt) === today;
    });
  }

  function createCheckIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M4.5 10.5L8.2 14.2L15.5 6');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2.4');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');

    svg.appendChild(path);
    return svg;
  }

  function createStarIcon(filled) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', filled ? 'currentColor' : 'none');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute(
      'd',
      'M12 3.8l2.52 5.1 5.63.82-4.08 3.97.96 5.61L12 16.65 6.97 19.3l.96-5.61-4.08-3.97 5.63-.82L12 3.8z'
    );
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.8');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');

    svg.appendChild(path);
    return svg;
  }

  function createTrashIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute(
      'd',
      'M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-8 0l1 12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2l1-12'
    );
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.8');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');

    svg.appendChild(path);
    return svg;
  }

  function createEditIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute(
      'd',
      'M4 20h4l10.5-10.5a2.12 2.12 0 0 0-3-3L5 17v3zM13.5 7.5l3 3'
    );
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.8');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');

    svg.appendChild(path);
    return svg;
  }

  function createEmptyIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute(
      'd',
      'M12 4v2m5.66.34l-1.42 1.42M20 12h-2M6 12H4m3.76-4.24L6.34 6.34M7 17h10M8 14a4 4 0 0 1 8 0'
    );
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.8');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');

    svg.appendChild(path);
    return svg;
  }

  function init(container, options = {}) {
    const { t } = window.BedayaI18n;
    const summaryEl = options.summaryEl || null;

    let tasks = pruneExpiredCompleted(loadTasks());
    saveTasks(tasks);

    let lastAddedId = null;
    let editingId = null;
    let toastState = null;
    let lastRenderedDay = getDayKey(new Date());

    const section = document.createElement('section');
    section.className = 'tasks-section';
    section.setAttribute('aria-label', t('tasksSectionLabel'));

    const listArea = document.createElement('div');
    section.appendChild(listArea);

    // Backup bar: export tasks to a file, or import them back.
    const backupBar = document.createElement('div');
    backupBar.className = 'backup-bar';

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'backup-btn';
    exportBtn.textContent = t('exportButton');
    exportBtn.addEventListener('click', exportTasks);

    const importBtn = document.createElement('button');
    importBtn.type = 'button';
    importBtn.className = 'backup-btn';
    importBtn.textContent = t('importButton');

    const importInput = document.createElement('input');
    importInput.type = 'file';
    importInput.accept = 'application/json,.json';
    importInput.hidden = true;
    importBtn.addEventListener('click', () => importInput.click());
    importInput.addEventListener('change', (event) => {
      importTasks(event.target.files[0]);
      event.target.value = '';
    });

    backupBar.appendChild(exportBtn);
    backupBar.appendChild(importBtn);
    backupBar.appendChild(importInput);
    section.appendChild(backupBar);

    // Feedback toast (Undo Done & priority notices, sits above the fixed quick-add composer)
    const toast = document.createElement('div');
    toast.className = 'task-toast';
    toast.id = 'task-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');

    const toastInner = document.createElement('div');
    toastInner.className = 'task-toast__inner';

    const toastMessage = document.createElement('p');
    toastMessage.className = 'task-toast__message';
    toastMessage.textContent = t('doneToastMessage');

    const toastUndoBtn = document.createElement('button');
    toastUndoBtn.type = 'button';
    toastUndoBtn.id = 'task-undo-btn';
    toastUndoBtn.className = 'task-toast__undo';
    toastUndoBtn.textContent = t('undoButton');
    toastUndoBtn.addEventListener('click', undoDone);

    toastInner.appendChild(toastMessage);
    toastInner.appendChild(toastUndoBtn);
    toast.appendChild(toastInner);

    // Fixed bottom quick-add composer
    const composer = document.createElement('div');
    composer.className = 'task-composer';

    const form = document.createElement('form');
    form.className = 'task-composer__form';
    form.setAttribute('autocomplete', 'off');

    const inputLabel = document.createElement('label');
    inputLabel.className = 'sr-only';
    inputLabel.setAttribute('for', 'task-input');
    inputLabel.textContent = t('addInputLabel');

    const input = document.createElement('input');
    input.id = 'task-input';
    input.className = 'task-input';
    input.type = 'text';
    input.setAttribute('dir', 'auto');
    input.setAttribute('enterkeyhint', 'done');
    input.placeholder = t('addPlaceholder');

    const addBtn = document.createElement('button');
    addBtn.id = 'task-add-btn';
    addBtn.className = 'task-add-btn';
    addBtn.type = 'submit';
    addBtn.textContent = t('addButton');

    form.appendChild(inputLabel);
    form.appendChild(input);
    form.appendChild(addBtn);
    composer.appendChild(form);

    container.replaceChildren(section);
    document.body.appendChild(toast);
    document.body.appendChild(composer);

    function hideToast() {
      if (toastState && toastState.timerId) {
        clearTimeout(toastState.timerId);
      }
      toastState = null;
      toast.classList.remove('is-visible');
    }

    function showToast(message, options = {}) {
      const undoTaskId = options.undoTaskId || null;
      const deleted = options.deleted || null;
      const canUndo = Boolean(undoTaskId || deleted);
      const duration = options.duration || (canUndo ? 5000 : 3200);

      if (toastState && toastState.timerId) {
        clearTimeout(toastState.timerId);
      }

      toastMessage.textContent = message;
      toastUndoBtn.hidden = !canUndo;
      toast.classList.add('is-visible');
      const timerId = setTimeout(hideToast, duration);
      toastState = { undoTaskId, deleted, timerId };
    }

    function getActivePinnedCount() {
      return tasks.filter((task) => !task.completedAt && Boolean(task.pinned))
        .length;
    }

    function updateSummary() {
      if (!summaryEl) return;
      const total = tasks.length;
      const remaining = tasks.filter((task) => !task.completedAt).length;

      summaryEl.classList.toggle('is-empty', total === 0);

      if (total === 0) {
        summaryEl.textContent = t('summaryEmpty');
      } else if (remaining === 0) {
        summaryEl.textContent = t('summaryAllDone');
      } else {
        summaryEl.textContent = t('summaryRemaining', { count: remaining });
      }
    }

    function createEditTaskElement(task) {
      const li = document.createElement('li');
      li.className = 'task-item is-editing';
      if (task.pinned) li.classList.add('is-priority');
      li.dataset.id = task.id;

      const editForm = document.createElement('form');
      editForm.className = 'task-edit-form';
      editForm.setAttribute('autocomplete', 'off');

      const editLabel = document.createElement('label');
      editLabel.className = 'sr-only';
      editLabel.setAttribute('for', `task-edit-input-${task.id}`);
      editLabel.textContent = t('editInputLabel');

      const editInput = document.createElement('input');
      editInput.id = `task-edit-input-${task.id}`;
      editInput.className = 'task-edit-input';
      editInput.type = 'text';
      editInput.value = task.text;
      editInput.setAttribute('dir', 'auto');
      editInput.setAttribute('enterkeyhint', 'done');

      editInput.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          cancelEdit();
        }
      });

      const editActions = document.createElement('div');
      editActions.className = 'task-edit-actions';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'task-edit-cancel';
      cancelBtn.textContent = t('cancelEdit');
      cancelBtn.addEventListener('click', cancelEdit);

      const saveBtn = document.createElement('button');
      saveBtn.type = 'submit';
      saveBtn.className = 'task-edit-save';
      saveBtn.textContent = t('saveEdit');

      editActions.appendChild(cancelBtn);
      editActions.appendChild(saveBtn);

      editForm.appendChild(editLabel);
      editForm.appendChild(editInput);
      editForm.appendChild(editActions);

      editForm.addEventListener('submit', (event) => {
        event.preventDefault();
        saveEdit(task.id, editInput.value);
      });

      li.appendChild(editForm);
      return li;
    }

    function createTaskElement(task, activePinnedCount) {
      const isCompleted = Boolean(task.completedAt);
      const isPriority = !isCompleted && Boolean(task.pinned);

      if (!isCompleted && task.id === editingId) {
        return createEditTaskElement(task);
      }

      const li = document.createElement('li');
      li.className = 'task-item';
      li.dataset.id = task.id;
      if (isCompleted) li.classList.add('is-completed');
      if (isPriority) li.classList.add('is-priority');
      if (task.id === lastAddedId) li.classList.add('is-entering');

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'task-toggle';
      toggleBtn.setAttribute('aria-pressed', String(isCompleted));
      toggleBtn.setAttribute(
        'aria-label',
        isCompleted ? t('markIncomplete') : t('markComplete')
      );

      const checkbox = document.createElement('span');
      checkbox.className = 'task-checkbox';
      checkbox.appendChild(createCheckIcon());
      toggleBtn.appendChild(checkbox);

      toggleBtn.addEventListener('click', () => toggleTask(task.id));

      const textEl = document.createElement('p');
      textEl.className = 'task-text';
      textEl.setAttribute('dir', 'auto');
      textEl.textContent = task.text;

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'task-delete';
      deleteBtn.setAttribute('aria-label', t('deleteTask'));
      deleteBtn.appendChild(createTrashIcon());
      deleteBtn.addEventListener('click', () => deleteTask(task.id));

      li.appendChild(toggleBtn);

      if (isCompleted) {
        li.appendChild(textEl);
        li.appendChild(deleteBtn);
        return li;
      }

      const content = document.createElement('div');
      content.className = 'task-content';
      content.appendChild(textEl);

      const footer = document.createElement('div');
      footer.className = 'task-footer';

      const ageDays = getPendingAgeDays(task.createdAt);
      const ageEl = document.createElement('span');
      ageEl.className = 'task-age';
      if (ageDays !== null && ageDays >= 2) {
        ageEl.classList.add('is-overdue');
      }
      ageEl.textContent = formatTaskAge(ageDays, t);

      const actions = document.createElement('div');
      actions.className = 'task-actions';

      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = 'task-pin';
      if (isPriority) {
        pinBtn.classList.add('is-pinned');
      } else if (activePinnedCount >= MAX_PRIORITIES) {
        pinBtn.classList.add('is-limit-reached');
      }
      pinBtn.setAttribute('aria-pressed', String(isPriority));
      pinBtn.setAttribute(
        'aria-label',
        isPriority ? t('unpinTask') : t('pinTask')
      );
      pinBtn.appendChild(createStarIcon(isPriority));
      pinBtn.addEventListener('click', () => togglePriority(task.id));

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'task-edit';
      editBtn.setAttribute('aria-label', t('editTask'));
      editBtn.appendChild(createEditIcon());
      editBtn.addEventListener('click', () => startEdit(task.id));

      actions.appendChild(pinBtn);
      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);

      footer.appendChild(ageEl);
      footer.appendChild(actions);
      content.appendChild(footer);
      li.appendChild(content);

      return li;
    }

    function render() {
      lastRenderedDay = getDayKey(new Date());
      updateSummary();

      if (tasks.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'tasks-empty';
        empty.id = 'tasks-empty';

        const iconWrap = document.createElement('div');
        iconWrap.className = 'tasks-empty__icon';
        iconWrap.appendChild(createEmptyIcon());

        const title = document.createElement('h2');
        title.className = 'tasks-empty__title';
        title.textContent = t('emptyTitle');

        const body = document.createElement('p');
        body.className = 'tasks-empty__body';
        body.textContent = t('emptyBody');

        empty.appendChild(iconWrap);
        empty.appendChild(title);
        empty.appendChild(body);
        listArea.replaceChildren(empty);
        return;
      }

      const activeTasks = tasks.filter((task) => !task.completedAt);
      const priorityTasks = activeTasks.filter((task) => Boolean(task.pinned));
      const regularActiveTasks = activeTasks.filter(
        (task) => !Boolean(task.pinned)
      );
      const completedTasks = tasks.filter((task) => Boolean(task.completedAt));
      const activePinnedCount = priorityTasks.length;

      const fragment = document.createDocumentFragment();

      if (priorityTasks.length > 0) {
        const priorityHeader = document.createElement('div');
        priorityHeader.className = 'tasks-group-header';

        const priorityLabel = document.createElement('p');
        priorityLabel.className = 'tasks-group-label tasks-group-label--priority';
        priorityLabel.textContent = t('prioritiesGroupLabel');

        const priorityCount = document.createElement('span');
        priorityCount.className = 'tasks-group-count';
        priorityCount.id = 'priority-count';
        priorityCount.textContent = t('prioritiesCount', {
          count: activePinnedCount,
        });

        priorityHeader.appendChild(priorityLabel);
        priorityHeader.appendChild(priorityCount);

        const priorityList = document.createElement('ul');
        priorityList.className = 'tasks-list';
        priorityList.id = 'priority-tasks-list';
        priorityTasks.forEach((task) => {
          priorityList.appendChild(createTaskElement(task, activePinnedCount));
        });

        fragment.appendChild(priorityHeader);
        fragment.appendChild(priorityList);
      }

      if (regularActiveTasks.length > 0) {
        if (priorityTasks.length > 0) {
          const otherLabel = document.createElement('p');
          otherLabel.className = 'tasks-group-label';
          otherLabel.textContent = t('otherTasksGroupLabel');
          fragment.appendChild(otherLabel);
        }

        const activeList = document.createElement('ul');
        activeList.className = 'tasks-list';
        activeList.id = 'active-tasks-list';
        regularActiveTasks.forEach((task) => {
          activeList.appendChild(createTaskElement(task, activePinnedCount));
        });
        fragment.appendChild(activeList);
      }

      if (completedTasks.length > 0) {
        const groupLabel = document.createElement('p');
        groupLabel.className = 'tasks-group-label';
        groupLabel.textContent = t('completedGroupLabel');

        const completedList = document.createElement('ul');
        completedList.className = 'tasks-list';
        completedList.id = 'completed-tasks-list';
        completedTasks.forEach((task) => {
          completedList.appendChild(createTaskElement(task, activePinnedCount));
        });

        fragment.appendChild(groupLabel);
        fragment.appendChild(completedList);
      }

      listArea.replaceChildren(fragment);
      lastAddedId = null;

      if (editingId) {
        const editInput = document.getElementById(`task-edit-input-${editingId}`);
        if (editInput) {
          editInput.focus();
          const len = editInput.value.length;
          if (typeof editInput.setSelectionRange === 'function') {
            editInput.setSelectionRange(len, len);
          }
        }
      }
    }

    function addTask(rawText) {
      const text = rawText.trim();
      if (!text) return;

      const newTask = {
        id: createId(),
        text,
        createdAt: new Date().toISOString(),
        completedAt: null,
        pinned: false,
      };

      editingId = null;
      tasks.unshift(newTask);
      lastAddedId = newTask.id;
      saveTasks(tasks);
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function togglePriority(id) {
      const task = tasks.find((item) => item.id === id);
      if (!task || task.completedAt) return;

      if (task.pinned) {
        task.pinned = false;
      } else {
        if (getActivePinnedCount() >= MAX_PRIORITIES) {
          showToast(t('priorityLimitReached'), { duration: 3000 });
          return;
        }
        task.pinned = true;
      }

      saveTasks(tasks);
      render();
    }

    function startEdit(id) {
      const task = tasks.find((item) => item.id === id);
      if (!task || task.completedAt) return;
      editingId = id;
      render();
    }

    function saveEdit(id, rawText) {
      const task = tasks.find((item) => item.id === id);
      const text = rawText.trim();
      if (!task || !text) {
        editingId = null;
        render();
        return;
      }

      task.text = text;
      editingId = null;
      saveTasks(tasks);
      render();
    }

    function cancelEdit() {
      editingId = null;
      render();
    }

    function restoreCompletedTask(task) {
      let droppedPriority = false;
      if (task.pinned && getActivePinnedCount() >= MAX_PRIORITIES) {
        task.pinned = false;
        droppedPriority = true;
      }
      task.completedAt = null;
      return droppedPriority;
    }

    function toggleTask(id) {
      const task = tasks.find((item) => item.id === id);
      if (!task) return;

      const markingDone = !task.completedAt;
      let droppedPriority = false;

      if (markingDone) {
        task.completedAt = new Date().toISOString();
      } else {
        droppedPriority = restoreCompletedTask(task);
      }

      if (editingId === id) {
        editingId = null;
      }

      saveTasks(tasks);
      render();

      if (markingDone) {
        showToast(t('doneToastMessage'), { undoTaskId: id, duration: 5000 });
      } else if (droppedPriority) {
        showToast(t('restoredWithoutPriority'), { duration: 3600 });
      } else if (toastState && toastState.undoTaskId === id) {
        hideToast();
      }
    }

    function undoDone() {
      if (!toastState) return;

      if (toastState.deleted) {
        const { task: removed, index } = toastState.deleted;
        hideToast();
        if (removed.pinned && !removed.completedAt && getActivePinnedCount() >= MAX_PRIORITIES) {
          removed.pinned = false;
        }
        tasks.splice(Math.min(index, tasks.length), 0, removed);
        saveTasks(tasks);
        render();
        return;
      }

      if (!toastState.undoTaskId) return;
      const task = tasks.find((item) => item.id === toastState.undoTaskId);
      hideToast();

      if (!task || !task.completedAt) return;
      const droppedPriority = restoreCompletedTask(task);
      saveTasks(tasks);
      render();

      if (droppedPriority) {
        showToast(t('restoredWithoutPriority'), { duration: 3600 });
      }
    }

    function deleteTask(id) {
      if (editingId === id) {
        editingId = null;
      }
      if (toastState && toastState.undoTaskId === id) {
        hideToast();
      }
      const index = tasks.findIndex((item) => item.id === id);
      if (index === -1) return;
      const [removed] = tasks.splice(index, 1);
      saveTasks(tasks);
      render();
      showToast(t('deletedToastMessage'), { deleted: { task: removed, index } });
    }

    function exportTasks() {
      const data = JSON.stringify(
        { app: 'bedaya', version: 1, exportedAt: new Date().toISOString(), tasks },
        null,
        2
      );
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `bedaya-backup-${getDayKey(new Date())}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(t('exportedToastMessage'));
    }

    function importTasks(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        let parsed = null;
        try {
          parsed = JSON.parse(reader.result);
        } catch {
          parsed = null;
        }
        const list = parsed && Array.isArray(parsed.tasks) ? parsed.tasks : null;
        if (!list || !list.every((item) => item && typeof item.text === 'string')) {
          showToast(t('importInvalid'), { duration: 4000 });
          return;
        }
        if (!window.confirm(t('importConfirm'))) return;

        let pinnedCount = 0;
        tasks = list.map((item) => {
          const pinned = Boolean(item.pinned) && !item.completedAt;
          if (pinned && pinnedCount >= MAX_PRIORITIES) {
            pinnedCount += 0;
          } else if (pinned) {
            pinnedCount += 1;
          }
          return {
            id: typeof item.id === 'string' ? item.id : createId(),
            text: item.text.trim() || '…',
            createdAt: item.createdAt || new Date().toISOString(),
            completedAt: item.completedAt || null,
            pinned: pinned && pinnedCount <= MAX_PRIORITIES,
          };
        });
        tasks = pruneExpiredCompleted(tasks);
        editingId = null;
        hideToast();
        saveTasks(tasks);
        render();
        showToast(t('importedToastMessage'));
      };
      reader.readAsText(file);
    }

    function syncDayRollover() {
      const today = getDayKey(new Date());
      const cleaned = pruneExpiredCompleted(tasks);
      const removedAny = cleaned.length !== tasks.length;

      if (removedAny) {
        tasks = cleaned;
        if (editingId && !tasks.some((item) => item.id === editingId)) {
          editingId = null;
        }
        if (
          toastState &&
          toastState.undoTaskId &&
          !tasks.some((item) => item.id === toastState.undoTaskId)
        ) {
          hideToast();
        }
        saveTasks(tasks);
      }

      if (removedAny || today !== lastRenderedDay) {
        render();
      }
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      addTask(input.value);
      input.value = '';
      input.focus();
    });

    // When the user reopens the tab the next day, remove yesterday's completed tasks and refresh task age.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        syncDayRollover();
      }
    });

    // Also roll over if the app stays open past midnight.
    setInterval(syncDayRollover, 60000);

    render();

    if (dataWasDamaged) {
      showToast(t('dataDamaged'), { duration: 8000 });
    }
  }

  window.BedayaTasks = { init };
})();
