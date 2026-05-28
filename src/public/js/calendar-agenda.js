document.addEventListener('DOMContentLoaded', () => {
  const agendaStage = document.querySelector('[data-calendar-agenda]');
  const calendarRoot = agendaStage ? agendaStage.querySelector('[data-calendar-root]') : null;
  const configElement = document.querySelector('[data-calendar-config]');

  if (!agendaStage || !calendarRoot || !configElement || !window.FullCalendar || !window.FullCalendar.Calendar) {
    return;
  }

  document.body.classList.add('app-body-agenda');

  const csrfTokenMeta = document.querySelector('meta[name="csrf-token"]');

  const getCsrfHeaders = (headers = {}) => {
    const csrfToken = String(csrfTokenMeta && csrfTokenMeta.getAttribute('content') ? csrfTokenMeta.getAttribute('content') : '').trim();

    if (!csrfToken) {
      return headers;
    }

    return {
      ...headers,
      'X-CSRF-Token': csrfToken,
    };
  };

  let config = null;

  try {
    config = JSON.parse(configElement.textContent || '{}');
  } catch (error) {
    return;
  }

  const stateStartElement = document.querySelector('[data-calendar-state-start]');
  const stateViewElement = document.querySelector('[data-calendar-state-view]');
  const stateDayElement = document.querySelector('[data-calendar-state-day]');
  const toggleReturnElement = document.querySelector('.calendar-tabbar-toggle input[name="returnTo"]');
  const preferenceViewElement = document.querySelector('[data-calendar-preference-view]');
  const calendarTitleElement = agendaStage.querySelector('[data-calendar-title]');
  const calendarPrevButton = agendaStage.querySelector('[data-calendar-prev]');
  const calendarNextButton = agendaStage.querySelector('[data-calendar-next]');
  const calendarViewButtons = Array.from(agendaStage.querySelectorAll('[data-calendar-view]'));

  const previewPopover = agendaStage.querySelector('[data-calendar-preview-popover]');
  const previewSourceElement = agendaStage.querySelector('[data-calendar-preview-source]');
  const previewTitleElement = agendaStage.querySelector('[data-calendar-preview-title]');
  const previewDateTimeElement = agendaStage.querySelector('[data-calendar-preview-datetime]');
  const previewTypeElement = agendaStage.querySelector('[data-calendar-preview-type]');
  const previewLocationElement = agendaStage.querySelector('[data-calendar-preview-location]');
  const previewDescriptionElement = agendaStage.querySelector('[data-calendar-preview-description]');
  const previewViewLink = agendaStage.querySelector('[data-calendar-preview-view]');
  const previewEditLink = agendaStage.querySelector('[data-calendar-preview-edit]');

  const createPopover = agendaStage.querySelector('[data-calendar-create-popover]');
  const createForm = agendaStage.querySelector('[data-calendar-create-form]');
  const createContextElement = agendaStage.querySelector('[data-calendar-create-context]');
  const createDateInput = agendaStage.querySelector('[data-calendar-create-date]');
  const createTitleInput = agendaStage.querySelector('[data-calendar-create-title]');
  const createStartInput = agendaStage.querySelector('[data-calendar-create-start]');
  const createEndInput = agendaStage.querySelector('[data-calendar-create-end]');
  const createScopeField = agendaStage.querySelector('[data-calendar-admin-scope-field]');
  const createScopeInput = agendaStage.querySelector('[data-calendar-create-scope]');
  const createPersonalField = agendaStage.querySelector('[data-calendar-personal-field]');
  const createCategoryInput = agendaStage.querySelector('[data-calendar-create-category]');
  const createGlobalFields = agendaStage.querySelector('[data-calendar-global-fields]');
  const createEventTypeInput = agendaStage.querySelector('[data-calendar-create-event-type]');
  const createLocationInput = agendaStage.querySelector('[data-calendar-create-location]');
  const createErrorElement = agendaStage.querySelector('[data-calendar-create-error]');
  const createSubmitButton = agendaStage.querySelector('[data-calendar-create-submit]');
  const createFullLink = agendaStage.querySelector('[data-calendar-create-full-link]');
  const fieldErrorElements = Array.from(agendaStage.querySelectorAll('[data-calendar-field-error]'));
  const closeButtons = Array.from(agendaStage.querySelectorAll('[data-calendar-close-popovers]'));

  const dateLabelFormatter = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const escapeHtml = (value) =>
    String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  let persistedDefaultView = config.defaultView === 'week' ? 'week' : 'month';

  const persistAgendaPreferences = async (updates = {}) => {
    if (!config.preferencesUrl) {
      return;
    }

    const payload = {};

    if (updates.defaultView === 'week' || updates.defaultView === 'month') {
      payload.defaultView = updates.defaultView;
    }

    if (typeof updates.showGlobalEvents === 'boolean') {
      payload.showGlobalEvents = updates.showGlobalEvents;
    }

    if (!Object.keys(payload).length) {
      return;
    }

    try {
      await window.fetch(config.preferencesUrl, {
        method: 'POST',
        headers: getCsrfHeaders({
          'Content-Type': 'application/json',
          Accept: 'application/json',
        }),
        credentials: 'same-origin',
        keepalive: true,
        body: JSON.stringify(payload),
      });
    } catch (error) {
      // La agenda sigue funcionando aunque falle la persistencia asíncrona.
    }
  };

  const toDateKey = (value) => {
    const parsedDate = value instanceof Date ? value : new Date(value);

    if (!(parsedDate instanceof Date) || Number.isNaN(parsedDate.getTime())) {
      return '';
    }

    const year = parsedDate.getFullYear();
    const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
    const day = String(parsedDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const toTimeString = (value) => {
    if (!value) {
      return '';
    }

    const normalized = typeof value === 'string' ? value : new Date(value).toISOString();
    const matchedTime = String(normalized).match(/(\d{2}:\d{2})/);
    return matchedTime ? matchedTime[1] : '';
  };

  const formatDayLabel = (dateKey) => {
    const parsedDate = new Date(`${dateKey}T00:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
      return '';
    }

    const label = dateLabelFormatter.format(parsedDate);
    return label.charAt(0).toUpperCase() + label.slice(1);
  };

  const capitalizeLabel = (value) => {
    const normalizedValue = String(value || '').trim();

    if (!normalizedValue) {
      return '';
    }

    return normalizedValue.charAt(0).toUpperCase() + normalizedValue.slice(1);
  };

  const isNightTheme = () => document.documentElement.getAttribute('data-theme') === 'night';

  const addMinutes = (time, minutes) => {
    const matched = String(time || '').match(/^(\d{2}):(\d{2})$/);

    if (!matched) {
      return '';
    }

    const baseMinutes = Number.parseInt(matched[1], 10) * 60 + Number.parseInt(matched[2], 10) + minutes;
    const safeMinutes = Math.max(0, Math.min(baseMinutes, 23 * 60 + 59));
    const hours = String(Math.floor(safeMinutes / 60)).padStart(2, '0');
    const nextMinutes = String(safeMinutes % 60).padStart(2, '0');
    return `${hours}:${nextMinutes}`;
  };

  const getDefaultTimesForDate = (date, isAllDay) => {
    if (isAllDay) {
      return {
        startTime: '09:00',
        endTime: '10:00',
      };
    }

    const startTime = toTimeString(date);
    return {
      startTime,
      endTime: addMinutes(startTime, 60) || '10:00',
    };
  };

  const clearFieldErrors = () => {
    fieldErrorElements.forEach((element) => {
      element.textContent = '';
    });

    if (createErrorElement) {
      createErrorElement.hidden = true;
      createErrorElement.textContent = '';
    }
  };

  const applyFieldErrors = (fieldErrors = {}) => {
    fieldErrorElements.forEach((element) => {
      const fieldName = String(element.dataset.calendarFieldError || '');
      element.textContent = fieldName && fieldErrors[fieldName] ? fieldErrors[fieldName] : '';
    });
  };

  const setPopoverPosition = (popover, anchor = {}) => {
    if (!popover) {
      return;
    }

    const viewportPadding = 16;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    if (viewportWidth <= 900) {
      popover.style.left = `${Math.max(viewportPadding, (viewportWidth - popover.offsetWidth) / 2)}px`;
      popover.style.top = `${Math.max(viewportPadding, viewportHeight - popover.offsetHeight - viewportPadding)}px`;
      return;
    }

    const fallbackX = viewportWidth / 2;
    const fallbackY = calendarRoot.getBoundingClientRect().top + 72;
    const anchorX = Number.isFinite(anchor.x) ? anchor.x : fallbackX;
    const anchorY = Number.isFinite(anchor.y) ? anchor.y : fallbackY;
    const maxLeft = viewportWidth - popover.offsetWidth - viewportPadding;
    const maxTop = viewportHeight - popover.offsetHeight - viewportPadding;
    const left = Math.min(Math.max(anchorX, viewportPadding), maxLeft);
    const top = Math.min(Math.max(anchorY, viewportPadding), maxTop);

    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  };

  const closePopovers = () => {
    [previewPopover, createPopover].forEach((popover) => {
      if (!popover) {
        return;
      }

      popover.classList.add('is-hidden');
      popover.dataset.open = '0';
    });
  };

  const openPopover = (popover, anchor) => {
    if (!popover) {
      return;
    }

    [previewPopover, createPopover].forEach((candidate) => {
      if (candidate && candidate !== popover) {
        candidate.classList.add('is-hidden');
        candidate.dataset.open = '0';
      }
    });

    popover.classList.remove('is-hidden');
    popover.dataset.open = '1';
    setPopoverPosition(popover, anchor);
  };

  const syncQuickCreateFields = () => {
    const scope = config.isAdmin && createScopeInput ? String(createScopeInput.value || 'personal') : 'personal';
    const isGlobal = scope === 'global';

    if (createPersonalField) {
      createPersonalField.hidden = isGlobal;
    }

    if (createGlobalFields) {
      createGlobalFields.hidden = !isGlobal;
    }

    if (createFullLink) {
      createFullLink.href = isGlobal ? config.generalFormUrl : config.personalFormUrl;
      const createFullLinkLabel = createFullLink.querySelector('span:last-child');

      if (createFullLinkLabel) {
        createFullLinkLabel.textContent = isGlobal ? 'Abrir formulario global' : 'Abrir formulario completo';
      }
    }
  };

  const extractEventData = (eventLike) => {
    const plainEvent = typeof eventLike.toPlainObject === 'function' ? eventLike.toPlainObject() : eventLike;
    const extendedProps = plainEvent.extendedProps || {};

    return {
      title: plainEvent.title || '',
      source: extendedProps.source || 'personal',
      sourceLabel: extendedProps.sourceLabel || 'Personal',
      categoryLabel: extendedProps.categoryLabel || 'Personal',
      dateLabel: extendedProps.dateLabel || '',
      timeLabel: extendedProps.timeLabel || 'Todo el día',
      location: extendedProps.location || '',
      description: extendedProps.description || '',
      viewUrl: extendedProps.viewUrl || plainEvent.url || '#',
      editUrl: extendedProps.editUrl || '',
      canEdit: Boolean(extendedProps.canEdit),
      startDateKey: String(plainEvent.start || '').slice(0, 10),
    };
  };

  const openPreviewPopover = (eventLike, anchor) => {
    const eventData = extractEventData(eventLike);

    if (previewSourceElement) {
      previewSourceElement.textContent = `${eventData.sourceLabel} · ${eventData.categoryLabel}`;
      previewSourceElement.dataset.source = eventData.source;
    }

    if (previewTitleElement) {
      previewTitleElement.textContent = eventData.title;
    }

    if (previewDateTimeElement) {
      previewDateTimeElement.textContent = `${eventData.dateLabel} · ${eventData.timeLabel}`;
    }

    if (previewTypeElement) {
      previewTypeElement.textContent = eventData.categoryLabel;
    }

    if (previewLocationElement) {
      previewLocationElement.hidden = !eventData.location;
      previewLocationElement.textContent = eventData.location ? `Ubicacion: ${eventData.location}` : '';
    }

    if (previewDescriptionElement) {
      previewDescriptionElement.hidden = !eventData.description;
      previewDescriptionElement.textContent = eventData.description || '';
    }

    if (previewViewLink) {
      previewViewLink.href = eventData.viewUrl;
    }

    if (previewEditLink) {
      previewEditLink.hidden = !eventData.canEdit;
      previewEditLink.href = eventData.canEdit ? eventData.editUrl : '#';
    }

    focusedDateKey = eventData.startDateKey || focusedDateKey;
    updateActiveDateStyles();
    openPopover(previewPopover, anchor);
  };

  const fillCreateContext = (dateKey, startTime, endTime) => {
    if (!createContextElement) {
      return;
    }

    createContextElement.textContent = `${formatDayLabel(dateKey)} · ${startTime} - ${endTime}`;
  };

  const openCreatePopover = ({ dateKey, startTime, endTime, anchor }) => {
    clearFieldErrors();

    if (createForm) {
      createForm.reset();
    }

    if (createDateInput) {
      createDateInput.value = dateKey;
    }

    if (createStartInput) {
      createStartInput.value = startTime;
    }

    if (createEndInput) {
      createEndInput.value = endTime;
    }

    if (createTitleInput) {
      createTitleInput.value = '';
    }

    if (createCategoryInput) {
      createCategoryInput.value = '';
    }

    if (createLocationInput) {
      createLocationInput.value = '';
    }

    if (config.isAdmin && createScopeField) {
      createScopeField.hidden = false;
      if (createScopeInput) {
        createScopeInput.value = 'personal';
      }
    }

    fillCreateContext(dateKey, startTime, endTime);
    syncQuickCreateFields();
    focusedDateKey = dateKey;
    updateActiveDateStyles();
    openPopover(createPopover, anchor);

    window.setTimeout(() => {
      if (createTitleInput) {
        createTitleInput.focus();
      }
    }, 0);
  };

  const getAnchorFromPoint = (point) => {
    if (!point) {
      return null;
    }

    return {
      x: point.x,
      y: point.y,
    };
  };

  const getAnchorFromElement = (element) => {
    if (!element || typeof element.getBoundingClientRect !== 'function') {
      return null;
    }

    const rect = element.getBoundingClientRect();
    return {
      x: rect.left + Math.min(rect.width + 16, 40),
      y: rect.top + Math.min(rect.height + 16, 48),
    };
  };

  const openCreateFromDateClick = (info) => {
    const dateKey = String(info.dateStr || '').slice(0, 10);
    const defaults = getDefaultTimesForDate(info.date, info.allDay);
    openCreatePopover({
      dateKey,
      startTime: defaults.startTime,
      endTime: defaults.endTime,
      anchor: getAnchorFromPoint(info.jsEvent ? { x: info.jsEvent.clientX + 12, y: info.jsEvent.clientY + 12 } : null),
    });
  };

  const openCreateFromSelection = (info) => {
    const dateKey = toDateKey(info.start);
    const startTime = info.allDay ? '09:00' : toTimeString(info.start);
    const endTime = info.allDay ? '10:00' : toTimeString(info.end) || addMinutes(startTime, 60);
    const anchor = getAnchorFromElement(calendarRoot.querySelector(`[data-date="${dateKey}"]`));

    openCreatePopover({
      dateKey,
      startTime,
      endTime,
      anchor,
    });
  };

  const computeCalendarHeight = () => {
    const top = calendarRoot.getBoundingClientRect().top;
    const viewportHeight = window.innerHeight;
    return Math.max(640, viewportHeight - top - 24);
  };

  const formatToolbarTitle = () => {
    if (!calendar) {
      return '';
    }

    if (calendar.view.type === 'dayGridMonth') {
      return capitalizeLabel(
        new Intl.DateTimeFormat('es-ES', {
          month: 'long',
          year: 'numeric',
        }).format(calendar.getDate())
      );
    }

    const startDate = calendar.view.currentStart;
    const endDate = new Date(calendar.view.currentEnd.getTime() - 86400000);
    const startLabel = new Intl.DateTimeFormat('es-ES', {
      day: 'numeric',
      month: 'short',
    }).format(startDate);
    const endLabel = new Intl.DateTimeFormat('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(endDate);

    return `${capitalizeLabel(startLabel)} - ${endLabel}`;
  };

  const updateCustomToolbar = () => {
    if (calendarTitleElement) {
      calendarTitleElement.textContent = formatToolbarTitle();
    }

    calendarViewButtons.forEach((button) => {
      const targetView = button.dataset.calendarView;
      const isActive = targetView === calendar.view.type;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  };

  const syncHistoryState = () => {
    if (!calendar) {
      return;
    }

    const currentView = calendar.view.type === 'timeGridWeek' ? 'week' : 'month';
    const currentStartKey = toDateKey(calendar.view.currentStart);
    const nextQuery = new URLSearchParams();

    if (currentView === 'week') {
      nextQuery.set('view', 'week');
    }

    if (currentStartKey) {
      nextQuery.set('start', currentStartKey);
    }

    if (focusedDateKey) {
      nextQuery.set('day', focusedDateKey);
    }

    const nextPath = `/calendario/agenda${nextQuery.toString() ? `?${nextQuery.toString()}` : ''}`;

    if (stateStartElement) {
      stateStartElement.value = currentStartKey;
    }

    if (stateViewElement) {
      stateViewElement.value = currentView;
    }

    if (stateDayElement) {
      stateDayElement.value = focusedDateKey || '';
    }

    if (toggleReturnElement) {
      toggleReturnElement.value = nextPath;
    }

    if (preferenceViewElement) {
      preferenceViewElement.value = currentView;
    }

    window.history.replaceState(null, '', nextPath);
  };

  const updateActiveDateStyles = () => {
    agendaStage.querySelectorAll('.is-active-date').forEach((element) => {
      element.classList.remove('is-active-date');
    });

    if (!focusedDateKey) {
      return;
    }

    agendaStage.querySelectorAll(`[data-date="${focusedDateKey}"]`).forEach((element) => {
      element.classList.add('is-active-date');
    });
  };

  const applyTodayHighlight = () => {
    const shouldForceNightStyles = isNightTheme();
    const todayBackground = 'rgba(121, 168, 255, 0.22)';
    const todayNumberBackground = 'rgba(121, 168, 255, 0.34)';
    const todayElements = Array.from(
      calendarRoot.querySelectorAll(
        '.fc-day-today, td.fc-daygrid-day.fc-day-today, td.fc-timegrid-col.fc-day-today, .fc-timegrid-col-frame, .fc-daygrid-day-frame'
      )
    );

    todayElements.forEach((element) => {
      const isTodayCell =
        element.classList.contains('fc-day-today') ||
        (element.parentElement && element.parentElement.classList.contains('fc-day-today'));

      if (!isTodayCell) {
        return;
      }

      if (shouldForceNightStyles) {
        element.style.backgroundColor = todayBackground;
        element.style.background = todayBackground;
      } else {
        element.style.removeProperty('background-color');
        element.style.removeProperty('background');
      }
    });

    const todayNumbers = Array.from(calendarRoot.querySelectorAll('.fc-day-today .fc-daygrid-day-number'));

    todayNumbers.forEach((element) => {
      if (shouldForceNightStyles) {
        element.style.backgroundColor = todayNumberBackground;
        element.style.background = todayNumberBackground;
      } else {
        element.style.removeProperty('background-color');
        element.style.removeProperty('background');
      }
    });
  };

  const applyWeekendHighlight = () => {
    const weekendBackground = isNightTheme() ? '#1f2a3f' : '#e2e8f0';
    const weekendElements = Array.from(
      calendarRoot.querySelectorAll(
        '.fc-day-sat, .fc-day-sun, td.fc-daygrid-day.fc-day-sat, td.fc-daygrid-day.fc-day-sun, td.fc-timegrid-col.fc-day-sat, td.fc-timegrid-col.fc-day-sun'
      )
    );

    weekendElements.forEach((element) => {
      const isWeekendCell =
        element.classList.contains('fc-day-sat') ||
        element.classList.contains('fc-day-sun') ||
        (element.parentElement && (element.parentElement.classList.contains('fc-day-sat') || element.parentElement.classList.contains('fc-day-sun')));

      if (!isWeekendCell) {
        return;
      }

      element.style.backgroundColor = weekendBackground;
      element.style.background = weekendBackground;
    });
  };

  const applyHeaderHighlight = () => {
    const shouldForceNightStyles = isNightTheme();
    const headerBackground = '#202c42';
    const headerTextColor = '#c9d4e8';

    const headerContainers = Array.from(
      calendarRoot.querySelectorAll('.fc-col-header-cell, .fc-scrollgrid-section-header > *, .fc-col-header .fc-scrollgrid-sync-inner')
    );

    headerContainers.forEach((element) => {
      if (shouldForceNightStyles) {
        element.style.backgroundColor = headerBackground;
        element.style.background = headerBackground;
      } else {
        element.style.removeProperty('background-color');
        element.style.removeProperty('background');
      }
    });

    const headerLabels = Array.from(calendarRoot.querySelectorAll('.fc-col-header-cell-cushion'));

    headerLabels.forEach((element) => {
      if (shouldForceNightStyles) {
        element.style.color = headerTextColor;
      } else {
        element.style.removeProperty('color');
      }
    });
  };

  const refreshThemeHighlights = () => {
    applyHeaderHighlight();
    applyWeekendHighlight();
    applyTodayHighlight();
    updateActiveDateStyles();
  };

  const resetMonthViewLayout = () => {
    const monthViewHarnesses = Array.from(calendarRoot.querySelectorAll('.fc-view-harness'));
    const monthViews = Array.from(calendarRoot.querySelectorAll('.fc-dayGridMonth-view'));
    const monthRows = Array.from(calendarRoot.querySelectorAll('.fc-dayGridMonth-view .fc-daygrid-body tbody tr'));
    const monthCells = Array.from(calendarRoot.querySelectorAll('.fc-dayGridMonth-view .fc-daygrid-day'));
    const monthFrames = Array.from(calendarRoot.querySelectorAll('.fc-dayGridMonth-view .fc-daygrid-day-frame'));
    const monthTables = Array.from(
      calendarRoot.querySelectorAll('.fc-dayGridMonth-view .fc-scrollgrid-sync-table, .fc-dayGridMonth-view .fc-daygrid-body table, .fc-dayGridMonth-view .fc-col-header table')
    );

    calendarRoot.style.removeProperty('--calendar-month-cell-height');

    monthViewHarnesses.forEach((monthViewHarness) => {
      monthViewHarness.style.removeProperty('height');
      monthViewHarness.style.removeProperty('min-height');
      monthViewHarness.style.removeProperty('overflow');
    });

    monthViews.forEach((monthView) => {
      monthView.style.removeProperty('width');
      monthView.style.removeProperty('transform');
      monthView.style.removeProperty('transform-origin');
      monthView.style.removeProperty('left');
      monthView.style.removeProperty('position');
    });

    monthTables.forEach((table) => {
      table.style.removeProperty('width');
      table.style.removeProperty('min-width');
    });

    monthRows.forEach((row) => {
      row.style.removeProperty('height');
    });

    [...monthCells, ...monthFrames].forEach((element) => {
      element.style.removeProperty('width');
      element.style.removeProperty('height');
      element.style.removeProperty('min-height');
      element.style.removeProperty('max-height');
    });
  };

  const updateMonthCellRatio = () => {
    if (!calendar) {
      return;
    }

    resetMonthViewLayout();

    if (calendar.view.type !== 'dayGridMonth') {
      return;
    }

    const monthViewHarness =
      calendarRoot.querySelector('.fc-view-harness-active') || calendarRoot.querySelector('.fc-view-harness');
    const monthView =
      calendarRoot.querySelector('.fc-view-harness-active .fc-dayGridMonth-view') ||
      calendarRoot.querySelector('.fc-dayGridMonth-view');
    const monthRows = monthView ? Array.from(monthView.querySelectorAll('.fc-daygrid-body tbody tr')) : [];
    const monthCells = monthView ? Array.from(monthView.querySelectorAll('.fc-daygrid-day')) : [];
    const monthFrames = monthView ? Array.from(monthView.querySelectorAll('.fc-daygrid-day-frame')) : [];
    const monthTables = monthView ? Array.from(monthView.querySelectorAll('.fc-scrollgrid-sync-table, .fc-daygrid-body table, .fc-col-header table')) : [];

    if (!monthViewHarness || !monthView || !monthCells.length || !monthRows.length) {
      return;
    }

    const monthHeader = monthView.querySelector('.fc-col-header');
    const availableHeight = Math.max(1, window.innerHeight - monthViewHarness.getBoundingClientRect().top - 16);
    const headerHeight = monthHeader ? Math.ceil(monthHeader.getBoundingClientRect().height) : 0;
    const rowCount = Math.max(1, monthRows.length);
    const bodyHeight = Math.max(1, availableHeight - headerHeight);
    const cellHeight = Math.floor(bodyHeight / rowCount);
    const fittedGridHeight = cellHeight * rowCount;

    calendarRoot.style.setProperty('--calendar-month-cell-height', `${cellHeight}px`);

    monthTables.forEach((table) => {
      table.style.width = '100%';
      table.style.minWidth = '100%';
      table.style.tableLayout = 'fixed';
    });

    monthRows.forEach((row) => {
      row.style.height = `${cellHeight}px`;
    });

    [...monthCells, ...monthFrames].forEach((element) => {
      element.style.height = `${cellHeight}px`;
      element.style.minHeight = `${cellHeight}px`;
      element.style.maxHeight = `${cellHeight}px`;
    });

    monthView.style.width = '100%';
    monthViewHarness.style.height = `${headerHeight + fittedGridHeight + 2}px`;
    monthViewHarness.style.minHeight = `${headerHeight + fittedGridHeight + 2}px`;
    monthViewHarness.style.overflow = 'hidden';
  };

  const updateCalendarSizingByView = () => {
    if (!calendar) {
      return;
    }

    const isMonthView = calendar.view.type === 'dayGridMonth';
    calendarRoot.style.minHeight = isMonthView ? '0px' : '640px';
    calendar.setOption('height', isMonthView ? 'auto' : computeCalendarHeight());
    calendar.updateSize();
    window.requestAnimationFrame(() => {
      updateMonthCellRatio();
    });
  };

  let calendar = null;
  let focusedDateKey = String(config.initialDate || '').slice(0, 10);

  calendar = new window.FullCalendar.Calendar(calendarRoot, {
    initialView: config.initialView || 'dayGridMonth',
    initialDate: config.initialDate || undefined,
    locale: 'es',
    firstDay: 1,
    nowIndicator: true,
    selectable: true,
    selectMirror: true,
    allDaySlot: false,
    dayMaxEventRows: 4,
    moreLinkClick: 'popover',
    height: 'auto',
    slotMinTime: '07:00:00',
    slotMaxTime: '21:00:00',
    scrollTime: '08:00:00',
    headerToolbar: {
      left: '',
      center: '',
      right: '',
    },
    views: {
      dayGridMonth: {
        buttonText: 'Mes',
      },
      timeGridWeek: {
        buttonText: 'Semana',
      },
    },
    eventTimeFormat: {
      hour: '2-digit',
      minute: '2-digit',
      meridiem: false,
    },
    events: async (info, successCallback, failureCallback) => {
      const requestUrl = new URL(config.feedUrl, window.location.origin);
      requestUrl.searchParams.set('start', info.startStr);
      requestUrl.searchParams.set('end', info.endStr);

      try {
        const response = await window.fetch(requestUrl.toString(), {
          credentials: 'same-origin',
        });

        if (!response.ok) {
          throw new Error('No se pudo cargar la agenda.');
        }

        const payload = await response.json();
        successCallback(Array.isArray(payload.events) ? payload.events : []);
      } catch (error) {
        failureCallback(error);
      }
    },
    dateClick: (info) => {
      closePopovers();
      openCreateFromDateClick(info);
      syncHistoryState();
    },
    select: (info) => {
      closePopovers();
      openCreateFromSelection(info);
      syncHistoryState();
    },
    eventClick: (info) => {
      info.jsEvent.preventDefault();
      closePopovers();
      openPreviewPopover(info.event, {
        x: info.jsEvent.clientX + 12,
        y: info.jsEvent.clientY + 12,
      });
      syncHistoryState();
    },
    datesSet: () => {
      closePopovers();

      if (!focusedDateKey) {
        focusedDateKey = toDateKey(calendar.getDate());
      }

      syncHistoryState();
      window.requestAnimationFrame(() => {
        refreshThemeHighlights();
        updateCustomToolbar();
        updateCalendarSizingByView();
      });
    },
  });

  closeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      closePopovers();
    });
  });

  if (createScopeInput) {
    createScopeInput.addEventListener('change', () => {
      syncQuickCreateFields();
    });
  }

  if (createForm) {
    createForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearFieldErrors();

      if (createSubmitButton) {
        createSubmitButton.disabled = true;
      }

      const payload = {
        title: createTitleInput ? createTitleInput.value : '',
        eventDate: createDateInput ? createDateInput.value : '',
        startTime: createStartInput ? createStartInput.value : '',
        endTime: createEndInput ? createEndInput.value : '',
        scope: config.isAdmin && createScopeInput ? createScopeInput.value : 'personal',
        category: createCategoryInput ? createCategoryInput.value : '',
        eventType: createEventTypeInput ? createEventTypeInput.value : '',
        location: createLocationInput ? createLocationInput.value : '',
      };

      try {
        const response = await window.fetch(config.quickCreateUrl, {
          method: 'POST',
          headers: getCsrfHeaders({
            'Content-Type': 'application/json',
          }),
          credentials: 'same-origin',
          body: JSON.stringify(payload),
        });

        const body = await response.json().catch(() => null);

        if (!response.ok || !body || body.ok !== true) {
          applyFieldErrors((body && body.fieldErrors) || {});

          if (createErrorElement) {
            createErrorElement.hidden = false;
            createErrorElement.textContent = (body && body.message) || 'No se pudo crear el evento.';
          }

          return;
        }

        closePopovers();
        calendar.refetchEvents();
        openPreviewPopover(body.event, getAnchorFromElement(calendarRoot.querySelector(`[data-date="${payload.eventDate}"]`)));
      } catch (error) {
        if (createErrorElement) {
          createErrorElement.hidden = false;
          createErrorElement.textContent = 'No se pudo crear el evento.';
        }
      } finally {
        if (createSubmitButton) {
          createSubmitButton.disabled = false;
        }
      }
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closePopovers();
    }
  });

  document.addEventListener('mousedown', (event) => {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    if (target.closest('.calendar-floating-popover')) {
      return;
    }

    if (target.closest('.fc-event') || target.closest('.fc-daygrid-day') || target.closest('.fc-timegrid-slot') || target.closest('.fc-timegrid-col')) {
      return;
    }

    closePopovers();
  });

  const resizeCalendar = () => {
    updateCalendarSizingByView();
  };

  if (calendarPrevButton) {
    calendarPrevButton.addEventListener('click', () => {
      calendar.prev();
    });
  }

  if (calendarNextButton) {
    calendarNextButton.addEventListener('click', () => {
      calendar.next();
    });
  }

  calendarViewButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const targetView = button.dataset.calendarView;

      if (targetView && targetView !== calendar.view.type) {
        calendar.changeView(targetView);

        const nextDefaultView = targetView === 'timeGridWeek' ? 'week' : 'month';

        if (nextDefaultView !== persistedDefaultView) {
          persistedDefaultView = nextDefaultView;
          void persistAgendaPreferences({ defaultView: nextDefaultView });
        }
      }
    });
  });

  window.addEventListener('resize', resizeCalendar);

  if (typeof window.ResizeObserver === 'function') {
    const resizeObserver = new window.ResizeObserver(() => {
      resizeCalendar();
    });

    resizeObserver.observe(agendaStage);
  }

  if (typeof window.MutationObserver === 'function') {
    const themeObserver = new window.MutationObserver((mutations) => {
      const hasThemeChange = mutations.some(
        (mutation) => mutation.type === 'attributes' && mutation.attributeName === 'data-theme'
      );

      if (!hasThemeChange) {
        return;
      }

      window.requestAnimationFrame(() => {
        refreshThemeHighlights();
      });
    });

    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }

  syncQuickCreateFields();
  calendar.render();
  refreshThemeHighlights();
  updateCustomToolbar();
  updateCalendarSizingByView();
});
