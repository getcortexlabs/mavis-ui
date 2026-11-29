const describe = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}` : String(error)

/** Keeps every cleanup failure, and names each one in the message developers see first. */
export function motionCleanupError(errors: readonly unknown[], message: string) {
  return new AggregateError(errors, `${message} ${errors.map(describe).join(' | ')}`)
}
