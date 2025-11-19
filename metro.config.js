const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Configure resolver to handle symlinks better for pnpm
config.resolver.symlinks = true;

module.exports = config;