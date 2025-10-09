const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Ensure proper resolver configuration
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Add watchFolders to ensure proper file watching
config.watchFolders = [
  __dirname,
];

// Enhanced symbolication configuration to fix InternalBytecode.js errors
config.symbolicate = {
  // Disable source map symbolication for development to prevent InternalBytecode.js errors
  disableSourceMapSupport: true,
};

// Only block files that are actually problematic, not Metro's internal files
config.resolver.blockList = [
  // Block problematic source map files that cause SHA-1 errors
  /node_modules\/.*\.map$/,
  // Block InternalBytecode.js files that cause symbolication errors
  /InternalBytecode\.js$/,
];

// Add transformer configuration for better error handling
config.transformer = {
  ...config.transformer,
  // Disable source map generation in development to prevent symbolication issues
  enableBabelRCLookup: false,
  // Add error handling for symbolication
  getTransformOptions: async () => ({
    transform: {
      experimentalImportSupport: false,
      inlineRequires: true,
    },
  }),
};

module.exports = config;
