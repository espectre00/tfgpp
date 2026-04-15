function errorMiddleware(error, req, res, next) {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  const layout = req.session.user ? 'layouts/main' : 'layouts/auth';

  res.status(500).render('errors/500', {
    layout,
    pageTitle: 'Error interno',
    errorMessage:
      process.env.NODE_ENV === 'development'
        ? error.message
        : 'Se ha producido un error inesperado. Intentalo de nuevo mas tarde.',
  });
}

module.exports = {
  errorMiddleware,
};
