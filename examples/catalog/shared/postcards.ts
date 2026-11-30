import { nextTick } from 'vue'
import type {
  SharedNavigationEntry,
  SharedReturnContext,
} from '@getcortexlabs/mavis-core/experimental'
import type { createCatalog } from './context'
import { coast, lake, mountains } from './atlas/photos'

export const postcardPhotos: Record<string, { src: string; en: string; pt: string }> = {
  mountains: { src: mountains, en: 'Above the clouds', pt: 'Acima das nuvens' },
  lake: { src: lake, en: 'Still waters', pt: 'Águas tranquilas' },
  coast: { src: coast, en: 'The long way home', pt: 'O caminho mais bonito' },
}

export const postcardTag = (id: string) => 'postcard-' + id

type PostcardCollection = ReturnType<typeof createCatalog>['postcards']

export function allowsPostcardReturn(collection: PostcardCollection) {
  if (!collection.refuse.value) return true
  collection.refuse.value = false
  return false
}

export async function realizePostcard(
  collection: PostcardCollection,
  entry: SharedNavigationEntry,
  context: SharedReturnContext,
) {
  await nextTick()
  const list = collection.list.value
  if (!list || entry !== collection.entry.value) return false
  const found = await list.realizeKey(context)
  if (list === collection.list.value && entry === collection.entry.value)
    collection.result.value = found
      ? 'found'
      : collection.order.value.some((key) => key === context.key)
        ? 'unavailable'
        : 'missing'
  return found
}
