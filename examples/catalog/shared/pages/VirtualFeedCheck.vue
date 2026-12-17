<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { VirtualAlign, VirtualListHandle } from '@getcortexlabs/mavis-core'
import { cropQuadrants } from '../assets/crop-quadrants'

defineProps<{ mode?: string }>()

/** One post of a feed whose rows grow with their text, a picture and opened replies. */
interface Post {
  id: number
  author: string
  text: string
  /** Width over height, known only once the picture has loaded. */
  ratio?: number
  replies: readonly string[]
}

const authors = ['Ada', 'Grace', 'Alan', 'Barbara', 'Edsger', 'Margaret', 'Donald']
const sentences = [
  'Shipped the new build.',
  'The review notes are in the shared folder, with the open questions at the end.',
  'Lunch is moving to the terrace on Friday if the weather holds.',
  'Anyone else seeing the staging deploy take twice as long since this morning? The logs show the cache being rebuilt on every step.',
  'Thanks!',
]
const ratios = [4 / 3, 3 / 4, 16 / 9, 1]
function post(id: number): Post {
  const length = 1 + ((Math.abs(id) * 7) % 5)
  return {
    id,
    author: authors[Math.abs(id) % authors.length]!,
    text: Array.from({ length }, (_, index) => sentences[(Math.abs(id) + index) % 5]).join(' '),
    ratio:
      Math.abs(id) % 4 === 0 ? ratios[Math.floor(Math.abs(id) / 4) % ratios.length] : undefined,
    replies: Array.from({ length: 1 + (Math.abs(id) % 3) }, (_, index) => `Reply ${index + 1}`),
  }
}
const fresh = () => Array.from({ length: 10_000 }, (_, id) => post(id))

const list = ref<VirtualListHandle>()
const posts = ref<Post[]>(fresh())
// Everything a row shows besides the post itself belongs to the page, by key: a row that is
// recycled or realized again finds it here.
const loaded = reactive(new Set<number>())
const opened = reactive(new Set<number>())
const replies = reactive(new Map<number, string>())
const narrow = ref(false)
const large = ref(false)
const visible = ref(true)
const reached = ref('none')
let added = 0

function prepend(count: number) {
  posts.value = [...Array.from({ length: count }, () => post(-++added)), ...posts.value]
}
function rapid() {
  for (let step = 0; step < 10; step++) setTimeout(() => prepend(1), step * 30)
}
function reorderTop() {
  posts.value = [...posts.value.slice(0, 50).reverse(), ...posts.value.slice(50)]
}
function jump(key: number, align: VirtualAlign) {
  reached.value = `${key}:${align}:${list.value?.scrollToKey(key, { align }) ?? false}`
}
function toggle(id: number) {
  if (opened.has(id)) opened.delete(id)
  else opened.add(id)
}
function reset() {
  posts.value = fresh()
  loaded.clear()
  opened.clear()
  replies.clear()
  list.value?.scrollToIndex(0)
}
const state = computed(
  () =>
    `${posts.value.length}|${opened.size}|${loaded.size}|${reached.value}|${replies.get(7778) ?? ''}`,
)
</script>

<template>
  <MScreen>
    <MColumn padding="md" gap="sm">
      <MText text="Measured feed" variant="title" as="h1" />
      <MRow v-if="mode !== 'reader'" gap="sm" wrap>
        <MButton
          size="sm"
          variant="secondary"
          id="feed-prepend"
          text="Prepend 3"
          @click="prepend(3)"
        />
        <MButton
          size="sm"
          variant="secondary"
          id="feed-remove-top"
          text="Remove first 10"
          @click="posts = posts.slice(10)"
        />
        <MButton
          size="sm"
          variant="secondary"
          id="feed-reorder-top"
          text="Reverse first 50"
          @click="reorderTop"
        />
        <MButton
          size="sm"
          variant="secondary"
          id="feed-rapid"
          text="Rapid prepends"
          @click="rapid"
        />
        <MButton
          size="sm"
          variant="secondary"
          id="feed-filter"
          text="Hide every third"
          @click="posts = posts.filter((item) => item.id % 3 !== 0)"
        />
        <MButton
          size="sm"
          variant="secondary"
          id="feed-remove-anchor"
          text="Remove 7777"
          @click="posts = posts.filter((item) => item.id !== 7777)"
        />
        <MButton size="sm" variant="secondary" id="feed-reset" text="Reset" @click="reset" />
      </MRow>
      <MRow v-if="mode !== 'reader'" gap="sm" wrap>
        <MButton
          size="sm"
          variant="secondary"
          id="feed-jump-start"
          text="7777 at start"
          @click="jump(7777, 'start')"
        />
        <MButton
          size="sm"
          variant="secondary"
          id="feed-jump-center"
          text="7777 centred"
          @click="jump(7777, 'center')"
        />
        <MButton
          size="sm"
          variant="secondary"
          id="feed-jump-end"
          text="7777 at end"
          @click="jump(7777, 'end')"
        />
        <MButton
          size="sm"
          variant="secondary"
          id="feed-jump-missing"
          text="Missing key"
          @click="jump(-99_999, 'start')"
        />
        <MButton
          size="sm"
          variant="secondary"
          id="feed-narrow"
          :text="narrow ? 'Full width' : 'Narrow'"
          @click="narrow = !narrow"
        />
        <MButton
          size="sm"
          variant="secondary"
          id="feed-large"
          :text="large ? 'Regular text' : 'Larger text'"
          @click="large = !large"
        />
        <MButton
          size="sm"
          variant="secondary"
          id="feed-notices"
          text="Notices"
          @click="jump(9000, 'start')"
        />
        <MButton
          size="sm"
          variant="secondary"
          id="feed-hide"
          :text="visible ? 'Hide list' : 'Show list'"
          @click="visible = !visible"
        />
      </MRow>
      <MRow v-if="mode === 'reader'" gap="xs">
        <MButton id="reader-jump" size="sm" text="Jump to post 7777" @click="jump(7777, 'start')" />
        <MButton id="reader-edit" size="sm" text="Edit 7778" @click="jump(7778, 'start')" />
        <MButton id="reader-prepend" size="sm" text="Prepend 3" @click="prepend(3)" />
      </MRow>
      <MBox :width="narrow ? 280 : '100%'">
        <MVirtualList
          v-if="visible"
          id="virtual-feed"
          ref="list"
          :items="posts"
          itemKey="id"
          rowHeight="auto"
          :estimatedRowHeight="96"
          :height="400"
          label="Ten thousand posts"
        >
          <template #default="{ item }">
            <!-- A dense section forces reuse even when the native cache holds several tall posts. -->
            <MText
              v-if="item.id >= 9000 && item.id < 9030"
              :id="`feed-row-${item.id}`"
              :text="`Notice ${item.id}`"
              variant="caption"
            />
            <MColumn v-else :id="`feed-row-${item.id}`" paddingX="sm" paddingY="xs" gap="xs">
              <MText :text="`${item.author} · #${item.id}`" variant="caption" tone="muted" />
              <MText
                :id="`feed-text-${item.id}`"
                :text="item.text"
                :variant="large ? 'heading' : 'body'"
              />
              <MImage
                v-if="item.ratio"
                :id="`feed-picture-${item.id}`"
                :src="cropQuadrants"
                :alt="`Picture of post ${item.id}`"
                :aspectRatio="loaded.has(item.id) ? item.ratio : 4"
                @load="loaded.add(item.id)"
              />
              <MButton
                :id="`feed-expand-${item.id}`"
                variant="ghost"
                :text="opened.has(item.id) ? 'Hide replies' : `Show ${item.replies.length} replies`"
                @click="toggle(item.id)"
              />
              <MColumn v-if="opened.has(item.id)" gap="xs">
                <MText v-for="reply in item.replies" :key="reply" :text="reply" />
                <MInput
                  :id="`feed-reply-${item.id}`"
                  :label="`Reply to ${item.id}`"
                  :modelValue="replies.get(item.id) ?? ''"
                  @update:modelValue="(value: string) => replies.set(item.id, value)"
                />
              </MColumn>
            </MColumn>
          </template>
        </MVirtualList>
      </MBox>
      <MText id="virtual-feed-state" :text="state" variant="caption" />
    </MColumn>
  </MScreen>
</template>
