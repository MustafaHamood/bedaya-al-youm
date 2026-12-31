(function () {
  // All UI copy lives here so Arabic can be added cleanly in Phase 4.
  const STRINGS = {
    en: {
      pageTitle: 'Bedaya — Start of Day',
      appTitle: 'Bedaya',
      tasksSectionLabel: 'Today tasks',
      addPlaceholder: 'What is on your mind?',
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
      sectionToday: "Today's tasks",
      sectionOverdue: 'Overdue',
      overdueHint: 'From earlier days. Move them when you are ready.',
      sectionCompleted: 'Completed today',
      sectionNest: 'Captured',
      menuEdit: 'Edit',
      menuPriority: 'Change priority',
      menuUnpin: 'Remove priority',
      menuMove: 'Move',
      menuDelete: 'Delete',
      taskActions: 'Task actions',
      priorityBadge: 'Priority',
      moveNest: 'Nest',
      moveToday: 'Today',
      moveTomorrow: 'Tomorrow',
      moveTitle: 'Move to',
      movedToast: 'Moved to {where}',
      detailsTitle: 'Task details',
      closeLabel: 'Close',
      timeLabel: 'Time',
      noTime: 'No time set',
      scheduledLabel: 'Scheduled',
      nestLabel: 'Nest',
      createdLabel: 'Created',
      sourceLabel: 'Added by',
      typedLabel: 'Typing',
      priorityLabel: 'Priority',
      progressText: '{done} of {total} done today',
      captureButton: 'Capture',
      typeButton: 'Type',
      speakButton: 'Speak',
      stopButton: 'Stop',
      moveToToday: 'For today',
      moveToNest: 'Back to Nest',
      todayNav: 'Today',
      nestNav: 'Nest',
      nestTagline: 'Capture. Keep. Organize later.',
      nestEmptyTitle: 'Nest is empty',
      nestEmptyBody: 'Type or speak a thought. It waits here until you pick a day.',
      todayEmptyTitle: 'Nothing for today',
      todayEmptyBody: 'Move tasks from Nest with "For today".',
      voiceLabel: 'From voice',
      micDenied: 'Allow microphone access in Chrome settings to use Speak',
      voiceNeedsInternet: 'Speak needs internet. You can still type.',
      voiceNoSpeech: 'Nothing was heard. Tap Speak and try again.',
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
    ar: {
      pageTitle: 'بداية — بداية اليوم',
      appTitle: 'بداية',
      tasksSectionLabel: 'مهام اليوم',
      addPlaceholder: 'اكتب فكرة أو مهمة…',
      addButton: 'إضافة',
      addInputLabel: 'مهمة جديدة',
      emptyTitle: 'بداية هادية',
      emptyBody: 'مفيش مهام لسه. اكتب واحدة تحت وابدأ يومك بهدوء.',
      markComplete: 'علّم المهمة كمنجزة',
      markIncomplete: 'استرجع المهمة',
      editTask: 'تعديل المهمة',
      editInputLabel: 'تعديل نص المهمة',
      saveEdit: 'حفظ',
      cancelEdit: 'إلغاء',
      deleteTask: 'حذف المهمة',
      doneToastMessage: 'تم إنجاز المهمة',
      undoButton: 'تراجع',
      sectionToday: 'مهام النهارده',
      sectionOverdue: 'متأخرة',
      overdueHint: 'من أيام فاتت. انقلها لما تكون جاهز.',
      sectionCompleted: 'اتعملت النهارده',
      sectionNest: 'المحفوظة',
      menuEdit: 'تعديل',
      menuPriority: 'غيّر الأولوية',
      menuUnpin: 'شيل الأولوية',
      menuMove: 'انقل',
      menuDelete: 'امسح',
      taskActions: 'إجراءات المهمة',
      priorityBadge: 'أولوية',
      moveNest: 'Nest',
      moveToday: 'النهارده',
      moveTomorrow: 'بكرة',
      moveTitle: 'انقل لـ',
      movedToast: 'اتنقلت لـ {where}',
      detailsTitle: 'تفاصيل المهمة',
      closeLabel: 'إغلاق',
      timeLabel: 'الوقت',
      noTime: 'من غير وقت',
      scheduledLabel: 'متجدولة',
      nestLabel: 'Nest',
      createdLabel: 'اتضافت',
      sourceLabel: 'اتضافت بـ',
      typedLabel: 'كتابة',
      priorityLabel: 'أولوية',
      progressText: '{done} من {total} اتعملوا النهارده',
      captureButton: 'احفظ',
      typeButton: 'اكتب',
      speakButton: 'تكلّم',
      stopButton: 'وقّف',
      moveToToday: 'للنهارده',
      moveToNest: 'رجّعها لـ Nest',
      todayNav: 'النهارده',
      nestNav: 'Nest',
      nestTagline: 'امسك الفكرة، ورتّبها بعدين.',
      nestEmptyTitle: 'Nest فاضية',
      nestEmptyBody: 'اكتب أو قول فكرة، وهتستنى هنا لحد ما تختار يوم.',
      todayEmptyTitle: 'مفيش حاجة للنهارده',
      todayEmptyBody: 'انقل مهام من Nest بزرار "للنهارده".',
      voiceLabel: 'بالصوت',
      micDenied: 'اسمح للميكروفون من إعدادات Chrome عشان تستخدم تكلّم',
      voiceNeedsInternet: 'التكلم محتاج إنترنت. تقدر تكتب عادي.',
      voiceNoSpeech: 'ما سمعتش حاجة. اضغط تكلّم وجرب تاني.',
      exportButton: 'تصدير نسخة احتياطية',
      importButton: 'استيراد نسخة احتياطية',
      exportedToastMessage: 'النسخة اتحفظت في التنزيلات',
      importedToastMessage: 'النسخة اتستوردت',
      importInvalid: 'الملف ده مش نسخة احتياطية من بداية',
      importConfirm: 'تستبدل مهامك الحالية بالنسخة دي؟',
      deletedToastMessage: 'تم حذف المهمة',
      dataDamaged: 'في بيانات محفوظة متقدرتش تتقري. اتحفظت نسخة منها.',
      prioritiesGroupLabel: 'أهم 3 أولويات',
      prioritiesCount: '{count}/3',
      otherTasksGroupLabel: 'مهام تانية',
      pinTask: 'ضيفها لأهم 3 أولويات',
      unpinTask: 'شيلها من أهم 3 أولويات',
      priorityLimitReached: 'تقدر تختار 3 أولويات بس',
      restoredWithoutPriority: 'اترجعت — الأولويات الـ3 مليانة',
      ageToday: 'اتضافت النهاردة',
      ageOneDay: 'مستنية يوم',
      ageDays: 'مستنية {count} أيام',
      summaryEmpty: '0 مهام',
      summaryAllDone: 'خلصنا كله',
      summaryRemaining: 'فاضل {count}',
      completedGroupLabel: 'اتعملت النهاردة',
    },
  };

  function getLang() {
    try {
      const saved = localStorage.getItem('bedaya.lang');
      if (saved === 'ar' || saved === 'en') return saved;
    } catch {
      // Storage unavailable: fall back to English.
    }
    return 'en';
  }

  function setLang(lang) {
    try {
      localStorage.setItem('bedaya.lang', lang);
    } catch {
      // Ignore: the choice just won't be remembered.
    }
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
  window.BedayaI18n = { getLang, setLang, getDir, t };
})();
