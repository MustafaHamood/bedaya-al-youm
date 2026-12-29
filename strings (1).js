(function () {
  // All UI copy lives here so Arabic can be added cleanly in Phase 4.
  const STRINGS = {
    en: {
      pageTitle: 'Bedaya — Start of Day',
      appTitle: 'Bedaya',
      tasksSectionLabel: 'Today tasks',
      addPlaceholder: 'Add a task for today…',
      addButton: 'Add',
      addInputLabel: 'New task',
      emptyTitle: 'A clear start',
      emptyBody: 'No tasks yet. Write one below and begin your day calmly.',
      markComplete: 'Mark task complete',
      markIncomplete: 'Restore task',
      editTask: 'Edit task',
      editInputLabel: 'Edit task text',
      saveEdit: 'Save',
      cancelEdit: 'Cancel',
      deleteTask: 'Delete task',
      doneToastMessage: 'Task marked done',
      undoButton: 'Undo',
      exportButton: 'Export backup',
      importButton: 'Import backup',
      exportedToastMessage: 'Backup saved to Downloads',
      importedToastMessage: 'Backup imported',
      importInvalid: 'This file is not a Bedaya backup',
      importConfirm: 'Replace your current tasks with this backup?',
      deletedToastMessage: 'Task deleted',
      dataDamaged: 'Some saved data could not be read. A copy was kept.',
      prioritiesGroupLabel: 'Top priorities',
      prioritiesCount: '{count}/3',
      otherTasksGroupLabel: 'Other tasks',
      pinTask: 'Add to top 3 priorities',
      unpinTask: 'Remove from top 3 priorities',
      priorityLimitReached: 'You can pick up to 3 priorities',
      restoredWithoutPriority: 'Restored — 3 priorities already full',
      ageToday: 'Added today',
      ageOneDay: 'Pending 1 day',
      ageDays: 'Pending {count} days',
      summaryEmpty: '0 tasks',
      summaryAllDone: 'All done',
      summaryRemaining: '{count} left',
      completedGroupLabel: 'Done today',
    },
  };

  function getLang() {
    return 'en';
  }

  function getDir(lang) {
    return lang === 'ar' ? 'rtl' : 'ltr';
  }

  function t(key, vars) {
    const lang = getLang();
    const dict = STRINGS[lang] || STRINGS.en;
    let text = dict[key] ?? STRINGS.en[key] ?? key;

    if (vars) {
      Object.keys(vars).forEach((name) => {
        text = text.replaceAll(`{${name}}`, String(vars[name]));
      });
    }

    return text;
  }

  window.BEDAYA_STRINGS = STRINGS;
  window.BedayaI18n = { getLang, getDir, t };
})();
