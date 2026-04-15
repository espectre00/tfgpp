function notFoundMiddleware(req, res) {
  const layout = req.session.user ? 'layouts/main' : 'layouts/auth';

  res.status(404).render('errors/404', {
    layout,
    pageTitle: 'Pagina no encontrada',
  });
}

module.exports = {
  notFoundMiddleware,
};
