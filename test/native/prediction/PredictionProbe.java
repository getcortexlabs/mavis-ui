package com.getcortexlabs.mavis.measure515;

import android.app.Activity;
import android.os.Handler;
import android.os.SystemClock;
import android.view.Choreographer;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.View;
import org.json.JSONArray;
import org.json.JSONObject;

/** Test-only. Dispatch to this catalog's own Activity, never to the system input manager. */
public final class PredictionProbe implements Choreographer.FrameCallback, Runnable {
    private final Activity app;
    private final View view;
    private final Handler main;
    private final Choreographer clock = Choreographer.getInstance();
    private final JSONArray frames = new JSONArray(), touches = new JSONArray();
    private final MotionEvent.PointerProperties pointer = new MotionEvent.PointerProperties();
    private final MotionEvent.PointerCoords point = new MotionEvent.PointerCoords();
    private final int[] location = new int[2];
    private final float density;
    private final float rate;
    private final String path;
    private final long down;
    private int frame;
    private boolean done;
    private String error;

    public PredictionProbe(Activity app, View view, String path, boolean toast) {
        this.app = app;
        this.view = view;
        this.path = path;
        main = new Handler(app.getMainLooper());
        density = view.getResources().getDisplayMetrics().density;
        rate = view.getDisplay().getRefreshRate();
        view.getLocationInWindow(location);
        location[0] += view.getWidth() / 2;
        // The text column is a ScrollView and consumes the initial contact.
        location[1] += toast ? Math.round(9 * density) : view.getHeight() / 2;
        pointer.id = 0;
        pointer.toolType = MotionEvent.TOOL_TYPE_FINGER;
        point.pressure = 1;
        point.size = 1;
        down = SystemClock.uptimeMillis() + 60;
        clock.postFrameCallback(this);
        main.postAtTime(this, down);
    }

    private static JSONArray row(double... samples) {
        JSONArray row = new JSONArray();
        for (double value : samples) row.put(Double.valueOf(value));
        return row;
    }

    @Override public void doFrame(long ns) {
        if (done) return;
        frames.put(row(ns/1e6, view.getTranslationX()/density, System.nanoTime()/1e6));
        clock.postFrameCallback(this);
    }

    @Override public void run() {
        if (!"com.getcortexlabs.mavis.measure515".equals(app.getPackageName()) ||
            !app.hasWindowFocus() || !view.hasWindowFocus() || !view.isAttachedToWindow()) {
            done = true;
            error = "Catalog lost focus or target detached";
            return;
        }
        // One horizontal degree of freedom on all four surfaces. Stay clear of the 96 dp action bound.
        int steps = path.equals("circle") ? 125 : path.equals("zigzag") ? 90 : path.equals("flick") ? 7 : 30;
        boolean up = frame > steps;
        int i = Math.min(frame,steps);
        double x, y = 0;
        if (path.equals("circle")) {
            x = -30 * Math.sin(i * Math.PI * 2 / steps);
            y = 30 * (1 - Math.cos(i * Math.PI * 2 / steps));
        } else if (path.equals("zigzag")) {
            int phase = i % 30;
            x = -6 * (phase <= 10 ? phase : phase <= 20 ? 20 - phase : 0);
        } else if (path.equals("flick")) {
            x = -6 * i;
        } else x = -2.4 * i;
        point.x = location[0] + (float)x*density;
        point.y = location[1] + (float)y*density;
        int action = frame == 0 ? MotionEvent.ACTION_DOWN : up ? MotionEvent.ACTION_UP : MotionEvent.ACTION_MOVE;
        long when = down + (up ? steps * 8L + (path.equals("flick") ? 8 : 160) : frame * 8L);
        MotionEvent input = MotionEvent.obtain(down, when, action, 1,
            new MotionEvent.PointerProperties[]{pointer}, new MotionEvent.PointerCoords[]{point},
            0, 0, 1, 1, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0);
        touches.put(row(when,x,y,System.nanoTime()/1e6));
        try { app.dispatchTouchEvent(input); }
        finally { input.recycle(); }
        if (up) done = true;
        else {
            frame++;
            main.postAtTime(this, down + Math.min(frame, steps)*8L +
                (frame > steps ? (path.equals("flick") ? 8 : 160) : 0));
        }
    }
    public boolean finished() { return done; }
    public String trace() throws Exception {
        if (error != null) throw new IllegalStateException(error);
        return new JSONObject().put("density", density).put("hz",rate).put("frames",frames)
            .put("touches",touches).toString();
    }
}
