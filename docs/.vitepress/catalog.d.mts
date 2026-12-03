export const releaseVersion: string
export const componentCategories: {
  name: [string, string]
  items: [string, string, string, string][]
}[]
export const componentUpdates: Record<string, 'new' | 'updated'>
export function statusLabel(id: string, pt?: boolean): string
export function statusDescription(id: string, pt?: boolean): string
export const guideUpdates: Record<string, 'new' | 'updated'>
export const upcomingGuides: string[]
export function guideStatus(
  id: string,
  pt?: boolean,
): { status: 'new' | 'updated'; label: string; description: string } | undefined
