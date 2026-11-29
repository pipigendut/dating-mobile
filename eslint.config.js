// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // docs/ holds HTML design mockups, not app code.
    ignores: ['dist/*', 'android/*', 'ios/*', 'plugins/*', '.expo/*', 'docs/*'],
  },
]);
