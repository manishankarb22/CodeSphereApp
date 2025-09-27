const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add support for react-native-vector-icons
config.resolver.assetExts.push('ttf', 'otf');

// Ensure proper handling of node_modules
config.resolver.nodeModulesPaths = [
  './node_modules',
  './node_modules/react-native-vector-icons'
];

// Add extra node modules for react-native-vector-icons
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  'react-native-vector-icons': './node_modules/react-native-vector-icons'
};

module.exports = config;
