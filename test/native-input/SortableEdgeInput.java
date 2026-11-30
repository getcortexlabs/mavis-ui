import android.os.Looper;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.InputEvent;
import android.view.MotionEvent;
import java.lang.reflect.Method;

/** Inject one admitted finger contact, holding at each independently supplied position. */
public final class SortableEdgeInput {
    private static Object manager;
    private static Method inject;
    private static long down;
    private static float y;
    private static void event(int action, float x) throws Exception {
        MotionEvent sample = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, x, y, 0);
        sample.setSource(InputDevice.SOURCE_TOUCHSCREEN);
        try {
            if (!(Boolean) inject.invoke(manager, sample, 2)) {
                throw new IllegalStateException("Touch injection failed");
            }
        } finally {
            sample.recycle();
        }
    }
    public static void main(String[] args) throws Exception {
        Looper.prepareMainLooper();
        Class<?> type = Class.forName("android.hardware.input.InputManagerGlobal");
        manager = type.getMethod("getInstance").invoke(null);
        inject = type.getMethod("injectInputEvent", InputEvent.class, int.class);
        float x = Float.parseFloat(args[0]);
        y = Float.parseFloat(args[1]);
        down = SystemClock.uptimeMillis();
        event(MotionEvent.ACTION_DOWN, x);
        SystemClock.sleep(680);
        for (int i = 2; i < args.length; i += 2) {
            float next = Float.parseFloat(args[i]);
            for (int step = 1; step <= 20; step++) {
                event(MotionEvent.ACTION_MOVE, x + (next - x) * step / 20);
                SystemClock.sleep(15);
            }
            x = next;
            System.out.println("HOLD " + (i / 2));
            System.out.flush();
            SystemClock.sleep(Integer.parseInt(args[i + 1]));
        }
        event(MotionEvent.ACTION_UP, x);
    }
}
