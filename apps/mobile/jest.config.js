module.exports = {
  preset: 'jest-expo',
  testTimeout: 20000,
  testMatch: ['**/__tests__/**/*.test.(ts|tsx)'],
  moduleDirectories: ['<rootDir>/node_modules', 'node_modules', '../../node_modules'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg)',
  ],
};
