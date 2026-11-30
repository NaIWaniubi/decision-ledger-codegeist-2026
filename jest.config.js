module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  moduleNameMapper: {
    '^@forge/api$': '<rootDir>/tests/mocks/forge-api.ts',
    '^@forge/kvs$': '<rootDir>/tests/mocks/forge-kvs.ts',
    '^@forge/react$': '<rootDir>/tests/mocks/forge-react.tsx',
  },
};
