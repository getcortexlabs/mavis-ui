"""Review hand-drawn passes separately. Human input is never pairwise identical."""

import json
import math
import sys
from itertools import product
from pathlib import Path
from statistics import mean, median

from summary import COMPONENTS, PATHS, position


def describe(t):
    if 'maximumFramesPerSecond' not in t:
        raise ValueError('Expected the iPhone display link trace')
    points = sorted(t['touches'], key=lambda row: row[0])
    times = [row[0] for row in points]
    samples = [row for row in points if row[3] == 1]
    if not samples:
        raise ValueError('Missing move samples')
    # Older traces did not identify the final sample of each UIKit event.
    events = [row for row in samples if row[7]] if all(len(row) >= 8 for row in samples) else []
    predicted = sum(row[4] is not None for row in events)
    nonzero = sum(abs(row[1]) > .001 for row in t['offsets'])
    # Newer Jolt traces append callback time to the original four fields.
    frames = [(f[1], f[2]) for f in t['frames'] if times[0] <= f[1] <= times[-1]]
    if not frames or not t['moves'] or len(t['releases']) != 1:
        raise ValueError('Missing input, display frames or release')
    intervals = [b[0] - a[0] for a, b in zip(frames, frames[1:]) if b[0] > a[0]]
    if bool(t['offsets']) != t['predict']:
        raise ValueError('Unexpected number of Jolt predictor calls')
    # For an unconstrained horizontal drag beginning at zero, the release
    # position excludes travel before pan recognition. Discard bounded passes.
    start = points[0][1]
    origin = points[-1][1] - t['releases'][0][0]
    errors, raw = [], []
    moving = False
    for time, x in frames:
        moving |= abs(x) > .5
        speed = abs(position(points, times, time + .01) - position(points, times, time - .01)) / .02
        if not moving or speed < 50:
            continue
        finger = position(points, times, time)
        raw.append(abs(x - (finger - start)))
        errors.append(abs(x - (finger - origin)))
    errors.sort()
    raw.sort()
    xs = [row[1] for row in points]
    turns = []
    if t['path'] == 'zigzag':
        # Collect distinct leftward turns with at least 20 pt of travel
        # on either side. Review the identified turns against the raw trace.
        for i in range(1, len(points) - 1):
            time, x = times[i], xs[i]
            left = [p for at, p in zip(times, xs) if time - .15 <= at < time]
            right = [p for at, p in zip(times, xs) if time < at <= time + .15]
            if not left or not right or min(left + right) < x or min(max(left), max(right)) - x < 20:
                continue
            if turns and time - turns[-1][0] < .15:
                continue
            nearby = [drawn for target, drawn in frames if abs(time - target) < .08]
            if nearby:
                turns.append((time, round(max(0, x - origin - min(nearby)), 2)))
    stop = None
    if t['path'] == 'line':
        held = [x for time, x in frames if time >= times[-1] - .16]
        if held:
            stop = round(max(0, points[-1][1] - origin - min(held)), 2)
    return {
        'maximumFramesPerSecond': t['maximumFramesPerSecond'],
        'medianTargetIntervalMs': round(1000 * median(intervals), 2) if intervals else None,
        'stopOvershootPt': stop,
        'durationMs': round(1000 * (times[-1] - times[0])),
        'travelPt': round(sum(abs(x - y) for x, y in zip(xs, xs[1:])), 2),
        'movingFrames': len(errors),
        'meanRawPt': round(mean(raw), 2) if raw else None,
        'p95RawPt': round(raw[math.ceil(.95 * len(raw)) - 1], 2) if raw else None,
        'recognitionOffsetPt': round(origin - start, 2),
        'meanAdjustedPt': round(mean(errors), 2) if errors else None,
        'p95AdjustedPt': round(errors[math.ceil(.95 * len(errors)) - 1], 2) if errors else None,
        'leftTurnOvershootPt': [value for _, value in turns],
        'moveSamples': len(samples),
        'samplesWithPrediction': sum(row[4] is not None for row in samples),
        'moveEvents': len(events) or None,
        'eventsWithPrediction': predicted if events else None,
        'predictedEventFraction': predicted / len(events) if events else None,
        'joltCalls': len(t['offsets']),
        'nonzeroX': nonzero,
        'nonzeroXFraction': nonzero / len(t['offsets']) if t['offsets'] else None,
        'release': t['releases'][0],
        'events': t['events'],
        'attached': t['attached'],
    }


def main(path):
    report = json.loads(Path(path).read_text())
    cases = report['output']
    fields = ['name', 'path', 'round', 'predict']
    expected = set(product(COMPONENTS, PATHS, range(1, 4), [False, True]))
    if (not report.get('done') or len(cases) != len(expected)
            or {tuple(t[key] for key in fields) for t in cases} != expected):
        raise ValueError(report.get('error', 'Expected 96 hand-drawn gestures'))
    results = [{**{key: t[key] for key in fields}, **describe(t)} for t in cases]
    print(json.dumps(results, indent=2))


if __name__ == '__main__':
    main(sys.argv[1])
