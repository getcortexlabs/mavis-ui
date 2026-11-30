"""Exercise the mounted postcard gallery with Android system taps and swipes.

Launch the native catalog at /showcase/postcards before running this check.
The captured JSON contains the actual bounds and enabled state from UI Automator.
"""

import argparse
import json
import re
import subprocess
import time
import xml.etree.ElementTree as ET


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("serial")
    scenario = parser.add_mutually_exclusive_group()
    scenario.add_argument("--resume", action="store_true", help="exercise a veto after returning from Home")
    scenario.add_argument("--centered", action="store_true", help="return with the photograph at its resting position")
    args = parser.parse_args()

    def adb(*command):
        return subprocess.check_output(["adb", "-s", args.serial, *map(str, command)])

    def snapshot():
        adb("shell", "rm", "-f", "/sdcard/mavis-postcards.xml")
        output = adb("shell", "uiautomator", "dump", "/sdcard/mavis-postcards.xml")
        if b"dumped to" not in output:
            return []
        return list(ET.fromstring(adb("shell", "cat", "/sdcard/mavis-postcards.xml")).iter("node"))

    def bounds(node):
        return list(map(int, re.findall(r"-?\d+", node.get("bounds"))))

    def lookup(labels, nodes, picture=False):
        matches = [n for n in nodes if any(n.get(key) in labels for key in ("content-desc", "text"))]
        if picture:
            matches = [n for n in matches if bounds(n)[3] - bounds(n)[1] > 180]
        return next(iter(matches), None)

    def wait(*labels, picture=False):
        deadline = time.monotonic() + 8
        while time.monotonic() < deadline:
            nodes = snapshot()
            found = lookup(labels, nodes, picture)
            if found is not None:
                return found
        visible = [n.get("content-desc") or n.get("text") for n in nodes]
        raise AssertionError(f"Missing {labels}. Visible labels {list(filter(None, visible))}")

    def tap(node):
        x1, y1, x2, y2 = bounds(node)
        adb("shell", "input", "tap", (x1 + x2) // 2, (y1 + y2) // 2)

    mountain = ("Above the clouds", "Acima das nuvens")
    back = ("Back to postcards", "Voltar aos cartões")
    veto = ("Keep this photo open", "Manter esta foto aberta")
    move = ("Move to end", "Mover para o fim")
    remove = ("Remove from collection", "Remover da coleção")
    fallback = ("Restore collection order", "Restaurar ordem da coleção")

    def pull_down():
        x1, y1, x2, y2 = bounds(wait(*mountain, picture=True))
        x = (x1 + x2) // 2
        start = (3 * y1 + y2) // 4
        adb("shell", "input", "swipe", x, start, x, start + (y2 - y1) // 3, "260")

    tap(wait(*mountain))
    if args.centered:
        tap(wait(*move))
        wait(*mountain, picture=True)
        tap(wait(*back))
        wait("Returned to the photograph", "Retorno à fotografia")
        print(json.dumps({"centeredReturn": True, "reorderedOrigin": bounds(wait(*mountain))}))
        return
    if args.resume:
        tap(wait(*veto))
        tap(wait(*move))
        adb("shell", "input", "keyevent", "KEYCODE_HOME")
        time.sleep(1)
        adb("shell", "am", "start", "-n",
            "com.getcortexlabs.mavis.catalog/com.tns.NativeScriptActivity")
        tap(wait(*back))
        wait(*back)
        if lookup(("The next return will keep this photo open.",
                   "O próximo retorno manterá a foto aberta."), snapshot()) is not None:
            raise AssertionError("The first return did not consume the application veto")
        tap(wait(*back))
        wait("Returned to the photograph", "Retorno à fotografia")
        print(json.dumps({"vetoAfterResume": True, "reorderedOrigin": bounds(wait(*mountain))}))
        return

    tap(wait(*veto))
    pull_down()
    wait(*back)
    tap(wait(*move))
    pull_down()
    wait("Returned to the photograph", "Retorno à fotografia")
    origin = wait(*mountain)
    origin_bounds = bounds(origin)
    tap(origin)
    tap(wait(*remove))
    pull_down()
    wait("Photo removed", "Foto removida")
    remaining = snapshot()
    if lookup(mountain, remaining) is not None:
        raise AssertionError("The removed photograph is still in the collection")
    control = lookup(fallback, remaining)
    if control is None or control.get("enabled") != "true":
        raise AssertionError("The collection fallback is unavailable")
    print(json.dumps({"vetoKeptDetail": True, "reorderedOrigin": origin_bounds,
                      "removedOrigin": True, "fallback": bounds(control)}))


if __name__ == "__main__":
    main()
