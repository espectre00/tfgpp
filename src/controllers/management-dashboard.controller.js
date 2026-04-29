const managementDashboardService = require('../services/management-dashboard.service');

async function showManagementDashboard(req, res, next) {
  try {
    const dashboardData = await managementDashboardService.getManagementDashboardData(req.query);

    return res.render('management-dashboard/index', {
      pageTitle: 'Panel de dirección',
      dashboardData,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  showManagementDashboard,
};
