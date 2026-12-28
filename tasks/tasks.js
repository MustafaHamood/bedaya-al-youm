(function () {
  const STORAGE_KEY = 'bedaya.tasks.v1';

  // Returns local calendar day as YYYY-MM-DD so "next day" matches the user's phone clock.
  function getDayKey(dateInput) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveTasks(tasks) {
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
    let undoState = null;

    const section = document.createElement('section');
    section.className = 'tasks-section';
    section.setAttribute('aria-label', t('tasksSectionLabel'));

    const listArea = document.createElement('div');
    section.appendChild(listArea);

    // Undo Done toast (sits just above the fixed quick-add composer)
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

    function hideUndoToast() {
      if (undoState && undoState.timerId) {
        clearTimeout(undoState.timerId);
      }
      undoState = null;
      toast.classList.remove('is-visible');
    }

    function showUndoDoneToast(taskId) {
      if (undoState && undoState.timerId) {
        clearTimeout(undoState.timerId);
      }
      toastMessage.textContent = t('doneToastMessage');
      toast.classList.add('is-visible');
      const timerId = setTimeout(hideUndoToast, 5000);
      undoState = { taskId, timerId };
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

    function createTaskElement(task) {
      const isCompleted = Boolean(task.completedAt);

      if (!isCompleted && task.id === editingId) {
        return createEditTaskElement(task);
      }

      const li = document.createElement('li');
      li.className = 'task-item';
      li.dataset.id = task.id;
      if (isCompleted) li.classList.add('is-completed');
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

      const actions = document.createElement('div');
      actions.className = 'task-actions';

      if (!isCompleted) {
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'task-edit';
        editBtn.setAttribute('aria-label', t('editTask'));
        editBtn.appendChild(createEditIcon());
        editBtn.addEventListener('click', () => startEdit(task.id));
        actions.appendChild(editBtn);
      }

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'task-delete';
      deleteBtn.setAttribute('aria-label', t('deleteTask'));
      deleteBtn.appendChild(createTrashIcon());
      deleteBtn.addEventListener('click', () => deleteTask(task.id));
      actions.appendChild(deleteBtn);

      li.appendChild(toggleBtn);
      li.appendChild(textEl);
      li.appendChild(actions);

      return li;
    }

    function render() {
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
      const completedTasks = tasks.filter((task) => Boolean(task.completedAt));

      const fragment = document.createDocumentFragment();

      if (activeTasks.length > 0) {
        const activeList = document.createElement('ul');
        activeList.className = 'tasks-list';
        activeList.id = 'active-tasks-list';
        activeTasks.forEach((task) => {
          activeList.appendChild(createTaskElement(task));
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
          completedList.appendChild(createTaskElement(task));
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
      };

      editingId = null;
      tasks.unshift(newTask);
      lastAddedId = newTask.id;
      saveTasks(tasks);
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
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

    function toggleTask(id) {
      const task = tasks.find((item) => item.id === id);
      if (!task) return;

      const markingDone = !task.completedAt;
      task.completedAt = markingDone ? new Date().toISOString() : null;

      if (editingId === id) {
        editingId = null;
      }

      saveTasks(tasks);
      render();

      if (markingDone) {
        showUndoDoneToast(id);
      } else if (undoState && undoState.taskId === id) {
        hideUndoToast();
      }
    }

    function undoDone() {
      if (!undoState) return;
      const task = tasks.find((item) => item.id === undoState.taskId);
      hideUndoToast();

      if (!task || !task.completedAt) return;
      task.completedAt = null;
      saveTasks(tasks);
      render();
    }

    function deleteTask(id) {
      if (editingId === id) {
        editingId = null;
      }
      if (undoState && undoState.taskId === id) {
        hideUndoToast();
      }
      tasks = tasks.filter((item) => item.id !== id);
      saveTasks(tasks);
      render();
    }

    function syncDayRollover() {
      const cleaned = pruneExpiredCompleted(tasks);
      if (cleaned.length !== tasks.length) {
        tasks = cleaned;
        if (editingId && !tasks.some((item) => item.id === editingId)) {
          editingId = null;
        }
        if (
          undoState &&
          !tasks.some((item) => item.id === undoState.taskId)
        ) {
          hideUndoToast();
        }
        saveTasks(tasks);
        render();
      }
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      addTask(input.value);
      input.value = '';
      input.focus();
    });

    // When the user reopens the tab the next day, remove yesterday's completed tasks.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        syncDayRollover();
      }
    });

    render();
  }

  window.BedayaTasks = { init };
})();
