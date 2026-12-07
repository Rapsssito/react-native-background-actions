import { Platform, AppRegistry } from 'react-native';
import { RNBackgroundActions, nativeEventEmitter } from './RNBackgroundActionsModule';
import EventEmitter from 'eventemitter3';

/**
 * @typedef {{taskName: string,
 *            taskTitle: string,
 *            taskDesc: string,
 *            taskIcon: {name: string, type: string, package?: string},
 *            color?: string
 *            linkingURI?: string,
 *            progressBar?: {max: number, value: number, indeterminate?: boolean},
 *            foregroundServiceType?: Array<'dataSync'|'mediaPlayback'|'phoneCall'|'location'|'connectedDevice'|'mediaProjection'|'camera'|'microphone'|'health'|'remoteMessaging'|'systemExempted'|'shortService'|'specialUse'>
 *            }} BackgroundTaskOptions
 * @extends EventEmitter<'expiration'|'stopped'|'end',any>
 */
class BackgroundServer extends EventEmitter {
    constructor() {
        super();
        /** @private */
        this._runnedTasks = 0;
        /** @private @type {(arg0?: any) => void} */
        this._stopTask = () => {};
        /** @private */
        this._isRunning = false;
        /** @private Generation of the last task that ended (resolved or rejected) */
        this._endedTask = 0;
        /** @private Task functions started and not settled yet, superseded ones included */
        this._runningTasks = 0;
        /** @private Whether a service or a task has run since the last 'end' event */
        this._busy = false;
        /** @private @type {BackgroundTaskOptions} */
        this._currentOptions;
        this._addListeners();
    }

    /**
     * @private
     */
    _addListeners() {
        nativeEventEmitter.addListener('expiration', () => {
            // The OS has forcibly ended the background task (iOS background time running out,
            // Android foreground service timeout, ...), so isRunning() must reflect that even
            // though stop() was never called from JS.
            this._isRunning = false;
            this.emit('expiration');
            this._checkEnd();
        });
        // Android only: iOS doesn't declare this event (subscribing to it is a redbox in debug).
        if (Platform.OS === 'android')
            nativeEventEmitter.addListener('stopped', (data) => {
                // The native service stopped on its own (outside an OS timeout) while no start()
                // was waiting for it, e.g. after a system restart it could not go foreground.
                this._isRunning = false;
                this.emit('stopped', data);
                this._checkEnd();
            });
    }

    /**
     * **ANDROID ONLY**
     *
     * Updates the task notification.
     *
     * *On iOS this method will return immediately*
     *
     * @param {{taskTitle?: string,
     *          taskDesc?: string,
     *          taskIcon?: {name: string, type: string, package?: string},
     *          color?: string,
     *          linkingURI?: string,
     *          progressBar?: {max: number, value: number, indeterminate?: boolean}}} taskData
     */
    async updateNotification(taskData) {
        if (Platform.OS !== 'android') return;
        if (!this.isRunning())
            throw new Error('A BackgroundAction must be running before updating the notification');
        this._currentOptions = this._normalizeOptions({ ...this._currentOptions, ...taskData });
        await RNBackgroundActions.updateNotification(this._currentOptions);
    }

    /**
     * Returns if the current background task is running.
     *
     * It returns `true` if `start()` has been called and the task has not finished.
     *
     * It returns `false` if `stop()` has been called, **even if the task has not finished**.
     * It also returns `false` after an `'expiration'` or `'stopped'` event, since that means
     * the native side has already stopped the task.
     *
     * On Android, `start()` only resolves once the service is in the foreground and rejects
     * otherwise, so a failed `start()` leaves this at `false`.
     */
    isRunning() {
        return this._isRunning;
    }

    /**
     * Returns if a task function started by the library is still running.
     *
     * Unlike `isRunning()`, it stays `true` after `stop()`, `'expiration'` or `'stopped'`
     * until the task function returns or throws, since the library cannot interrupt it.
     */
    isTaskRunning() {
        return this._runningTasks > 0;
    }

    /**
     * @template T
     *
     * @param {(taskData?: T) => Promise<void>} task
     * @param {BackgroundTaskOptions & {parameters?: T}} options
     * @returns {Promise<void>}
     */
    async start(task, options) {
        this._runnedTasks++;
        this._currentOptions = this._normalizeOptions(options);
        const finalTask = this._generateTask(task, options.parameters);
        if (Platform.OS === 'android') {
            AppRegistry.registerHeadlessTask(this._currentOptions.taskName, () => finalTask);
            // The native start() stops any previous service first, so nothing is running until
            // the new one is confirmed in the foreground.
            this._isRunning = false;
            const generation = this._runnedTasks;
            try {
                await RNBackgroundActions.start(this._currentOptions);
            } catch (error) {
                // The previous service was stopped and the new one did not start: the library
                // may be idle now, unless a newer start() is on its way.
                if (this._runnedTasks === generation) this._checkEnd();
                throw error;
            }
            // A newer start() may have been called meanwhile and stopped this service natively,
            // or the task may have already ended and called stop() before start() resumed.
            if (this._runnedTasks === generation && this._endedTask !== generation) {
                this._isRunning = true;
                this._busy = true;
            }
        } else {
            await RNBackgroundActions.start(this._currentOptions);
            this._isRunning = true;
            this._busy = true;
            finalTask();
        }
    }

    /**
     * @private
     * @template T
     * @param {(taskData?: T) => Promise<void>} task
     * @param {T} [parameters]
     */
    _generateTask(task, parameters) {
        const self = this;
        const taskGeneration = this._runnedTasks;
        return async () => {
            await new Promise((resolve) => {
                self._stopTask = resolve;
                const onEnd = () => {
                    self._runningTasks--;
                    self._endedTask = taskGeneration;
                    self._checkEnd();
                    // A newer start() may have superseded this task while it was still
                    // running (e.g. restarted from an 'expiration' handler). Only the
                    // generation that is still current is allowed to stop the service.
                    if (self._runnedTasks === taskGeneration) self.stop();
                };
                self._runningTasks++;
                self._busy = true;
                let taskPromise;
                try {
                    taskPromise = task(parameters);
                } catch (error) {
                    // Thrown synchronously (non-async task): handled like a rejection below
                    taskPromise = Promise.reject(error);
                }
                taskPromise.then(onEnd, (error) => {
                    // A failing task ends the service too, or it would stay running forever.
                    // The error is rethrown so it is still reported as an unhandled rejection.
                    onEnd();
                    throw error;
                });
            });
        };
    }

    /**
     * @private
     * @param {BackgroundTaskOptions} options
     */
    _normalizeOptions(options) {
        return {
            taskName: options.taskName + this._runnedTasks,
            taskTitle: options.taskTitle,
            taskDesc: options.taskDesc,
            taskIcon: { ...options.taskIcon },
            color: options.color || '#ffffff',
            linkingURI: options.linkingURI,
            progressBar: options.progressBar,
            foregroundServiceType: options.foregroundServiceType,
        };
    }

    /**
     * Stops the background task.
     *
     * @returns {Promise<void>}
     */
    async stop() {
        this._stopTask();
        await RNBackgroundActions.stop();
        this._isRunning = false;
        this._checkEnd();
    }

    /**
     * @private
     * Emits 'end' once the library is idle again: no service and no task function running.
     */
    _checkEnd() {
        if (!this._busy || this._isRunning || this._runningTasks > 0) return;
        this._busy = false;
        try {
            this.emit('end');
        } catch (error) {
            // A failing listener must not break stop() or the native event handlers:
            // report it as an unhandled rejection instead.
            Promise.reject(error);
        }
    }
}

const backgroundServer = new BackgroundServer();

export default backgroundServer;
