// Record the value returned by the platform via Jolt without calling the predictor twice.
module.exports = function observe(source) {
  if (!this.resourcePath.includes('@rafaelaugusto/jolt/')) return source
  const read = 'const offset = prediction.offset(motion);'
  if (!source.includes(read))
    throw Error('Review the Android prediction observation point in Jolt.')
  const ios = 'offset: () => ({ x: prediction.offsetX, y: prediction.offsetY }),'
  if (!source.includes(ios)) throw Error('Review the iOS prediction observation point in Jolt.')
  return source
    .replace(
      ios,
      `offset: () => {
    const x = prediction.offsetX, y = prediction.offsetY;
    globalThis.mavisTrace.offsets.push([CACurrentMediaTime(), x, y]);
    return { x, y };
  },`,
    )
    .replace(
      read,
      read +
        ' globalThis.mavisTrace.offsets.push([motion.getEventTime(), offset[0]/density, offset[1]/density]);',
    )
}
