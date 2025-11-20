import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Enable globals (describe, it, expect without imports)
    globals: false, // We'll use explicit imports for better IDE support

    // Test environment
    environment: 'node',

    // Coverage configuration
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'dist/',
        '**/*.test.ts',
        '**/*.config.ts',
        'scripts/test-setup.ts',
        'scripts/scrapers/inspect-trainingpeaks.ts',
      ],
    },

    // Test timeout (default is 5000ms)
    testTimeout: 10000,

    // Include patterns
    include: ['scripts/**/__tests__/*.test.ts'],

    // Exclude patterns
    exclude: ['node_modules', 'dist'],

    // Reporter
    reporter: ['verbose'],

    // Mock configuration
    mockReset: true,
    restoreMocks: true,
    clearMocks: true,
  },
});
