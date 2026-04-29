const { spawnSync } = require('node:child_process');

const testFiles = [
  'tests/integration/auth-permissions.test.js',
  'tests/integration/user-management-direction-flag.test.js',
  'tests/integration/management-dashboard-permissions.test.js',
  'tests/integration/form-validations.test.js',
  'tests/integration/incidents-permissions-history.test.js',
  'tests/integration/announcements.test.js',
  'tests/integration/dashboard-notifications-endpoint.test.js',
  'tests/integration/parts-workflow.test.js',
  'tests/integration/chat-groups-management.test.js',
  'tests/integration/chat-archive-per-user.test.js',
  'tests/integration/chat-search-filters.test.js',
  'tests/integration/calendar-preferences-persistence.test.js',
  'tests/integration/calendar-quick-create-permissions.test.js',
  'tests/integration/academic-workspace-flows.test.js',
  'tests/integration/student-registry-happy-path.test.js',
  'tests/integration/center-settings-admin.test.js',
  'tests/integration/academic-config-permissions.test.js',
  'tests/integration/academic-config-courses-crud.test.js',
  'tests/integration/academic-config-deletion-guards.test.js',
  'tests/integration/academic-config-structure-deletion-guards.test.js',
  'tests/integration/academic-config-wizard-flow.test.js',
];

for (const testFile of testFiles) {
  const result = spawnSync(
    process.execPath,
    ['--test', '--test-isolation=none', '--test-concurrency=1', testFile],
    {
      stdio: 'inherit',
    }
  );

  if (typeof result.status === 'number' && result.status !== 0) {
    process.exit(result.status);
  }

  if (result.error) {
    throw result.error;
  }
}
