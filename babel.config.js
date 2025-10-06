module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['.'],
          alias: {
            '@': './',
          },
          extensions: ['.ios.ts', '.android.ts', '.ts', '.ios.tsx', '.android.tsx', '.tsx', '.jsx', '.js', '.json'],
        },
      ],
      // Ensure compatibility with Reanimated on RN 0.81 (SDK 59)
      ['react-native-worklets/plugin', {}, 'worklets'],
      ['react-native-reanimated/plugin', {}, 'reanimated'],
    ],
  };
};


