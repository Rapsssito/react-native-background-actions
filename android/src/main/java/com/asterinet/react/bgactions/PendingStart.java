package com.asterinet.react.bgactions;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.facebook.react.bridge.Promise;

import java.util.Random;

/**
 * Holds the JS {@code start()} promise until {@link RNBackgroundActionsTask} knows whether the
 * service actually made it to the foreground. Only one start can be in flight at a time.
 * <p>
 * The service receives a token and this process' session id in its extras. A start from this
 * process whose token is no longer pending was superseded or stopped from JS: the service must
 * not run it. A start from another session is an intent redelivered by the system after the
 * process died: no promise waits for it.
 */
final class PendingStart {

    static final String EXTRA_TOKEN = "rnbaStartToken";
    static final String EXTRA_SESSION = "rnbaStartSession";

    /** Random per process, never 0 (the value read when the extra is missing). */
    static final long SESSION = new Random().nextLong() | 1L;

    private static int counter = 0;
    private static int pendingToken = -1;
    @Nullable
    private static Promise pendingPromise = null;

    private PendingStart() {
    }

    /**
     * Registers the promise of a new start, rejecting any start still waiting with
     * {@code E_SUPERSEDED}. Returns the token to pass to the service.
     */
    static synchronized int begin(@NonNull final Promise promise) {
        cancel("E_SUPERSEDED", "Another background task was started before this one was running");
        counter++;
        pendingToken = counter;
        pendingPromise = promise;
        return pendingToken;
    }

    /** Resolves the pending start if it matches {@code token}. Returns whether it matched. */
    static synchronized boolean resolve(final int token) {
        final Promise promise = take(token);
        if (promise == null) return false;
        promise.resolve(null);
        return true;
    }

    /** Rejects the pending start if it matches {@code token}. Returns whether it matched. */
    static synchronized boolean reject(final int token, @NonNull final String code, @NonNull final Throwable e) {
        final Promise promise = take(token);
        if (promise == null) return false;
        promise.reject(code, e.getMessage(), e);
        return true;
    }

    /** Rejects whatever start is pending. Returns whether one was pending. */
    static synchronized boolean cancel(@NonNull final String code, @NonNull final String message) {
        final Promise promise = pendingPromise;
        pendingToken = -1;
        pendingPromise = null;
        if (promise == null) return false;
        promise.reject(code, message);
        return true;
    }

    @Nullable
    private static Promise take(final int token) {
        if (token < 0 || token != pendingToken) return null;
        final Promise promise = pendingPromise;
        pendingToken = -1;
        pendingPromise = null;
        return promise;
    }
}
