---
title: Field
description: Shared gravity, haptics and device sensors on Web, iOS and Android.
---

# Field

One shared screen for physical motion. A ball falls under real gravity, bounces and can be redirected in the air without losing its speed, while its shadow follows a numeric value on the same physics. Three buttons ask for a tap in three weights and say exactly what the platform did with the request. A tile turns with rotation, slides with gravity and breathes with the gyroscope, with every sensor kind, its unit and its state listed honestly.

<a href="/playground/#/showcase/field?lang=en">Open Field</a> · [Requirements, units and limits](../guide/platform-motion#gravity-sensors-and-web-gallery)

- **Gravity** uses Jolt's finite compiler with pause, `progress`, stop, redirect, remount and reduced motion. The optional landing cue fires once per completed fall.
- **Haptics** return `native-impact`, `vibration` or `none` with `requested`, `disabled`, `blocked` or `unavailable`. A requested tap is never presented as felt.
- **Sensors** start only while bound, follow the screen's rotation and stay still where the device has no data. _Play a sample tilt_ replays synthetic samples and says so: the source reads _sample, not this device_.

Without sensors, as in most desktop browsers, the scene stays useful: gravity and the sample tilt still work and the sensor rows say which input is missing.

<<< @/../examples/catalog/shared/field/FieldScene.vue
