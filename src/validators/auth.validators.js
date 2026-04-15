const { body, validationResult } = require('express-validator');

const loginValidator = [
  body('identity')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar tu usuario o email.'),
  body('password').notEmpty().withMessage('Debes indicar tu contrasena.'),
  (req, res, next) => {
    const result = validationResult(req);

    if (result.isEmpty()) {
      return next();
    }

    const fieldErrors = result.mapped();

    return res.status(422).render('auth/login', {
      layout: 'layouts/auth',
      pageTitle: 'Iniciar sesion',
      values: {
        identity: req.body.identity || '',
      },
      fieldErrors,
      authError: null,
    });
  },
];

module.exports = {
  loginValidator,
};
