const { getDb } = require('../database/connection');
const academicConfigModel = require('../models/academic-config.model');
const academicConfigService = require('./academic-config.service');

const { SUBJECT_KINDS, GROUP_SHIFTS } = academicConfigService;

const WIZARD_SESSION_KEY = 'academicConfigWizard';
const WIZARD_VERSION = 3;
const WIZARD_STEPS = [
  { key: 'course', label: 'Intencion', index: 1 },
  { key: 'structure', label: 'Organizacion', index: 2 },
  { key: 'offerings', label: 'Materias', index: 3 },
  { key: 'teaching', label: 'Cobertura', index: 4 },
  { key: 'review', label: 'Revision', index: 5 },
];
const WIZARD_STEP_KEYS = WIZARD_STEPS.map((step) => step.key);
const DEFAULT_GROUP_NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];

function createWizardValidationError(stepKey, formErrors = [], fieldErrors = {}, meta = {}) {
  const error = new Error('WIZARD_VALIDATION_ERROR');
  error.code = 'WIZARD_VALIDATION_ERROR';
  error.stepKey = normalizeWizardStep(stepKey);
  error.formErrors = Array.isArray(formErrors) ? formErrors : [formErrors].filter(Boolean);
  error.fieldErrors = fieldErrors || {};
  error.meta = meta || {};
  return error;
}

function isWizardValidationError(error) {
  return Boolean(error && error.code === 'WIZARD_VALIDATION_ERROR');
}

function normalizeWizardStep(value) {
  const normalizedValue = typeof value === 'string' ? value.trim() : '';
  return WIZARD_STEP_KEYS.includes(normalizedValue) ? normalizedValue : 'course';
}

function createEmptyGroup(id, name = '') {
  return {
    id,
    name,
  };
}

function createEmptyLevel(id) {
  return {
    id,
    code: '',
    name: '',
    groups: [],
  };
}

function createEmptyStage(id) {
  return {
    id,
    code: '',
    name: '',
    defaultCapacity: '30',
    defaultShift: 'manana',
    levels: [createEmptyLevel(`${id}_level_1`)],
  };
}

function getDefaultOfferingAddForm() {
  return {
    levelKey: '',
    code: '',
    name: '',
    kind: 'troncal',
    weeklyHoursTarget: '2',
    isOptative: '0',
  };
}

function createEmptyState() {
  return {
    version: WIZARD_VERSION,
    currentStep: 'course',
    nextId: 2,
    updatedAt: new Date().toISOString(),
    course: {
      name: '',
      startDate: '',
      endDate: '',
    },
    structure: {
      stages: [createEmptyStage('stage_1')],
    },
    offerings: {
      items: [],
      addForm: getDefaultOfferingAddForm(),
    },
    teaching: {
      tutorsByGroupKey: {},
      assignmentsByGroupKey: {},
    },
  };
}

function clonePlain(value) {
  return JSON.parse(JSON.stringify(value));
}

function buildWizardPath(stepKey) {
  return `/admin/config-academica/wizard?step=${normalizeWizardStep(stepKey)}`;
}

function buildWizardExitPath() {
  return '/admin/config-academica';
}

function shouldAdvanceStep(intent) {
  return intent === 'save_and_continue' || intent === 'save_and_exit';
}

function resolveStepRedirect(stepKey, intent) {
  return intent === 'save_and_exit' ? buildWizardExitPath() : buildWizardPath(stepKey);
}

function isPlainObject(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function getNextId(state, prefix) {
  const nextId = Number(state.nextId) > 0 ? Number(state.nextId) : 1;
  state.nextId = nextId + 1;
  return `${prefix}_${nextId}`;
}

function normalizeIntString(value, fallback) {
  const parsedValue = Number.parseInt(String(value || ''), 10);
  return Number.isInteger(parsedValue) ? String(parsedValue) : String(fallback);
}

function parsePositiveInt(value) {
  const parsedValue = Number.parseInt(String(value || ''), 10);
  return Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : null;
}

function normalizeWizardGroup(group, fallbackId) {
  return {
    id: typeof group.id === 'string' && group.id.trim() ? group.id.trim() : fallbackId,
    name: typeof group.name === 'string' ? group.name.trim().toUpperCase() : '',
  };
}

function normalizeWizardLevel(level, fallbackId) {
  const sourceGroups = Array.isArray(level.groups) ? level.groups : Object.values(level.groups || {});
  return {
    id: typeof level.id === 'string' && level.id.trim() ? level.id.trim() : fallbackId,
    code: typeof level.code === 'string' ? level.code.trim().toUpperCase() : '',
    name: typeof level.name === 'string' ? level.name.trim() : '',
    groups: sourceGroups.map((group, index) => normalizeWizardGroup(group, `${fallbackId}_group_${index + 1}`)),
  };
}

function normalizeWizardStage(stage, fallbackId) {
  const sourceLevels = Array.isArray(stage.levels) ? stage.levels : Object.values(stage.levels || {});
  const stageId = typeof stage.id === 'string' && stage.id.trim() ? stage.id.trim() : fallbackId;

  return {
    id: stageId,
    code: typeof stage.code === 'string' ? stage.code.trim().toUpperCase() : '',
    name: typeof stage.name === 'string' ? stage.name.trim() : '',
    defaultCapacity: normalizeIntString(stage.defaultCapacity, 30),
    defaultShift: GROUP_SHIFTS.includes(String(stage.defaultShift || '').trim()) ? String(stage.defaultShift).trim() : 'manana',
    levels: sourceLevels.map((level, index) => normalizeWizardLevel(level, `${stageId}_level_${index + 1}`)),
  };
}

function normalizeWizardStages(stages) {
  const sourceStages = Array.isArray(stages) ? stages : Object.values(stages || {});

  if (!sourceStages.length) {
    return [createEmptyStage('stage_1')];
  }

  return sourceStages.map((stage, index) => normalizeWizardStage(stage, `stage_${index + 1}`));
}

function normalizeWizardOfferingItems(items) {
  const sourceItems = Array.isArray(items) ? items : [];

  return sourceItems.map((item, index) => ({
    id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `offering_${index + 1}`,
    levelKey: typeof item.levelKey === 'string' ? item.levelKey.trim() : '',
    sourceMode: item.sourceMode === 'new' ? 'new' : 'existing',
    subjectId:
      typeof item.subjectId === 'string'
        ? item.subjectId.trim()
        : item.subjectId != null
          ? String(item.subjectId)
          : '',
    code: typeof item.code === 'string' ? item.code.trim().toUpperCase() : '',
    name: typeof item.name === 'string' ? item.name.trim() : '',
    kind: SUBJECT_KINDS.includes(String(item.kind || '').trim()) ? String(item.kind).trim() : 'troncal',
    weeklyHoursTarget:
      typeof item.weeklyHoursTarget === 'string'
        ? item.weeklyHoursTarget
        : item.weeklyHoursTarget != null
          ? String(item.weeklyHoursTarget)
          : '2',
    isOptative: item.isOptative === '1' || item.isOptative === 1 || item.isOptative === true ? '1' : '0',
  }));
}

function getWizardSessionState(session) {
  const currentState = session && session[WIZARD_SESSION_KEY] ? session[WIZARD_SESSION_KEY] : null;

  if (!currentState || Number(currentState.version) !== WIZARD_VERSION) {
    const nextState = createEmptyState();
    if (session) {
      session[WIZARD_SESSION_KEY] = nextState;
    }
    return clonePlain(nextState);
  }

  const normalizedState = {
    ...createEmptyState(),
    ...clonePlain(currentState),
    currentStep: normalizeWizardStep(currentState.currentStep),
    updatedAt: currentState.updatedAt || new Date().toISOString(),
    course: {
      ...createEmptyState().course,
      ...(currentState.course || {}),
    },
    structure: {
      stages: normalizeWizardStages(currentState.structure && currentState.structure.stages),
    },
    offerings: {
      items: normalizeWizardOfferingItems(currentState.offerings && currentState.offerings.items),
      addForm: {
        ...getDefaultOfferingAddForm(),
        ...((currentState.offerings && currentState.offerings.addForm) || {}),
      },
    },
    teaching: {
      tutorsByGroupKey: isPlainObject(currentState.teaching && currentState.teaching.tutorsByGroupKey)
        ? currentState.teaching.tutorsByGroupKey
        : {},
      assignmentsByGroupKey: isPlainObject(currentState.teaching && currentState.teaching.assignmentsByGroupKey)
        ? currentState.teaching.assignmentsByGroupKey
        : {},
    },
  };

  reconcileWizardState(normalizedState);

  if (session) {
    session[WIZARD_SESSION_KEY] = clonePlain(normalizedState);
  }

  return normalizedState;
}

function saveWizardSessionState(session, state) {
  const nextState = clonePlain(state);
  nextState.updatedAt = new Date().toISOString();
  if (session) {
    session[WIZARD_SESSION_KEY] = nextState;
  }
  return nextState;
}

function resetAcademicWizard(session) {
  if (session) {
    delete session[WIZARD_SESSION_KEY];
  }
}

function parseWizardStructure(stages = []) {
  const normalizedStages = normalizeWizardStages(stages);
  const parsedStages = [];
  const levels = [];
  const groups = [];
  const stageMap = new Map();
  const levelMap = new Map();
  const groupMap = new Map();
  const errors = [];

  normalizedStages.forEach((stage, stageIndex) => {
    const stageLabel = stage.name || stage.code || `Etapa ${stageIndex + 1}`;
    const defaultCapacity = parsePositiveInt(stage.defaultCapacity);
    const defaultShift = GROUP_SHIFTS.includes(stage.defaultShift) ? stage.defaultShift : 'manana';
    const hasStageData = Boolean(
      stage.code ||
      stage.name ||
      stage.levels.some((level) => level.code || level.name || level.groups.some((group) => group.name))
    );
    const parsedStage = {
      id: stage.id,
      code: stage.code,
      name: stage.name,
      stageOrder: stageIndex + 1,
      defaultCapacity: defaultCapacity || 30,
      defaultShift,
      levels: [],
      hasData: hasStageData,
    };

    if (!hasStageData) {
      parsedStages.push(parsedStage);
      return;
    }

    if (!stage.code) {
      errors.push(`La etapa ${stageLabel} necesita un codigo corto.`);
    }

    if (!stage.name) {
      errors.push(`La etapa ${stageLabel} necesita un nombre visible.`);
    }

    if (!defaultCapacity || defaultCapacity < 1 || defaultCapacity > 60) {
      errors.push(`La etapa ${stageLabel} necesita una capacidad por defecto valida entre 1 y 60.`);
    }

    const duplicateStageCode = parsedStages.find((item) => item.code && item.code === stage.code);
    if (stage.code && duplicateStageCode) {
      errors.push(`La etapa ${stageLabel} repite el codigo ${stage.code}.`);
    }

    const duplicateStageName = parsedStages.find((item) => item.name && item.name.toLowerCase() === stage.name.toLowerCase());
    if (stage.name && duplicateStageName) {
      errors.push(`La etapa ${stageLabel} repite el nombre ${stage.name}.`);
    }

    stage.levels.forEach((level, levelIndex) => {
      const hasLevelData = Boolean(level.code || level.name || level.groups.some((group) => group.name));
      if (!hasLevelData) {
        return;
      }

      const levelLabel = level.name || level.code || `Nivel ${levelIndex + 1}`;
      const parsedLevel = {
        key: level.id,
        id: level.id,
        stageId: stage.id,
        stageCode: stage.code,
        stageName: stage.name,
        code: level.code,
        name: level.name,
        levelOrder: parsedStage.levels.length + 1,
        groups: [],
      };

      if (!level.code) {
        errors.push(`El nivel ${levelLabel} de ${stageLabel} necesita codigo.`);
      }

      if (!level.name) {
        errors.push(`El nivel ${levelLabel} de ${stageLabel} necesita nombre.`);
      }

      const duplicateLevel = parsedStage.levels.find(
        (item) => item.code === parsedLevel.code || item.name.toLowerCase() === parsedLevel.name.toLowerCase()
      );
      if ((parsedLevel.code || parsedLevel.name) && duplicateLevel) {
        errors.push(`La etapa ${stageLabel} repite el nivel ${parsedLevel.name || parsedLevel.code}.`);
      }

      level.groups.forEach((group, groupIndex) => {
        if (!group.name) {
          return;
        }

        const duplicateGroup = parsedLevel.groups.find((item) => item.name === group.name);
        if (duplicateGroup) {
          errors.push(`El nivel ${parsedLevel.name || parsedLevel.code} repite el grupo ${group.name}.`);
          return;
        }

        const parsedGroup = {
          key: group.id,
          id: group.id,
          stageId: stage.id,
          stageCode: stage.code,
          stageName: stage.name,
          levelKey: parsedLevel.key,
          levelCode: parsedLevel.code,
          levelName: parsedLevel.name,
          name: group.name,
          capacity: defaultCapacity || 30,
          shift: defaultShift,
          isActive: true,
          groupOrder: groupIndex + 1,
          label: `${parsedLevel.name || parsedLevel.code} ${group.name}`.trim(),
        };

        parsedLevel.groups.push(parsedGroup);
        groups.push(parsedGroup);
        groupMap.set(parsedGroup.key, parsedGroup);
      });

      if (!parsedLevel.groups.length) {
        errors.push(`El nivel ${parsedLevel.name || parsedLevel.code || levelLabel} necesita al menos un grupo.`);
      }

      parsedStage.levels.push(parsedLevel);
      levels.push(parsedLevel);
      levelMap.set(parsedLevel.key, parsedLevel);
    });

    if (!parsedStage.levels.length) {
      errors.push(`La etapa ${stageLabel} necesita al menos un nivel.`);
    }

    parsedStages.push(parsedStage);
    stageMap.set(parsedStage.id, parsedStage);
  });

  return {
    stages: parsedStages.filter((stage) => stage.hasData),
    levels,
    groups,
    stageMap,
    levelMap,
    groupMap,
    errors,
  };
}

function reconcileWizardState(state) {
  const structureData = parseWizardStructure(state.structure && state.structure.stages);
  const validLevelKeys = new Set(structureData.levels.map((level) => level.key));
  const validGroupKeys = new Set(structureData.groups.map((group) => group.key));
  const validOfferingIds = new Set();

  state.structure = {
    stages: normalizeWizardStages(state.structure && state.structure.stages),
  };

  state.offerings.items = normalizeWizardOfferingItems(state.offerings && state.offerings.items).filter((item) => {
    const isValid = validLevelKeys.has(item.levelKey);
    if (isValid) {
      validOfferingIds.add(item.id);
    }
    return isValid;
  });

  const nextTutorsByGroupKey = {};
  Object.entries(state.teaching && state.teaching.tutorsByGroupKey ? state.teaching.tutorsByGroupKey : {}).forEach(
    ([groupKey, tutor]) => {
      if (!validGroupKeys.has(groupKey)) {
        return;
      }

      nextTutorsByGroupKey[groupKey] = {
        teacherId:
          typeof tutor.teacherId === 'string'
            ? tutor.teacherId
            : tutor.teacherId != null
              ? String(tutor.teacherId)
              : '',
        fromDate: typeof tutor.fromDate === 'string' ? tutor.fromDate : '',
        toDate: typeof tutor.toDate === 'string' ? tutor.toDate : '',
        isActive: tutor.isActive === '0' ? '0' : '1',
      };
    }
  );

  const nextAssignmentsByGroupKey = {};
  Object.entries(state.teaching && state.teaching.assignmentsByGroupKey ? state.teaching.assignmentsByGroupKey : {}).forEach(
    ([groupKey, assignments]) => {
      if (!validGroupKeys.has(groupKey) || !isPlainObject(assignments)) {
        return;
      }

      const normalizedAssignments = {};
      Object.entries(assignments).forEach(([offeringId, assignment]) => {
        if (!validOfferingIds.has(offeringId)) {
          return;
        }

        normalizedAssignments[offeringId] = {
          mainTeacherId:
            typeof assignment.mainTeacherId === 'string'
              ? assignment.mainTeacherId
              : assignment.mainTeacherId != null
                ? String(assignment.mainTeacherId)
                : '',
          supportTeacherId:
            typeof assignment.supportTeacherId === 'string'
              ? assignment.supportTeacherId
              : assignment.supportTeacherId != null
                ? String(assignment.supportTeacherId)
                : '',
        };
      });

      nextAssignmentsByGroupKey[groupKey] = normalizedAssignments;
    }
  );

  state.teaching = {
    tutorsByGroupKey: nextTutorsByGroupKey,
    assignmentsByGroupKey: nextAssignmentsByGroupKey,
  };
}

function normalizeWizardCourseInput(input = {}) {
  return {
    name: typeof input.name === 'string' ? input.name.trim() : '',
    startDate: typeof input.startDate === 'string' ? input.startDate : '',
    endDate: typeof input.endDate === 'string' ? input.endDate : '',
  };
}

function normalizeWizardStagesInput(inputStages = []) {
  return normalizeWizardStages(inputStages);
}

function normalizeWizardOfferingAddForm(input = {}) {
  return {
    levelKey: typeof input.levelKey === 'string' ? input.levelKey.trim() : '',
    code: typeof input.code === 'string' ? input.code.trim().toUpperCase() : '',
    name: typeof input.name === 'string' ? input.name.trim() : '',
    kind: SUBJECT_KINDS.includes(String(input.kind || '').trim()) ? String(input.kind).trim() : 'troncal',
    weeklyHoursTarget: normalizeIntString(input.weeklyHoursTarget, 2),
    isOptative: input.isOptative === '1' ? '1' : '0',
  };
}

function getSelectedOfferingLevelKey(state, structureData, preferredLevelKey = '') {
  const requestedLevelKey = typeof preferredLevelKey === 'string' ? preferredLevelKey.trim() : '';
  const currentLevelKey = state && state.offerings && state.offerings.addForm
    ? String(state.offerings.addForm.levelKey || '').trim()
    : '';

  if (requestedLevelKey && structureData.levelMap.has(requestedLevelKey)) {
    return requestedLevelKey;
  }

  if (currentLevelKey && structureData.levelMap.has(currentLevelKey)) {
    return currentLevelKey;
  }

  return structureData.levels.length ? structureData.levels[0].key : '';
}

function getLevelCatalogSelection(body = {}) {
  if (isPlainObject(body.catalogSelections) || Array.isArray(body.catalogSelections)) {
    return body.catalogSelections;
  }

  return {};
}

function isTruthySelection(value) {
  return value === '1' || value === 1 || value === true || value === 'true' || value === 'on';
}

function normalizeCatalogEntrySelection(entry = {}, subject = null) {
  const targetHoursFallback = subject && subject.weekly_hours_ref ? subject.weekly_hours_ref : 2;

  return {
    selected: isTruthySelection(entry.selected),
    weeklyHoursTarget: normalizeIntString(entry.weeklyHoursTarget, targetHoursFallback),
    isOptative:
      entry.isOptative === '1' ||
      entry.isOptative === 1 ||
      (subject && subject.kind === 'optativa' && entry.isOptative == null)
        ? '1'
        : '0',
  };
}

function normalizeWizardTeachingInput(input = {}, state) {
  const structureData = parseWizardStructure(state.structure && state.structure.stages);
  const tutorsSource = isPlainObject(input.tutors) ? input.tutors : {};
  const assignmentsSource = isPlainObject(input.assignments) ? input.assignments : {};
  const tutorsByGroupKey = {};
  const assignmentsByGroupKey = {};

  structureData.groups.forEach((group) => {
    const tutorInput = isPlainObject(tutorsSource[group.key]) ? tutorsSource[group.key] : {};
    tutorsByGroupKey[group.key] = {
      teacherId:
        typeof tutorInput.teacherId === 'string'
          ? tutorInput.teacherId.trim()
          : tutorInput.teacherId != null
            ? String(tutorInput.teacherId)
            : '',
      fromDate:
        typeof tutorInput.fromDate === 'string'
          ? tutorInput.fromDate
          : state.course && state.course.startDate
            ? state.course.startDate
            : '',
      toDate: typeof tutorInput.toDate === 'string' ? tutorInput.toDate : '',
      isActive: tutorInput.isActive === '0' ? '0' : '1',
    };

    const groupAssignments = isPlainObject(assignmentsSource[group.key]) ? assignmentsSource[group.key] : {};
    assignmentsByGroupKey[group.key] = {};
    state.offerings.items.forEach((offering) => {
      const assignmentInput = isPlainObject(groupAssignments[offering.id]) ? groupAssignments[offering.id] : {};
      assignmentsByGroupKey[group.key][offering.id] = {
        mainTeacherId:
          typeof assignmentInput.mainTeacherId === 'string'
            ? assignmentInput.mainTeacherId.trim()
            : assignmentInput.mainTeacherId != null
              ? String(assignmentInput.mainTeacherId)
              : '',
        supportTeacherId:
          typeof assignmentInput.supportTeacherId === 'string'
            ? assignmentInput.supportTeacherId.trim()
            : assignmentInput.supportTeacherId != null
              ? String(assignmentInput.supportTeacherId)
              : '',
      };
    });
  });

  return {
    tutorsByGroupKey,
    assignmentsByGroupKey,
  };
}

function buildWizardProgress(currentStep, completion) {
  const currentStepIndex = WIZARD_STEPS.findIndex((step) => step.key === currentStep);
  const completedSet = new Set([
    completion.courseReady ? 'course' : null,
    completion.structureReady ? 'structure' : null,
    completion.offeringsReady ? 'offerings' : null,
    completion.teachingReady ? 'teaching' : null,
  ].filter(Boolean));

  return {
    currentStep,
    title: 'Mesa de creacion del curso',
    summary: 'Piensa el curso como lo hace el centro: primero la intencion, luego la estructura, despues las materias y por ultimo quien lo cubre.',
    steps: WIZARD_STEPS.map((step, index) => ({
      ...step,
      href: buildWizardPath(step.key),
      isCurrent: step.key === currentStep,
      isCompleted: completedSet.has(step.key) || step.key === 'review' && completion.reviewReady,
      isPending: index > currentStepIndex,
    })),
  };
}

function resolveWizardOfferings(state, structureData, subjectsById) {
  return state.offerings.items
    .map((item) => {
      const level = structureData.levelMap.get(item.levelKey);
      if (!level) {
        return null;
      }

      const subject =
        item.sourceMode === 'existing'
          ? subjectsById.get(String(item.subjectId)) || null
          : {
              id: null,
              code: item.code,
              name: item.name,
              kind: item.kind,
              weekly_hours_ref: Number(item.weeklyHoursTarget),
            };

      return {
        ...item,
        level,
        subject,
        levelLabel: `${level.stageName} - ${level.name}`,
        isResolved: Boolean(subject),
      };
    })
    .filter(Boolean);
}

function buildWizardTeachingMatrix(state, structureData, offerings, teachersById) {
  return structureData.groups.map((group) => {
    const tutor = state.teaching.tutorsByGroupKey[group.key] || {
      teacherId: '',
      fromDate: state.course && state.course.startDate ? state.course.startDate : '',
      toDate: '',
      isActive: '1',
    };
    const assignmentsForGroup = state.teaching.assignmentsByGroupKey[group.key] || {};
    const groupOfferings = offerings.filter((offering) => offering.levelKey === group.levelKey);

    return {
      group,
      tutor: {
        ...tutor,
        teacher: tutor.teacherId ? teachersById.get(String(tutor.teacherId)) || null : null,
      },
      offerings: groupOfferings.map((offering) => {
        const assignment = assignmentsForGroup[offering.id] || {
          mainTeacherId: '',
          supportTeacherId: '',
        };
        return {
          offering,
          assignment,
          mainTeacher: assignment.mainTeacherId ? teachersById.get(String(assignment.mainTeacherId)) || null : null,
          supportTeacher: assignment.supportTeacherId ? teachersById.get(String(assignment.supportTeacherId)) || null : null,
        };
      }),
    };
  });
}

function buildWizardReview(state, structureData, offerings, teachingMatrix) {
  const warnings = [];
  const levelsWithoutOfferings = [];
  let groupsWithoutTutorCount = 0;
  let offeringsWithoutMainTeacherCount = 0;

  structureData.levels.forEach((level) => {
    const levelOfferings = offerings.filter((offering) => offering.levelKey === level.key);
    if (!levelOfferings.length) {
      levelsWithoutOfferings.push(level);
      warnings.push(`Aun no has definido materias para ${level.stageName} - ${level.name}.`);
    }
  });

  teachingMatrix.forEach((groupRow) => {
    if (!groupRow.tutor.teacherId) {
      groupsWithoutTutorCount += 1;
      warnings.push(`El grupo ${groupRow.group.label} sigue sin tutor asignado.`);
    }

    groupRow.offerings.forEach((entry) => {
      if (!entry.assignment.mainTeacherId) {
        offeringsWithoutMainTeacherCount += 1;
        warnings.push(`La materia ${entry.offering.subject ? entry.offering.subject.name : 'sin resolver'} de ${groupRow.group.label} sigue sin docente principal.`);
      }
    });
  });

  return {
    warnings,
    levelsWithoutOfferings,
    stats: {
      stageCount: structureData.stages.length,
      levelCount: structureData.levels.length,
      groupCount: structureData.groups.length,
      offeringCount: offerings.length,
      tutorCount: teachingMatrix.filter((row) => row.tutor.teacherId).length,
      mainAssignmentCount: teachingMatrix.reduce(
        (sum, row) => sum + row.offerings.filter((entry) => entry.assignment.mainTeacherId).length,
        0
      ),
      groupsWithoutTutorCount,
      offeringsWithoutMainTeacherCount,
    },
    summaryCards: [
      { key: 'stages', label: 'Etapas', value: structureData.stages.length },
      { key: 'levels', label: 'Niveles', value: structureData.levels.length },
      { key: 'groups', label: 'Grupos', value: structureData.groups.length },
      { key: 'offerings', label: 'Materias', value: offerings.length },
      { key: 'tutors', label: 'Tutorias cubiertas', value: teachingMatrix.filter((row) => row.tutor.teacherId).length },
      { key: 'main', label: 'Materias con principal', value: teachingMatrix.reduce(
        (sum, row) => sum + row.offerings.filter((entry) => entry.assignment.mainTeacherId).length,
        0
      ) },
    ],
  };
}

function getSectionState(state, completion) {
  return {
    course: {
      isUnlocked: true,
      isActive: state.currentStep === 'course',
      isComplete: completion.courseReady,
    },
    structure: {
      isUnlocked: completion.courseReady || state.currentStep !== 'course',
      isActive: state.currentStep === 'structure',
      isComplete: completion.structureReady,
    },
    offerings: {
      isUnlocked: completion.structureReady || ['offerings', 'teaching', 'review'].includes(state.currentStep),
      isActive: state.currentStep === 'offerings',
      isComplete: completion.offeringsReady,
    },
    teaching: {
      isUnlocked: completion.offeringsReady || ['teaching', 'review'].includes(state.currentStep),
      isActive: state.currentStep === 'teaching',
      isComplete: completion.teachingReady,
    },
    review: {
      isUnlocked: completion.offeringsReady || state.currentStep === 'review',
      isActive: state.currentStep === 'review',
      isComplete: completion.reviewReady,
    },
  };
}

function buildSidebarSummary(state, structureData, offerings, review, completion) {
  return {
    courseName: state.course.name || 'Sin nombre todavia',
    dateRange: state.course.startDate && state.course.endDate
      ? `${state.course.startDate} -> ${state.course.endDate}`
      : 'Faltan las fechas del curso',
    counts: [
      { label: 'Etapas', value: review.stats.stageCount },
      { label: 'Niveles', value: review.stats.levelCount },
      { label: 'Grupos', value: review.stats.groupCount },
      { label: 'Materias', value: review.stats.offeringCount },
    ],
    nextAction: completion.courseReady
      ? completion.structureReady
        ? completion.offeringsReady
          ? 'Revisa quien cubre cada grupo antes de cerrar el borrador.'
          : 'Ya puedes decidir que se imparte en cada nivel.'
        : 'Ahora toca dibujar la estructura real del curso.'
      : 'Empieza por nombrar el curso y fijar sus fechas.',
    warnings: review.warnings.slice(0, 6),
    hasWarnings: review.warnings.length > 0,
    structurePreview: structureData.stages.map((stage) => ({
      id: stage.id,
      label: stage.name || stage.code,
      levelCount: stage.levels.length,
    })),
    offeringsPreview: offerings.slice(0, 6).map((offering) => ({
      id: offering.id,
      label: offering.subject ? offering.subject.name : offering.name,
      levelLabel: offering.levelLabel,
    })),
  };
}

function safeValidate(fn) {
  try {
    fn();
    return true;
  } catch (error) {
    if (isWizardValidationError(error)) {
      return false;
    }
    throw error;
  }
}

async function getAcademicWizardPageData(sessionState, requestedStep = null, viewState = {}) {
  const state = clonePlain(sessionState);
  reconcileWizardState(state);
  const currentStep = normalizeWizardStep(requestedStep || state.currentStep);
  const structureData = parseWizardStructure(state.structure && state.structure.stages);
  const subjects = await academicConfigModel.listAcademicCatalogSubjects({ search: '', active: true });
  const teachers = (await academicConfigModel.listTeachers()).filter((teacher) => teacher.is_active);
  const subjectsById = new Map(subjects.map((subject) => [String(subject.id), subject]));
  const teachersById = new Map(teachers.map((teacher) => [String(teacher.id), teacher]));
  const offerings = resolveWizardOfferings(state, structureData, subjectsById);
  const teachingMatrix = buildWizardTeachingMatrix(state, structureData, offerings, teachersById);
  const review = buildWizardReview(state, structureData, offerings, teachingMatrix);
  const selectedOfferingLevelKey = getSelectedOfferingLevelKey(
    state,
    structureData,
    viewState.meta && typeof viewState.meta.selectedOfferingLevelKey === 'string'
      ? viewState.meta.selectedOfferingLevelKey
      : ''
  );
  const completion = {
    courseReady: safeValidate(() => ensureCourseIsValid(state.course)),
    structureReady: safeValidate(() => ensureStructureIsValid(state.structure.stages)),
    offeringsReady: safeValidate(() => ensureOfferingsAreValid(state, subjectsById)),
    teachingReady: safeValidate(() => ensureTeachingIsValid(state.teaching, offerings, teachersById, structureData)),
  };
  completion.reviewReady = completion.teachingReady;

  return {
    pageTitle: 'Configuracion academica - Mesa de creacion',
    buildWizardPath,
    wizardCurrentStep: currentStep,
    wizardState: state,
    wizardStructure: structureData,
    wizardSubjects: subjects,
    wizardTeachers: teachers,
    wizardOfferings: offerings,
    wizardSelectedOfferingLevelKey: selectedOfferingLevelKey,
    wizardTeachingMatrix: teachingMatrix,
    wizardReview: review,
    wizardProgress: buildWizardProgress(currentStep, completion),
    wizardSections: getSectionState(state, completion),
    wizardSummary: buildSidebarSummary(state, structureData, offerings, review, completion),
    wizardCompletion: completion,
    wizardFieldErrors: viewState.fieldErrors || {},
    wizardFormErrors: Array.isArray(viewState.formErrors) ? viewState.formErrors : [],
    wizardMeta: viewState.meta || {},
    wizardAddOfferingValues: viewState.addOfferingValues || state.offerings.addForm || getDefaultOfferingAddForm(),
    wizardDefaultGroupNames: DEFAULT_GROUP_NAMES,
  };
}

function ensureCourseIsValid(course) {
  const values = normalizeWizardCourseInput(course);
  const fieldErrors = {};

  if (!values.name) {
    fieldErrors.name = 'Necesito el nombre del curso para arrancar.';
  } else if (values.name.length < 4 || values.name.length > 80) {
    fieldErrors.name = 'El nombre del curso debe tener entre 4 y 80 caracteres.';
  }

  if (!values.startDate) {
    fieldErrors.startDate = 'Falta la fecha de inicio.';
  }

  if (!values.endDate) {
    fieldErrors.endDate = 'Falta la fecha de cierre.';
  }

  if (values.startDate && values.endDate && new Date(values.endDate) < new Date(values.startDate)) {
    fieldErrors.endDate = 'La fecha de cierre no puede ir antes del inicio.';
  }

  if (Object.keys(fieldErrors).length) {
    throw createWizardValidationError('course', [], fieldErrors);
  }

  return values;
}

function ensureStructureIsValid(stages) {
  const normalizedStages = normalizeWizardStagesInput(stages);
  const structureData = parseWizardStructure(normalizedStages);

  if (!structureData.stages.length) {
    throw createWizardValidationError('structure', [
      'Necesitas al menos una etapa con algun nivel para dibujar el curso.',
    ]);
  }

  if (!structureData.levels.length) {
    throw createWizardValidationError('structure', [
      'Todavia no hay ningun nivel real dentro de la estructura.',
    ]);
  }

  if (!structureData.groups.length) {
    throw createWizardValidationError('structure', [
      'Cada nivel necesita al menos un grupo para poder continuar.',
    ]);
  }

  if (structureData.errors.length) {
    throw createWizardValidationError('structure', [...new Set(structureData.errors)]);
  }

  return {
    stages: normalizedStages,
    structureData,
  };
}

function ensureOfferingsAreValid(state, subjectsById) {
  const { structureData } = ensureStructureIsValid(state.structure && state.structure.stages);
  const items = normalizeWizardOfferingItems(state.offerings && state.offerings.items);

  if (!items.length) {
    throw createWizardValidationError('offerings', [
      'Necesitas registrar al menos una materia antes de pasar a la cobertura docente.',
    ]);
  }

  const signatures = new Set();
  const formErrors = [];

  items.forEach((item) => {
    const level = structureData.levelMap.get(item.levelKey);
    if (!level) {
      formErrors.push('Hay una materia ligada a un nivel que ya no existe.');
      return;
    }

    if (item.sourceMode === 'existing') {
      const subject = subjectsById.get(String(item.subjectId));
      if (!subject) {
        formErrors.push(`La oferta de ${level.name} usa una asignatura que ya no es valida.`);
        return;
      }
      const signature = `${item.levelKey}:existing:${subject.id}`;
      if (signatures.has(signature)) {
        formErrors.push(`La asignatura ${subject.name} esta repetida en ${level.name}.`);
      }
      signatures.add(signature);
    } else {
      if (!item.code || !item.name) {
        formErrors.push(`La nueva asignatura de ${level.name} necesita codigo y nombre.`);
      }
      const signature = `${item.levelKey}:new:${item.code.toUpperCase()}`;
      if (signatures.has(signature)) {
        formErrors.push(`La asignatura nueva ${item.code} esta repetida en ${level.name}.`);
      }
      signatures.add(signature);
    }

    if (!parsePositiveInt(item.weeklyHoursTarget)) {
      formErrors.push(`La materia ${item.name || item.code || 'nueva'} necesita horas objetivo validas.`);
    }
  });

  if (formErrors.length) {
    throw createWizardValidationError('offerings', [...new Set(formErrors)]);
  }

  return {
    structureData,
    items,
  };
}

function ensureTeachingIsValid(teachingState, offerings, teachersById, structureData) {
  const formErrors = [];
  const tutorsByGroupKey = isPlainObject(teachingState && teachingState.tutorsByGroupKey)
    ? teachingState.tutorsByGroupKey
    : {};
  const assignmentsByGroupKey = isPlainObject(teachingState && teachingState.assignmentsByGroupKey)
    ? teachingState.assignmentsByGroupKey
    : {};

  structureData.groups.forEach((group) => {
    const tutor = isPlainObject(tutorsByGroupKey[group.key]) ? tutorsByGroupKey[group.key] : {};

    if (tutor.teacherId && !teachersById.get(String(tutor.teacherId))) {
      formErrors.push(`El tutor elegido para ${group.label} ya no es valido.`);
    }

    if (tutor.toDate && tutor.fromDate && new Date(tutor.toDate) < new Date(tutor.fromDate)) {
      formErrors.push(`La tutoria de ${group.label} tiene una fecha de cierre anterior al inicio.`);
    }

    const groupAssignments = isPlainObject(assignmentsByGroupKey[group.key]) ? assignmentsByGroupKey[group.key] : {};
    offerings
      .filter((offering) => offering.levelKey === group.levelKey)
      .forEach((offering) => {
        const assignment = isPlainObject(groupAssignments[offering.id]) ? groupAssignments[offering.id] : {};

        if (assignment.mainTeacherId && !teachersById.get(String(assignment.mainTeacherId))) {
          formErrors.push(`El docente principal de ${group.label} - ${offering.subject ? offering.subject.name : offering.id} ya no es valido.`);
        }

        if (assignment.supportTeacherId && !teachersById.get(String(assignment.supportTeacherId))) {
          formErrors.push(`El apoyo de ${group.label} - ${offering.subject ? offering.subject.name : offering.id} ya no es valido.`);
        }

        if (
          assignment.mainTeacherId &&
          assignment.supportTeacherId &&
          String(assignment.mainTeacherId) === String(assignment.supportTeacherId)
        ) {
          formErrors.push(`La materia ${offering.subject ? offering.subject.name : offering.id} en ${group.label} no puede repetir a la misma persona como principal y apoyo.`);
        }
      });
  });

  if (formErrors.length) {
    throw createWizardValidationError('teaching', [...new Set(formErrors)]);
  }
}

function getStageAction(input = {}) {
  return typeof input.structureAction === 'string' ? input.structureAction.trim() : '';
}

function findStageById(stages, stageId) {
  return stages.find((stage) => stage.id === stageId) || null;
}

function findLevelById(stages, stageId, levelId) {
  const stage = findStageById(stages, stageId);
  if (!stage) {
    return null;
  }
  return stage.levels.find((level) => level.id === levelId) || null;
}

function applyStructureAction(state, stages, action, body) {
  if (!action) {
    return null;
  }

  if (action === 'add_stage') {
    stages.push(createEmptyStage(getNextId(state, 'stage')));
    state.structure.stages = stages;
    return buildWizardPath('structure');
  }

  const parts = action.split(':');
  const actionName = parts[0];
  const stageId = parts[1];
  const levelId = parts[2];
  const value = parts[3];

  if (actionName === 'remove_stage') {
    const nextStages = stages.filter((stage) => stage.id !== stageId);
    if (!nextStages.length) {
      nextStages.push(createEmptyStage(getNextId(state, 'stage')));
    }
    state.structure.stages = nextStages;
    return buildWizardPath('structure');
  }

  if (actionName === 'add_level') {
    const stage = findStageById(stages, stageId);
    if (stage) {
      stage.levels.push(createEmptyLevel(getNextId(state, 'level')));
    }
    state.structure.stages = stages;
    return buildWizardPath('structure');
  }

  if (actionName === 'remove_level') {
    const stage = findStageById(stages, stageId);
    if (stage) {
      stage.levels = stage.levels.filter((level) => level.id !== levelId);
      if (!stage.levels.length) {
        stage.levels.push(createEmptyLevel(getNextId(state, 'level')));
      }
    }
    state.structure.stages = stages;
    return buildWizardPath('structure');
  }

  if (actionName === 'add_group') {
    const level = findLevelById(stages, stageId, levelId);
    const groupName = String(value || '').trim().toUpperCase();
    if (level && groupName && !level.groups.some((group) => group.name === groupName)) {
      level.groups.push(createEmptyGroup(getNextId(state, 'group'), groupName));
    }
    state.structure.stages = stages;
    return buildWizardPath('structure');
  }

  if (actionName === 'add_custom_group') {
    const level = findLevelById(stages, stageId, levelId);
    const customSource = isPlainObject(body.customGroupName) ? body.customGroupName : {};
    const stageGroupSource = isPlainObject(customSource[stageId]) ? customSource[stageId] : {};
    const customGroupName = typeof stageGroupSource[levelId] === 'string' ? stageGroupSource[levelId].trim().toUpperCase() : '';

    if (level && customGroupName && !level.groups.some((group) => group.name === customGroupName)) {
      level.groups.push(createEmptyGroup(getNextId(state, 'group'), customGroupName));
    }
    state.structure.stages = stages;
    return buildWizardPath('structure');
  }

  if (actionName === 'remove_group') {
    const level = findLevelById(stages, stageId, levelId);
    if (level) {
      level.groups = level.groups.filter((group) => group.id !== value);
    }
    state.structure.stages = stages;
    return buildWizardPath('structure');
  }

  return null;
}

async function updateAcademicWizardStep(session, stepKey, body = {}) {
  const state = getWizardSessionState(session);
  const normalizedStep = normalizeWizardStep(stepKey);
  const intent = typeof body.intent === 'string' ? body.intent.trim() : 'save_and_continue';

  if (normalizedStep === 'course') {
    const values = normalizeWizardCourseInput(body);

    try {
      ensureCourseIsValid(values);
    } catch (error) {
      if (isWizardValidationError(error)) {
        error.meta = {
          ...(error.meta || {}),
          previewState: {
            ...clonePlain(state),
            course: values,
          },
        };
      }
      throw error;
    }

    state.course = values;
    state.currentStep = shouldAdvanceStep(intent) ? 'structure' : 'course';
    saveWizardSessionState(session, state);

    return {
      redirectTo: resolveStepRedirect(state.currentStep, intent),
    };
  }

  if (normalizedStep === 'structure') {
    const stages = normalizeWizardStagesInput(body.stages);
    const actionRedirect = applyStructureAction(state, stages, getStageAction(body), body);

    if (actionRedirect) {
      reconcileWizardState(state);
      saveWizardSessionState(session, state);
      return { redirectTo: actionRedirect };
    }

    let nextStages = null;
    try {
      ({ stages: nextStages } = ensureStructureIsValid(stages));
    } catch (error) {
      if (isWizardValidationError(error)) {
        error.meta = {
          ...(error.meta || {}),
          previewState: {
            ...clonePlain(state),
            structure: {
              stages,
            },
          },
        };
      }
      throw error;
    }

    state.structure.stages = nextStages;
    reconcileWizardState(state);
    state.currentStep = shouldAdvanceStep(intent) ? 'offerings' : 'structure';
    saveWizardSessionState(session, state);

    return {
      redirectTo: resolveStepRedirect(state.currentStep, intent),
    };
  }

  if (normalizedStep === 'offerings') {
    const subjects = await academicConfigModel.listAcademicCatalogSubjects({ search: '', active: true });
    const subjectsById = new Map(subjects.map((subject) => [String(subject.id), subject]));
    const { structureData } = ensureStructureIsValid(state.structure && state.structure.stages);
    const selectedLevelKey = getSelectedOfferingLevelKey(state, structureData, body.levelKey);

    state.offerings.addForm = {
      ...getDefaultOfferingAddForm(),
      ...(state.offerings.addForm || {}),
      levelKey: selectedLevelKey,
    };

    if (intent === 'remove_offering') {
      const offeringId = String(body.offeringId || '').trim();
      state.offerings.items = state.offerings.items.filter((item) => item.id !== offeringId);
      reconcileWizardState(state);
      saveWizardSessionState(session, state);
      return { redirectTo: buildWizardPath('offerings') };
    }

    if (intent === 'select_level') {
      saveWizardSessionState(session, state);
      return { redirectTo: buildWizardPath('offerings') };
    }

    if (intent === 'save_catalog') {
      if (!structureData.levelMap.has(selectedLevelKey)) {
        throw createWizardValidationError('offerings', ['Primero elige el nivel que quieres configurar.'], {}, {
          selectedOfferingLevelKey: selectedLevelKey,
        });
      }

      const level = structureData.levelMap.get(selectedLevelKey);
      const selectionSource = getLevelCatalogSelection(body);
      const nextItems = state.offerings.items.filter(
        (item) => !(item.levelKey === selectedLevelKey && item.sourceMode === 'existing')
      );
      const formErrors = [];

      subjects.forEach((subject) => {
        const selection = normalizeCatalogEntrySelection(selectionSource[`subject_${subject.id}`], subject);

        if (!selection.selected) {
          return;
        }

        if (!parsePositiveInt(selection.weeklyHoursTarget)) {
          formErrors.push(`La asignatura ${subject.name} de ${level.name} necesita horas objetivo validas.`);
          return;
        }

        nextItems.push({
          id: getNextId(state, 'offering'),
          levelKey: selectedLevelKey,
          sourceMode: 'existing',
          subjectId: String(subject.id),
          code: '',
          name: '',
          kind: subject.kind,
          weeklyHoursTarget: selection.weeklyHoursTarget,
          isOptative: selection.isOptative,
        });
      });

      if (formErrors.length) {
        throw createWizardValidationError('offerings', [...new Set(formErrors)], {}, {
          selectedOfferingLevelKey: selectedLevelKey,
        });
      }

      state.offerings.items = nextItems;
      reconcileWizardState(state);
      saveWizardSessionState(session, state);
      return { redirectTo: buildWizardPath('offerings') };
    }

    if (intent === 'add_new_offering') {
      const addForm = normalizeWizardOfferingAddForm(body);
      addForm.levelKey = selectedLevelKey;
      state.offerings.addForm = addForm;

      if (!structureData.levelMap.has(addForm.levelKey)) {
        throw createWizardValidationError('offerings', ['Primero elige el nivel en el que quieres crear la materia.'], {}, {
          addOfferingValues: addForm,
          selectedOfferingLevelKey: selectedLevelKey,
        });
      }

      if (!addForm.code || !addForm.name) {
        throw createWizardValidationError('offerings', ['La alta rapida necesita codigo y nombre.'], {}, {
          addOfferingValues: addForm,
          selectedOfferingLevelKey: selectedLevelKey,
        });
      }

      if (!parsePositiveInt(addForm.weeklyHoursTarget)) {
        throw createWizardValidationError('offerings', ['La nueva asignatura necesita horas objetivo validas.'], {}, {
          addOfferingValues: addForm,
          selectedOfferingLevelKey: selectedLevelKey,
        });
      }

      const duplicateItem = state.offerings.items.find((item) => {
        if (item.levelKey !== addForm.levelKey) {
          return false;
        }

        if (item.sourceMode === 'existing') {
          const subject = subjectsById.get(String(item.subjectId));
          return Boolean(subject && String(subject.code).toUpperCase() === String(addForm.code).toUpperCase());
        }

        return String(item.code).toUpperCase() === String(addForm.code).toUpperCase();
      });

      if (duplicateItem) {
        throw createWizardValidationError('offerings', ['Esa materia ya esta registrada para ese nivel.'], {}, {
          addOfferingValues: addForm,
          selectedOfferingLevelKey: selectedLevelKey,
        });
      }

      state.offerings.items.push({
        id: getNextId(state, 'offering'),
        sourceMode: 'new',
        subjectId: '',
        ...addForm,
      });
      state.offerings.addForm = {
        ...getDefaultOfferingAddForm(),
        levelKey: selectedLevelKey,
      };
      reconcileWizardState(state);
      saveWizardSessionState(session, state);
      return { redirectTo: buildWizardPath('offerings') };
    }

    ensureOfferingsAreValid(state, subjectsById);
    state.currentStep = shouldAdvanceStep(intent) ? 'teaching' : 'offerings';
    saveWizardSessionState(session, state);

    return {
      redirectTo: resolveStepRedirect(state.currentStep, intent),
    };
  }

  if (normalizedStep === 'teaching') {
    const subjects = await academicConfigModel.listAcademicCatalogSubjects({ search: '', active: true });
    const teachers = (await academicConfigModel.listTeachers()).filter((teacher) => teacher.is_active);
    const subjectsById = new Map(subjects.map((subject) => [String(subject.id), subject]));
    const teachersById = new Map(teachers.map((teacher) => [String(teacher.id), teacher]));
    const { structureData } = ensureOfferingsAreValid(state, subjectsById);
    const offerings = resolveWizardOfferings(state, structureData, subjectsById);
    const nextTeaching = normalizeWizardTeachingInput(body, state);

    try {
      ensureTeachingIsValid(nextTeaching, offerings, teachersById, structureData);
    } catch (error) {
      if (isWizardValidationError(error)) {
        error.meta = {
          ...(error.meta || {}),
          previewState: {
            ...clonePlain(state),
            teaching: nextTeaching,
          },
        };
      }
      throw error;
    }

    state.teaching = nextTeaching;
    state.currentStep = shouldAdvanceStep(intent) ? 'review' : 'teaching';
    saveWizardSessionState(session, state);

    return {
      redirectTo: resolveStepRedirect(state.currentStep, intent),
    };
  }

  state.currentStep = normalizedStep;
  saveWizardSessionState(session, state);
  return {
    redirectTo: buildWizardPath(normalizedStep),
  };
}

async function finalizeAcademicWizard(session, currentUserId) {
  const state = getWizardSessionState(session);
  const course = ensureCourseIsValid(state.course);
  const subjects = await academicConfigModel.listAcademicCatalogSubjects({ search: '', active: true });
  const teachers = (await academicConfigModel.listTeachers()).filter((teacher) => teacher.is_active);
  const subjectsById = new Map(subjects.map((subject) => [String(subject.id), subject]));
  const teachersById = new Map(teachers.map((teacher) => [String(teacher.id), teacher]));
  const { structureData, items } = ensureOfferingsAreValid(state, subjectsById);
  const offerings = resolveWizardOfferings(state, structureData, subjectsById);

  ensureTeachingIsValid(state.teaching, offerings, teachersById, structureData);

  const db = await getDb();
  const usedTeacherIds = new Set();

  const createdCourse = await db.transaction(async (transactionDb) => {
    const courseRecord = await academicConfigModel.createAcademicYear({
      name: course.name,
      startDate: course.startDate,
      endDate: course.endDate,
      status: 'draft',
      basedOnYearId: null,
      createdBy: currentUserId,
    }, transactionDb);

    const levelIdByKey = new Map();
    const groupIdByKey = new Map();
    const subjectIdByOfferingId = new Map();
    const groupSubjectIdByGroupOfferingId = new Map();

    for (const stage of structureData.stages) {
      const createdStage = await academicConfigModel.createAcademicStage({
        academicYearId: Number(courseRecord.id),
        code: stage.code,
        name: stage.name,
        stageOrder: Number(stage.stageOrder),
      }, transactionDb);

      for (const level of stage.levels) {
        const createdLevel = await academicConfigModel.createAcademicLevel({
          academicYearId: Number(courseRecord.id),
          stageId: Number(createdStage.id),
          code: level.code,
          name: level.name,
          levelOrder: Number(level.levelOrder),
        }, transactionDb);
        levelIdByKey.set(level.key, Number(createdLevel.id));

        for (const group of level.groups) {
          const createdGroup = await academicConfigModel.createAcademicConfigGroup({
            academicYearId: Number(courseRecord.id),
            levelId: Number(createdLevel.id),
            name: group.name,
            capacity: Number(group.capacity),
            shift: group.shift,
            isActive: true,
          }, transactionDb);
          groupIdByKey.set(group.key, Number(createdGroup.id));
        }
      }
    }

    for (const item of items) {
      let subjectId = null;

      if (item.sourceMode === 'existing') {
        subjectId = Number(item.subjectId);
      } else {
        const createdSubject = await academicConfigModel.createAcademicCatalogSubject({
          code: item.code,
          name: item.name,
          kind: item.kind,
          weeklyHoursRef: Number(item.weeklyHoursTarget),
          isActive: true,
        }, transactionDb);
        subjectId = Number(createdSubject.id);
      }

      subjectIdByOfferingId.set(item.id, subjectId);

      await academicConfigModel.createAcademicSubjectOffering({
        academicYearId: Number(courseRecord.id),
        levelId: Number(levelIdByKey.get(item.levelKey)),
        subjectId,
        isOptative: item.isOptative === '1',
        weeklyHoursTarget: Number(item.weeklyHoursTarget),
      }, transactionDb);
    }

    for (const group of structureData.groups) {
      for (const item of items.filter((offering) => offering.levelKey === group.levelKey)) {
        const createdGroupSubject = await academicConfigModel.createAcademicGroupSubject({
          academicYearId: Number(courseRecord.id),
          groupId: Number(groupIdByKey.get(group.key)),
          subjectId: Number(subjectIdByOfferingId.get(item.id)),
          weeklyHoursTarget: Number(item.weeklyHoursTarget),
          isOptative: item.isOptative === '1',
        }, transactionDb);
        groupSubjectIdByGroupOfferingId.set(`${group.key}:${item.id}`, Number(createdGroupSubject.id));
      }
    }

    for (const group of structureData.groups) {
      const tutor = state.teaching.tutorsByGroupKey[group.key];
      if (tutor && tutor.teacherId) {
        await academicConfigModel.createAcademicTutorship({
          academicYearId: Number(courseRecord.id),
          groupId: Number(groupIdByKey.get(group.key)),
          teacherId: Number(tutor.teacherId),
          fromDate: tutor.fromDate || course.startDate,
          toDate: tutor.toDate || null,
          isActive: tutor.isActive !== '0',
        }, transactionDb);
        usedTeacherIds.add(Number(tutor.teacherId));
      }

      const assignmentsForGroup = state.teaching.assignmentsByGroupKey[group.key] || {};
      for (const item of items.filter((offering) => offering.levelKey === group.levelKey)) {
        const assignment = assignmentsForGroup[item.id] || {};
        const groupSubjectId = groupSubjectIdByGroupOfferingId.get(`${group.key}:${item.id}`);

        if (assignment.mainTeacherId) {
          await academicConfigModel.createAcademicTeacherAssignment({
            academicYearId: Number(courseRecord.id),
            groupSubjectId: Number(groupSubjectId),
            teacherId: Number(assignment.mainTeacherId),
            assignmentRole: 'main',
          }, transactionDb);
          usedTeacherIds.add(Number(assignment.mainTeacherId));
        }

        if (assignment.supportTeacherId) {
          await academicConfigModel.createAcademicTeacherAssignment({
            academicYearId: Number(courseRecord.id),
            groupSubjectId: Number(groupSubjectId),
            teacherId: Number(assignment.supportTeacherId),
            assignmentRole: 'support',
          }, transactionDb);
          usedTeacherIds.add(Number(assignment.supportTeacherId));
        }
      }
    }

    return courseRecord;
  });

  resetAcademicWizard(session);

  return {
    course: createdCourse,
    syncedTeacherIds: [...usedTeacherIds],
  };
}

module.exports = {
  WIZARD_STEP_KEYS,
  WIZARD_STEPS,
  buildWizardPath,
  createWizardValidationError,
  finalizeAcademicWizard,
  getAcademicWizardPageData,
  getAcademicWizardSessionState: getWizardSessionState,
  isWizardValidationError,
  normalizeWizardCourseInput,
  normalizeWizardStagesInput,
  normalizeWizardTeachingInput,
  normalizeWizardStep,
  resetAcademicWizard,
  updateAcademicWizardStep,
};
