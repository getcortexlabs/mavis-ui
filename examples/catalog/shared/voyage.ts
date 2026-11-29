import { shallowRef } from 'vue'
import type { SharedNavigationResult } from '@getcortexlabs/mavis-core/experimental'

export interface VoyageStop {
  id: string
  name: { en: string; pt: string }
  line: { en: string; pt: string }
  story: { en: string; pt: string }
  facts: { en: string; pt: string }[]
  sky: string
  ground: string
  sun: string
}

export const voyageStops: readonly VoyageStop[] = [
  {
    id: 'coast',
    name: { en: 'Quiet Coast', pt: 'Costa Serena' },
    line: { en: 'Salt air and a slow tide.', pt: 'Maresia e uma maré sem pressa.' },
    story: {
      en: 'A morning that starts with the sea and never asks you to hurry. Bring a book and stay until the light turns gold.',
      pt: 'Uma manhã que começa no mar e nunca pede pressa. Leve um livro e fique até a luz ficar dourada.',
    },
    facts: [
      { en: '3 days', pt: '3 dias' },
      { en: 'Coastline', pt: 'Litoral' },
      { en: 'Spring', pt: 'Primavera' },
    ],
    sky: '#F3D9C9',
    ground: '#4262C4',
    sun: '#FFF3DD',
  },
  {
    id: 'valley',
    name: { en: 'Misty Valley', pt: 'Vale das Brumas' },
    line: { en: 'Green hills, cool mornings.', pt: 'Colinas verdes, manhãs frescas.' },
    story: {
      en: 'Fog lifts from the hills by nine. Paths wind between farms, and every bend opens a new view.',
      pt: 'A neblina sobe das colinas às nove. As trilhas cortam fazendas, e cada curva abre uma vista nova.',
    },
    facts: [
      { en: '4 days', pt: '4 dias' },
      { en: 'Hiking', pt: 'Trilhas' },
      { en: 'Autumn', pt: 'Outono' },
    ],
    sky: '#DCE6DF',
    ground: '#3F6B57',
    sun: '#F7F1E3',
  },
  {
    id: 'dune',
    name: { en: 'Golden Dune', pt: 'Duna Dourada' },
    line: { en: 'Warm sand under wide skies.', pt: 'Areia morna sob um céu imenso.' },
    story: {
      en: 'Long shadows at sunset and a sky full of stars after dinner. The quiet here is part of the trip.',
      pt: 'Sombras longas no pôr do sol e um céu cheio de estrelas depois do jantar. O silêncio faz parte da viagem.',
    },
    facts: [
      { en: '2 days', pt: '2 dias' },
      { en: 'Desert', pt: 'Deserto' },
      { en: 'Winter', pt: 'Inverno' },
    ],
    sky: '#F6E3C3',
    ground: '#C9853F',
    sun: '#FFF6E6',
  },
]

export const voyageTag = (id: string) => `voyage-${id}`

/** The last flight's result, kept across both screens so it can be read after the route. */
export const lastVoyage = shallowRef<SharedNavigationResult>()
export const describeVoyage = (result: SharedNavigationResult | undefined) =>
  result
    ? [result.status, result.reason, result.committed ? 'committed' : 'not-committed']
        .filter(Boolean)
        .join(' · ')
    : 'idle'
