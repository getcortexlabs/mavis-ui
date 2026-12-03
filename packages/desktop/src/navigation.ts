import { isAppDestination, type NavigationOptions } from '@getcortexlabs/mavis-core'
import type { DesktopHost } from './host.js'

/** In-app destinations go to the application's navigation; anything else opens in the system. */
export async function navigate(host: DesktopHost, options: NavigationOptions) {
  if (options.href === undefined) return
  if (options.navigate) await options.navigate(options.href)
  else if (isAppDestination(options.href))
    throw new Error(
      `Provide navigation to createMavis() to open "${options.href}" from a desktop component.`,
    )
  else host.backend.open(options.href)
}
