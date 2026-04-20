document.addEventListener('DOMContentLoaded', () => {
  const configElement = document.querySelector('[data-academic-config-onboarding]');

  if (!configElement) {
    return;
  }

  const currentStep = String(configElement.dataset.currentStep || '').trim();
  const courseId = String(configElement.dataset.courseId || '').trim();
  const userId = String(configElement.dataset.userId || '').trim() || 'guest';
  const homeUrl = String(configElement.dataset.homeUrl || '/admin/config-academica').trim();
  const version = String(configElement.dataset.version || '1').trim();
  const searchParams = new URLSearchParams(window.location.search);
  const currentPageId = getCurrentPageId(currentStep, searchParams);
  const trigger = document.querySelector('[data-academic-config-onboarding-trigger]');

  if (!currentPageId) {
    return;
  }

  const storageKey = `smr-acfg-onboarding:v${version}:user:${userId}:course:${courseId || 'none'}`;
  const pageOrder = [
    'home',
    'course',
    'structure-stages',
    'structure-levels',
    'structure-groups',
    'subjects-catalog',
    'subjects-offerings',
    'teaching-group-subjects',
    'teaching-assignments',
    'teaching-tutorships',
    'enrollments',
    'timetable-slots',
    'timetable-days',
    'timetable-classrooms',
    'timetable-sessions',
    'conflicts',
    'checklist',
  ];

  const pageDefinitions = {
    home: {
      steps: [
        {
          selector: '[data-onboarding="config-home-stepper"]',
          title: 'Mapa del proceso',
          body: 'Aqui ves el flujo completo para crear un curso desde cero. Los pasos se iran completando segun avances.',
        },
        {
          selector: '[data-onboarding="config-home-course-select"]',
          title: 'Curso activo',
          body: 'Selecciona el curso con el que vas a trabajar. Toda la configuracion del modulo se apoya en este contexto.',
        },
        {
          selector: '[data-onboarding="config-home-next-step"]',
          title: 'Accesos rapidos',
          body: 'Desde aqui puedes entrar en cualquier bloque, aunque el orden recomendado empieza por Cursos y sigue por Estructura.',
        },
      ],
    },
    course: {
      steps: [
        {
          selector: '[data-onboarding="course-form"]',
          title: 'Crear el curso',
          body: 'Este formulario crea el curso escolar base sobre el que se construye toda la configuracion academica.',
        },
        {
          selector: '[data-onboarding="course-based-on"]',
          title: 'Reutilizar un curso anterior',
          body: 'Si ya existe un curso previo parecido, puedes usarlo como base para acelerar la configuracion.',
        },
        {
          selector: '[data-onboarding="course-submit-continue"]',
          title: 'Primer paso completado',
          body: 'Cuando guardes el curso, el siguiente paso natural es definir su estructura: etapas, niveles y grupos.',
        },
      ],
    },
    'structure-stages': {
      steps: [
        {
          selector: '[data-onboarding="structure-tabs"]',
          title: 'Subpasos de estructura',
          body: 'La estructura se construye en orden: primero etapas, despues niveles y por ultimo grupos.',
        },
        {
          selector: '[data-onboarding="structure-stage-form"]',
          title: 'Crear etapas',
          body: 'Empieza registrando las grandes ramas del curso, por ejemplo ESO, Bachillerato o Primaria.',
        },
        {
          selector: '[data-onboarding="structure-tree"]',
          title: 'Vista en arbol',
          body: 'Aqui veras como se monta el curso en formato jerarquico, para entender mejor la relacion entre elementos.',
        },
      ],
    },
    'structure-levels': {
      steps: [
        {
          selector: '[data-onboarding="structure-tabs"]',
          title: 'Ahora toca niveles',
          body: 'Una vez creadas las etapas, el siguiente subpaso es añadir los niveles que cuelgan de cada una.',
        },
        {
          selector: '[data-onboarding="structure-level-form"]',
          title: 'Crear niveles',
          body: 'Cada nivel debe vincularse a una etapa existente dentro del curso activo.',
        },
        {
          selector: '[data-onboarding="structure-tree"]',
          title: 'Comprueba el arbol',
          body: 'Usa el resumen para verificar que cada nivel ha quedado en la etapa correcta.',
        },
      ],
    },
    'structure-groups': {
      steps: [
        {
          selector: '[data-onboarding="structure-tabs"]',
          title: 'Ultimo subpaso de estructura',
          body: 'Con etapas y niveles creados, ya puedes dividir cada nivel en grupos reales.',
        },
        {
          selector: '[data-onboarding="structure-group-form"]',
          title: 'Crear grupos',
          body: 'Aqui defines nombre, capacidad, turno y estado de cada grupo del curso.',
        },
        {
          selector: '[data-onboarding="structure-tree"]',
          title: 'Arbol completo',
          body: 'Cuando el arbol ya tenga grupos, la estructura base del curso queda lista para pasar a asignaturas.',
        },
      ],
    },
    'subjects-catalog': {
      steps: [
        {
          selector: '[data-onboarding="subjects-tabs"]',
          title: 'Dos tareas distintas',
          body: 'En Asignaturas separas el catalogo maestro de la oferta anual por nivel.',
        },
        {
          selector: '[data-onboarding="subjects-catalog-form"]',
          title: 'Catalogo maestro',
          body: 'Primero registra aqui todas las asignaturas que pueden existir en el centro, con su tipo y horas de referencia.',
        },
        {
          selector: '[data-onboarding="subjects-summary"]',
          title: 'Revision del catalogo',
          body: 'Usa el resumen para comprobar codigos, tipos y estado de las asignaturas creadas.',
        },
      ],
    },
    'subjects-offerings': {
      steps: [
        {
          selector: '[data-onboarding="subjects-tabs"]',
          title: 'Oferta anual',
          body: 'Ahora decides que asignaturas del catalogo se imparten realmente en el curso y en que niveles.',
        },
        {
          selector: '[data-onboarding="subjects-level-filter"]',
          title: 'Nivel objetivo',
          body: 'El nivel es la pieza clave: cada oferta pertenece a un nivel del curso activo.',
        },
        {
          selector: '[data-onboarding="subjects-offering-panel"]',
          title: 'Registrar oferta',
          body: 'Selecciona asignatura, horas objetivo y si la oferta es obligatoria u optativa. Al guardar, se propaga automaticamente a los grupos del nivel.',
        },
      ],
    },
    'teaching-group-subjects': {
      steps: [
        {
          selector: '[data-onboarding="teaching-tabs"]',
          title: 'Docencia por subpasos',
          body: 'Este bloque se ha partido en tres partes: grupo-asignatura, asignaciones y tutorias.',
        },
        {
          selector: '[data-onboarding="teaching-group-subject-form"]',
          title: 'Grupo-asignatura',
          body: 'Este formulario queda para excepciones: la mayoria de combinaciones se crean automaticamente desde la oferta por nivel.',
        },
        {
          selector: '[data-onboarding="teaching-summary"]',
          title: 'Resumen del bloque',
          body: 'Revisa que las combinaciones creadas tengan sentido antes de asignar profesorado.',
        },
      ],
    },
    'teaching-assignments': {
      steps: [
        {
          selector: '[data-onboarding="teaching-tabs"]',
          title: 'Asignaciones docentes',
          body: 'En este subpaso asignas el profesorado a cada combinacion grupo-asignatura.',
        },
        {
          selector: '[data-onboarding="teaching-assignment-form"]',
          title: 'Asignar docentes',
          body: 'Selecciona la combinacion correcta, el docente y si su rol es principal o de apoyo.',
        },
        {
          selector: '[data-onboarding="teaching-summary"]',
          title: 'Cobertura docente',
          body: 'Este resumen te permite detectar si aun faltan asignaciones por completar.',
        },
      ],
    },
    'teaching-tutorships': {
      steps: [
        {
          selector: '[data-onboarding="teaching-tabs"]',
          title: 'Tutorias',
          body: 'El ultimo subpaso de Docencia es asignar tutores a los grupos del curso.',
        },
        {
          selector: '[data-onboarding="teaching-tutorship-form"]',
          title: 'Registrar tutoria',
          body: 'Selecciona el grupo, el tutor y el periodo de vigencia de la tutoria.',
        },
      ],
    },
    enrollments: {
      steps: [
        {
          selector: '[data-onboarding="enrollments-form"]',
          title: 'Matriculas del curso',
          body: 'Aqui asignas a cada alumno su grupo base dentro del curso activo.',
        },
        {
          selector: '[data-onboarding="enrollments-group-filter"]',
          title: 'Grupo de destino',
          body: 'El grupo base condiciona luego vistas operativas y organizacion del alumnado.',
        },
        {
          selector: '[data-onboarding="enrollments-summary"]',
          title: 'Revision de matriculas',
          body: 'Comprueba desde el resumen si las matriculas activas, bajas o traslados estan coherentes.',
        },
      ],
    },
    'timetable-slots': {
      steps: [
        {
          selector: '[data-onboarding="timetable-tabs"]',
          title: 'Horario en cuatro subpasos',
          body: 'La planificacion se separa en franjas, dias lectivos, aulas y sesiones.',
        },
        {
          selector: '[data-onboarding="timetable-slot-form"]',
          title: 'Franjas horarias',
          body: 'Primero define el esqueleto temporal del curso: orden, hora de inicio, fin y si es recreo.',
        },
      ],
    },
    'timetable-days': {
      steps: [
        {
          selector: '[data-onboarding="timetable-tabs"]',
          title: 'Dias lectivos',
          body: 'Despues marca que dias del calendario semanal son lectivos para este curso.',
        },
        {
          selector: '[data-onboarding="timetable-school-week"]',
          title: 'Configurar dias',
          body: 'Aqui defines etiqueta y si cada dia cuenta como lectivo o no lectivo.',
        },
      ],
    },
    'timetable-classrooms': {
      steps: [
        {
          selector: '[data-onboarding="timetable-tabs"]',
          title: 'Aulas disponibles',
          body: 'Antes de montar sesiones conviene dejar registradas las aulas que podran usarse.',
        },
        {
          selector: '[data-onboarding="timetable-classroom-form"]',
          title: 'Alta de aula',
          body: 'Define codigo, nombre, tipo, capacidad y estado operativo de cada aula.',
        },
      ],
    },
    'timetable-sessions': {
      steps: [
        {
          selector: '[data-onboarding="timetable-tabs"]',
          title: 'Ultimo subpaso del horario',
          body: 'Cuando ya existen franjas, dias y grupo-asignatura, puedes registrar las sesiones semanales.',
        },
        {
          selector: '[data-onboarding="timetable-session-form"]',
          title: 'Registrar sesion',
          body: 'Selecciona grupo-asignatura, dia, franja, aula y, si procede, la asignacion docente correspondiente.',
        },
      ],
    },
    conflicts: {
      steps: [
        {
          selector: '[data-onboarding="conflicts-stats"]',
          title: 'Resumen de conflictos',
          body: 'Aqui se concentran los bloqueos detectados en la planificacion del curso.',
        },
        {
          selector: '[data-onboarding="conflicts-recalculate"]',
          title: 'Recalcular ahora',
          body: 'Tras tocar sesiones, aulas o asignaciones puedes recalcular para refrescar los conflictos abiertos.',
        },
        {
          selector: '[data-onboarding="conflicts-table"]',
          title: 'Tabla de revision',
          body: 'Desde este listado puedes revisar detalle, severidad y cambiar el estado del conflicto.',
        },
      ],
    },
    checklist: {
      steps: [
        {
          selector: '[data-onboarding="checklist-global-status"]',
          title: 'Estado final del curso',
          body: 'El checklist resume si la configuracion ya esta lista para publicarse.',
        },
        {
          selector: '[data-onboarding="checklist-blocks"]',
          title: 'Bloques analizados',
          body: 'Revisa cada bloque del checklist para detectar que area necesita correccion antes de publicar.',
        },
        {
          selector: '[data-onboarding="checklist-publish"]',
          title: 'Publicacion',
          body: 'Cuando no queden bloqueos ni conflictos bloqueantes abiertos, podras publicar el curso.',
        },
      ],
    },
  };

  const onboardingElements = createOnboardingElements();

  if (trigger) {
    updateTriggerLabel(readState());
    trigger.addEventListener('click', () => {
      const state = readState();

      if (state && !state.completed && state.pageId && state.pageId !== currentPageId) {
        saveState({
          ...state,
          active: true,
          url: buildUrlForPageId(state.pageId),
        });
        window.location.assign(buildUrlForPageId(state.pageId));
        return;
      }

      const nextState = {
        active: true,
        completed: false,
        pageId: currentPageId,
        stepIndex: state && !state.completed && state.pageId === currentPageId ? Number(state.stepIndex || 0) : 0,
        url: window.location.href,
      };

      saveState(nextState);
      updateTriggerLabel(nextState);
      openFromState(nextState);
    });
  }

  const initialState = readState();
  if (initialState && !initialState.completed && initialState.pageId === currentPageId && initialState.active) {
    openFromState(initialState);
  }

  function getCurrentPageId(stepKey, params) {
    if (stepKey === 'home') {
      return 'home';
    }

    if (stepKey === 'course') {
      return 'course';
    }

    if (stepKey === 'structure') {
      return `structure-${normalizeSection(params.get('section'), ['stages', 'levels', 'groups'], 'stages')}`;
    }

    if (stepKey === 'subjects') {
      return `subjects-${normalizeSection(params.get('section'), ['catalog', 'offerings'], 'catalog')}`;
    }

    if (stepKey === 'teaching') {
      return `teaching-${normalizeSection(params.get('section'), ['group-subjects', 'assignments', 'tutorships'], 'group-subjects')}`;
    }

    if (stepKey === 'enrollments') {
      return 'enrollments';
    }

    if (stepKey === 'timetable') {
      return `timetable-${normalizeSection(params.get('section'), ['slots', 'days', 'classrooms', 'sessions'], 'slots')}`;
    }

    if (stepKey === 'conflicts') {
      return 'conflicts';
    }

    if (stepKey === 'checklist') {
      return 'checklist';
    }

    return null;
  }

  function normalizeSection(value, allowedValues, fallback) {
    const normalizedValue = String(value || '').trim();
    return allowedValues.includes(normalizedValue) ? normalizedValue : fallback;
  }

  function readState() {
    try {
      const rawValue = window.localStorage ? window.localStorage.getItem(storageKey) : null;
      if (!rawValue) {
        return null;
      }
      return JSON.parse(rawValue);
    } catch (error) {
      return null;
    }
  }

  function saveState(state) {
    try {
      if (!window.localStorage) {
        return;
      }
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch (error) {
      return;
    }
  }

  function updateTriggerLabel(state) {
    if (!trigger) {
      return;
    }

    const labelElement = trigger.querySelector('span:last-child');
    const shouldResume = Boolean(state && !state.completed);
    if (labelElement) {
      labelElement.textContent = shouldResume ? 'Reanudar guia' : 'Iniciar guia';
    }
  }

  function createOnboardingElements() {
    const backdrop = document.createElement('div');
    backdrop.className = 'academic-config-onboarding-backdrop';
    backdrop.hidden = true;

    const card = document.createElement('section');
    card.className = 'academic-config-onboarding-card';
    card.hidden = true;
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');

    card.innerHTML = `
      <button type="button" class="academic-config-onboarding-close" aria-label="Cerrar guia">
        <span class="material-symbols-outlined" aria-hidden="true">close</span>
      </button>
      <p class="academic-config-onboarding-step"></p>
      <h3 class="academic-config-onboarding-title"></h3>
      <p class="academic-config-onboarding-body"></p>
      <div class="academic-config-onboarding-actions">
        <button type="button" class="users-ghost-action" data-onboarding-prev>
          <span class="material-symbols-outlined" aria-hidden="true">arrow_back</span>
          <span>Anterior</span>
        </button>
        <button type="button" class="users-secondary-action users-secondary-action-primary" data-onboarding-next>
          <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
          <span>Siguiente</span>
        </button>
      </div>
    `;

    document.body.append(backdrop, card);

    backdrop.addEventListener('click', closeTour);
    card.querySelector('.academic-config-onboarding-close').addEventListener('click', closeTour);
    card.querySelector('[data-onboarding-prev]').addEventListener('click', goPrevious);
    card.querySelector('[data-onboarding-next]').addEventListener('click', goNext);

    return {
      backdrop,
      card,
      step: card.querySelector('.academic-config-onboarding-step'),
      title: card.querySelector('.academic-config-onboarding-title'),
      body: card.querySelector('.academic-config-onboarding-body'),
      previous: card.querySelector('[data-onboarding-prev]'),
      next: card.querySelector('[data-onboarding-next]'),
    };
  }

  function openFromState(state) {
    const pageDefinition = pageDefinitions[state.pageId];
    if (!pageDefinition || !pageDefinition.steps.length) {
      return;
    }

    const normalizedIndex = Math.max(0, Math.min(Number(state.stepIndex || 0), pageDefinition.steps.length - 1));
    const stepDefinition = pageDefinition.steps[normalizedIndex];
    const targetElement = stepDefinition.selector ? document.querySelector(stepDefinition.selector) : null;

    clearActiveTarget();
    document.body.classList.add('academic-config-onboarding-open');
    onboardingElements.backdrop.hidden = false;
    onboardingElements.card.hidden = false;
    onboardingElements.step.textContent = `Paso ${normalizedIndex + 1} de ${pageDefinition.steps.length}`;
    onboardingElements.title.textContent = stepDefinition.title;
    onboardingElements.body.textContent = stepDefinition.body;
    onboardingElements.previous.disabled = normalizedIndex === 0 && pageOrder.indexOf(state.pageId) === 0;
    onboardingElements.next.querySelector('span:last-child').textContent = isLastStep(state.pageId, normalizedIndex) ? 'Finalizar' : 'Siguiente';

    if (targetElement) {
      targetElement.classList.add('is-academic-config-onboarding-target');
      targetElement.scrollIntoView({ block: 'center', behavior: 'smooth' });
      window.setTimeout(() => {
        positionCardNearTarget(targetElement);
      }, 180);
    } else {
      centerCard();
    }
  }

  function positionCardNearTarget(targetElement) {
    const rect = targetElement.getBoundingClientRect();
    const cardRect = onboardingElements.card.getBoundingClientRect();
    const margin = 20;
    let top = rect.bottom + 16;
    let left = rect.left;

    if (top + cardRect.height > window.innerHeight - margin) {
      top = Math.max(margin, rect.top - cardRect.height - 16);
    }

    if (left + cardRect.width > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - cardRect.width - margin);
    }

    onboardingElements.card.style.top = `${top}px`;
    onboardingElements.card.style.left = `${Math.max(margin, left)}px`;
  }

  function centerCard() {
    onboardingElements.card.style.top = `${Math.max(24, (window.innerHeight - onboardingElements.card.offsetHeight) / 2)}px`;
    onboardingElements.card.style.left = `${Math.max(24, (window.innerWidth - onboardingElements.card.offsetWidth) / 2)}px`;
  }

  function goPrevious() {
    const state = readState();
    if (!state || state.completed) {
      return;
    }

    const pageIndex = pageOrder.indexOf(state.pageId);
    if (state.stepIndex > 0) {
      const nextState = { ...state, active: true, stepIndex: Number(state.stepIndex) - 1, url: window.location.href };
      saveState(nextState);
      openFromState(nextState);
      return;
    }

    if (pageIndex <= 0) {
      return;
    }

    const previousPageId = pageOrder[pageIndex - 1];
    const previousPageDefinition = pageDefinitions[previousPageId];
    const nextState = {
      active: true,
      completed: false,
      pageId: previousPageId,
      stepIndex: Math.max(previousPageDefinition.steps.length - 1, 0),
      url: buildUrlForPageId(previousPageId),
    };

    saveState(nextState);
    window.location.assign(nextState.url);
  }

  function goNext() {
    const state = readState();
    if (!state || state.completed) {
      return;
    }

    const pageDefinition = pageDefinitions[state.pageId];
    const currentIndex = Number(state.stepIndex || 0);

    if (currentIndex < pageDefinition.steps.length - 1) {
      const nextState = { ...state, active: true, stepIndex: currentIndex + 1, url: window.location.href };
      saveState(nextState);
      openFromState(nextState);
      return;
    }

    const pageIndex = pageOrder.indexOf(state.pageId);
    if (pageIndex < 0 || pageIndex === pageOrder.length - 1) {
      finishTour();
      return;
    }

    const nextPageId = pageOrder[pageIndex + 1];
    const nextState = {
      active: true,
      completed: false,
      pageId: nextPageId,
      stepIndex: 0,
      url: buildUrlForPageId(nextPageId),
    };

    saveState(nextState);
    window.location.assign(nextState.url);
  }

  function isLastStep(pageId, index) {
    const pageIndex = pageOrder.indexOf(pageId);
    const pageDefinition = pageDefinitions[pageId];
    return pageIndex === pageOrder.length - 1 && index === pageDefinition.steps.length - 1;
  }

  function finishTour() {
    const nextState = {
      active: false,
      completed: true,
      pageId: currentPageId,
      stepIndex: 0,
      url: window.location.href,
    };

    saveState(nextState);
    updateTriggerLabel(nextState);
    closeTour();
  }

  function closeTour() {
    const state = readState();

    if (state && !state.completed) {
      saveState({
        ...state,
        active: false,
        url: window.location.href,
      });
      updateTriggerLabel({ ...state, active: false });
    }

    clearActiveTarget();
    document.body.classList.remove('academic-config-onboarding-open');
    onboardingElements.backdrop.hidden = true;
    onboardingElements.card.hidden = true;
  }

  function clearActiveTarget() {
    document.querySelectorAll('.is-academic-config-onboarding-target').forEach((element) => {
      element.classList.remove('is-academic-config-onboarding-target');
    });
  }

  function buildUrlForPageId(pageId) {
    switch (pageId) {
      case 'home':
        return homeUrl;
      case 'course':
        return '/admin/config-academica/cursos';
      case 'structure-stages':
        return appendCourseId('/admin/config-academica/estructura?section=stages');
      case 'structure-levels':
        return appendCourseId('/admin/config-academica/estructura?section=levels');
      case 'structure-groups':
        return appendCourseId('/admin/config-academica/estructura?section=groups');
      case 'subjects-catalog':
        return appendCourseId('/admin/config-academica/asignaturas?section=catalog');
      case 'subjects-offerings':
        return appendCourseId('/admin/config-academica/asignaturas?section=offerings');
      case 'teaching-group-subjects':
        return appendCourseId('/admin/config-academica/docencia?section=group-subjects');
      case 'teaching-assignments':
        return appendCourseId('/admin/config-academica/docencia?section=assignments');
      case 'teaching-tutorships':
        return appendCourseId('/admin/config-academica/docencia?section=tutorships');
      case 'enrollments':
        return appendCourseId('/admin/config-academica/matriculas');
      case 'timetable-slots':
        return appendCourseId('/admin/config-academica/horarios?section=slots');
      case 'timetable-days':
        return appendCourseId('/admin/config-academica/horarios?section=days');
      case 'timetable-classrooms':
        return appendCourseId('/admin/config-academica/horarios?section=classrooms');
      case 'timetable-sessions':
        return appendCourseId('/admin/config-academica/horarios?section=sessions');
      case 'conflicts':
        return appendCourseId('/admin/config-academica/conflictos');
      case 'checklist':
        return appendCourseId('/admin/config-academica/checklist');
      default:
        return window.location.href;
    }
  }

  function appendCourseId(baseUrl) {
    if (!courseId) {
      return baseUrl;
    }

    return `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}courseId=${courseId}`;
  }
});
