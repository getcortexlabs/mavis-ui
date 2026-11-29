import type { MotionOptions, MotionSensorSample } from '@getcortexlabs/mavis-core/experimental'

export const fieldLanding = 196

/** Without a velocity, a retarget keeps the signed speed the motion already has. */
export function fieldFall(velocity?: number): MotionOptions {
  return {
    type: 'gravity',
    acceleration: 1800,
    restitution: 0.55,
    ...(velocity === undefined ? {} : { velocity }),
  }
}

const turn = (degrees: number) => {
  const half = (degrees * Math.PI) / 360
  return [0, 0, Math.sin(half), Math.cos(half)]
}
const tilt = (degrees: number) => {
  const angle = (degrees * Math.PI) / 180
  return [-9.80665 * Math.sin(angle), -9.80665 * Math.cos(angle), 0]
}
const angles = [0, 35, 70, 40, -25, -55, -20, 0]

/** A short, explicitly synthetic tilt: rotation, downward gravity and angular velocity. */
export const fieldTilt: Record<'rotation' | 'gravity' | 'gyroscope', MotionSensorSample[]> = {
  rotation: angles.map((angle, index) => ({ time: index * 180, values: turn(angle) })),
  gravity: angles.map((angle, index) => ({ time: index * 180, values: tilt(angle / 1.6) })),
  gyroscope: angles.map((angle, index) => ({
    time: index * 180,
    values: [0, 0, index ? ((angle - angles[index - 1]!) * Math.PI) / 180 / 0.18 : 0],
  })),
}
