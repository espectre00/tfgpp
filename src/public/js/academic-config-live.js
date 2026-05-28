document.addEventListener('DOMContentLoaded', () => {
  const isPrimaryClick = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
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

  const hasAcademicConfigPage = () => Boolean(document.querySelector('.academic-config-page'));

  const clearBodyScrollLock = () => {
    document.body.classList.remove('acfg-confirm-modal-open');
  };

  const isAcademicConfigUrl = (value) => {
    if (!(value instanceof URL)) {
      return false;
    }

    return value.origin === window.location.origin && value.pathname.startsWith('/admin/config-academica');
  };

  const getFormActionUrl = (form) => {
    const action = String(form.getAttribute('action') || '').trim() || window.location.href;
    return new URL(action, window.location.origin);
  };

  const getFormSignature = (form) => {
    try {
      const actionUrl = getFormActionUrl(form);
      const method = String(form.getAttribute('method') || 'GET').trim().toUpperCase();
      return `${method}:${actionUrl.pathname}`;
    } catch (error) {
      return '';
    }
  };

  const findFormBySignature = (signature) => {
    if (!signature) {
      return null;
    }

    const forms = Array.from(document.querySelectorAll('.academic-config-page form'));
    return forms.find((form) => getFormSignature(form) === signature) || null;
  };

  const isAcademicConfigForm = (form) => {
    if (!(form instanceof HTMLFormElement)) {
      return false;
    }

    if (!form.closest('.academic-config-page')) {
      return false;
    }

    if (form.hasAttribute('data-live-ignore') || form.hasAttribute('data-acfg-grid-form')) {
      return false;
    }

    try {
      const parsed = getFormActionUrl(form);
      return isAcademicConfigUrl(parsed);
    } catch (error) {
      return false;
    }
  };

  const autoDismissAlerts = () => {
    window.setTimeout(() => {
      document.querySelectorAll('.alert').forEach((element) => {
        element.style.opacity = '0';
        element.style.transform = 'translateY(-4px)';
        element.style.transition = 'opacity 0.2s ease, transform 0.2s ease';

        window.setTimeout(() => {
          element.remove();
        }, 200);
      });
    }, 8000);
  };

  const parseCsrfErrorMessage = async (response) => {
    const fallbackMessage = 'La sesion de seguridad del formulario ha caducado. Vuelve a intentarlo.';

    try {
      const body = await response.json();
      return body && body.error ? String(body.error) : fallbackMessage;
    } catch (error) {
      return fallbackMessage;
    }
  };

  const rehydrateConfigWidgets = () => {
    if (typeof window.initAcademicConfigOnboarding === 'function') {
      window.initAcademicConfigOnboarding();
    }

    if (typeof window.initAcademicConfigTimetableGrid === 'function') {
      window.initAcademicConfigTimetableGrid();
    }

    initAcademicConfigWizardMesa();
    autoDismissAlerts();
  };

  const getWizardRoot = (source = document) => source.querySelector('[data-wizard-root]');
  const getWizardLiveStatus = (source = document) => source.querySelector('[data-wizard-live-status]');

  const setWizardDisclosureState = (toggle, panel, open) => {
    if (!(toggle instanceof HTMLElement) || !(panel instanceof HTMLElement)) {
      return;
    }

    const nextOpen = Boolean(open);
    toggle.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    toggle.classList.toggle('is-open', nextOpen);
    panel.hidden = !nextOpen;

    const host = toggle.closest('[data-wizard-section], [data-wizard-stage-card]');
    if (host) {
      host.classList.toggle('is-collapsed', !nextOpen);
    }
  };

  const collectWizardUiState = (source = document) => {
    const sections = {};
    const stages = {};

    source.querySelectorAll('[data-wizard-section]').forEach((section) => {
      const key = String(section.getAttribute('data-wizard-section') || '').trim();
      const toggle = section.querySelector('[data-wizard-toggle]');
      if (key && toggle) {
        sections[key] = toggle.getAttribute('aria-expanded') !== 'false';
      }
    });

    source.querySelectorAll('[data-wizard-stage-card]').forEach((stageCard) => {
      const stageId = String(stageCard.getAttribute('data-stage-id') || '').trim();
      const toggle = stageCard.querySelector('[data-wizard-stage-toggle]');
      if (stageId && toggle) {
        stages[stageId] = toggle.getAttribute('aria-expanded') !== 'false';
      }
    });

    return { sections, stages };
  };

  const applyWizardUiState = (state = {}, source = document) => {
    const sectionState = state && state.sections ? state.sections : {};
    const stageState = state && state.stages ? state.stages : {};

    source.querySelectorAll('[data-wizard-section]').forEach((section) => {
      const key = String(section.getAttribute('data-wizard-section') || '').trim();
      const toggle = section.querySelector('[data-wizard-toggle]');
      const panel = section.querySelector('[data-wizard-panel]');
      if (!key || !toggle || !panel) {
        return;
      }

      const nextOpen = Object.prototype.hasOwnProperty.call(sectionState, key)
        ? Boolean(sectionState[key])
        : toggle.getAttribute('aria-expanded') !== 'false';
      setWizardDisclosureState(toggle, panel, nextOpen);
    });

    source.querySelectorAll('[data-wizard-stage-card]').forEach((stageCard) => {
      const stageId = String(stageCard.getAttribute('data-stage-id') || '').trim();
      const toggle = stageCard.querySelector('[data-wizard-stage-toggle]');
      const panel = stageCard.querySelector('[data-wizard-stage-panel]');
      if (!stageId || !toggle || !panel) {
        return;
      }

      const nextOpen = Object.prototype.hasOwnProperty.call(stageState, stageId)
        ? Boolean(stageState[stageId])
        : true;
      setWizardDisclosureState(toggle, panel, nextOpen);
    });
  };

  const initAcademicConfigWizardMesa = () => {
    const wizardRoot = getWizardRoot();
    if (!wizardRoot) {
      return;
    }

    const existingState = window.__acfgWizardUiState || collectWizardUiState(wizardRoot);
    applyWizardUiState(existingState, wizardRoot);
    window.__acfgWizardUiState = collectWizardUiState(wizardRoot);
  };

  const getCourseDeleteModalElements = () => {
    const modal = document.querySelector('[data-course-delete-modal]');

    if (!modal) {
      return null;
    }

    return {
      modal,
      form: modal.querySelector('[data-course-delete-form]'),
      courseName: modal.querySelector('[data-course-delete-course-name]'),
      confirmButton: modal.querySelector('[data-course-delete-confirm]'),
      confirmLabel: modal.querySelector('[data-course-delete-confirm-label]'),
      closeButtons: Array.from(modal.querySelectorAll('[data-course-delete-close]')),
    };
  };

  let lastCourseDeleteTrigger = null;

  function closeCourseDeleteModal(restoreFocus = true) {
    const elements = getCourseDeleteModalElements();

    clearBodyScrollLock();

    if (!elements) {
      return;
    }

    elements.modal.hidden = true;
    elements.modal.classList.add('is-hidden');

    if (elements.confirmButton) {
      elements.confirmButton.disabled = true;
      elements.confirmButton.classList.remove('is-loading');
    }

    if (elements.confirmLabel) {
      elements.confirmLabel.textContent = 'Confirmar eliminacion';
    }

    if (restoreFocus && lastCourseDeleteTrigger instanceof HTMLElement) {
      lastCourseDeleteTrigger.focus();
    }
  }

  const openCourseDeleteModal = (trigger) => {
    const elements = getCourseDeleteModalElements();

    if (!elements || !elements.form) {
      return;
    }

    const courseId = String(trigger.dataset.courseId || '').trim();
    const courseName = String(trigger.dataset.courseName || '').trim() || 'este curso';

    if (!courseId) {
      return;
    }

    lastCourseDeleteTrigger = trigger;
    elements.form.action = `/admin/config-academica/cursos/${courseId}/eliminar`;

    if (elements.courseName) {
      elements.courseName.textContent = courseName;
    }

    if (elements.confirmButton) {
      elements.confirmButton.disabled = false;
    }

    if (elements.confirmLabel) {
      elements.confirmLabel.textContent = 'Confirmar eliminacion';
    }

    elements.modal.hidden = false;
    elements.modal.classList.remove('is-hidden');
    document.body.classList.add('acfg-confirm-modal-open');

    const firstCloseButton = elements.closeButtons[0] || null;
    if (firstCloseButton instanceof HTMLElement) {
      firstCloseButton.focus();
    }
  };

  const buildRequest = (form, submitter) => {
    const method = String(form.getAttribute('method') || 'GET').trim().toUpperCase();
    const url = getFormActionUrl(form);
    const formData = new FormData(form);

    if (submitter && submitter.name) {
      formData.append(submitter.name, submitter.value || '');
    }

    if (method === 'GET') {
      const params = new URLSearchParams(url.search);

      formData.forEach((value, key) => {
        params.delete(key);
        params.append(key, typeof value === 'string' ? value : String(value || ''));
      });

      url.search = params.toString();

      return {
        method,
        url,
        options: {
          method: 'GET',
          headers: {
            Accept: 'text/html',
            'X-Requested-With': 'XMLHttpRequest',
          },
          credentials: 'same-origin',
        },
      };
    }

    const body = new URLSearchParams();

    formData.forEach((value, key) => {
      body.append(key, typeof value === 'string' ? value : String(value || ''));
    });

    return {
      method,
      url,
        options: {
          method,
          headers: getCsrfHeaders({
            Accept: 'text/html',
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'X-Requested-With': 'XMLHttpRequest',
          }),
          credentials: 'same-origin',
          body: body.toString(),
        },
    };
  };

  const setSubmitButtonLoading = (button, busy, loadingLabel = 'Guardando...') => {
    if (!(button instanceof HTMLElement)) {
      return;
    }

    if (busy) {
      if (!button.dataset.liveOriginalLabel) {
        const label = button.querySelector('span:last-child');
        button.dataset.liveOriginalLabel = label ? label.textContent : '';
      }

      const label = button.querySelector('span:last-child');
      if (label && loadingLabel) {
        label.textContent = loadingLabel;
      }

      button.classList.add('is-loading');
      return;
    }

    const label = button.querySelector('span:last-child');
    if (label && button.dataset.liveOriginalLabel) {
      label.textContent = button.dataset.liveOriginalLabel;
    }

    button.classList.remove('is-loading');
    delete button.dataset.liveOriginalLabel;
  };

  const setFormBusy = (form, submitter, busy, method = 'POST') => {
    const submitButtons = Array.from(form.querySelectorAll('button[type="submit"], input[type="submit"]'));
    submitButtons.forEach((button) => {
      button.disabled = Boolean(busy);
    });

    const preferredButton = submitter && submitButtons.includes(submitter) ? submitter : submitButtons[0] || null;
    const loadingLabel = form.hasAttribute('data-course-delete-form')
      ? 'Eliminando...'
      : method === 'GET'
        ? 'Cargando...'
        : 'Guardando...';

    submitButtons.forEach((button) => {
      setSubmitButtonLoading(button, busy && button === preferredButton, loadingLabel);
    });

    form.dataset.liveSubmitting = busy ? '1' : '0';
    form.setAttribute('aria-busy', busy ? 'true' : 'false');

    const wizardRoot = form.closest('[data-wizard-root]');
    if (wizardRoot) {
      wizardRoot.classList.toggle('is-live-updating', Boolean(busy));
      wizardRoot.setAttribute('aria-busy', busy ? 'true' : 'false');
      const liveStatus = getWizardLiveStatus(wizardRoot);
      if (liveStatus) {
        liveStatus.hidden = !busy;
        liveStatus.textContent = method === 'GET' ? 'Actualizando la mesa...' : 'Guardando cambios en la mesa...';
      }
    }
  };

  const getScrollState = (form) => ({
    scrollY: window.scrollY,
    formSignature: getFormSignature(form),
    exactPosition: Boolean(form.closest('[data-wizard-root]')),
  });

  const restoreScrollState = (state = {}) => {
    const nextScrollY = Number.isFinite(state.scrollY) ? Number(state.scrollY) : 0;

    if (state.exactPosition) {
      window.scrollTo(0, Math.max(0, nextScrollY));
      return;
    }

    const targetForm = findFormBySignature(state.formSignature || '');

    if (targetForm) {
      targetForm.scrollIntoView({ block: 'start', inline: 'nearest' });
      return;
    }
    window.scrollTo(0, Math.max(0, nextScrollY));
  };

  const swapContentFromHtml = (htmlText, nextUrl, navigationState = {}, historyMode = 'replace') => {
    clearBodyScrollLock();
    closeCourseDeleteModal(false);
    const wizardUiState = window.__acfgWizardUiState || collectWizardUiState(document);

    const parser = new DOMParser();
    const nextDocument = parser.parseFromString(htmlText, 'text/html');
    const nextContent = nextDocument.querySelector('.app-content');
    const currentContent = document.querySelector('.app-content');

    if (!nextContent || !currentContent) {
      window.location.assign(nextUrl || window.location.href);
      return;
    }

    currentContent.innerHTML = nextContent.innerHTML;

    const currentTopbarTitle = document.querySelector('.dashboard-topbar-title h1');
    const nextTopbarTitle = nextDocument.querySelector('.dashboard-topbar-title h1');
    if (currentTopbarTitle && nextTopbarTitle) {
      currentTopbarTitle.textContent = nextTopbarTitle.textContent;
    }

    if (nextDocument.title) {
      document.title = nextDocument.title;
    }

    if (nextUrl) {
      const parsedNextUrl = new URL(nextUrl, window.location.origin);
      const historyMethod = historyMode === 'push' ? 'pushState' : 'replaceState';
      window.history[historyMethod](null, '', `${parsedNextUrl.pathname}${parsedNextUrl.search}${parsedNextUrl.hash}`);
    }

    rehydrateConfigWidgets();
    window.__acfgWizardUiState = wizardUiState;
    applyWizardUiState(window.__acfgWizardUiState, document);
    restoreScrollState(navigationState);
  };

  const navigateToUrl = async (targetUrl, navigationState = { scrollY: window.scrollY }, historyMode = 'replace') => {
    const requestUrl = new URL(targetUrl || window.location.href, window.location.origin);
    const response = await window.fetch(requestUrl.toString(), {
      method: 'GET',
      headers: {
        Accept: 'text/html',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'same-origin',
    });
    const htmlText = await response.text();
    swapContentFromHtml(htmlText, response.url || requestUrl.toString(), navigationState, historyMode);
  };

  const refreshFromUrl = async (targetUrl) => {
    await navigateToUrl(targetUrl, { scrollY: window.scrollY }, 'replace');
  };

  window.__acfgLiveRefresh = refreshFromUrl;

  document.addEventListener(
    'click',
    (event) => {
      if (event.defaultPrevented || !hasAcademicConfigPage()) {
        return;
      }

      const deleteTrigger = event.target.closest('[data-course-delete-trigger]');

      if (deleteTrigger && isPrimaryClick(event)) {
        event.preventDefault();
        event.stopPropagation();
        openCourseDeleteModal(deleteTrigger);
        return;
      }

      const closeButton = event.target.closest('[data-course-delete-close]');

      if (closeButton && isPrimaryClick(event)) {
        event.preventDefault();
        event.stopPropagation();
        closeCourseDeleteModal(true);
        return;
      }

      const wizardToggle = event.target.closest('[data-wizard-toggle]');
      if (wizardToggle && isPrimaryClick(event)) {
        event.preventDefault();
        const section = wizardToggle.closest('[data-wizard-section]');
        const panel = section ? section.querySelector('[data-wizard-panel]') : null;
        if (section && panel) {
          const nextOpen = wizardToggle.getAttribute('aria-expanded') === 'false';
          setWizardDisclosureState(wizardToggle, panel, nextOpen);
          window.__acfgWizardUiState = collectWizardUiState(document);
        }
        return;
      }

      const stageToggle = event.target.closest('[data-wizard-stage-toggle]');
      if (stageToggle && isPrimaryClick(event)) {
        event.preventDefault();
        const stageCard = stageToggle.closest('[data-wizard-stage-card]');
        const panel = stageCard ? stageCard.querySelector('[data-wizard-stage-panel]') : null;
        if (stageCard && panel) {
          const nextOpen = stageToggle.getAttribute('aria-expanded') === 'false';
          setWizardDisclosureState(stageToggle, panel, nextOpen);
          window.__acfgWizardUiState = collectWizardUiState(document);
        }
        return;
      }

      const link = event.target.closest('a[href]');

      if (!link || !isPrimaryClick(event)) {
        return;
      }

      if (link.hasAttribute('data-live-ignore') || link.hasAttribute('data-no-page-transition') || link.hasAttribute('download')) {
        return;
      }

      const href = String(link.getAttribute('href') || '').trim();
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
        return;
      }

      if (link.target && link.target.toLowerCase() !== '_self') {
        return;
      }

      let destination = null;

      try {
        destination = new URL(href, window.location.href);
      } catch (error) {
        return;
      }

      if (!isAcademicConfigUrl(destination)) {
        return;
      }

      if (destination.pathname === window.location.pathname && destination.search === window.location.search) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      void navigateToUrl(destination.toString(), { scrollY: window.scrollY }, 'push').catch(() => {
        window.location.assign(destination.toString());
      });
    },
    true
  );

  window.addEventListener('popstate', () => {
    if (!hasAcademicConfigPage()) {
      return;
    }

    let currentUrl = null;

    try {
      currentUrl = new URL(window.location.href);
    } catch (error) {
      return;
    }

    if (!isAcademicConfigUrl(currentUrl)) {
      window.location.assign(currentUrl.toString());
      return;
    }

    void navigateToUrl(window.location.href, { scrollY: 0 }, 'replace').catch(() => {
      window.location.assign(window.location.href);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !hasAcademicConfigPage()) {
      return;
    }

    const elements = getCourseDeleteModalElements();
    if (!elements || elements.modal.hidden) {
      return;
    }

    event.preventDefault();
    closeCourseDeleteModal(true);
  });

  document.addEventListener('submit', async (event) => {
    const form = event.target;

    if (event.defaultPrevented) {
      return;
    }

    if (!(form instanceof HTMLFormElement) || !isAcademicConfigForm(form)) {
      return;
    }

    event.preventDefault();

    if (form.dataset.liveSubmitting === '1') {
      return;
    }

    const submitter = event.submitter instanceof HTMLElement ? event.submitter : null;
    const { method, url, options } = buildRequest(form, submitter);
    const navigationState = getScrollState(form);
    const historyMode = method === 'GET' ? 'push' : 'replace';
    window.__acfgWizardUiState = collectWizardUiState(document);

    setFormBusy(form, submitter, true, method);

    try {
      const response = await window.fetch(url.toString(), options);

      if (response.status === 403) {
        throw new Error(await parseCsrfErrorMessage(response));
      }

      const htmlText = await response.text();
      swapContentFromHtml(htmlText, response.url || url.toString(), navigationState, historyMode);
    } catch (error) {
      setFormBusy(form, submitter, false, method);
      window.alert(String(error && error.message ? error.message : 'No se pudo completar la accion. Intentalo de nuevo.'));
    }
  });
});
