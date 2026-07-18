/**
 * Jest runs only the pure-logic modules (src/core/units, src/core/colors,
 * src/spec/css, src/spec/schema ...) on any OS — no Sketch runtime required.
 * Modules touching require('sketch') are exercised on the Mac inside Sketch.
 */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  moduleNameMapper: {
    '^sketch$': '<rootDir>/test/stubs/sketch.js',
    '^sketch/(.*)$': '<rootDir>/test/stubs/sketch.js',
    '^sketch-module-web-view(.*)$': '<rootDir>/test/stubs/sketch.js',
  },
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: { isolatedModules: true } }],
  },
};
