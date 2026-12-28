import { Platform, AppRegistry } from 'react-native';
import BackgroundActions from '../src/index';
import {
    RNBackgroundActions as RNBackgroundActionsModule,
    nativeEventEmitter,
} from '../src/RNBackgroundActionsModule';

// @ts-ignore
const mockedEventEmitter = /** @type {{ addListener: jest.Mock<any, any> }} */ (nativeEventEmitter);

// Returns the callback registered on the native emitter for `name`
/** @param {string} name */
const nativeListener = (name) =>
    mockedEventEmitter.addListener.mock.calls.find((c) => c[0] === name)[1];

// Flush promises
const flushPromises = () => new Promise(setImmediate);

Platform.OS = 'android';

// @ts-ignore
AppRegistry.registerHeadlessTask = jest.fn(async (taskName, task) => task()());

const defaultOptions = {
    taskName: 'Example',
    taskTitle: 'ExampleTask title',
    taskDesc: 'ExampleTask desc',
    taskIcon: {
        name: 'ic_launcher',
        type: 'mipmap',
    },
    parameters: {
        delay: 1000,
    },
};

test('stop-empty', async () => {
    expect(BackgroundActions.isRunning()).toBe(false);
    RNBackgroundActionsModule.stop.mockClear();
    await BackgroundActions.stop();
    expect(RNBackgroundActionsModule.stop).toHaveBeenCalledTimes(1);
    expect(BackgroundActions.isRunning()).toBe(false);
});

test('start-android', async () => {
    let promiseFinish = () => {};
    const defaultTask = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    Platform.OS = 'android';
    // @ts-ignore
    AppRegistry.registerHeadlessTask.mockClear();
    RNBackgroundActionsModule.start.mockClear();
    await BackgroundActions.start(defaultTask, defaultOptions);
    expect(defaultTask).toHaveBeenCalledTimes(1);
    expect(defaultTask).toHaveBeenCalledWith(defaultOptions.parameters);
    expect(AppRegistry.registerHeadlessTask).toHaveBeenCalledTimes(1);
    expect(RNBackgroundActionsModule.start).toHaveBeenCalledTimes(1);
    expect(BackgroundActions.isRunning()).toBe(true);
    promiseFinish();
    await flushPromises();
    expect(BackgroundActions.isRunning()).toBe(false);
});

test('start-ios', async () => {
    let promiseFinish = () => {};
    const defaultTask = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    // @ts-ignore
    AppRegistry.registerHeadlessTask.mockClear();
    Platform.OS = 'ios';
    RNBackgroundActionsModule.start.mockClear();
    await BackgroundActions.start(defaultTask, defaultOptions);
    expect(defaultTask).toHaveBeenCalledTimes(1);
    expect(defaultTask).toHaveBeenCalledWith(defaultOptions.parameters);
    expect(AppRegistry.registerHeadlessTask).toHaveBeenCalledTimes(0);
    expect(RNBackgroundActionsModule.start).toHaveBeenCalledTimes(1);
    expect(BackgroundActions.isRunning()).toBe(true);
    promiseFinish();
    await flushPromises();
    expect(BackgroundActions.isRunning()).toBe(false);
});

test('stop', async () => {
    let promiseFinish = () => {};
    const defaultTask = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    await BackgroundActions.start(defaultTask, defaultOptions);
    RNBackgroundActionsModule.stop.mockClear();
    await BackgroundActions.stop();
    expect(RNBackgroundActionsModule.stop).toHaveBeenCalledTimes(1);
    expect(BackgroundActions.isRunning()).toBe(false);
    promiseFinish(); // Clear the promise
});

test('updateNotification-ios', async () => {
    Platform.OS = 'ios';
    let promiseFinish = () => {};
    const defaultTask = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    await BackgroundActions.start(defaultTask, defaultOptions);
    RNBackgroundActionsModule.updateNotification.mockClear();
    await BackgroundActions.updateNotification({ taskDesc: 'New Desc' });
    expect(RNBackgroundActionsModule.updateNotification).toHaveBeenCalledTimes(0);
    promiseFinish(); // Clear the promise
});

test('updateNotification-android', async () => {
    Platform.OS = 'android';
    let promiseFinish = () => {};
    const defaultTask = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    await BackgroundActions.start(defaultTask, defaultOptions);
    RNBackgroundActionsModule.updateNotification.mockClear();
    const updatedOptions = { taskDesc: 'New Desc' };
    await BackgroundActions.updateNotification(updatedOptions);
    expect(RNBackgroundActionsModule.updateNotification).toHaveBeenCalledTimes(1);
    const newOptions = RNBackgroundActionsModule.updateNotification.mock.calls[0][0];
    expect(newOptions.taskDesc).toBe(updatedOptions.taskDesc);
    promiseFinish(); // Clear the promise
});

test('updateNotification-android-notRunning', async () => {
    Platform.OS = 'android';
    const updatedOptions = { taskDesc: 'New Desc' };
    await expect(BackgroundActions.updateNotification(updatedOptions)).rejects.toBeDefined();
});

test('foregroundServiceType-single', async () => {
    expect.hasAssertions();
    let promiseFinish = () => {};
    const defaultTask = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    Platform.OS = 'android';
    RNBackgroundActionsModule.start.mockClear();
    /** @type {Array<'location'>} */
    const foregroundServiceType = ['location'];
    const options = { ...defaultOptions, foregroundServiceType };
    await BackgroundActions.start(defaultTask, options);
    const passedOptions = RNBackgroundActionsModule.start.mock.calls[0][0];
    expect(passedOptions.foregroundServiceType).toEqual(['location']);
    promiseFinish();
    await flushPromises();
});

test('foregroundServiceType-multiple', async () => {
    expect.hasAssertions();
    let promiseFinish = () => {};
    const defaultTask = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    Platform.OS = 'android';
    RNBackgroundActionsModule.start.mockClear();
    /** @type {Array<'location' | 'microphone'>} */
    const foregroundServiceType = ['location', 'microphone'];
    const options = { ...defaultOptions, foregroundServiceType };
    await BackgroundActions.start(defaultTask, options);
    const passedOptions = RNBackgroundActionsModule.start.mock.calls[0][0];
    expect(passedOptions.foregroundServiceType).toEqual(['location', 'microphone']);
    promiseFinish();
    await flushPromises();
});

test('foregroundServiceType-undefined', async () => {
    expect.hasAssertions();
    let promiseFinish = () => {};
    const defaultTask = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    Platform.OS = 'android';
    RNBackgroundActionsModule.start.mockClear();
    await BackgroundActions.start(defaultTask, defaultOptions);
    const passedOptions = RNBackgroundActionsModule.start.mock.calls[0][0];
    expect(passedOptions.foregroundServiceType).toBeUndefined();
    promiseFinish();
    await flushPromises();
});

test('expiration-event', () => {
    Platform.OS = 'ios';
    const expirationHandler = jest.fn();
    BackgroundActions.on('expiration', expirationHandler);
    nativeListener('expiration')();
    expect(expirationHandler).toHaveBeenCalledTimes(1);
});

test('expiration-event-marks-not-running', async () => {
    Platform.OS = 'android';
    let promiseFinish = () => {};
    const defaultTask = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    await BackgroundActions.start(defaultTask, defaultOptions);
    expect(BackgroundActions.isRunning()).toBe(true);
    // Simulate the OS killing the background task (e.g. Android onTimeout) without
    // the JS side ever calling stop().
    nativeListener('expiration')();
    expect(BackgroundActions.isRunning()).toBe(false);
    promiseFinish(); // Clear the promise
});

test('stale-task-does-not-stop-newer-session', async () => {
    Platform.OS = 'android';
    let promiseFinish1 = () => {};
    const task1 = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish1 = resolve))
    );
    let promiseFinish2 = () => {};
    const task2 = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish2 = resolve))
    );

    await BackgroundActions.start(task1, defaultOptions);
    expect(BackgroundActions.isRunning()).toBe(true);

    // Restart (e.g. from within an 'expiration' handler) while task1 is still pending.
    await BackgroundActions.start(task2, defaultOptions);
    expect(BackgroundActions.isRunning()).toBe(true);

    RNBackgroundActionsModule.stop.mockClear();
    // The stale task1 finally settles naturally, after being superseded.
    promiseFinish1();
    await flushPromises();

    // It must not have torn down the newer, still-running session.
    expect(RNBackgroundActionsModule.stop).toHaveBeenCalledTimes(0);
    expect(BackgroundActions.isRunning()).toBe(true);

    promiseFinish2();
    await flushPromises();
    expect(RNBackgroundActionsModule.stop).toHaveBeenCalledTimes(1);
    expect(BackgroundActions.isRunning()).toBe(false);
});

test('stopped-event-marks-not-running', async () => {
    Platform.OS = 'android';
    let promiseFinish = () => {};
    const task = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    await BackgroundActions.start(task, defaultOptions);
    expect(BackgroundActions.isRunning()).toBe(true);
    const handler = jest.fn(() => expect(BackgroundActions.isRunning()).toBe(false));
    BackgroundActions.on('stopped', handler);
    // Simulate the native service stopping on its own with no start() waiting for it.
    nativeListener('stopped')({ reason: 'permission' });
    expect(handler).toHaveBeenCalledWith({ reason: 'permission' });
    expect(BackgroundActions.isRunning()).toBe(false);
    BackgroundActions.off('stopped', handler);
    promiseFinish();
    await flushPromises();
});

test('failed-start-keeps-not-running', async () => {
    Platform.OS = 'android';
    RNBackgroundActionsModule.start.mockRejectedValueOnce(
        Object.assign(new Error('denied'), { code: 'E_PERMISSION' })
    );
    await expect(
        BackgroundActions.start(
            jest.fn(async () => {}),
            defaultOptions
        )
    ).rejects.toMatchObject({ code: 'E_PERMISSION' });
    expect(BackgroundActions.isRunning()).toBe(false);
});

test('failed-restart-clears-running', async () => {
    Platform.OS = 'android';
    let promiseFinish = () => {};
    const task = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    await BackgroundActions.start(task, defaultOptions);
    expect(BackgroundActions.isRunning()).toBe(true);
    // Native start() stops the previous service before starting the new one, so a failed
    // restart leaves nothing running.
    RNBackgroundActionsModule.start.mockRejectedValueOnce(
        Object.assign(new Error('denied'), { code: 'E_PERMISSION' })
    );
    // The new task must stay pending: the jest mock of registerHeadlessTask runs it right
    // away, and a task that finishes would call stop() and hide the bug.
    let promiseFinish2 = () => {};
    const task2 = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish2 = resolve))
    );
    await expect(BackgroundActions.start(task2, defaultOptions)).rejects.toMatchObject({
        code: 'E_PERMISSION',
    });
    expect(BackgroundActions.isRunning()).toBe(false);
    promiseFinish();
    promiseFinish2();
    await flushPromises();
});

test('stale-start-does-not-mark-running', async () => {
    Platform.OS = 'android';
    // Two non-awaited starts: A's native start resolves, then B's fails.
    /** @type {(v?: any) => void} */
    let resolveA = () => {};
    /** @type {(e: any) => void} */
    let rejectB = () => {};
    RNBackgroundActionsModule.start
        .mockImplementationOnce(() => new Promise((resolve) => (resolveA = resolve)))
        .mockImplementationOnce(() => new Promise((_, reject) => (rejectB = reject)));
    let finishA = () => {};
    // @ts-ignore
    const taskA = jest.fn(async () => await new Promise((resolve) => (finishA = resolve)));
    let finishB = () => {};
    // @ts-ignore
    const taskB = jest.fn(async () => await new Promise((resolve) => (finishB = resolve)));
    const startA = BackgroundActions.start(taskA, defaultOptions);
    const startB = BackgroundActions.start(taskB, defaultOptions);
    resolveA();
    await startA;
    rejectB(Object.assign(new Error('denied'), { code: 'E_PERMISSION' }));
    await expect(startB).rejects.toMatchObject({ code: 'E_PERMISSION' });
    // A was superseded by B, so A resolving must not mark anything as running.
    expect(BackgroundActions.isRunning()).toBe(false);
    finishA();
    finishB();
    await flushPromises();
});

test('rejected-task-stops-service', async () => {
    Platform.OS = 'android';
    /** @type {(e: any) => void} */
    let rejectTask = () => {};
    const task = jest.fn(
        // @ts-ignore
        async () => await new Promise((_, reject) => (rejectTask = reject))
    );
    await BackgroundActions.start(task, defaultOptions);
    expect(BackgroundActions.isRunning()).toBe(true);
    RNBackgroundActionsModule.stop.mockClear();
    rejectTask(new Error('task failed'));
    await flushPromises();
    // A failing task must end the service like a finishing one, or it stays running forever.
    expect(RNBackgroundActionsModule.stop).toHaveBeenCalledTimes(1);
    expect(BackgroundActions.isRunning()).toBe(false);
});

test('task-ending-before-start-resolves-keeps-not-running', async () => {
    Platform.OS = 'android';
    // The jest mock of registerHeadlessTask runs the task right away, before the native start()
    // resolves: a task that finishes at once calls stop() before start() resumes.
    /** @type {(v?: any) => void} */
    let resolveStart = () => {};
    RNBackgroundActionsModule.start.mockImplementationOnce(
        () => new Promise((resolve) => (resolveStart = resolve))
    );
    const startPromise = BackgroundActions.start(
        jest.fn(async () => {}),
        defaultOptions
    );
    await flushPromises();
    expect(BackgroundActions.isRunning()).toBe(false);
    resolveStart();
    await startPromise;
    // The task already ended and stopped the service: start() must not mark it running again.
    expect(BackgroundActions.isRunning()).toBe(false);
});

test('isTaskRunning-follows-task', async () => {
    Platform.OS = 'android';
    let promiseFinish = () => {};
    const task = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    expect(BackgroundActions.isTaskRunning()).toBe(false);
    await BackgroundActions.start(task, defaultOptions);
    expect(BackgroundActions.isTaskRunning()).toBe(true);
    promiseFinish();
    await flushPromises();
    expect(BackgroundActions.isTaskRunning()).toBe(false);
});

test('isTaskRunning-after-expiration', async () => {
    Platform.OS = 'android';
    let promiseFinish = () => {};
    const task = jest.fn(
        // @ts-ignore
        async () => await new Promise((resolve) => (promiseFinish = resolve))
    );
    await BackgroundActions.start(task, defaultOptions);
    nativeListener('expiration')();
    // The OS ended the service, but the task function is still running.
    expect(BackgroundActions.isRunning()).toBe(false);
    expect(BackgroundActions.isTaskRunning()).toBe(true);
    promiseFinish();
    await flushPromises();
    expect(BackgroundActions.isTaskRunning()).toBe(false);
});

test('isTaskRunning-after-rejection', async () => {
    Platform.OS = 'android';
    /** @type {(e: any) => void} */
    let rejectTask = () => {};
    const task = jest.fn(
        // @ts-ignore
        async () => await new Promise((_, reject) => (rejectTask = reject))
    );
    await BackgroundActions.start(task, defaultOptions);
    expect(BackgroundActions.isTaskRunning()).toBe(true);
    rejectTask(new Error('task failed'));
    await flushPromises();
    expect(BackgroundActions.isTaskRunning()).toBe(false);
});

test('sync-throwing-task-does-not-stay-running', async () => {
    Platform.OS = 'ios';
    const task = jest.fn(() => {
        throw new Error('sync failure');
    });
    // @ts-ignore
    await BackgroundActions.start(task, defaultOptions);
    await flushPromises();
    expect(BackgroundActions.isTaskRunning()).toBe(false);
    // Like a rejected task, it ends the service.
    expect(BackgroundActions.isRunning()).toBe(false);
});

test('sync-throwing-task-stops-service-android', async () => {
    Platform.OS = 'android';
    RNBackgroundActionsModule.stop.mockClear();
    const task = jest.fn(() => {
        throw new Error('sync failure');
    });
    // The jest mock of registerHeadlessTask runs the task before start() resolves.
    // @ts-ignore
    await BackgroundActions.start(task, defaultOptions);
    await flushPromises();
    expect(RNBackgroundActionsModule.stop).toHaveBeenCalledTimes(1);
    expect(BackgroundActions.isRunning()).toBe(false);
    expect(BackgroundActions.isTaskRunning()).toBe(false);
});

// Starts a service whose task never runs (headless task not started yet), so that
// isTaskRunning() stays false and only the service state matters.
const startWithoutTask = async () => {
    Platform.OS = 'android';
    // @ts-ignore
    AppRegistry.registerHeadlessTask.mockImplementationOnce(() => {});
    await BackgroundActions.start(
        jest.fn(async () => {}),
        defaultOptions
    );
    expect(BackgroundActions.isRunning()).toBe(true);
    expect(BackgroundActions.isTaskRunning()).toBe(false);
};

/** @param {(handler: jest.Mock) => Promise<void>} body */
const withEndHandler = async (body) => {
    const handler = jest.fn();
    BackgroundActions.on('end', handler);
    try {
        await body(handler);
    } finally {
        BackgroundActions.off('end', handler);
    }
};

test('end-after-task-finishes', () =>
    withEndHandler(async (handler) => {
        Platform.OS = 'android';
        let promiseFinish = () => {};
        // @ts-ignore
        const task = jest.fn(async () => await new Promise((resolve) => (promiseFinish = resolve)));
        await BackgroundActions.start(task, defaultOptions);
        expect(handler).not.toHaveBeenCalled();
        promiseFinish();
        await flushPromises();
        expect(handler).toHaveBeenCalledTimes(1);
        expect(handler).toHaveBeenCalledWith();
        // A later stop() on an idle library emits nothing more.
        await BackgroundActions.stop();
        expect(handler).toHaveBeenCalledTimes(1);
    }));

test('end-on-ios', () =>
    withEndHandler(async (handler) => {
        Platform.OS = 'ios';
        let promiseFinish = () => {};
        // @ts-ignore
        const task = jest.fn(async () => await new Promise((resolve) => (promiseFinish = resolve)));
        await BackgroundActions.start(task, defaultOptions);
        promiseFinish();
        await flushPromises();
        expect(handler).toHaveBeenCalledTimes(1);
    }));

test('end-after-expiration-waits-for-task', () =>
    withEndHandler(async (handler) => {
        Platform.OS = 'android';
        let promiseFinish = () => {};
        // @ts-ignore
        const task = jest.fn(async () => await new Promise((resolve) => (promiseFinish = resolve)));
        await BackgroundActions.start(task, defaultOptions);
        nativeListener('expiration')();
        // The task function is still running: the library is not idle yet.
        expect(handler).not.toHaveBeenCalled();
        promiseFinish();
        await flushPromises();
        expect(handler).toHaveBeenCalledTimes(1);
    }));

test('end-at-expiration-without-task', () =>
    withEndHandler(async (handler) => {
        await startWithoutTask();
        nativeListener('expiration')();
        expect(handler).toHaveBeenCalledTimes(1);
    }));

test('end-at-stopped-event-without-task', () =>
    withEndHandler(async (handler) => {
        await startWithoutTask();
        nativeListener('stopped')({ reason: 'permission' });
        expect(handler).toHaveBeenCalledTimes(1);
    }));

test('stop-when-idle-does-not-emit-end', () =>
    withEndHandler(async (handler) => {
        expect(BackgroundActions.isRunning()).toBe(false);
        expect(BackgroundActions.isTaskRunning()).toBe(false);
        await BackgroundActions.stop();
        nativeListener('expiration')();
        expect(handler).not.toHaveBeenCalled();
    }));

test('restart-does-not-emit-end', () =>
    withEndHandler(async (handler) => {
        Platform.OS = 'android';
        let finish1 = () => {};
        // @ts-ignore
        const task1 = jest.fn(async () => await new Promise((resolve) => (finish1 = resolve)));
        let finish2 = () => {};
        // @ts-ignore
        const task2 = jest.fn(async () => await new Promise((resolve) => (finish2 = resolve)));
        await BackgroundActions.start(task1, defaultOptions);
        await BackgroundActions.start(task2, defaultOptions);
        finish1();
        await flushPromises();
        // task2 still runs in the new service.
        expect(handler).not.toHaveBeenCalled();
        finish2();
        await flushPromises();
        expect(handler).toHaveBeenCalledTimes(1);
    }));

test('restart-of-idle-service-does-not-emit-end', () =>
    withEndHandler(async (handler) => {
        await startWithoutTask();
        // start() marks the previous service as not running, with no task running.
        await startWithoutTask();
        expect(handler).not.toHaveBeenCalled();
        await BackgroundActions.stop();
        expect(handler).toHaveBeenCalledTimes(1);
    }));

test('concurrent-stops-emit-one-end', () =>
    withEndHandler(async (handler) => {
        await startWithoutTask();
        await Promise.all([BackgroundActions.stop(), BackgroundActions.stop()]);
        expect(handler).toHaveBeenCalledTimes(1);
    }));

test('end-listener-throwing-does-not-break-stop', async () => {
    const handler = jest.fn(() => {
        throw new Error('listener failure');
    });
    BackgroundActions.on('end', handler);
    try {
        await startWithoutTask();
        await expect(BackgroundActions.stop()).resolves.toBeUndefined();
        expect(handler).toHaveBeenCalledTimes(1);
        expect(BackgroundActions.isRunning()).toBe(false);
    } finally {
        BackgroundActions.off('end', handler);
    }
});

test('rejected-restart-emits-end', () =>
    withEndHandler(async (handler) => {
        await startWithoutTask();
        // The native start() stops the previous service, then fails: nothing runs anymore.
        // @ts-ignore
        AppRegistry.registerHeadlessTask.mockImplementationOnce(() => {});
        RNBackgroundActionsModule.start.mockRejectedValueOnce(
            Object.assign(new Error('denied'), { code: 'E_START_NOT_ALLOWED' })
        );
        await expect(
            BackgroundActions.start(
                jest.fn(async () => {}),
                defaultOptions
            )
        ).rejects.toMatchObject({ code: 'E_START_NOT_ALLOWED' });
        expect(BackgroundActions.isRunning()).toBe(false);
        expect(handler).toHaveBeenCalledTimes(1);
    }));

test('superseded-start-does-not-emit-end', () =>
    withEndHandler(async (handler) => {
        await startWithoutTask();
        /** @type {(e: any) => void} */
        let rejectA = () => {};
        /** @type {(v?: any) => void} */
        let resolveB = () => {};
        RNBackgroundActionsModule.start
            .mockImplementationOnce(() => new Promise((_, reject) => (rejectA = reject)))
            .mockImplementationOnce(() => new Promise((resolve) => (resolveB = resolve)));
        // @ts-ignore
        AppRegistry.registerHeadlessTask.mockImplementation(() => {});
        try {
            const startA = BackgroundActions.start(
                jest.fn(async () => {}),
                defaultOptions
            );
            const startB = BackgroundActions.start(
                jest.fn(async () => {}),
                defaultOptions
            );
            rejectA(Object.assign(new Error('superseded'), { code: 'E_SUPERSEDED' }));
            await expect(startA).rejects.toMatchObject({ code: 'E_SUPERSEDED' });
            // B is still starting: the library is not idle.
            expect(handler).not.toHaveBeenCalled();
            resolveB();
            await startB;
            expect(BackgroundActions.isRunning()).toBe(true);
            await BackgroundActions.stop();
            expect(handler).toHaveBeenCalledTimes(1);
        } finally {
            // @ts-ignore
            AppRegistry.registerHeadlessTask.mockImplementation(async (taskName, task) => task()());
        }
    }));
