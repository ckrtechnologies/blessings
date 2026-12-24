module.exports = {
  root: true,
  env: {
    es2022: true,
    node: true,
    jest: true,
  },
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  extends: ['eslint:recommended'],
  rules: {
    'no-console': 'error',
    'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    'no-restricted-properties': [
      'error',
      {
        object: 'process',
        property: 'env',
        message: 'Read process.env only in backend/src/config/secrets.js',
      },
    ],
  },
  overrides: [
    {
      files: ['backend/src/config/secrets.js'],
      rules: {
        'no-restricted-properties': 'off',
      },
    },
  ],
};
