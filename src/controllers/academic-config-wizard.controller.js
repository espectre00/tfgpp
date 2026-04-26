const wizardService = require('../services/academic-config-wizard.service');

function persistSession(req) {
  return new Promise((resolve, reject) => {
    if (!req.session || typeof req.session.save !== 'function') {
      resolve();
      return;
    }

    req.session.save((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}

async function renderWizardPage(req, res, stepKey, viewState = {}, statusCode = 200) {
  const previewState = viewState.previewState || wizardService.getAcademicWizardSessionState(req.session);
  const pageData = await wizardService.getAcademicWizardPageData(previewState, stepKey, viewState);

  return res.status(statusCode).render('academic-config/wizard', pageData);
}

async function showWizard(req, res, next) {
  try {
    const currentState = wizardService.getAcademicWizardSessionState(req.session);
    const requestedStep = wizardService.normalizeWizardStep(req.query.step || currentState.currentStep);
    currentState.currentStep = requestedStep;
    req.session.academicConfigWizard = currentState;
    return renderWizardPage(req, res, requestedStep);
  } catch (error) {
    return next(error);
  }
}

async function submitWizardStep(req, res, next) {
  const stepKey = wizardService.normalizeWizardStep(req.params.stepKey);

  try {
    const result = await wizardService.updateAcademicWizardStep(req.session, stepKey, req.body);
    await persistSession(req);
    return res.redirect(result.redirectTo || wizardService.buildWizardPath(stepKey));
  } catch (error) {
    if (wizardService.isWizardValidationError(error)) {
      return renderWizardPage(
        req,
        res,
        error.stepKey || stepKey,
        {
          fieldErrors: error.fieldErrors || {},
          formErrors: error.formErrors || [],
          meta: error.meta || {},
          addOfferingValues: error.meta && error.meta.addOfferingValues ? error.meta.addOfferingValues : undefined,
          previewState: error.meta && error.meta.previewState ? error.meta.previewState : undefined,
        },
        422
      );
    }

    return next(error);
  }
}

async function finalizeWizard(req, res, next) {
  try {
    const result = await wizardService.finalizeAcademicWizard(req.session, req.session.user.id);
    req.flash('success', `Curso ${result.course.name} creado correctamente desde el modo guiado.`);
    await persistSession(req);
    return res.redirect(`/admin/config-academica?courseId=${result.course.id}`);
  } catch (error) {
    if (wizardService.isWizardValidationError(error)) {
      return renderWizardPage(
        req,
        res,
        error.stepKey || 'review',
        {
          fieldErrors: error.fieldErrors || {},
          formErrors: error.formErrors || [],
          meta: error.meta || {},
          previewState: error.meta && error.meta.previewState ? error.meta.previewState : undefined,
        },
        422
      );
    }

    return renderWizardPage(
      req,
      res,
      'review',
      {
        formErrors: ['No se pudo finalizar el wizard por un conflicto de datos. Revisa el resumen y vuelve a intentarlo.'],
      },
      422
    );
  }
}

async function resetWizard(req, res, next) {
  try {
    wizardService.resetAcademicWizard(req.session);
    req.flash('success', 'El borrador del wizard se ha reiniciado.');
    await persistSession(req);
    return res.redirect(wizardService.buildWizardPath('course'));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  finalizeWizard,
  resetWizard,
  showWizard,
  submitWizardStep,
};
