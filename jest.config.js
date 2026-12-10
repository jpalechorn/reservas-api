module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  transform: { '^.+\\.ts$': ['ts-jest', { tsconfig: 'tests/tsconfig.json' }] },
  setupFiles: ['<rootDir>/tests/setup-env.js'], // antes de cada archivo: variables de prueba
  globalSetup: '<rootDir>/tests/global-setup.js', // una sola vez: crea las tablas de prueba
  collectCoverageFrom: ['src/**/*.ts', '!src/index.ts']
};
