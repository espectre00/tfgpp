document.addEventListener('DOMContentLoaded', () => {
  window.setTimeout(() => {
    document.querySelectorAll('.alert').forEach((element) => {
      element.style.opacity = '0';
      element.style.transform = 'translateY(-4px)';
      element.style.transition = 'opacity 0.2s ease, transform 0.2s ease';

      window.setTimeout(() => {
        element.remove();
      }, 200);
    });
  }, 4000);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isPrimaryClick = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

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
        headers: {
          'Content-Type': 'application/json',
        },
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
