package com.asterinet.react.bgactions;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;

import java.lang.ref.WeakReference;

@SuppressWarnings("WeakerAccess")
public class BackgroundActionsModule extends ReactContextBaseJavaModule {

    private static final String TAG = "RNBackgroundActions";

    private final ReactContext reactContext;

    // Lets RNBackgroundActionsTask emit events to JS on both architectures (ReactNativeHost
    // throws in the New Architecture). Weak, so a reloaded or destroyed context isn't kept alive.
    private static WeakReference<ReactApplicationContext> lastReactContext = new WeakReference<>(null);

    private Intent currentServiceIntent;

    public BackgroundActionsModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
        lastReactContext = new WeakReference<>(reactContext);
    }

    @Nullable
    static ReactContext getLastReactContext() {
        return lastReactContext.get();
    }

    @NonNull
    @Override
    public String getName() {
        return TAG;
    }

    @SuppressWarnings("unused")
    @ReactMethod
    public void start(@NonNull final ReadableMap options, @NonNull final Promise promise) {
        // A previous start still waiting for its service is superseded. That service is not
        // stopped here: stopping it before it called startForeground() can crash the app, so it
        // sees its stale token in onStartCommand and stops itself.
        final boolean previousWasPending = PendingStart.cancel("E_SUPERSEDED",
                "Another background task was started before this one was running");
        // Settled by RNBackgroundActionsTask once the service is (or failed to get) in the foreground
        final int token = PendingStart.begin(promise);
        try {
            // Stop any other intent
            if (currentServiceIntent != null && !previousWasPending) {
                reactContext.stopService(currentServiceIntent);
            }
            // Create the service
            currentServiceIntent = new Intent(reactContext, RNBackgroundActionsTask.class);
            // Get the task info from the options
            final BackgroundTaskOptions bgOptions = new BackgroundTaskOptions(reactContext, options);
            currentServiceIntent.putExtras(bgOptions.getExtras());
            currentServiceIntent.putExtra(PendingStart.EXTRA_TOKEN, token);
            currentServiceIntent.putExtra(PendingStart.EXTRA_SESSION, PendingStart.SESSION);
            // Start the task
            // startForegroundService on Android 8+ (API 26+), startService below
            ContextCompat.startForegroundService(reactContext, currentServiceIntent);
        } catch (Exception e) {
            // Android 12+: the usual way a start from the background is refused
            final boolean startNotAllowed = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                    && e instanceof android.app.ForegroundServiceStartNotAllowedException;
            PendingStart.reject(token, startNotAllowed ? "E_START_NOT_ALLOWED" : "E_START_FAILED", e);
        }
    }

    @SuppressWarnings("unused")
    @ReactMethod
    public void stop(@NonNull final Promise promise) {
        // A start still waiting for the service would otherwise never settle. As in start(), its
        // service isn't stopped here but stops itself when it sees its stale token.
        final boolean wasPending = PendingStart.cancel("E_STOPPED", "Background task stopped before it was running");
        if (currentServiceIntent != null && !wasPending) {
            reactContext.stopService(currentServiceIntent);
        }
        currentServiceIntent = null;
        promise.resolve(null);
    }

    @SuppressWarnings("unused")
    @ReactMethod
    public void updateNotification(@NonNull final ReadableMap options, @NonNull final Promise promise) {
        // Get the task info from the options
        try {
            final BackgroundTaskOptions bgOptions = new BackgroundTaskOptions(reactContext, options);
            final Notification notification = RNBackgroundActionsTask.buildNotification(reactContext, bgOptions);
            final NotificationManager notificationManager = (NotificationManager) reactContext.getSystemService(Context.NOTIFICATION_SERVICE);
            notificationManager.notify(RNBackgroundActionsTask.SERVICE_NOTIFICATION_ID, notification);
        } catch (Exception e) {
            promise.reject(e);
            return;
        }
        promise.resolve(null);
    }

    @SuppressWarnings("unused")
    @ReactMethod
    public void addListener(String eventName) {
        // Keep: Required for RN built in Event Emitter Calls.
    }

    @SuppressWarnings("unused")
    @ReactMethod
    public void removeListeners(Integer count) {
        // Keep: Required for RN built in Event Emitter Calls.
    }
}
