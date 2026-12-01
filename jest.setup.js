jest.mock('./src/RNBackgroundActionsModule.js', () => ({
    RNBackgroundActions: { start: jest.fn(), stop: jest.fn(), updateNotification: jest.fn() },
    nativeEventEmitter: { addListener: jest.fn() },
}));

// The library subscribes to Android-only native events at import time, so the platform must be
// set before test files import it (their own `Platform.OS = ...` runs after hoisted imports).
require('react-native').Platform.OS = 'android';
