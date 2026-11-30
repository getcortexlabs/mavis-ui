"""Check a continuous reversal and mid-contact resize on the Android catalog emulator.

Build the catalog with --env.identityCheck=sortable-list. See test/native-horizontal-sortable.md.
"""

import argparse
import io
import re
import struct
import subprocess
import time
import xml.etree.ElementTree as ET
import zipfile

PACKAGE = "com.getcortexlabs.mavis.catalog"


def scroll_position(window_dump):
    """Read the platform ViewHierarchyEncoder's scrolling:scrollX, including while held."""
    with zipfile.ZipFile(io.BytesIO(window_dump)) as windows:
        contents = windows.read(next(key for key in windows.namelist() if PACKAGE in key))
    stream = io.BytesIO(contents)

    def number(fmt):
        return struct.unpack(">" + fmt, stream.read(struct.calcsize(fmt)))[0]

    def value():
        kind = stream.read(1)
        if kind == b"R":
            return stream.read(number("H")).decode()
        if kind == b"M":
            properties = {}
            while (key := value()) != 0:
                properties[key] = value()
            return properties
        return number({b"S": "h", b"I": "i", b"B": "b", b"Z": "?", b"F": "f",
                       b"J": "q", b"D": "d"}[kind])

    views = []
    while stream.tell() < len(contents):
        item = value()
        if isinstance(item, dict):
            views.append(item)
    names = {name: key for key, name in views.pop().items()}

    def horizontal(view):
        if str(view.get(names["meta:__name__"], "")).endswith(".HorizontalScrollView"):
            return view[names["scrolling:scrollX"]], view[names["layout:width"]]
        for child in view.values():
            if isinstance(child, dict):
                position = horizontal(child)
                if position is not None:
                    return position
        return None

    for view in views:
        position = horizontal(view)
        if position is not None:
            return position
    raise AssertionError("The catalog has no native HorizontalScrollView")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("emulator", help="ADB serial of a dedicated portrait emulator")
    args = parser.parse_args()
    if not args.emulator.startswith("emulator-"):
        parser.error("This check changes and restores the emulator's display size.")
    bridge = ["adb", "-s", args.emulator]

    def adb(*command):
        return subprocess.check_output(bridge + list(map(str, command)))

    def tree():
        deadline = time.monotonic() + 12
        while time.monotonic() < deadline:
            result = adb("shell", "uiautomator", "dump", "/sdcard/mavis-sortable.xml")
            if b"dumped to" in result:
                return ET.fromstring(adb("shell", "cat", "/sdcard/mavis-sortable.xml"))
        raise AssertionError("No Android accessibility window became available")

    def label(node):
        return node.get("content-desc") or node.get("text") or ""

    def bounds(*prefixes):
        deadline = time.monotonic() + 10
        while time.monotonic() < deadline:
            nodes = list(tree().iter("node"))
            node = next((n for n in nodes if label(n).startswith(prefixes)), None)
            if node is not None:
                return list(map(int, re.findall(r"-?\d+", node.get("bounds"))))
        raise AssertionError(f"Missing {prefixes}. Visible labels: {[label(n) for n in nodes]}")

    def tap(rect):
        left, top, right, bottom = rect
        adb("shell", "input", "tap", (left + right) // 2, (top + bottom) // 2)

    def geometry():
        return bounds("Sunday playlist", "Playlist de domingo")

    def position():
        return scroll_position(adb("exec-out", "cmd", "window", "dump-visible-window-views"))

    def finger(*waypoints):
        left, top, right, bottom = bounds("Reorder: Morning light", "Reordenar: Morning light")
        arguments = [(left + right) // 2, (top + bottom) // 2, *waypoints]
        return subprocess.Popen(bridge + [
            "shell", "CLASSPATH=/data/local/tmp/mavis-sortable-edge.jar", "app_process",
            "/", "SortableEdgeInput", *map(str, arguments),
        ], stdout=subprocess.PIPE, text=True)

    def model(expected):
        # Scroll the outer page outside the horizontal list so the committed status becomes visible.
        keys = {"morning", "coast", "blue", "home"}
        for _ in range(4):
            labels = [label(node) for node in tree().iter("node")]
            current = next((name for name in labels if set(name.split(",")) == keys), None)
            if current is not None:
                assert current == expected, f"Expected {expected}, found {current}"
                return
            adb("shell", "input", "swipe", 440, 2040, 440, 1450, 380)
        raise AssertionError("The catalog's committed track order was not visible")

    def open_track():
        adb("shell", "am", "force-stop", PACKAGE)
        adb("shell", "am", "start", "-n", PACKAGE + "/com.tns.NativeScriptActivity")
        time.sleep(2)
        tap(bounds("Show horizontal tracks", "Mostrar faixas na horizontal"))
        return geometry()

    left, _, right, _ = open_track()
    initial, width = position()
    with finger(right - 12, 3800, left + 12, 3800) as contact:
        assert "HOLD 1" in contact.stdout.readline()
        time.sleep(2.8)
        far, _ = position()
        assert "HOLD 2" in contact.stdout.readline()
        time.sleep(2.8)
        near, _ = position()
        assert contact.wait() == 0
    assert far > initial + width and near < far - width, (initial, far, near, width)

    # A reversal may legitimately commit at its final slot. Start the separate resize case
    # with the initial controlled order to detect any stale commitment from its own contact.
    left, _, right, _ = open_track()
    size = adb("shell", "wm", "size").decode()
    override = re.search(r"Override size: (\d+x\d+)", size)
    active = re.findall(r"(\d+)x(\d+)", size)[-1]
    narrowed = f"{int(active[0]) - 150}x{int(active[1]) - 200}"
    try:
        with finger(right - 12, 4200) as contact:
            assert "HOLD 1" in contact.stdout.readline()
            time.sleep(0.4)
            assert position()[0] > 0, "Resize must interrupt active edge scrolling"
            adb("shell", "wm", "size", narrowed)
            time.sleep(0.9)
            _, resized = position()
            assert resized < width, (resized, width)
            assert contact.wait() == 0
        model("morning,coast,blue,home")
        left, top, right, bottom = geometry()
        y = (top + bottom) // 2
        for _ in range(4):
            adb("shell", "input", "swipe", left + 35, y, right - 35, y, 160)
        with finger(right - 12, 2300) as contact:
            assert contact.wait() == 0
        model("coast,blue,home,morning")
        print(f"One contact scrolled from {initial} to {far} and back to {near}. "
              f"Resize {width} to {resized} cancelled. The fresh contact committed.")
    finally:
        adb("shell", "wm", "size", override[1] if override else "reset")


if __name__ == "__main__":
    main()
