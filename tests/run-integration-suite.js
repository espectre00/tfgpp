const { spawnSync } = require('node:child_process');

const testFiles = [
  'tests/integration/auth-permissions.test.js',
  'tests/integration/form-validations.test.js',
  'tests/integration/announcements.test.js',
  'tests/integration/chat-groups-management.test.js',
  'tests/integration/chat-archive-per-user.test.js',
  'tests/integration/chat-search-filters.test.js',
  'tests/integration/student-registry-happy-path.test.js',
  'tests/integration/academic-config-permissions.test.js',
  'tests/integration/academic-config-courses-crud.test.js',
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
