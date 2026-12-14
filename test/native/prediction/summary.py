"""Validate matched gesture pairs and estimate horizontal tracking at the next vsync."""

import json
import math
import sys
from bisect import bisect_left
from collections import defaultdict
from itertools import product
from pathlib import Path
from statistics import mean

COMPONENTS = ['MCarousel', 'MSwipeActions', 'MSwipeDeck', 'MToast']
PATHS = ['line', 'circle', 'zigzag', 'flick']


def position(samples, times, t):
    i = bisect_left(times, t)
    if i == 0:
        return samples[0][1]
    if i == len(times):
        return samples[-1][1]
    fraction = (t - times[i - 1]) / (times[i] - times[i - 1])
    return samples[i - 1][1] + fraction * (samples[i][1] - samples[i - 1][1])


def check_pairs(report):
    if not report.get('done') or len(report['output']) != 96:
        raise ValueError(report.get('error', 'Expected 96 completed contacts.'))
    pairs = defaultdict(dict)
    for t in report['output']:
        key = (t['name'], t['path'], t['round'])
        if not t['frames'] or not t['moves'] or len(t['releases']) != 1:
            raise ValueError(f'Missing drag for {key}')
        if bool(t['offsets']) != t['predict']:
            raise ValueError(f'Unexpected prediction calls for {key}')
        points = t['touches']
        if t['predict'] and [row[0] for row in points[1:-1]] != [row[0] for row in t['offsets']]:
            raise ValueError(f'Predictor did not observe every move for {key}')
        if len(t['moves']) != len(points) - 1:
            raise ValueError(f'Missing move callbacks for {key}')
        if t['path'] != 'flick' and abs(t['frames'][-1][1] - points[-1][1]) > .01:
            raise ValueError(f'View did not settle at the stopped input for {key}')
        pairs[key][t['predict']] = {
            'path': [(time - points[0][0], x, y) for time, x, y, _ in points],
            'finalX': round(t['finalX'], 2),
            'moves': [row[:2] for row in t['moves']],
            'releases': t['releases'],
            'events': t['events'],
            'attached': t['attached'],
        }
    for key in product(COMPONENTS, PATHS, range(1, 4)):
        off, on = pairs[key][False], pairs[key][True]
        for field in off:
            if off[field] != on[field]:
                raise ValueError(f'{field} differs for {key}')


def summarize(traces):
    errors, overshoot, late = [], [], []
    shifts = calls = changed = closer = 0
    for sample in traces:
        points = sample['touches']
        times = [row[0] for row in points]
        late.extend(row[3] - row[0] for row in points)
        frames = sample['frames']
        origin = frames[0][1]
        moving = False
        for time, translation, _ in frames:
            t = time + 1000 / sample['hz']
            if t < times[0] or t > times[-1]:
                continue
            x = translation - origin
            moving |= abs(x) > 0.5
            if not moving:
                continue
            speed = abs(position(points, times, t + 10) - position(points, times, t - 10)) / .02
            if speed >= 50:
                errors.append(abs(x - position(points, times, t)))
            if sample['path'] == 'zigzag':
                overshoot.append(max(-60 - x, x, 0))
            if sample['path'] == 'line' and t >= times[-2]:
                overshoot.append(max(-72 - x, 0))
        calls += len(sample['offsets'])
        # The initial drag callback is at DOWN. Compare each subsequent view
        # position with the real input one display interval after the event.
        for i, (x, _, px) in enumerate(sample['moves'][1:]):
            drawn = px / sample['density']
            offset = sample['offsets'][i][1] if sample['predict'] else 0
            if abs(drawn - x - offset) > .001:
                raise ValueError(f'Unexpected draw for {sample["name"]} at move {i}')
            changed += abs(drawn - x) > .001
            if abs(offset) > .001:
                shifts += 1
                target = position(points, times, times[i + 1] + 1000 / sample['hz'])
                closer += abs(drawn - target) < abs(x - target)
    errors.sort()
    return {
        'movingFrames': len(errors),
        'meanDp': round(mean(errors), 2),
        'p95Dp': round(errors[math.ceil(.95 * len(errors)) - 1], 2),
        'overshootDp': round(max(overshoot), 2) if overshoot else None,
        'calls': calls, 'nonzero': shifts, 'changed': changed, 'closer': closer,
        'meanDispatchDelayMs': round(mean(late), 2),
        'release': traces[0]['releases'][0],
        'events': traces[0]['events'],
        'attached': traces[0]['attached'],
    }


def main(path):
    report = json.loads(Path(path).read_text())
    check_pairs(report)
    results = []
    for name, path, predict in product(COMPONENTS, PATHS, [False, True]):
        cases = [t for t in report['output'] if (t['name'], t['path'], t['predict']) == (name, path, predict)]
        results.append(dict(name=name, path=path, predict=predict, **summarize(cases)))
    print(json.dumps(results, indent=2))


if __name__ == '__main__':
    main(sys.argv[1])
