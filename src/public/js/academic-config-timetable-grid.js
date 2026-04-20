function initAcademicConfigTimetableGrid() {
  const gridElement = document.querySelector('[data-acfg-timetable-grid]');
  const modal = document.querySelector('[data-acfg-grid-modal]');

  if (!gridElement || !modal || gridElement.dataset.acfgGridInitialized === '1') {
    return;
  }

  gridElement.dataset.acfgGridInitialized = '1';

  const form = modal.querySelector('[data-acfg-grid-form]');
  const title = modal.querySelector('[data-acfg-grid-title]');
  const subtitle = modal.querySelector('[data-acfg-grid-subtitle]');
  const errorElement = modal.querySelector('[data-acfg-grid-error]');
  const deleteButton = modal.querySelector('[data-acfg-grid-delete]');
  const saveButton = modal.querySelector('[data-acfg-grid-save]');
  const closeButtons = Array.from(modal.querySelectorAll('[data-acfg-grid-close]'));
  const groupSubjectSelect = form.querySelector('select[name="groupSubjectId"]');
  const teacherAssignmentSelect = form.querySelector('select[name="teacherAssignmentId"]');
  const sessionTypeSelect = form.querySelector('select[name="sessionType"]');
  const notesInput = form.querySelector('textarea[name="notes"]');
  const dayOfWeekInput = form.querySelector('input[name="dayOfWeek"]');
  const timeSlotIdInput = form.querySelector('input[name="timeSlotId"]');
  const upsertUrl = String(gridElement.dataset.upsertUrl || '').trim();
  const deleteUrl = String(gridElement.dataset.deleteUrl || '').trim();
  const returnUrl = String(gridElement.dataset.returnUrl || '').trim() || window.location.href;
  let activeCell = null;
  let isSubmitting = false;

  const isPrimaryClick = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

  const clearError = () => {
    if (!errorElement) {
      return;
    }

    errorElement.hidden = true;
    errorElement.textContent = '';
  };

  const showError = (message) => {
    if (!errorElement) {
      return;
    }

    errorElement.hidden = false;
    errorElement.textContent = String(message || 'No se pudo guardar la sesion.');
  };

  const normalizeOptionValue = (value) => String(value == null ? '' : value);

  const setSelectValue = (selectElement, value) => {
    if (!selectElement) {
      return;
    }

    const expected = normalizeOptionValue(value);
    const hasOption = Array.from(selectElement.options).some((option) => String(option.value) === expected);
    selectElement.value = hasOption ? expected : '';
  };

  const setSubmitting = (nextValue) => {
    isSubmitting = Boolean(nextValue);

    if (saveButton) {
      saveButton.disabled = isSubmitting;
    }

    if (deleteButton && !deleteButton.hidden) {
      deleteButton.disabled = isSubmitting;
    }
  };

  const syncTeacherAssignmentOptions = () => {
    if (!teacherAssignmentSelect || !groupSubjectSelect) {
      return;
    }

    const selectedGroupSubjectId = String(groupSubjectSelect.value || '');

    Array.from(teacherAssignmentSelect.options).forEach((option) => {
      const optionGroupSubjectId = String(option.dataset.groupSubjectId || '');

      if (!option.value) {
        option.hidden = false;
        return;
      }

      option.hidden = Boolean(selectedGroupSubjectId) && optionGroupSubjectId !== selectedGroupSubjectId;
    });

    const selectedOption = teacherAssignmentSelect.options[teacherAssignmentSelect.selectedIndex];
    if (selectedOption && selectedOption.hidden) {
      teacherAssignmentSelect.value = '';
    }
  };

  const openModal = (cell) => {
    if (isSubmitting) {
      return;
    }

    clearError();
    activeCell = cell;

    const isEnabled = String(cell.dataset.cellEnabled || '0') === '1';
    if (!isEnabled) {
      return;
    }

    const hasSession = Boolean(String(cell.dataset.sessionId || '').trim());
    const dayLabel = String(cell.dataset.dayLabel || '');
    const timeLabel = String(cell.dataset.timeLabel || '');
    const subjectName = String(cell.dataset.subjectName || '').trim();

    if (title) {
      title.textContent = hasSession ? 'Editar sesion' : 'Nueva sesion';
    }

    if (subtitle) {
      subtitle.textContent = hasSession
        ? `${dayLabel} ${timeLabel}${subjectName ? ` - ${subjectName}` : ''}`
        : `${dayLabel} ${timeLabel}`;
    }

    dayOfWeekInput.value = String(cell.dataset.dayOfWeek || '');
    timeSlotIdInput.value = String(cell.dataset.timeSlotId || '');
    setSelectValue(groupSubjectSelect, cell.dataset.groupSubjectId || '');
    syncTeacherAssignmentOptions();
    setSelectValue(teacherAssignmentSelect, cell.dataset.teacherAssignmentId || '');
    setSelectValue(sessionTypeSelect, cell.dataset.sessionType || 'lectiva');
    notesInput.value = String(cell.dataset.notes || '');

    if (deleteButton) {
      deleteButton.hidden = !hasSession;
      deleteButton.disabled = false;
    }

    modal.hidden = false;
    modal.classList.remove('is-hidden');
    document.body.classList.add('acfg-confirm-modal-open');

    if (groupSubjectSelect) {
      groupSubjectSelect.focus();
    }
  };

  const closeModal = () => {
    if (isSubmitting) {
      return;
    }

    modal.hidden = true;
    modal.classList.add('is-hidden');
    document.body.classList.remove('acfg-confirm-modal-open');
    clearError();

    if (activeCell) {
      activeCell.focus();
    }

    activeCell = null;
  };

  const getPayload = () => {
    const formData = new FormData(form);
    const payload = {};

    formData.forEach((value, key) => {
      payload[key] = typeof value === 'string' ? value.trim() : value;
    });

    return payload;
  };

  const submitRequest = async (url, payload) => {
    const response = await window.fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });

    const body = await response.json().catch(() => null);

    if (!response.ok || !body || body.ok !== true) {
      const fieldError = body && body.fieldErrors ? Object.values(body.fieldErrors)[0] : null;
      throw new Error((fieldError && fieldError.msg) || (body && body.error) || 'No se pudo guardar la sesion.');
    }

    return body;
  };

  const reloadPage = () => {
    if (window.__acfgLiveRefresh && typeof window.__acfgLiveRefresh === 'function') {
      window.__acfgLiveRefresh(returnUrl);
      return;
    }

    window.location.assign(returnUrl);
  };

  gridElement.querySelectorAll('[data-acfg-grid-cell]').forEach((cell) => {
    cell.addEventListener('click', (event) => {
      if (!isPrimaryClick(event)) {
        return;
      }

      event.preventDefault();
      openModal(cell);
    });
  });

  closeButtons.forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      closeModal();
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || modal.hidden) {
      return;
    }

    event.preventDefault();
    closeModal();
  });

  if (groupSubjectSelect) {
    groupSubjectSelect.addEventListener('change', () => {
      syncTeacherAssignmentOptions();
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (isSubmitting || !upsertUrl) {
      return;
    }

    clearError();
    setSubmitting(true);

    try {
      await submitRequest(upsertUrl, getPayload());
      reloadPage();
    } catch (error) {
      setSubmitting(false);
      showError(error.message);
    }
  });

  if (deleteButton) {
    deleteButton.addEventListener('click', async (event) => {
      event.preventDefault();

      if (isSubmitting || !deleteUrl || !activeCell) {
        return;
      }

      clearError();
      setSubmitting(true);

      try {
        const payload = getPayload();
        delete payload.groupSubjectId;
        delete payload.teacherAssignmentId;
        delete payload.sessionType;
        delete payload.notes;

        await submitRequest(deleteUrl, payload);
        reloadPage();
      } catch (error) {
        setSubmitting(false);
        showError(error.message);
      }
    });
  }
}

window.initAcademicConfigTimetableGrid = initAcademicConfigTimetableGrid;
document.addEventListener('DOMContentLoaded', initAcademicConfigTimetableGrid);
