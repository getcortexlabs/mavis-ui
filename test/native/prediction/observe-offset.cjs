// Record the value returned by AndroidX via Jolt without calling the predictor twice.
module.exports = function observe(source) {
  if (!this.resourcePath.includes('@rafaelaugusto/jolt/')) return source
  const read = 'const offset = prediction.offset(motion);'
  if (!source.includes(read))
    throw Error('Review the Android prediction observation point in Jolt.')
  return source.replace(
    read,
    read +
      ' globalThis.mavisTrace.offsets.push([motion.getEventTime(), offset[0]/density, offset[1]/density]);',
  )
}
