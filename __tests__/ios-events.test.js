test('ios-does-not-listen-to-stopped', () => {
    jest.isolateModules(() => {
        const { Platform } = require('react-native');
        Platform.OS = 'ios';
        const { nativeEventEmitter } = require('../src/RNBackgroundActionsModule');
        require('../src/index');
        // iOS only supports 'expiration'; subscribing to anything else is a redbox in debug.
        // @ts-ignore
        const addListener = /** @type {jest.Mock} */ (nativeEventEmitter.addListener);
        const events = addListener.mock.calls.map((/** @type {any[]} */ c) => c[0]);
        expect(events).toEqual(['expiration']);
    });
});
