<script setup lang="ts">
import { computed, ref } from 'vue'
import type {
  AvatarMember,
  ChoiceValue,
  DataColumn,
  DonutSegment,
  KanbanCard,
  TimelineItem,
} from '@getcortexlabs/mavis-core'

const columns = [
  { id: 'ideas', title: 'Ideas' },
  { id: 'making', title: 'Making' },
  { id: 'done', title: 'Done' },
]
const startCards: KanbanCard[] = [
  { id: 'identity', column: 'ideas', title: 'Identity' },
  { id: 'editorial', column: 'ideas', title: 'Editorial' },
  { id: 'poster', column: 'ideas', title: 'Poster' },
  { id: 'web', column: 'making', title: 'Website' },
  { id: 'print', column: 'done', title: 'Print' },
]
const tableColumns: DataColumn[] = [
  { key: 'name', label: 'Collection', width: 180 },
  { key: 'members', label: 'Members', align: 'end', width: 120 },
]
const startRows = [
  { id: 'atlas', name: 'Atlas', members: 12 },
  { id: 'bloom', name: 'Bloom', members: 8 },
  { id: 'cove', name: 'Cove', members: 24 },
]
const startSteps: TimelineItem[] = [
  { key: 'brief', title: 'Brief', status: 'complete' },
  { key: 'draft', title: 'Draft', status: 'current' },
  { key: 'review', title: 'Review', status: 'upcoming' },
]
const startTiles = [
  { id: 'north', estimatedHeight: 120 },
  { id: 'south', estimatedHeight: 80 },
  { id: 'east', estimatedHeight: 100 },
  { id: 'west', estimatedHeight: 140 },
]
const startTracks = [
  { id: 'morning', title: 'Morning light' },
  { id: 'coast', title: 'Coast to coast' },
  { id: 'blue', title: 'Blue hour' },
]
const kit = [
  { value: 'camera', label: 'Camera' },
  { value: 'notebook', label: 'Notebook' },
  { value: 'compass', label: 'Compass' },
]
const startMembers: AvatarMember[] = [
  { id: 'marina', name: 'Marina Costa' },
  { id: 'aya', name: 'Aya Mori' },
  { id: 'luis', name: 'Luís Reis' },
]
const startSegments: DonutSegment[] = [
  { id: 'design', label: 'Design', value: 12 },
  { id: 'research', label: 'Research', value: 8 },
  { id: 'writing', label: 'Writing', value: 6 },
]
const nodes = [
  {
    id: 'studio',
    label: 'Studio',
    selectable: false,
    children: [
      { id: 'lettering', label: 'Lettering' },
      { id: 'color', label: 'Color' },
    ],
  },
  { id: 'archive', label: 'Archive' },
]

const cards = ref<KanbanCard[]>([]),
  rows = ref(startRows),
  loading = ref(false),
  steps = ref(startSteps),
  tiles = ref(startTiles),
  tracks = ref(startTracks),
  packed = ref<ChoiceValue[]>([]),
  members = ref(startMembers),
  segments = ref(startSegments),
  expanded = ref<string[]>(['studio']),
  chosen = ref<string[]>([]),
  moves = ref(0),
  animated = ref(true)
function reset() {
  cards.value = startCards.map((card) => ({ ...card }))
  rows.value = startRows
  loading.value = false
  steps.value = startSteps
  tiles.value = startTiles
  tracks.value = startTracks
  packed.value = []
  members.value = startMembers
  segments.value = startSegments
  expanded.value = ['studio']
  moves.value = 0
}
reset()
const order = computed(() => cards.value.map((card) => card.id + ':' + card.column).join(','))
</script>

<template>
  <MScreen scroll>
    <MColumn padding="lg" gap="lg">
      <MRow gap="sm" wrap>
        <MButton id="removal-reset" text="Reset" variant="secondary" @click="reset" />
        <MSwitch v-model="animated" label="Animate" />
      </MRow>

      <MRow gap="sm" wrap>
        <MButton
          id="removal-card"
          text="Remove card"
          variant="ghost"
          @click="cards = cards.filter((card) => card.id !== 'identity')"
        />
        <MButton
          id="removal-move"
          text="Move from outside"
          variant="ghost"
          @click="
            cards = [
              ...cards.filter((card) => card.id !== 'editorial'),
              { id: 'editorial', column: 'making', title: 'Editorial' },
            ]
          "
        />
        <MButton
          id="removal-recreate"
          text="Recreate data"
          variant="ghost"
          @click="cards = cards.map((card) => ({ ...card }))"
        />
      </MRow>
      <MKanban
        id="removal-kanban"
        v-model="cards"
        :columns="columns"
        :animated="animated"
        label="Removal board"
        @move="moves++"
      />
      <MText id="removal-order" :text="order" variant="caption" />
      <MText id="removal-moves" :text="String(moves)" variant="caption" />

      <MRow gap="sm" wrap>
        <MButton
          id="removal-row"
          text="Remove row"
          variant="ghost"
          @click="rows = rows.filter((row) => row.id !== 'atlas')"
        />
        <MButton id="removal-rows" text="Remove all rows" variant="ghost" @click="rows = []" />
        <MButton
          id="removal-loading"
          text="Toggle loading"
          variant="ghost"
          @click="loading = !loading"
        />
      </MRow>
      <MDataTable
        id="removal-table"
        label="Collections"
        :items="rows"
        :columns="tableColumns"
        :loading="loading"
      />

      <MButton
        id="removal-step"
        text="Remove step"
        variant="ghost"
        @click="steps = steps.filter((step) => step.key !== 'brief')"
      />
      <MTimeline id="removal-timeline" :items="steps" label="Steps" />

      <MButton
        id="removal-tile"
        text="Remove tile"
        variant="ghost"
        @click="tiles = tiles.filter((tile) => tile.id !== 'north')"
      />
      <MMasonry
        id="removal-masonry"
        :items="tiles"
        :columns="2"
        :minColumnWidth="120"
        :animated="animated"
        label="Tiles"
      >
        <template #item="{ item }">
          <MCard :id="'removal-tile-' + item.id" padding="md">
            <MBox :height="(item.estimatedHeight ?? 100) - 32"><MText :text="item.id" /></MBox>
          </MCard>
        </template>
      </MMasonry>

      <MButton
        id="removal-track"
        text="Remove track"
        variant="ghost"
        @click="tracks = tracks.filter((track) => track.id !== 'morning')"
      />
      <MSortableList
        id="removal-sortable"
        v-model="tracks"
        label="Tracks"
        :itemLabel="(item) => item.title"
        :height="240"
      >
        <template #default="{ item }"><MText :text="item.title" /></template>
      </MSortableList>

      <MRow gap="sm" wrap>
        <MButton
          id="removal-pack"
          text="Pack camera"
          variant="ghost"
          @click="packed = packed.includes('camera') ? packed : [...packed, 'camera']"
        />
        <MButton
          id="removal-unpack"
          text="Unpack camera"
          variant="ghost"
          @click="packed = packed.filter((value) => value !== 'camera')"
        />
      </MRow>
      <MTransferList
        id="removal-transfer"
        v-model="packed"
        :options="kit"
        :animated="animated"
        label="Kit"
        availableLabel="Shelf"
        selectedLabel="Bag"
        searchLabel="Filter"
        addLabel="Pack selected"
        removeLabel="Leave selected"
      />

      <MRow gap="sm" wrap>
        <MButton
          id="removal-member"
          text="Remove member"
          variant="ghost"
          @click="members = members.filter((member) => member.id !== 'aya')"
        />
        <MButton
          id="removal-guest"
          text="Add guest"
          variant="ghost"
          @click="members = [...members, { id: 'guest', name: 'Guest Star' }]"
        />
      </MRow>
      <MAvatarGroup id="removal-avatars" :members="members" :maxVisible="4" size="lg" />

      <MButton
        id="removal-segment"
        text="Remove segment"
        variant="ghost"
        @click="segments = segments.filter((segment) => segment.id !== 'research')"
      />
      <MDonutChart
        id="removal-donut"
        :segments="segments"
        :animated="animated"
        label="Hours"
        totalLabel="Hours"
        emptyLabel="Nothing yet"
      />

      <MButton
        id="removal-collapse"
        text="Collapse studio"
        variant="ghost"
        @click="expanded = expanded.length ? [] : ['studio']"
      />
      <MTreeSelect
        id="removal-tree"
        v-model="chosen"
        v-model:expanded="expanded"
        :nodes="nodes"
        :animated="animated"
        label="Topic"
      />
    </MColumn>
  </MScreen>
</template>
