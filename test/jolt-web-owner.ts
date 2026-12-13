/** Lets a test owner fake a Jolt Web feature function with a method of the same name. */
export function ownerMethods<T extends Record<string, unknown>>(
  entry: T,
  names: readonly string[],
): T {
  const methods = Object.fromEntries(
    names.map((name) => {
      const feature = entry[name] as (owner: unknown, ...rest: unknown[]) => unknown
      return [
        name,
        (owner: Record<string, unknown> | undefined, ...rest: unknown[]) => {
          const method = owner?.[name]
          return typeof method === 'function' ? method.apply(owner, rest) : feature(owner, ...rest)
        },
      ]
    }),
  )
  return { ...entry, ...methods }
}
