module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        root: ['./src'],
        alias: {
          '@theme': './src/theme',
          '@shared': './src/shared',
          '@store': './src/store',
          '@navigation': './src/navigation',
          '@features': './src/features',
          '@config': './src/config',
          '@utils': './src/utils',
        },
      },
    ],
    '@babel/plugin-transform-export-namespace-from',
    'react-native-reanimated/plugin',
  ],
};
