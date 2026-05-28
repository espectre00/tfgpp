const { matchedData } = require('express-validator');

const { authenticateUser } = require('../services/auth.service');

function showLogin(req, res) {
  res.render('auth/login', {
    layout: 'layouts/auth',
    pageTitle: 'Iniciar sesion',
    values: {
      identity: '',
    },
    fieldErrors: {},
    authError: null,
  });
}

async function login(req, res, next) {
  try {
    const values = matchedData(req, { locations: ['body'] });
    const user = await authenticateUser(values.identity, values.password);

    if (!user) {
      return res.status(401).render('auth/login', {
        layout: 'layouts/auth',
        pageTitle: 'Iniciar sesion',
        values: {
          identity: values.identity,
        },
        fieldErrors: {},
        authError: 'Credenciales no validas o cuenta inactiva.',
      });
    }

    const previousCsrfToken = req.session ? req.session.csrfToken : null;

    return req.session.regenerate((sessionError) => {
      if (sessionError) {
        return next(sessionError);
      }

      if (previousCsrfToken) {
        req.session.csrfToken = previousCsrfToken;
      }

      req.session.user = user;
      req.session.userVerifiedAt = Date.now();
      req.flash('success', `Bienvenido, ${user.fullName}.`);
      return res.redirect('/dashboard');
    });
  } catch (error) {
    return next(error);
  }
}

function logout(req, res, next) {
  req.session.destroy((error) => {
    if (error) {
      return next(error);
    }

    res.clearCookie('connect.sid');
    return res.redirect('/login');
  });
}

module.exports = {
  showLogin,
  login,
  logout,
};
