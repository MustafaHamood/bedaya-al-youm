// Bedaya data layer: storage, migration and task rules. No DOM code here.
(function () {
  const STORAGE_KEY = 'bedaya.tasks.v1';
  const SCHEMA_VERSION = 3;
  const MAX_PRIORITIES = 3;
  const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

  const state = { canSave: true, damaged: false, backupRaw: null };
  const lastSeen = new Map();

  function getDayKey(input) {
    const d = input instanceof Date ? input : new Date(input);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  function todayKey() {
    return getDayKey(new Date());
  }

  function shiftDay(key, days) {
    const [y, m, d] = key.split('-').map(Number);
    return getDayKey(new Date(y, m - 1, d + days));
  }

  function createId() {
    return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function normalizeTime(value) {
    return typeof value === 'string' && TIME_RE.test(value) ? value : null;
  }

  // Accepts v1 (destination only), v2 and v3 items.
  function normalizeTask(item) {
    const created = item.createdAt || nowIso();
    let scheduledFor = null;
    if (typeof item.scheduledFor === 'string' && DAY_RE.test(item.scheduledFor)) {
      scheduledFor = item.scheduledFor;
    } else if (item.destination === 'today') {
      // Old "today" tasks had no date: they belong to the day they were created.
      scheduledFor = getDayKey(created);
    }
    return {
      id: typeof item.id === 'string' ? item.id : createId(),
      text: item.text.trim() || '…',
      createdAt: created,
      updatedAt: item.updatedAt || created,
      completedAt: item.completedAt || null,
      pinned: Boolean(item.pinned) && !item.completedAt,
      scheduledFor,
      time: normalizeTime(item.time),
      source: item.source === 'voice' ? 'voice' : 'text',
    };
  }

  function loadStore() {
    state.damaged = false;
    state.backupRaw = null;
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch {
      state.canSave = false;
      return { tasks: [], archive: [] };
    }
    if (!raw) return { tasks: [], archive: [] };

    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }

    let list = null;
    let archive = [];
    if (Array.isArray(parsed)) {
      list = parsed;
    } else if (parsed && Array.isArray(parsed.tasks)) {
      list = parsed.tasks;
      if (Array.isArray(parsed.archive)) archive = parsed.archive;
    }

    const valid = (item) => Boolean(item) && typeof item.text === 'string';
    if (list && list.every(valid) && archive.every(valid)) {
      if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION) state.backupRaw = raw;
      return { tasks: list.map(normalizeTask), archive: archive.map(normalizeTask) };
    }

    state.damaged = true;
    try {
      localStorage.setItem(`${STORAGE_KEY}.damaged-${Date.now()}`, raw);
    } catch {
      state.canSave = false;
    }
    return {
      tasks: list ? list.filter(valid).map(normalizeTask) : [],
      archive: archive.filter(valid).map(normalizeTask),
    };
  }

  // Keep a copy of the old format before the first write in a new format.
  function backupIfMigrated() {
    if (!state.backupRaw) return;
    try {
      localStorage.setItem(`${STORAGE_KEY}.backup-v2-${Date.now()}`, state.backupRaw);
    } catch {
      state.canSave = false;
    }
    state.backupRaw = null;
  }

  function saveStore(store) {
    if (!state.canSave) return;
    const stamp = nowIso();
    store.tasks.forEach((task) => {
      const fingerprint = JSON.stringify({ ...task, updatedAt: null });
      if (lastSeen.has(task.id) && lastSeen.get(task.id) !== fingerprint) {
        task.updatedAt = stamp;
      }
      lastSeen.set(task.id, fingerprint);
    });
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ schemaVersion: SCHEMA_VERSION, tasks: store.tasks, archive: store.archive })
      );
    } catch {
      // Storage full or unavailable: the app keeps working in memory.
    }
  }

  // Completed on an earlier day: move to the historical record, not the Today list.
  function rollOver(store) {
    const today = todayKey();
    const keep = [];
    const move = [];
    store.tasks.forEach((task) => {
      if (task.completedAt && getDayKey(task.completedAt) !== today) move.push(task);
      else keep.push(task);
    });
    return { tasks: keep, archive: store.archive.concat(move) };
  }

  const byDay = (a, b) => (a.scheduledFor || '').localeCompare(b.scheduledFor || '');
  const byTime = (list) => {
    const timed = list.filter((task) => task.time).sort((a, b) => a.time.localeCompare(b.time));
    return timed.concat(list.filter((task) => !task.time));
  };

  const selectNest = (tasks) => tasks.filter((task) => !task.completedAt && !task.scheduledFor);
  const selectToday = (tasks) => {
    const today = todayKey();
    return tasks.filter((task) => !task.completedAt && task.scheduledFor === today);
  };
  const selectOverdue = (tasks) => {
    const today = todayKey();
    return tasks
      .filter((task) => !task.completedAt && task.scheduledFor && task.scheduledFor < today)
      .sort((a, b) => byDay(a, b) || (a.time || '99:99').localeCompare(b.time || '99:99'));
  };
  const selectCompletedToday = (tasks) => {
    const today = todayKey();
    return tasks.filter((task) => task.completedAt && getDayKey(task.completedAt) === today);
  };
  const activePinnedCount = (tasks) => tasks.filter((task) => !task.completedAt && task.pinned).length;

  window.BedayaStore = {
    STORAGE_KEY,
    MAX_PRIORITIES,
    TIME_RE,
    state,
    getDayKey,
    todayKey,
    shiftDay,
    createId,
    nowIso,
    normalizeTask,
    normalizeTime,
    loadStore,
    saveStore,
    backupIfMigrated,
    rollOver,
    byTime,
    selectNest,
    selectToday,
    selectOverdue,
    selectCompletedToday,
    activePinnedCount,
  };
})();
