package dev.mavis.postcardreader;

import android.app.Instrumentation;
import android.app.UiAutomation;
import android.content.Context;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityManager;
import android.view.accessibility.AccessibilityNodeInfo;

/** Observe actual system reader focus without moving its cursor after the application returns. */
public class PostcardReader extends Instrumentation {
    private UiAutomation ui;

    @Override public void onCreate(Bundle arguments) {
        super.onCreate(arguments);
        start();
    }

    private static String label(AccessibilityNodeInfo node) {
        if (node == null) return "";
        CharSequence value = node.getContentDescription();
        if (value == null) value = node.getText();
        return value == null ? "" : value.toString();
    }

    private static AccessibilityNodeInfo find(AccessibilityNodeInfo node, String name) {
        if (node == null || label(node).equals(name)) return node;
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo result = find(node.getChild(i), name);
            if (result != null) return result;
        }
        return null;
    }

    private AccessibilityNodeInfo waitFor(String name) {
        long deadline = SystemClock.uptimeMillis() + 9000;
        while (SystemClock.uptimeMillis() < deadline) {
            AccessibilityNodeInfo node = find(ui.getRootInActiveWindow(), name);
            if (node != null) return node;
            SystemClock.sleep(120);
        }
        throw new AssertionError("Missing " + name);
    }

    private void activate(String name) {
        AccessibilityNodeInfo node = waitFor(name);
        while (node != null && !node.isClickable()) node = node.getParent();
        if (node == null || !node.performAction(AccessibilityNodeInfo.ACTION_CLICK)) {
            throw new AssertionError("Cannot activate " + name);
        }
        SystemClock.sleep(580);
    }

    private void checkReturn(String edit, String status, String expected) {
        activate("Above the clouds");
        activate(edit);
        activate("Back to postcards");
        waitFor(status);
        // The status is published when the row is realized. Reader focus follows the return
        // animation, and must then stay on the resolved semantic control.
        long deadline = SystemClock.uptimeMillis() + 3500;
        while (!expected.equals(label(ui.findFocus(AccessibilityNodeInfo.FOCUS_ACCESSIBILITY)))
                && SystemClock.uptimeMillis() < deadline) {
            SystemClock.sleep(50);
        }
        for (int sample = 0; sample < 20; sample++) {
            String actual = label(ui.findFocus(AccessibilityNodeInfo.FOCUS_ACCESSIBILITY));
            if (!expected.equals(actual)) {
                throw new AssertionError("After " + edit + ", focus was " + actual + " at sample " + sample);
            }
            SystemClock.sleep(100);
        }
    }

    @Override public void onStart() {
        Bundle report = new Bundle();
        try {
            ui = getUiAutomation(UiAutomation.FLAG_DONT_SUPPRESS_ACCESSIBILITY_SERVICES);
            AccessibilityManager reader = (AccessibilityManager) getContext().getSystemService(
                Context.ACCESSIBILITY_SERVICE);
            if (!reader.isTouchExplorationEnabled()) throw new AssertionError("Enable TalkBack first");
            checkReturn("Move to end", "Returned to the photograph", "Above the clouds");
            checkReturn("Remove from collection", "Photo removed", "Restore collection order");
            report.putString("result", "TalkBack kept the surviving card and the deletion fallback focused");
            finish(-1, report);
        } catch (Throwable failure) {
            report.putString("failure", failure.toString());
            finish(0, report);
        }
    }
}
