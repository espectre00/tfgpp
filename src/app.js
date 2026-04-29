const path = require('path');

const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const helmet = require('helmet');
const morgan = require('morgan');

const { sessionMiddleware } = require('./config/session');
const { viewHelpers } = require('./config/view-helpers');
const { flashMiddleware } = require('./middleware/flash.middleware');
const { localsMiddleware } = require('./middleware/locals.middleware');
const { notFoundMiddleware } = require('./middleware/not-found.middleware');
const { errorMiddleware } = require('./middleware/error.middleware');
const indexRoutes = require('./routes/index.routes');

const app = express();
const isDevelopment = process.env.NODE_ENV !== 'production';
const connectLivereload = isDevelopment ? require('connect-livereload') : null;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('layout', 'layouts/main');
app.locals.helpers = viewHelpers;
app.locals.appName = process.env.APP_NAME || 'Colegio Santa Gema Galgani';

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);
app.use(morgan('dev'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
if (isDevelopment) {
  app.use(connectLivereload());
}
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/fullcalendar', express.static(path.join(__dirname, '..', 'node_modules', 'fullcalendar')));
app.use('/vendor/chart.js', express.static(path.join(__dirname, '..', 'node_modules', 'chart.js', 'dist')));
app.use(expressLayouts);
app.use(sessionMiddleware);
app.use(flashMiddleware);
app.use(localsMiddleware);

app.use(indexRoutes);
app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;
