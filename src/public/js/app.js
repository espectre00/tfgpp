document.addEventListener('DOMContentLoaded', () => {
  const themeStorageKey = 'smr-theme';
  const lightTheme = 'nord';
  const darkTheme = 'night';
  const rootThemeElement = document.documentElement;
  const themeToggleButton = document.querySelector('[data-theme-toggle]');
  const themeToggleIcon = document.querySelector('[data-theme-toggle-icon]');
  const csrfTokenMeta = document.querySelector('meta[name="csrf-token"]');

  const getCsrfToken = () => String(csrfTokenMeta && csrfTokenMeta.getAttribute('content') ? csrfTokenMeta.getAttribute('content') : '').trim();

  const appendCsrfHeader = (headers = {}) => {
    const csrfToken = getCsrfToken();

    if (!csrfToken) {
      return headers;
    }

    return {
      ...headers,
      'X-CSRF-Token': csrfToken,
    };
  };

  const ensureCsrfFieldsInForms = (scope = document) => {
    const csrfToken = getCsrfToken();

    if (!csrfToken || !(scope instanceof Document || scope instanceof HTMLElement)) {
      return;
    }

    scope.querySelectorAll('form[method="post"], form[method="POST"]').forEach((form) => {
      if (!(form instanceof HTMLFormElement) || form.querySelector('input[name="_csrf"]')) {
        return;
      }

      const hiddenField = document.createElement('input');
      hiddenField.type = 'hidden';
      hiddenField.name = '_csrf';
      hiddenField.value = csrfToken;
      form.insertBefore(hiddenField, form.firstChild);
    });
  };

  ensureCsrfFieldsInForms();

  const readStoredTheme = () => {
    try {
      if (!window.localStorage) {
        return null;
      }

      const storedTheme = window.localStorage.getItem(themeStorageKey);
      if (storedTheme === darkTheme || storedTheme === lightTheme) {
        return storedTheme;
      }

      return null;
    } catch (error) {
      return null;
    }
  };

  const getActiveTheme = () => {
    const currentTheme = String(rootThemeElement.getAttribute('data-theme') || '').trim();
    return currentTheme === darkTheme ? darkTheme : lightTheme;
  };

  const applyTheme = (theme) => {
    const nextTheme = theme === darkTheme ? darkTheme : lightTheme;
    const isDarkTheme = nextTheme === darkTheme;

    rootThemeElement.setAttribute('data-theme', nextTheme);

    if (themeToggleButton) {
      const nextLabel = isDarkTheme ? 'Activar modo claro' : 'Activar modo oscuro';
      themeToggleButton.setAttribute('aria-label', nextLabel);
      themeToggleButton.setAttribute('aria-pressed', String(isDarkTheme));
      themeToggleButton.setAttribute('title', nextLabel);
    }

    if (themeToggleIcon) {
      themeToggleIcon.textContent = isDarkTheme ? 'light_mode' : 'dark_mode';
    }

    return nextTheme;
  };

  const persistTheme = (theme) => {
    try {
      if (!window.localStorage) {
        return;
      }

      window.localStorage.setItem(themeStorageKey, theme);
    } catch (error) {
      return;
    }
  };

  applyTheme(readStoredTheme() || getActiveTheme());

  if (themeToggleButton) {
    themeToggleButton.addEventListener('click', () => {
      const nextTheme = getActiveTheme() === darkTheme ? lightTheme : darkTheme;
      const appliedTheme = applyTheme(nextTheme);
      persistTheme(appliedTheme);
    });
  }

  const topbarNotificationsRoot = document.querySelector('[data-topbar-notifications]');
  const topbarNotificationsToggle = document.querySelector('[data-topbar-notifications-toggle]');
  const topbarNotificationsPanel = document.querySelector('[data-topbar-notifications-panel]');
  const topbarNotificationsContent = document.querySelector('[data-topbar-notifications-content]');
  const topbarNotificationsLoading = document.querySelector('[data-topbar-notifications-loading]');
  const topbarNotificationsTotal = document.querySelector('[data-topbar-notifications-total]');
  let topbarNotificationsBadge = document.querySelector('[data-topbar-notifications-badge]');
  let topbarNotificationsLoaded = false;
  let topbarNotificationsLoadingPromise = null;

  const notificationPriorityLabels = {
    alta: 'Alta',
    media: 'Media',
    baja: 'Baja',
  };
  const notificationPartStatusLabels = {
    pendiente: 'Pendiente',
    revisado: 'Revisado',
    cerrado: 'Cerrado',
  };
  const notificationPartTypeLabels = {
    conducta: 'Conducta',
    convivencia: 'Convivencia',
    retraso: 'Retraso',
    tareas: 'Tareas',
    otro: 'Otro',
  };
  const notificationStatusLabels = {
    abierta: 'Abierta',
    en_proceso: 'En proceso',
    resuelta: 'Resuelta',
  };
  const notificationCalendarLabels = {
    reunion: 'Reunion',
    guardia: 'Guardia',
    evaluacion: 'Evaluacion',
    evento_centro: 'Centro',
    sustitucion: 'Sustitucion',
    aviso_importante: 'Aviso importante',
    reserva_espacio: 'Reserva de espacio',
  };

  const formatTopbarRelativeTime = (value) => {
    if (!value) {
      return 'Ahora mismo';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Ahora mismo';
    }

    const diffMinutes = Math.max(1, Math.round((Date.now() - date.getTime()) / 60000));

    if (diffMinutes < 60) {
      return diffMinutes === 1 ? 'Hace 1 min' : `Hace ${diffMinutes} min`;
    }

    const diffHours = Math.round(diffMinutes / 60);

    if (diffHours < 24) {
      return diffHours === 1 ? 'Hace 1 h' : `Hace ${diffHours} h`;
    }

    const diffDays = Math.round(diffHours / 24);
    return diffDays === 1 ? 'Ayer' : `Hace ${diffDays} dias`;
  };

  const getTopbarCalendarLabel = (item = {}) => {
    if (item.eventType && notificationCalendarLabels[item.eventType]) {
      return notificationCalendarLabels[item.eventType];
    }

    if (item.category) {
      return item.category;
    }

    return item.sourceLabel || 'Agenda';
  };

  const setTopbarNotificationsBodyState = (state) => {
    if (topbarNotificationsLoading) {
      topbarNotificationsLoading.hidden = state !== 'loading';
    }

    if (topbarNotificationsContent) {
      topbarNotificationsContent.hidden = state === 'loading';
    }
  };

  const updateTopbarNotificationsTotal = (totalCountValue) => {
    if (!topbarNotificationsTotal) {
      return;
    }

    const totalCount = Number.parseInt(String(totalCountValue || ''), 10) || 0;
    topbarNotificationsTotal.hidden = totalCount <= 0;
    topbarNotificationsTotal.textContent = `${totalCount > 99 ? '99+' : totalCount} avisos`;
  };

  const createTopbarNotificationsBadge = () => {
    if (!topbarNotificationsToggle) {
      return null;
    }

    const badge = document.createElement('span');
    badge.className = 'dashboard-topbar-notification-badge';
    badge.dataset.topbarNotificationsBadge = '';
    topbarNotificationsToggle.appendChild(badge);
    return badge;
  };

  const updateTopbarNotificationsBadge = (messageCountValue) => {
    if (!topbarNotificationsToggle) {
      return;
    }

    const baseCount = Number.parseInt(String(topbarNotificationsToggle.dataset.topbarNotificationsBaseCount || '0'), 10) || 0;
    const parsedMessageCount = Number.parseInt(String(messageCountValue || ''), 10);
    const nextMessageCount = Number.isInteger(parsedMessageCount) && parsedMessageCount > 0 ? parsedMessageCount : 0;
    const nextCount = baseCount + nextMessageCount;

    if (nextCount <= 0) {
      if (topbarNotificationsBadge && topbarNotificationsBadge.parentElement) {
        topbarNotificationsBadge.remove();
      }
      topbarNotificationsBadge = null;
      return;
    }

    if (!topbarNotificationsBadge) {
      topbarNotificationsBadge = createTopbarNotificationsBadge();
    }

    if (!topbarNotificationsBadge) {
      return;
    }

    topbarNotificationsBadge.textContent = nextCount > 99 ? '99+' : String(nextCount);
  };

  const createTopbarNotificationItem = ({ href, icon, toneClass, title, copy, meta }) => {
    const item = document.createElement('a');
    item.className = 'dashboard-notification-item';
    item.href = href;

    const iconWrapper = document.createElement('div');
    iconWrapper.className = `dashboard-notification-item-icon ${toneClass}`;

    const iconElement = document.createElement('span');
    iconElement.className = 'material-symbols-outlined';
    iconElement.setAttribute('aria-hidden', 'true');
    iconElement.textContent = icon;
    iconWrapper.appendChild(iconElement);

    const copyWrapper = document.createElement('div');
    copyWrapper.className = 'dashboard-notification-item-copy';

    const strong = document.createElement('strong');
    strong.textContent = title;

    const paragraph = document.createElement('p');
    paragraph.textContent = copy;

    copyWrapper.appendChild(strong);
    copyWrapper.appendChild(paragraph);

    const metaElement = document.createElement('span');
    metaElement.className = 'dashboard-notification-item-meta';
    metaElement.textContent = meta;

    item.appendChild(iconWrapper);
    item.appendChild(copyWrapper);
    item.appendChild(metaElement);
    return item;
  };

  const createTopbarNotificationSection = ({ title, href, linkLabel, items = [] }) => {
    const section = document.createElement('section');
    section.className = 'dashboard-notifications-section';

    const header = document.createElement('div');
    header.className = 'dashboard-notifications-section-head';

    const heading = document.createElement('h3');
    heading.textContent = title;

    const link = document.createElement('a');
    link.href = href;
    link.textContent = linkLabel;

    header.appendChild(heading);
    header.appendChild(link);

    const list = document.createElement('div');
    list.className = 'dashboard-notifications-list';
    items.forEach((item) => {
      list.appendChild(item);
    });

    section.appendChild(header);
    section.appendChild(list);
    return section;
  };

  const renderTopbarNotifications = (notifications) => {
    if (!topbarNotificationsContent || !notifications) {
      return;
    }

    const {
      recentAnnouncements = [],
      relevantIncidents = [],
      pendingParts = [],
      agendaItems = [],
      pendingConversations = [],
      attentionBaseCount = 0,
      unreadConversationsCount = 0,
      totalAttentionCount = 0,
    } = notifications;

    topbarNotificationsToggle.dataset.topbarNotificationsBaseCount = String(attentionBaseCount || 0);
    updateTopbarNotificationsBadge(unreadConversationsCount);
    updateTopbarNotificationsTotal(totalAttentionCount);

    topbarNotificationsContent.replaceChildren();

    const sections = [];

    if (pendingConversations.length) {
      sections.push(createTopbarNotificationSection({
        title: 'Mensajes',
        href: '/mensajeria',
        linkLabel: 'Abrir',
        items: pendingConversations.map((conversation) => createTopbarNotificationItem({
          href: `/mensajeria/${conversation.id}`,
          icon: 'mail',
          toneClass: 'tone-mail',
          title: conversation.display_name || 'Conversacion',
          copy: conversation.unread_count > 0 ? `${conversation.unread_count} sin leer` : 'Respuesta pendiente',
          meta: formatTopbarRelativeTime(conversation.last_message_created_at || conversation.last_message_at || conversation.created_at),
        })),
      }));
    }

    if (relevantIncidents.length) {
      sections.push(createTopbarNotificationSection({
        title: 'Incidencias',
        href: '/incidencias',
        linkLabel: 'Ver modulo',
        items: relevantIncidents.map((incident) => createTopbarNotificationItem({
          href: `/incidencias/${incident.id}`,
          icon: 'report_problem',
          toneClass: 'tone-incident',
          title: incident.title,
          copy: `${notificationPriorityLabels[incident.priority] || incident.priority} | ${notificationStatusLabels[incident.status] || incident.status}`,
          meta: formatTopbarRelativeTime(incident.updated_at || incident.created_at),
        })),
      }));
    }

    if (pendingParts.length) {
      sections.push(createTopbarNotificationSection({
        title: 'Partes',
        href: '/partes',
        linkLabel: 'Ver modulo',
        items: pendingParts.map((part) => createTopbarNotificationItem({
          href: `/partes/${part.id}`,
          icon: 'gavel',
          toneClass: 'tone-incident',
          title: part.title,
          copy: `${part.studentFullName} | ${notificationPartTypeLabels[part.part_type] || part.part_type} | ${notificationPartStatusLabels[part.status] || part.status}`,
          meta: formatTopbarRelativeTime(part.created_at),
        })),
      }));
    }

    if (agendaItems.length) {
      sections.push(createTopbarNotificationSection({
        title: 'Agenda',
        href: '/calendario/agenda',
        linkLabel: 'Abrir agenda',
        items: agendaItems.map((item) => createTopbarNotificationItem({
          href: item.url || '/calendario/agenda',
          icon: 'calendar_month',
          toneClass: 'tone-calendar',
          title: item.title,
          copy: `${item.startTime}${item.endTime ? ` - ${item.endTime}` : ''} | ${getTopbarCalendarLabel(item)}`,
          meta: item.isOngoing ? 'Ahora' : item.isUpcomingWindow ? 'Pronto' : 'Hoy',
        })),
      }));
    }

    if (recentAnnouncements.length) {
      sections.push(createTopbarNotificationSection({
        title: 'Comunicados',
        href: '/comunicados',
        linkLabel: 'Ver todos',
        items: recentAnnouncements.map((announcement) => createTopbarNotificationItem({
          href: `/comunicados/${announcement.id}`,
          icon: 'campaign',
          toneClass: 'tone-announcement',
          title: announcement.title,
          copy: announcement.author_name || 'Centro',
          meta: formatTopbarRelativeTime(announcement.created_at),
        })),
      }));
    }

    if (!sections.length) {
      const empty = document.createElement('div');
      empty.className = 'dashboard-notifications-empty';

      const icon = document.createElement('span');
      icon.className = 'material-symbols-outlined';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = 'notifications_off';

      const paragraph = document.createElement('p');
      paragraph.textContent = 'No hay novedades por ahora.';

      empty.appendChild(icon);
      empty.appendChild(paragraph);
      topbarNotificationsContent.appendChild(empty);
      return;
    }

    sections.forEach((section) => {
      topbarNotificationsContent.appendChild(section);
    });
  };

  const fetchTopbarNotifications = async () => {
    if (!topbarNotificationsToggle || !topbarNotificationsContent) {
      return null;
    }

    const endpoint = String(topbarNotificationsToggle.dataset.topbarNotificationsEndpoint || '').trim();

    if (!endpoint) {
      return null;
    }

    if (topbarNotificationsLoaded) {
      return true;
    }

    if (topbarNotificationsLoadingPromise) {
      return topbarNotificationsLoadingPromise;
    }

    setTopbarNotificationsBodyState('loading');

    const topbarNotificationsTimeoutMs = 10000;
    const topbarNotificationsController = typeof window.AbortController === 'function'
      ? new AbortController()
      : null;
    const topbarNotificationsTimeoutId = topbarNotificationsController
      ? window.setTimeout(() => topbarNotificationsController.abort(), topbarNotificationsTimeoutMs)
      : null;

    const topbarNotificationsRequest = window.fetch(endpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'same-origin',
      signal: topbarNotificationsController ? topbarNotificationsController.signal : undefined,
    }).then(async (response) => {
      const body = await response.json().catch(() => null);

      if (!response.ok || !body || body.ok !== true || !body.notifications) {
        throw new Error('topbar-fetch-failed');
      }

      renderTopbarNotifications(body.notifications);
      topbarNotificationsLoaded = true;
      setTopbarNotificationsBodyState('ready');
      return true;
    });

    let topbarNotificationsRaceTimeoutId = null;
    const topbarNotificationsTimeoutPromise = new Promise((_, reject) => {
      topbarNotificationsRaceTimeoutId = window.setTimeout(() => reject(new Error('topbar-fetch-timeout')), topbarNotificationsTimeoutMs);
    });

    topbarNotificationsLoadingPromise = Promise.race([
      topbarNotificationsRequest,
      topbarNotificationsTimeoutPromise,
    ])
      .catch(() => {
        if (topbarNotificationsContent) {
          topbarNotificationsContent.replaceChildren();
          const empty = document.createElement('div');
          empty.className = 'dashboard-notifications-empty';

          const icon = document.createElement('span');
          icon.className = 'material-symbols-outlined';
          icon.setAttribute('aria-hidden', 'true');
          icon.textContent = 'wifi_off';

          const paragraph = document.createElement('p');
          paragraph.textContent = 'No se pudo cargar la actividad reciente.';

          empty.appendChild(icon);
          empty.appendChild(paragraph);
          topbarNotificationsContent.appendChild(empty);
        }

        setTopbarNotificationsBodyState('ready');
        return false;
      })
      .finally(() => {
        if (topbarNotificationsTimeoutId) {
          window.clearTimeout(topbarNotificationsTimeoutId);
        }
        if (topbarNotificationsRaceTimeoutId) {
          window.clearTimeout(topbarNotificationsRaceTimeoutId);
        }
        topbarNotificationsLoadingPromise = null;
      });

    return topbarNotificationsLoadingPromise;
  };

  const invalidateTopbarNotifications = () => {
    topbarNotificationsLoaded = false;
  };

  if (topbarNotificationsRoot && topbarNotificationsToggle && topbarNotificationsPanel) {
    const topbarNotificationsReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let topbarNotificationsCloseTimer = null;

    const clearTopbarNotificationsCloseTimer = () => {
      if (topbarNotificationsCloseTimer) {
        window.clearTimeout(topbarNotificationsCloseTimer);
        topbarNotificationsCloseTimer = null;
      }
    };

    const finishTopbarNotificationsClose = () => {
      clearTopbarNotificationsCloseTimer();
      topbarNotificationsPanel.hidden = true;
      topbarNotificationsPanel.classList.remove('is-open', 'is-closing');
      topbarNotificationsToggle.setAttribute('aria-expanded', 'false');
    };

    const openTopbarNotifications = () => {
      clearTopbarNotificationsCloseTimer();
      topbarNotificationsPanel.hidden = false;
      topbarNotificationsPanel.classList.remove('is-closing');
      topbarNotificationsToggle.setAttribute('aria-expanded', 'true');

      if (topbarNotificationsReducedMotion) {
        topbarNotificationsPanel.classList.add('is-open');
        return;
      }

      window.requestAnimationFrame(() => {
        topbarNotificationsPanel.classList.add('is-open');
      });
    };

    const closeTopbarNotifications = () => {
      if (topbarNotificationsPanel.hidden) {
        return;
      }

      if (topbarNotificationsReducedMotion) {
        finishTopbarNotificationsClose();
        return;
      }

      topbarNotificationsPanel.classList.remove('is-open');
      topbarNotificationsPanel.classList.add('is-closing');
      topbarNotificationsToggle.setAttribute('aria-expanded', 'false');
      clearTopbarNotificationsCloseTimer();
      topbarNotificationsCloseTimer = window.setTimeout(finishTopbarNotificationsClose, 220);
    };

    topbarNotificationsToggle.addEventListener('click', () => {
      if (topbarNotificationsPanel.hidden) {
        void fetchTopbarNotifications();
        openTopbarNotifications();
        return;
      }

      closeTopbarNotifications();
    });

    document.addEventListener('click', (event) => {
      if (topbarNotificationsPanel.hidden) {
        return;
      }

      if (topbarNotificationsRoot.contains(event.target)) {
        return;
      }

      closeTopbarNotifications();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || topbarNotificationsPanel.hidden) {
        return;
      }

      closeTopbarNotifications();
      topbarNotificationsToggle.focus();
    });

    const scheduleTopbarNotificationsPrefetch = () => {
      window.setTimeout(() => {
        void fetchTopbarNotifications();
      }, 250);
    };

    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(scheduleTopbarNotificationsPrefetch, { timeout: 1500 });
    } else {
      scheduleTopbarNotificationsPrefetch();
    }
  }

  const passwordToggleButtons = Array.from(document.querySelectorAll('[data-password-toggle]'));

  passwordToggleButtons.forEach((button) => {
    const targetId = String(button.getAttribute('data-password-target') || '').trim();
    if (!targetId) {
      return;
    }

    const passwordInput = document.getElementById(targetId);
    if (!(passwordInput instanceof HTMLInputElement)) {
      return;
    }

    const toggleIcon = button.querySelector('.material-symbols-outlined');

    const syncPasswordToggleLabel = () => {
      const isVisible = passwordInput.type === 'text';
      button.setAttribute('aria-label', isVisible ? 'Ocultar contrasena' : 'Mostrar contrasena');

      if (toggleIcon) {
        toggleIcon.textContent = isVisible ? 'visibility' : 'visibility_off';
      }
    };

    syncPasswordToggleLabel();

    button.addEventListener('click', () => {
      passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
      syncPasswordToggleLabel();
      passwordInput.focus();
    });
  });

  const dismissAlertElement = (element) => {
    if (!(element instanceof HTMLElement) || element.dataset.closing === '1') {
      return;
    }

    element.dataset.closing = '1';
    element.style.opacity = '0';
    element.style.transform = 'translateY(-4px)';
    element.style.transition = 'opacity 0.2s ease, transform 0.2s ease';

    window.setTimeout(() => {
      element.remove();
    }, 200);
  };

  document.querySelectorAll('[data-alert-dismiss]').forEach((button) => {
    button.addEventListener('click', () => {
      dismissAlertElement(button.closest('[data-alert]'));
    });
  });

  window.setTimeout(() => {
    document.querySelectorAll('[data-alert]').forEach((element) => {
      if (element.dataset.alertPersistent === 'true') {
        return;
      }

      dismissAlertElement(element);
    });
  }, 8000);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const messagingFilterDisclosures = Array.from(document.querySelectorAll('[data-messaging-filters-disclosure]'));

  const syncMessagingFiltersDisclosure = (disclosure) => {
    if (!(disclosure instanceof HTMLDetailsElement)) {
      return;
    }

    const summary = disclosure.querySelector('[data-messaging-filters-summary]');
    const panel = disclosure.querySelector('[data-messaging-filters-panel]');
    if (!(summary instanceof HTMLElement) || !(panel instanceof HTMLElement)) {
      return;
    }

    summary.setAttribute('aria-expanded', disclosure.open ? 'true' : 'false');

    if (prefersReducedMotion) {
      panel.style.height = disclosure.open ? 'auto' : '0px';
      panel.style.opacity = disclosure.open ? '1' : '0';
      return;
    }

    if (disclosure.open) {
      panel.style.height = 'auto';
      panel.style.opacity = '1';
      return;
    }

    panel.style.height = '0px';
    panel.style.opacity = '0';
  };

  messagingFilterDisclosures.forEach((disclosure) => {
    const summary = disclosure.querySelector('[data-messaging-filters-summary]');
    const panel = disclosure.querySelector('[data-messaging-filters-panel]');
    if (!(disclosure instanceof HTMLDetailsElement) || !(summary instanceof HTMLElement) || !(panel instanceof HTMLElement)) {
      return;
    }

    syncMessagingFiltersDisclosure(disclosure);

    disclosure.addEventListener('toggle', () => {
      if (disclosure.dataset.animating === '1') {
        return;
      }

      syncMessagingFiltersDisclosure(disclosure);
    });

    if (prefersReducedMotion) {
      return;
    }

    summary.addEventListener('click', (event) => {
      event.preventDefault();

      if (disclosure.dataset.animating === '1') {
        return;
      }

      const isOpening = !disclosure.open;
      disclosure.dataset.animating = '1';
      disclosure.classList.toggle('is-opening', isOpening);
      disclosure.classList.toggle('is-closing', !isOpening);

      if (isOpening) {
        disclosure.open = true;
        summary.setAttribute('aria-expanded', 'true');
        panel.style.height = '0px';
        panel.style.opacity = '0';

        window.requestAnimationFrame(() => {
          panel.style.height = `${panel.scrollHeight}px`;
          panel.style.opacity = '1';
        });
      } else {
        summary.setAttribute('aria-expanded', 'false');
        panel.style.height = `${panel.offsetHeight}px`;
        panel.style.opacity = '1';

        window.requestAnimationFrame(() => {
          panel.style.height = '0px';
          panel.style.opacity = '0';
        });
      }

      const finishAnimation = (transitionEvent) => {
        if (transitionEvent.propertyName !== 'height') {
          return;
        }

        panel.removeEventListener('transitionend', finishAnimation);
        disclosure.dataset.animating = '0';
        disclosure.classList.remove('is-opening', 'is-closing');

        if (isOpening) {
          panel.style.height = 'auto';
          panel.style.opacity = '1';
          return;
        }

        disclosure.open = false;
        panel.style.height = '0px';
        panel.style.opacity = '0';
      };

      panel.addEventListener('transitionend', finishAnimation);
    });
  });

  if (document.querySelector('.messaging-page')) {
    const updateMessagingViewportClass = () => {
      document.body.classList.toggle('app-body-messaging', window.innerWidth > 1100);
    };

    updateMessagingViewportClass();
    window.addEventListener('resize', updateMessagingViewportClass);
  }

  const isPrimaryClick = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  const isAcademicConfigPage = Boolean(document.querySelector('.academic-config-page'));

  const workspaceCourseLinks = Array.from(document.querySelectorAll('[data-course-selector]'));

  if (workspaceCourseLinks.length) {
    const workspacePanels = Array.from(document.querySelectorAll('[data-course-panel]'));
    const workspaceEmptyPanel = document.querySelector('[data-course-panel-empty]');
    const workspaceCourseLabel = document.querySelector('[data-workspace-course-label]');
    const workspaceSubjectCount = document.querySelector('[data-workspace-subject-count]');
    const workspacePrimaryAction = document.querySelector('[data-workspace-primary-action]');

    const updateWorkspaceByCourse = (courseId) => {
      const normalizedCourseId = String(courseId || '');
      let selectedLink = null;

      workspaceCourseLinks.forEach((link) => {
        const isActive = String(link.dataset.courseId || '') === normalizedCourseId;
        link.classList.toggle('is-active', isActive);

        if (isActive) {
          selectedLink = link;
        }
      });

      workspacePanels.forEach((panel) => {
        panel.hidden = String(panel.dataset.coursePanel || '') !== normalizedCourseId;
      });

      if (!selectedLink) {
        if (workspaceEmptyPanel) {
          workspaceEmptyPanel.hidden = false;
        }

        if (workspaceCourseLabel) {
          workspaceCourseLabel.textContent = '';
          workspaceCourseLabel.hidden = true;
        }

        if (workspaceSubjectCount) {
          workspaceSubjectCount.textContent = '0 asignaturas';
          workspaceSubjectCount.hidden = true;
        }

        if (workspacePrimaryAction) {
          workspacePrimaryAction.hidden = true;
          workspacePrimaryAction.setAttribute('href', '/academico');
        }

        return;
      }

      const assignmentCount = Number.parseInt(String(selectedLink.dataset.courseAssignmentCount || '0'), 10) || 0;
      const courseLabel = String(selectedLink.dataset.courseLabel || '');
      const firstClassId = String(selectedLink.dataset.courseFirstClassId || '');

      if (workspaceEmptyPanel) {
        workspaceEmptyPanel.hidden = true;
      }

      if (workspaceCourseLabel) {
        workspaceCourseLabel.textContent = courseLabel;
        workspaceCourseLabel.hidden = !courseLabel;
      }

      if (workspaceSubjectCount) {
        workspaceSubjectCount.textContent = `${assignmentCount} asignatura${assignmentCount === 1 ? '' : 's'}`;
        workspaceSubjectCount.hidden = false;
      }

      if (workspacePrimaryAction) {
        workspacePrimaryAction.hidden = !firstClassId;
        workspacePrimaryAction.setAttribute('href', firstClassId ? `/academico/clases/${firstClassId}/resumen` : '/academico');
      }
    };

    workspaceCourseLinks.forEach((link) => {
      link.addEventListener('click', (event) => {
        if (!isPrimaryClick(event)) {
          return;
        }

        event.preventDefault();

        const courseId = String(link.dataset.courseId || '');
        if (!courseId) {
          return;
        }

        updateWorkspaceByCourse(courseId);

        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set('curso', courseId);
        window.history.replaceState(null, '', `${nextUrl.pathname}${nextUrl.search}`);
      });
    });
  }

  const gradeInputs = Array.from(document.querySelectorAll('[data-grade-input]'));
  const gradeFilterButtons = Array.from(document.querySelectorAll('[data-grade-filter]'));
  const gradeTaskHeaders = Array.from(document.querySelectorAll('.academic-gradebook-task-head[data-grade-column]'));
  const gradeScoreCells = Array.from(document.querySelectorAll('.academic-gradebook-score-cell[data-grade-column]'));
  const gradeBandTitle = document.querySelector('[data-grade-band-title]');

  if (gradeFilterButtons.length && gradeTaskHeaders.length) {
    const getVisibleColumnCount = () => gradeTaskHeaders.filter((column) => !column.hidden).length;

    const updateBandColspan = () => {
      if (!gradeBandTitle) {
        return;
      }

      const visibleCount = getVisibleColumnCount();
      gradeBandTitle.colSpan = Math.max(visibleCount, 1);
    };

    const applyGradeFilter = (filterValue) => {
      const normalizedFilterValue = String(filterValue || 'all');

      gradeFilterButtons.forEach((button) => {
        const isActive = String(button.dataset.gradeFilter || 'all') === normalizedFilterValue;
        button.classList.toggle('is-active', isActive);
      });

      gradeTaskHeaders.forEach((column) => {
        const columnCategoryId = String(column.dataset.gradeColumn || '');
        const shouldShow = normalizedFilterValue === 'all' || columnCategoryId === normalizedFilterValue;
        column.hidden = !shouldShow;
      });

      gradeScoreCells.forEach((cell) => {
        const cellCategoryId = String(cell.dataset.gradeColumn || '');
        const shouldShow = normalizedFilterValue === 'all' || cellCategoryId === normalizedFilterValue;
        cell.hidden = !shouldShow;
      });

      updateBandColspan();
    };

    gradeFilterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const filterValue = String(button.dataset.gradeFilter || 'all');
        applyGradeFilter(filterValue);
      });
    });

    updateBandColspan();
  }

  const updateGradeCellStatus = (input) => {
    const maxScore = Number.parseFloat(String(input.dataset.maxScore || '0'));
    const rawValue = String(input.value || '').trim().replace(',', '.');
    if (!rawValue || !Number.isFinite(maxScore) || maxScore <= 0) {
      input.dataset.gradeStatus = 'empty';
      const scoreCell = input.closest('.academic-gradebook-score-cell');
      if (scoreCell) {
        scoreCell.dataset.gradeStatus = 'empty';
      }
      return;
    }

    let numericValue = Number.parseFloat(rawValue);

    if (!Number.isFinite(numericValue)) {
      input.dataset.gradeStatus = 'empty';
      const scoreCell = input.closest('.academic-gradebook-score-cell');
      if (scoreCell) {
        scoreCell.dataset.gradeStatus = 'empty';
      }
      return;
    }

    if (numericValue > 10) {
      numericValue = 10;
      input.value = '10';
    }

    if (numericValue < 0) {
      numericValue = 0;
      input.value = '0';
    }

    const normalized = (numericValue / maxScore) * 10;
    const roundedNormalized = Math.round(normalized * 100) / 100;
    let status = 'pass';

    if (roundedNormalized < 5) {
      status = 'fail';
    } else if (roundedNormalized === 5) {
      status = 'warn';
    }

    input.dataset.gradeStatus = status;
    const scoreCell = input.closest('.academic-gradebook-score-cell');
    if (scoreCell) {
      scoreCell.dataset.gradeStatus = status;
    }
  };

  const updateFinalAverageCell = (studentId, status, displayAverage) => {
    const finalCell = document.querySelector(`[data-grade-final-cell][data-student-id="${String(studentId)}"]`);
    if (!finalCell) {
      return;
    }

    if (status) {
      finalCell.dataset.gradeStatus = status;
    }

    if (typeof displayAverage === 'string') {
      finalCell.textContent = displayAverage;
    }
  };

  const postSingleGrade = async (input) => {
    updateGradeCellStatus(input);

    const saveUrl = String(input.dataset.saveUrl || '');
    const studentId = Number.parseInt(String(input.dataset.studentId || ''), 10);
    const taskId = Number.parseInt(String(input.dataset.taskId || ''), 10);

    if (!saveUrl || !Number.isInteger(studentId) || !Number.isInteger(taskId)) {
      return;
    }

    const payload = {
      studentId,
      taskId,
      score: String(input.value || '').trim(),
    };

    input.dataset.saving = '1';
    input.dataset.saveError = '0';

    try {
      const response = await window.fetch(saveUrl, {
        method: 'POST',
        headers: appendCsrfHeader({
          'Content-Type': 'application/json',
        }),
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });

      const body = await response.json().catch(() => null);

      if (!response.ok || !body || body.ok !== true) {
        throw new Error((body && body.error) || 'No se pudo guardar la calificacion.');
      }

      updateFinalAverageCell(studentId, body.status, body.displayAverage);
      input.dataset.saveError = '0';
    } catch (error) {
      input.dataset.saveError = '1';
    } finally {
      input.dataset.saving = '0';
    }
  };

  if (gradeInputs.length) {
    const gradeAutoSaveForm = document.querySelector('[data-grade-auto-save-form]');

    if (gradeAutoSaveForm) {
      gradeAutoSaveForm.addEventListener('submit', (event) => {
        event.preventDefault();
      });
    }

    gradeInputs.forEach((input) => {
      updateGradeCellStatus(input);

      let saveTimer = null;

      input.addEventListener('input', () => {
        updateGradeCellStatus(input);

        if (saveTimer) {
          window.clearTimeout(saveTimer);
        }

        saveTimer = window.setTimeout(() => {
          postSingleGrade(input);
        }, 220);
      });

      input.addEventListener('blur', () => {
        updateGradeCellStatus(input);

        if (saveTimer) {
          window.clearTimeout(saveTimer);
          saveTimer = null;
        }

        postSingleGrade(input);
      });
    });
  }

  const profilePhotoInput = document.querySelector('[data-profile-photo-input]');

  if (profilePhotoInput) {
    profilePhotoInput.addEventListener('change', () => {
      if (!profilePhotoInput.files || !profilePhotoInput.files.length) {
        return;
      }

      const form = profilePhotoInput.closest('form');

      if (form) {
        form.submit();
      }
    });
  }

  const courseDeleteModal = document.querySelector('[data-course-delete-modal]');

  if (courseDeleteModal && !isAcademicConfigPage) {
    const courseDeleteTriggers = Array.from(document.querySelectorAll('[data-course-delete-trigger]'));
    const courseDeleteCloseButtons = Array.from(courseDeleteModal.querySelectorAll('[data-course-delete-close]'));
    const courseDeleteCourseName = courseDeleteModal.querySelector('[data-course-delete-course-name]');
    const courseDeleteForm = courseDeleteModal.querySelector('[data-course-delete-form]');
    const courseDeleteConfirmButton = courseDeleteModal.querySelector('[data-course-delete-confirm]');
    const courseDeleteConfirmLabel = courseDeleteModal.querySelector('[data-course-delete-confirm-label]');
    const courseDeletePrimaryCloseButton = courseDeleteCloseButtons[0] || null;
    let courseDeleteCountdownTimer = null;
    let courseDeleteCountdownValue = 5;
    let lastCourseDeleteTrigger = null;

    const isCourseDeleteModalOpen = () => !courseDeleteModal.hidden;

    const clearCourseDeleteCountdown = () => {
      if (courseDeleteCountdownTimer) {
        window.clearInterval(courseDeleteCountdownTimer);
        courseDeleteCountdownTimer = null;
      }
    };

    const renderCourseDeleteCountdownLabel = () => {
      if (!courseDeleteConfirmLabel) {
        return;
      }

      if (courseDeleteCountdownValue <= 0) {
        courseDeleteConfirmLabel.textContent = 'Confirmar eliminacion';
        return;
      }

      courseDeleteConfirmLabel.textContent = `Confirmar en ${courseDeleteCountdownValue} s`;
    };

    const startCourseDeleteCountdown = () => {
      if (!courseDeleteConfirmButton) {
        return;
      }

      clearCourseDeleteCountdown();
      courseDeleteCountdownValue = 5;
      courseDeleteConfirmButton.disabled = true;
      renderCourseDeleteCountdownLabel();

      courseDeleteCountdownTimer = window.setInterval(() => {
        courseDeleteCountdownValue -= 1;

        if (courseDeleteCountdownValue <= 0) {
          clearCourseDeleteCountdown();
          courseDeleteCountdownValue = 0;
          courseDeleteConfirmButton.disabled = false;
        }

        renderCourseDeleteCountdownLabel();
      }, 1000);
    };

    const closeCourseDeleteModal = (restoreFocus = true) => {
      clearCourseDeleteCountdown();
      courseDeleteModal.hidden = true;
      courseDeleteModal.classList.add('is-hidden');
      document.body.classList.remove('acfg-confirm-modal-open');

      if (courseDeleteConfirmButton) {
        courseDeleteConfirmButton.disabled = true;
      }

      courseDeleteCountdownValue = 5;
      renderCourseDeleteCountdownLabel();

      if (restoreFocus && lastCourseDeleteTrigger instanceof HTMLElement) {
        lastCourseDeleteTrigger.focus();
      }
    };

    const openCourseDeleteModal = (trigger) => {
      const courseId = String(trigger.dataset.courseId || '').trim();
      const courseName = String(trigger.dataset.courseName || '').trim();

      if (!courseId || !courseDeleteForm) {
        return;
      }

      lastCourseDeleteTrigger = trigger;
      courseDeleteForm.action = `/admin/config-academica/cursos/${courseId}/eliminar`;

      if (courseDeleteCourseName) {
        courseDeleteCourseName.textContent = courseName || 'este curso';
      }

      courseDeleteModal.hidden = false;
      courseDeleteModal.classList.remove('is-hidden');
      document.body.classList.add('acfg-confirm-modal-open');

      startCourseDeleteCountdown();

      if (courseDeletePrimaryCloseButton instanceof HTMLElement) {
        courseDeletePrimaryCloseButton.focus();
      }
    };

    courseDeleteTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        openCourseDeleteModal(trigger);
      });
    });

    courseDeleteCloseButtons.forEach((button) => {
      button.addEventListener('click', () => {
        closeCourseDeleteModal(true);
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !isCourseDeleteModalOpen()) {
        return;
      }

      event.preventDefault();
      closeCourseDeleteModal(true);
    });

    if (courseDeleteForm) {
      courseDeleteForm.addEventListener('submit', (event) => {
        if (courseDeleteConfirmButton && courseDeleteConfirmButton.disabled) {
          event.preventDefault();
          return;
        }

        clearCourseDeleteCountdown();
      });
    }
  }

  const studentDeleteModal = document.querySelector('[data-student-delete-modal]');

  if (studentDeleteModal) {
    const studentDeleteTriggers = Array.from(document.querySelectorAll('[data-student-delete-trigger]'));
    const studentDeleteCloseButtons = Array.from(studentDeleteModal.querySelectorAll('[data-student-delete-close]'));
    const studentDeleteStudentName = studentDeleteModal.querySelector('[data-student-delete-student-name]');
    const studentDeleteForm = studentDeleteModal.querySelector('[data-student-delete-form]');
    const studentDeleteConfirmButton = studentDeleteModal.querySelector('[data-student-delete-confirm]');
    const studentDeleteConfirmLabel = studentDeleteModal.querySelector('[data-student-delete-confirm-label]');
    const studentDeleteCourseIdInput = studentDeleteModal.querySelector('[data-student-delete-course-id]');
    const studentDeleteSearchInput = studentDeleteModal.querySelector('[data-student-delete-search]');
    const studentDeleteStatusInput = studentDeleteModal.querySelector('[data-student-delete-status]');
    const studentDeleteArchiveVisibilityInput = studentDeleteModal.querySelector('[data-student-delete-archive-visibility]');
    const studentDeleteGroupIdInput = studentDeleteModal.querySelector('[data-student-delete-group-id]');
    const studentDeletePrimaryCloseButton = studentDeleteCloseButtons[0] || null;
    let studentDeleteCountdownTimer = null;
    let studentDeleteCountdownValue = 5;
    let lastStudentDeleteTrigger = null;

    const isStudentDeleteModalOpen = () => !studentDeleteModal.hidden;

    const clearStudentDeleteCountdown = () => {
      if (studentDeleteCountdownTimer) {
        window.clearInterval(studentDeleteCountdownTimer);
        studentDeleteCountdownTimer = null;
      }
    };

    const renderStudentDeleteCountdownLabel = () => {
      if (!studentDeleteConfirmLabel) {
        return;
      }

      if (studentDeleteCountdownValue <= 0) {
        studentDeleteConfirmLabel.textContent = 'Confirmar archivado';
        return;
      }

      studentDeleteConfirmLabel.textContent = `Confirmar en ${studentDeleteCountdownValue} s`;
    };

    const startStudentDeleteCountdown = () => {
      if (!studentDeleteConfirmButton) {
        return;
      }

      clearStudentDeleteCountdown();
      studentDeleteCountdownValue = 5;
      studentDeleteConfirmButton.disabled = true;
      renderStudentDeleteCountdownLabel();

      studentDeleteCountdownTimer = window.setInterval(() => {
        studentDeleteCountdownValue -= 1;

        if (studentDeleteCountdownValue <= 0) {
          clearStudentDeleteCountdown();
          studentDeleteCountdownValue = 0;
          studentDeleteConfirmButton.disabled = false;
        }

        renderStudentDeleteCountdownLabel();
      }, 1000);
    };

    const closeStudentDeleteModal = (restoreFocus = true) => {
      clearStudentDeleteCountdown();
      studentDeleteModal.hidden = true;
      studentDeleteModal.classList.add('is-hidden');
      document.body.classList.remove('acfg-confirm-modal-open');

      if (studentDeleteConfirmButton) {
        studentDeleteConfirmButton.disabled = true;
      }

      studentDeleteCountdownValue = 5;
      renderStudentDeleteCountdownLabel();

      if (restoreFocus && lastStudentDeleteTrigger instanceof HTMLElement) {
        lastStudentDeleteTrigger.focus();
      }
    };

    const openStudentDeleteModal = (trigger) => {
      const studentId = String(trigger.dataset.studentId || '').trim();
      const studentName = String(trigger.dataset.studentName || '').trim();
      const courseId = String(trigger.dataset.courseId || '').trim();

      if (!studentId || !courseId || !studentDeleteForm) {
        return;
      }

      lastStudentDeleteTrigger = trigger;
      studentDeleteForm.action = `/reg-alumnos/alumnos/${studentId}/archivar`;

      if (studentDeleteStudentName) {
        studentDeleteStudentName.textContent = studentName || 'este alumno';
      }

      if (studentDeleteCourseIdInput) {
        studentDeleteCourseIdInput.value = courseId;
      }

      if (studentDeleteSearchInput) {
        studentDeleteSearchInput.value = String(trigger.dataset.search || '').trim();
      }

      if (studentDeleteStatusInput) {
        studentDeleteStatusInput.value = String(trigger.dataset.status || '').trim();
      }

      if (studentDeleteArchiveVisibilityInput) {
        studentDeleteArchiveVisibilityInput.value = String(trigger.dataset.archiveVisibility || 'operativas').trim();
      }

      if (studentDeleteGroupIdInput) {
        studentDeleteGroupIdInput.value = String(trigger.dataset.groupId || '').trim();
      }

      studentDeleteModal.hidden = false;
      studentDeleteModal.classList.remove('is-hidden');
      document.body.classList.add('acfg-confirm-modal-open');

      startStudentDeleteCountdown();

      if (studentDeletePrimaryCloseButton instanceof HTMLElement) {
        studentDeletePrimaryCloseButton.focus();
      }
    };

    studentDeleteTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        openStudentDeleteModal(trigger);
      });
    });

    studentDeleteCloseButtons.forEach((button) => {
      button.addEventListener('click', () => {
        closeStudentDeleteModal(true);
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !isStudentDeleteModalOpen()) {
        return;
      }

      event.preventDefault();
      closeStudentDeleteModal(true);
    });

    if (studentDeleteForm) {
      studentDeleteForm.addEventListener('submit', (event) => {
        if (studentDeleteConfirmButton && studentDeleteConfirmButton.disabled) {
          event.preventDefault();
          return;
        }

        clearStudentDeleteCountdown();
      });
    }
  }

  const realtimeConfigElement = document.querySelector('.app-realtime-config');
  const messageToastStack = document.querySelector('[data-message-toast-stack]');
  const sidebarMessagesLink = document.querySelector('[data-sidebar-messages-link]');
  let sidebarUnreadBadge = document.querySelector('[data-sidebar-unread-badge]');
  const conversationList = document.querySelector('[data-conversation-list]');
  const currentConversationView = conversationList ? String(conversationList.dataset.conversationView || 'activas') : 'activas';
  const currentConversationSearch = conversationList ? String(conversationList.dataset.conversationSearch || '').trim() : '';
  const currentConversationTypeFilter = conversationList ? String(conversationList.dataset.conversationType || 'all') : 'all';
  const currentConversationUnreadOnly = conversationList ? String(conversationList.dataset.conversationUnreadOnly || '0') === '1' : false;
  const hasConversationListFilters = Boolean(currentConversationSearch) || currentConversationTypeFilter !== 'all' || currentConversationUnreadOnly;
  const conversationCount = document.querySelector('[data-conversation-count]');
  const conversationEmptyState = document.querySelector('[data-conversation-empty]');
  const messageThread = document.querySelector('[data-message-thread]');
  const messageEmptyState = document.querySelector('[data-message-empty-state]');
  const messageComposerForm = document.querySelector('[data-message-composer-form]');
  const messageComposerInput = document.querySelector('[data-message-composer-input]');
  const messageComposerError = document.querySelector('[data-message-composer-error]');
  const activeConversationId = messageThread ? Number.parseInt(String(messageThread.dataset.conversationId || ''), 10) : null;

  const currentUserId = Number.parseInt(
    String(
      (messageThread && messageThread.dataset.currentUserId) ||
        (realtimeConfigElement && realtimeConfigElement.dataset.realtimeUserId) ||
        ''
    ),
    10
  );

  const renderedMessageIds = new Set();
  const seenRealtimeMessageIds = new Set();

  document.querySelectorAll('[data-message-id]').forEach((messageElement) => {
    const parsedMessageId = Number.parseInt(String(messageElement.dataset.messageId || ''), 10);
    if (Number.isInteger(parsedMessageId)) {
      renderedMessageIds.add(parsedMessageId);
    }
  });

  if (messageThread) {
    messageThread.scrollTop = messageThread.scrollHeight;
  }

  const truncateMessage = (value, maxLength = 110) => {
    const normalized = String(value || '').trim().replace(/\s+/g, ' ');
    if (normalized.length <= maxLength) {
      return normalized;
    }

    return `${normalized.slice(0, maxLength - 3)}...`;
  };

  const getInitials = (value) => {
    const parts = String(value || '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2);

    if (!parts.length) {
      return 'U';
    }

    return parts.map((part) => part.charAt(0).toUpperCase()).join('');
  };

  const formatMessageDate = (value) => {
    if (!value) {
      return 'Ahora';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Ahora';
    }

    return new Intl.DateTimeFormat('es-ES', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  };

  const normalizeRealtimeMessage = (rawMessage) => {
    if (!rawMessage || typeof rawMessage !== 'object') {
      return null;
    }

    const conversationId = Number.parseInt(String(rawMessage.conversationId || rawMessage.conversation_id || ''), 10);
    if (!Number.isInteger(conversationId)) {
      return null;
    }

    const senderId = Number.parseInt(String(rawMessage.senderId || rawMessage.sender_id || ''), 10);

    return {
      id: rawMessage.id,
      conversationId,
      content: String(rawMessage.content || ''),
      createdAt: rawMessage.createdAt || rawMessage.created_at || null,
      senderId: Number.isInteger(senderId) ? senderId : null,
      senderName: String(rawMessage.senderName || rawMessage.sender_name || 'Usuario'),
      senderProfilePhotoUrl: rawMessage.senderProfilePhotoUrl || rawMessage.sender_profile_photo_url || null,
    };
  };

  const normalizeRealtimeConversation = (rawConversation) => {
    if (!rawConversation || typeof rawConversation !== 'object') {
      return null;
    }

    const id = Number.parseInt(String(rawConversation.id || ''), 10);
    if (!Number.isInteger(id)) {
      return null;
    }

    const type = String(rawConversation.type || 'private');
    const participantCount = Number.parseInt(String(rawConversation.participantCount || rawConversation.participant_count || ''), 10);
    const unreadCount = Number.parseInt(String(rawConversation.unreadCount || rawConversation.unread_count || ''), 10);

    return {
      id,
      type,
      displayName: String(rawConversation.displayName || rawConversation.display_name || ''),
      displayAvatarUrl: rawConversation.displayAvatarUrl || rawConversation.display_avatar_url || null,
      participantCount: Number.isInteger(participantCount) ? participantCount : (type === 'group' ? 0 : 2),
      lastMessageContent: rawConversation.lastMessageContent || rawConversation.last_message_content || '',
      lastMessageCreatedAt: rawConversation.lastMessageCreatedAt || rawConversation.last_message_created_at || rawConversation.createdAt || rawConversation.created_at || null,
      createdAt: rawConversation.createdAt || rawConversation.created_at || null,
      unreadCount: Number.isInteger(unreadCount) ? unreadCount : 0,
      isClosed: rawConversation.isClosed === true || rawConversation.is_closed === true,
      archivedAt: rawConversation.archivedAt || rawConversation.archived_at || null,
    };
  };

  const getConversationMetaLabel = (conversation) => {
    if (conversation.type === 'group') {
      const count = Number.isInteger(conversation.participantCount) ? conversation.participantCount : 0;
      return `Grupo | ${count} miembros${conversation.isClosed ? ' | Cerrado' : ''}`;
    }

    return 'Chat privado';
  };

  const getConversationPreviewText = (conversation) => {
    const rawPreview = String(conversation.lastMessageContent || '').trim();
    if (!rawPreview) {
      return 'Sin mensajes aun';
    }

    return truncateMessage(rawPreview, 84);
  };

  const createSidebarUnreadBadgeElement = () => {
    if (!sidebarMessagesLink) {
      return null;
    }

    const badge = document.createElement('span');
    badge.className = 'dashboard-nav-unread-badge';
    badge.dataset.sidebarUnreadBadge = '';
    sidebarMessagesLink.appendChild(badge);
    return badge;
  };

  const updateSidebarUnreadBadge = (countValue) => {
    if (!sidebarMessagesLink) {
      updateTopbarNotificationsBadge(countValue);
      return;
    }

    const parsedCount = Number.parseInt(String(countValue || ''), 10);
    const nextCount = Number.isInteger(parsedCount) && parsedCount > 0 ? parsedCount : 0;

    if (nextCount <= 0) {
      if (sidebarUnreadBadge && sidebarUnreadBadge.parentElement) {
        sidebarUnreadBadge.remove();
      }
      sidebarUnreadBadge = null;
      updateTopbarNotificationsBadge(0);
      return;
    }

    if (!sidebarUnreadBadge) {
      sidebarUnreadBadge = createSidebarUnreadBadgeElement();
    }

    if (!sidebarUnreadBadge) {
      return;
    }

    sidebarUnreadBadge.textContent = nextCount > 99 ? '99+' : String(nextCount);
    updateTopbarNotificationsBadge(nextCount);
  };

  const syncSidebarUnreadBadgeFromConversationList = () => {
    if (!conversationList) {
      return;
    }

    const cards = Array.from(conversationList.querySelectorAll('[data-conversation-id]'));
    const unreadConversationsCount = cards.reduce((count, card) => {
      const unreadChip = card.querySelector('.messaging-unread-chip');
      if (!unreadChip) {
        return count;
      }

      const unreadValue = Number.parseInt(String(unreadChip.textContent || ''), 10);
      return Number.isInteger(unreadValue) && unreadValue > 0 ? count + 1 : count;
    }, 0);

    updateSidebarUnreadBadge(unreadConversationsCount);
  };

  const refreshSidebarUnreadBadgeFromServer = async () => {
    if (conversationList) {
      syncSidebarUnreadBadgeFromConversationList();
      return;
    }

    if (!realtimeConfigElement) {
      return;
    }

    try {
      const response = await window.fetch('/mensajeria/unread/count', {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        credentials: 'same-origin',
      });

      if (!response.ok) {
        return;
      }

      const body = await response.json().catch(() => null);
      if (!body || body.ok !== true) {
        return;
      }

      updateSidebarUnreadBadge(body.unreadConversationsCount);
    } catch (error) {
      return;
    }
  };

  const refreshConversationCount = () => {
    if (!conversationCount || !conversationList) {
      return;
    }

    const total = conversationList.querySelectorAll('[data-conversation-id]').length;
    conversationCount.textContent = String(total);
  };

  const createConversationAvatarElement = (conversation) => {
    if (conversation.displayAvatarUrl) {
      const image = document.createElement('img');
      image.className = 'messaging-avatar-image';
      image.src = conversation.displayAvatarUrl;
      image.alt = `Foto de perfil de ${conversation.displayName || 'Conversacion'}`;
      return image;
    }

    const avatar = document.createElement('span');
    avatar.className = 'messaging-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = getInitials(conversation.displayName || 'Conversacion');
    return avatar;
  };

  const createUnreadChip = (unreadCountValue) => {
    const unreadCount = Number.isInteger(unreadCountValue) ? unreadCountValue : 0;
    if (unreadCount <= 0) {
      return null;
    }

    const chip = document.createElement('span');
    chip.className = 'messaging-unread-chip';
    chip.textContent = String(unreadCount);
    return chip;
  };

  const createConversationCardElement = (conversation) => {
    const card = document.createElement('a');
    card.className = 'messaging-conversation-card';
    card.href = currentConversationView === 'archivadas' ? `/mensajeria/${conversation.id}?view=archivadas` : `/mensajeria/${conversation.id}`;
    card.dataset.conversationId = String(conversation.id);

    if (Number.isInteger(activeConversationId) && conversation.id === activeConversationId) {
      card.classList.add('is-active');
    }

    const top = document.createElement('div');
    top.className = 'messaging-conversation-top';

    const identity = document.createElement('div');
    identity.className = 'messaging-conversation-identity';
    identity.appendChild(createConversationAvatarElement(conversation));

    const identityCopy = document.createElement('div');

    const name = document.createElement('p');
    name.className = 'messaging-conversation-name';
    name.textContent = conversation.displayName || 'Conversacion privada';

    const meta = document.createElement('p');
    meta.className = 'messaging-conversation-meta';
    meta.textContent = getConversationMetaLabel(conversation);

    identityCopy.appendChild(name);
    identityCopy.appendChild(meta);
    identity.appendChild(identityCopy);
    top.appendChild(identity);

    const unreadChip = createUnreadChip(
      Number.isInteger(activeConversationId) && conversation.id === activeConversationId ? 0 : conversation.unreadCount
    );
    if (unreadChip) {
      top.appendChild(unreadChip);
    }

    const preview = document.createElement('div');
    preview.className = 'messaging-conversation-preview';

    const previewText = document.createElement('span');
    previewText.textContent = getConversationPreviewText(conversation);

    const previewTime = document.createElement('time');
    previewTime.textContent = formatMessageDate(conversation.lastMessageCreatedAt || conversation.createdAt);

    preview.appendChild(previewText);
    preview.appendChild(previewTime);

    card.appendChild(top);
    card.appendChild(preview);

    return card;
  };

  const upsertConversationCard = (rawConversation) => {
    if (!conversationList) {
      return;
    }

    if (hasConversationListFilters) {
      return;
    }

    const conversation = normalizeRealtimeConversation(rawConversation);
    if (!conversation) {
      return;
    }

    if (currentConversationView === 'activas' && conversation.archivedAt) {
      removeConversationCard(conversation.id);
      return;
    }

    if (currentConversationView === 'archivadas' && !conversation.archivedAt) {
      removeConversationCard(conversation.id);
      return;
    }

    const existingCard = conversationList.querySelector(`[data-conversation-id="${conversation.id}"]`);
    const nextCard = createConversationCardElement(conversation);

    if (conversationEmptyState && conversationEmptyState.parentElement) {
      conversationEmptyState.remove();
    }

    if (existingCard && existingCard.parentElement) {
      existingCard.replaceWith(nextCard);
    }

    conversationList.prepend(nextCard);
    refreshConversationCount();
    syncSidebarUnreadBadgeFromConversationList();
  };

  const removeConversationCard = (conversationIdValue) => {
    if (!conversationList) {
      return;
    }

    if (hasConversationListFilters) {
      return;
    }

    const conversationId = Number.parseInt(String(conversationIdValue || ''), 10);
    if (!Number.isInteger(conversationId)) {
      return;
    }

    const card = conversationList.querySelector(`[data-conversation-id="${conversationId}"]`);
    if (card && card.parentElement) {
      card.remove();
    }

    refreshConversationCount();
    syncSidebarUnreadBadgeFromConversationList();
  };

  const touchConversationCardWithMessage = (message) => {
    if (!conversationList || !message) {
      return;
    }

    if (hasConversationListFilters) {
      return;
    }

    const card = conversationList.querySelector(`[data-conversation-id="${message.conversationId}"]`);
    if (!card) {
      return;
    }

    const previewText = card.querySelector('.messaging-conversation-preview span');
    const previewTime = card.querySelector('.messaging-conversation-preview time');

    if (previewText) {
      previewText.textContent = truncateMessage(message.content || '', 84) || 'Sin mensajes aun';
    }

    if (previewTime) {
      previewTime.textContent = formatMessageDate(message.createdAt);
    }

    const shouldIncreaseUnread =
      (!Number.isInteger(activeConversationId) || message.conversationId !== activeConversationId) &&
      (!Number.isInteger(currentUserId) || message.senderId !== currentUserId);

    const unreadChip = card.querySelector('.messaging-unread-chip');
    if (shouldIncreaseUnread) {
      const currentCount = unreadChip ? Number.parseInt(String(unreadChip.textContent || ''), 10) : 0;
      const nextCount = Number.isInteger(currentCount) ? currentCount + 1 : 1;

      if (unreadChip) {
        unreadChip.textContent = String(nextCount);
      } else {
        const top = card.querySelector('.messaging-conversation-top');
        const nextUnreadChip = createUnreadChip(nextCount);
        if (top && nextUnreadChip) {
          top.appendChild(nextUnreadChip);
        }
      }
    }

    conversationList.prepend(card);
    syncSidebarUnreadBadgeFromConversationList();
  };

  syncSidebarUnreadBadgeFromConversationList();

  const appendMessageToThread = (rawMessage) => {
    if (!messageThread) {
      return false;
    }

    const message = normalizeRealtimeMessage(rawMessage);
    if (!message) {
      return false;
    }

    const numericMessageId = Number.parseInt(String(message.id || ''), 10);
    if (Number.isInteger(numericMessageId) && renderedMessageIds.has(numericMessageId)) {
      return false;
    }

    const isOwn = Number.isInteger(currentUserId) && message.senderId === currentUserId;
    const article = document.createElement('article');
    article.className = `messaging-message-row${isOwn ? ' is-own' : ''}`;

    if (Number.isInteger(numericMessageId)) {
      article.dataset.messageId = String(numericMessageId);
      renderedMessageIds.add(numericMessageId);
    }

    const bubble = document.createElement('div');
    bubble.className = `messaging-message-bubble${isOwn ? ' is-own' : ''}`;

    const meta = document.createElement('div');
    meta.className = 'messaging-message-meta';

    const author = document.createElement('span');
    author.className = 'messaging-message-author';

    if (message.senderProfilePhotoUrl) {
      const avatarImage = document.createElement('img');
      avatarImage.className = 'messaging-message-avatar-image';
      avatarImage.src = message.senderProfilePhotoUrl;
      avatarImage.alt = `Foto de perfil de ${message.senderName}`;
      author.appendChild(avatarImage);
    } else {
      const avatar = document.createElement('span');
      avatar.className = 'messaging-message-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = getInitials(message.senderName);
      author.appendChild(avatar);
    }

    const strong = document.createElement('strong');
    strong.textContent = isOwn ? 'Tu' : message.senderName;
    author.appendChild(strong);

    const time = document.createElement('time');
    time.textContent = formatMessageDate(message.createdAt);

    meta.appendChild(author);
    meta.appendChild(time);

    const content = document.createElement('p');
    content.textContent = message.content;

    bubble.appendChild(meta);
    bubble.appendChild(content);
    article.appendChild(bubble);

    if (messageEmptyState && messageEmptyState.parentElement) {
      messageEmptyState.remove();
    }

    messageThread.appendChild(article);
    messageThread.scrollTop = messageThread.scrollHeight;
    return true;
  };

  const removeToastElement = (toast) => {
    if (!toast || toast.dataset.closing === '1') {
      return;
    }

    toast.dataset.closing = '1';
    toast.classList.add('is-leaving');

    window.setTimeout(() => {
      if (toast.parentElement) {
        toast.remove();
      }
    }, 220);
  };

  const showMessageToast = (rawMessage) => {
    if (!messageToastStack) {
      return;
    }

    const message = normalizeRealtimeMessage(rawMessage);
    if (!message) {
      return;
    }

    if (Number.isInteger(currentUserId) && message.senderId === currentUserId) {
      return;
    }

    const toast = document.createElement('article');
    toast.className = 'message-toast';

    const title = document.createElement('p');
    title.className = 'message-toast-title';
    title.textContent = `Nuevo mensaje de ${message.senderName}`;

    const copy = document.createElement('p');
    copy.className = 'message-toast-copy';
    copy.textContent = truncateMessage(message.content || 'Has recibido un nuevo mensaje.');

    const actions = document.createElement('div');
    actions.className = 'message-toast-actions';

    const link = document.createElement('a');
    link.className = 'message-toast-link';
    link.href = `/mensajeria/${message.conversationId}`;
    link.setAttribute('data-no-page-transition', 'true');
    link.textContent = 'Abrir chat';

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'message-toast-close';
    closeButton.setAttribute('aria-label', 'Cerrar notificacion');
    closeButton.textContent = 'Cerrar';
    closeButton.addEventListener('click', () => {
      removeToastElement(toast);
    });

    actions.appendChild(link);
    actions.appendChild(closeButton);
    toast.appendChild(title);
    toast.appendChild(copy);
    toast.appendChild(actions);
    messageToastStack.appendChild(toast);

    window.setTimeout(() => {
      toast.classList.add('is-entered');
    }, 0);

    window.setTimeout(() => {
      removeToastElement(toast);
    }, 7000);
  };

  const handleRealtimeMessage = (rawMessage) => {
    const message = normalizeRealtimeMessage(rawMessage);
    if (!message) {
      return;
    }

    const numericMessageId = Number.parseInt(String(message.id || ''), 10);
    if (Number.isInteger(numericMessageId)) {
      if (seenRealtimeMessageIds.has(numericMessageId)) {
        return;
      }

      seenRealtimeMessageIds.add(numericMessageId);
    }

    if (Number.isInteger(activeConversationId) && message.conversationId === activeConversationId) {
      appendMessageToThread(message);
    }

    touchConversationCardWithMessage(message);
    refreshSidebarUnreadBadgeFromServer();

    showMessageToast(message);
  };

  if (realtimeConfigElement && typeof window.Pusher === 'function') {
    const realtimeUserId = Number.parseInt(String(realtimeConfigElement.dataset.realtimeUserId || ''), 10);
    const realtimeKey = String(realtimeConfigElement.dataset.realtimeKey || '').trim();
    const realtimeCluster = String(realtimeConfigElement.dataset.realtimeCluster || '').trim();

    if (Number.isInteger(realtimeUserId) && realtimeKey && realtimeCluster) {
      const pusher = new window.Pusher(realtimeKey, {
        cluster: realtimeCluster,
        channelAuthorization: {
          endpoint: '/realtime/auth',
        },
        auth: {
          headers: appendCsrfHeader({
            'X-Requested-With': 'XMLHttpRequest',
          }),
        },
      });

      const userChannel = pusher.subscribe(`private-user-${realtimeUserId}`);
      userChannel.bind('message:new', (payload) => {
        invalidateTopbarNotifications();
        handleRealtimeMessage(payload && payload.message ? payload.message : null);
      });
      userChannel.bind('conversation:new', (payload) => {
        invalidateTopbarNotifications();
        upsertConversationCard(payload && payload.conversation ? payload.conversation : null);
        refreshSidebarUnreadBadgeFromServer();
      });
      userChannel.bind('conversation:updated', (payload) => {
        invalidateTopbarNotifications();
        const conversation = payload && payload.conversation ? payload.conversation : null;
        upsertConversationCard(conversation);
        refreshSidebarUnreadBadgeFromServer();

        const normalizedConversation = normalizeRealtimeConversation(conversation);
        if (normalizedConversation && Number.isInteger(activeConversationId) && normalizedConversation.id === activeConversationId) {
          window.location.reload();
        }
      });
      userChannel.bind('conversation:removed', (payload) => {
        invalidateTopbarNotifications();
        const conversationId = payload && (payload.conversationId || payload.conversation_id);
        removeConversationCard(conversationId);
        refreshSidebarUnreadBadgeFromServer();

        const numericConversationId = Number.parseInt(String(conversationId || ''), 10);
        if (Number.isInteger(activeConversationId) && numericConversationId === activeConversationId) {
          window.location.href = '/mensajeria';
        }
      });

      window.addEventListener('beforeunload', () => {
        pusher.disconnect();
      });
    }
  }

  if (messageComposerForm && messageComposerInput) {
    let isSendingMessage = false;

    const adjustMessageComposerHeight = () => {
      messageComposerInput.style.height = 'auto';
      messageComposerInput.style.height = `${messageComposerInput.scrollHeight}px`;
    };

    const clearMessageComposerError = () => {
      if (!messageComposerError) {
        return;
      }

      messageComposerError.textContent = '';
      messageComposerError.hidden = true;
    };

    const setMessageComposerError = (message) => {
      if (!messageComposerError) {
        return;
      }

      messageComposerError.textContent = message;
      messageComposerError.hidden = false;
    };

    const sendMessageWithoutReload = async () => {
      if (isSendingMessage) {
        return;
      }

      const rawContent = String(messageComposerInput.value || '');
      const trimmedContent = rawContent.trim();

      if (!trimmedContent) {
        setMessageComposerError('Debes escribir un mensaje antes de enviarlo.');
        return;
      }

      clearMessageComposerError();
      isSendingMessage = true;

      try {
        const response = await window.fetch(messageComposerForm.action, {
          method: 'POST',
          headers: appendCsrfHeader({
            'Content-Type': 'application/json',
            Accept: 'application/json',
          }),
          credentials: 'same-origin',
          body: JSON.stringify({
            content: rawContent,
          }),
        });

        const body = await response.json().catch(() => null);

        if (!response.ok || !body || body.ok !== true || !body.message) {
          if (response.status === 422 && body && body.fieldErrors && body.fieldErrors.content && body.fieldErrors.content.msg) {
            setMessageComposerError(String(body.fieldErrors.content.msg));
            return;
          }

          throw new Error('fallback-submit');
        }

        appendMessageToThread(body.message);
        messageComposerInput.value = '';
        adjustMessageComposerHeight();
      } catch (error) {
        if (String(error && error.message || '') === 'fallback-submit') {
          messageComposerForm.submit();
          return;
        }

        messageComposerForm.submit();
      } finally {
        isSendingMessage = false;
      }
    };

    adjustMessageComposerHeight();
    messageComposerInput.addEventListener('input', () => {
      adjustMessageComposerHeight();
      clearMessageComposerError();
    });

    messageComposerForm.addEventListener('submit', (event) => {
      event.preventDefault();
      sendMessageWithoutReload();
    });

    messageComposerInput.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.shiftKey || event.isComposing) {
        return;
      }

      event.preventDefault();
      sendMessageWithoutReload();
    });
  }

  document.querySelectorAll('a[href]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (prefersReducedMotion) {
        return;
      }

      if (event.defaultPrevented) {
        return;
      }

      if (!isPrimaryClick(event)) {
        return;
      }

      if (link.hasAttribute('data-no-page-transition')) {
        return;
      }

      const href = link.getAttribute('href');

      if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        return;
      }

      if (link.target && link.target.toLowerCase() !== '_self') {
        return;
      }

      const destination = new URL(href, window.location.href);

      if (destination.origin !== window.location.origin) {
        return;
      }

      if (destination.pathname === window.location.pathname && destination.search === window.location.search) {
        return;
      }

      event.preventDefault();
      document.body.classList.add('page-leaving');

      window.setTimeout(() => {
        window.location.href = destination.href;
      }, 0);
    });
  });
});
