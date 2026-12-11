/** 章節對應的 Material Design Icons */
const ICONS: Record<string, string> = {
  '01': 'mdi-calendar-check',
  '02': 'mdi-account-voice',
  '03': 'mdi-numeric',
  '04': 'mdi-account-group',
  '05': 'mdi-map-marker-multiple',
  '06': 'mdi-run',
  '07': 'mdi-link-variant',
  '08': 'mdi-format-color-text',
  '09': 'mdi-swap-horizontal-bold',
  '10': 'mdi-puzzle-outline',
  '11': 'mdi-airplane',
  '12': 'mdi-bed',
  '13': 'mdi-shopping',
  '14': 'mdi-silverware-fork-knife',
  '15': 'mdi-flag-checkered',
}

export function chapterIcon(slug: string): string {
  return ICONS[slug.slice(0, 2)] ?? 'mdi-book-alphabet'
}

export function chapterLabel(order: number | null): string {
  return order == null ? '附錄' : String(order).padStart(2, '0')
}

export type Track = 'basics' | 'vocab' | 'grammar' | 'travel' | 'review' | 'appendix'

/** 章節所屬學習軌 */
export function chapterTrack(order: number | null): Track {
  if (order == null) return 'appendix'
  if (order <= 2) return 'basics'
  if (order <= 6) return 'vocab'
  if (order <= 10) return 'grammar'
  if (order <= 14) return 'travel'
  return 'review'
}

export const TRACK_LABEL: Record<Track, string> = {
  basics: '入門',
  vocab: '單字軌',
  grammar: '文法・句型軌',
  travel: '旅遊會話軌（住宿・購物）',
  review: '考前衝刺',
  appendix: '附錄',
}

export const TRACK_ICON: Record<Track, string> = {
  basics: 'mdi-flag-outline',
  vocab: 'mdi-cards-outline',
  grammar: 'mdi-format-letter-case',
  travel: 'mdi-airplane-takeoff',
  review: 'mdi-flag-checkered',
  appendix: 'mdi-book-alphabet',
}

export const TRACK_ORDER: Track[] = ['basics', 'vocab', 'grammar', 'travel', 'review', 'appendix']
