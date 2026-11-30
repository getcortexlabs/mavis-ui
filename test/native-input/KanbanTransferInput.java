import android.os.Looper;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.InputEvent;
import android.view.MotionEvent;
import java.lang.reflect.Method;

/** OS-dispatched touchscreen contact for the Android catalog's stationary edge hold. */
public class KanbanTransferInput {
    public static void main(String[] args) throws Exception {
        Looper.prepareMainLooper();
        Class<?> manager = Class.forName("android.hardware.input.InputManagerGlobal");
        Object input = manager.getMethod("getInstance").invoke(null);
        Method inject = manager.getMethod("injectInputEvent", InputEvent.class, int.class);
        float x = Float.parseFloat(args[0]), from = Float.parseFloat(args[1]), to = Float.parseFloat(args[2]);
        long down = SystemClock.uptimeMillis();
        send(input, inject, down, MotionEvent.ACTION_DOWN, x, from);
        SystemClock.sleep(400);
        for (int i = 1; i <= 32; i++) {
            send(input, inject, down, MotionEvent.ACTION_MOVE, x, from + (to - from) * i / 32);
            SystemClock.sleep(20);
        }
        SystemClock.sleep(2250);
        send(input, inject, down, MotionEvent.ACTION_UP, x, to);
    }

    private static void send(Object input, Method inject, long down, int action, float x, float y) throws Exception {
        MotionEvent event = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, x, y, 0);
        event.setSource(InputDevice.SOURCE_TOUCHSCREEN);
        try {
            if (!(Boolean)inject.invoke(input, event, 2)) throw new IllegalStateException("Event injection failed.");
        } finally {
            event.recycle();
        }
    }
}
