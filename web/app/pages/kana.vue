<script setup lang="ts">
import type { Kana } from '~/utils/kana'

const { speak, rate, hasJapaneseVoice, supported } = useSpeakWords()

type Script = 'both' | 'hira' | 'kata'
const script = ref<Script>('both')
const showRomaji = ref(true)
const playing = ref('')

function say(text: string) {
  playing.value = text
  speak(text)
  setTimeout(() => {
    if (playing.value === text) playing.value = ''
  }, 700)
}

/** 依序唸一整行（每字間隔） */
function sayRow(cells: (Kana | null)[]) {
  const text = cells
    .filter((c): c is Kana => !!c)
    .map((c) => c[0])
    .join('、')
  speak(text)
}

const voiceOk = ref(true)
onMounted(() => {
  if (!supported()) return (voiceOk.value = false)
  // 語音清單可能延遲載入
  const check = () => (voiceOk.value = hasJapaneseVoice())
  check()
  window.speechSynthesis.addEventListener?.('voiceschanged', check)
})

// ===== 認字小測驗 =====
const pool = computed(() => KANA_TABLES.flatMap((t) => t.rows.flatMap((r) => r.cells.filter((c): c is Kana => !!c))))
const quizScript = ref<'hira' | 'kata'>('hira')
const current = ref<Kana | null>(null)
const choices = ref<string[]>([])
const picked = ref('')
const stat = reactive({ right: 0, total: 0 })

function shuffle<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
function nextQuestion() {
  const all = pool.value
  const q = all[Math.floor(Math.random() * all.length)]
  const wrong = shuffle([...new Set(all.map((c) => c[2]).filter((r) => r !== q[2]))]).slice(0, 3)
  current.value = q
  choices.value = shuffle([q[2], ...wrong])
  picked.value = ''
}
function pick(r: string) {
  if (picked.value || !current.value) return
  picked.value = r
  stat.total++
  if (r === current.value[2]) stat.right++
  say(current.value[0])
}
onMounted(nextQuestion)

useHead({ title: '50 音表｜JLPT N5 Mindset' })
</script>

<template>
  <v-container class="page py-6">
    <div class="exam-wrap kana-page">
      <header class="mb-4">
        <v-chip size="small" color="primary" variant="tonal" prepend-icon="mdi-syllabary-hiragana" class="mb-3">第一步</v-chip>
        <h1 class="chapter-title">50 音表</h1>
        <p class="text-body-large text-medium-emphasis mt-2">
          點任何一格就會唸出聲音；點行名旁的 <v-icon icon="mdi-play-circle" size="18" /> 可以整行連續播放。平假名用在一般文字，片假名用在外來語（コーヒー、ホテル…）。
        </p>
      </header>

      <v-alert v-if="!voiceOk" type="warning" variant="tonal" rounded="lg" class="mb-4">
        這個瀏覽器找不到日文語音。Windows 請到「設定 → 時間與語言 → 語音 → 新增語音」安裝「日本語」，或改用 Chrome / Edge 開啟。
      </v-alert>

      <v-sheet color="surface-container" rounded="xl" class="pa-3 mb-6 d-flex flex-wrap align-center ga-3 kana-toolbar">
        <v-btn-toggle v-model="script" mandatory color="primary" variant="outlined" density="comfortable" rounded="lg">
          <v-btn value="both">兩者</v-btn>
          <v-btn value="hira">平假名</v-btn>
          <v-btn value="kata">片假名</v-btn>
        </v-btn-toggle>
        <v-switch v-model="showRomaji" label="顯示拼音" color="primary" density="compact" hide-details inset />
        <div class="d-flex align-center ga-2" style="min-width: 220px">
          <v-icon icon="mdi-speedometer-slow" size="20" />
          <v-slider v-model="rate" :min="0.5" :max="1.2" :step="0.05" hide-details density="compact" color="primary" />
          <span class="text-caption text-medium-emphasis" style="width: 3em">{{ rate.toFixed(2) }}x</span>
        </div>
      </v-sheet>

      <section v-for="t in KANA_TABLES" :id="t.id" :key="t.id" class="mb-8">
        <h2 class="section-title">{{ t.title }}</h2>
        <p class="text-body-medium text-medium-emphasis mb-3">{{ t.desc }}</p>
        <div class="kana-grid" :style="{ '--cols': t.cols.length }">
          <div class="kana-head" />
          <div v-for="c in t.cols" :key="c" class="kana-head">{{ c }}</div>
          <template v-for="r in t.rows" :key="r.label">
            <button type="button" class="kana-row-label" :aria-label="`播放${r.label}`" @click="sayRow(r.cells)">
              <span lang="ja">{{ r.label }}</span>
              <span class="mdi mdi-play-circle" />
            </button>
            <template v-for="(c, i) in r.cells" :key="i">
              <button
                v-if="c"
                type="button"
                class="kana-cell"
                :class="{ playing: playing === c[0] }"
                :aria-label="`唸出 ${c[0]}`"
                @click="say(c[0])"
              >
                <span v-if="script !== 'kata'" class="kana-main" lang="ja">{{ c[0] }}</span>
                <span v-if="script !== 'hira'" :class="script === 'kata' ? 'kana-main' : 'kana-sub'" lang="ja">{{ c[1] }}</span>
                <span v-if="showRomaji" class="kana-romaji">{{ c[2] }}</span>
              </button>
              <div v-else class="kana-cell is-empty" />
            </template>
          </template>
        </div>
      </section>

      <section id="special" class="mb-8">
        <h2 class="section-title">特殊音：促音・長音・撥音</h2>
        <v-row dense>
          <v-col v-for="s in SPECIAL_SOUNDS" :key="s.title" cols="12" md="6">
            <v-card color="surface-container" rounded="xl" flat class="pa-4 h-100">
              <div class="text-title-medium font-weight-medium mb-1">{{ s.title }}</div>
              <div class="text-body-medium text-medium-emphasis mb-3">{{ s.desc }}</div>
              <div v-for="e in s.examples" :key="e[0]" class="special-row">
                <button type="button" class="special-btn" :aria-label="`唸出 ${e[0]}`" @click="say(e[0])">
                  <span class="mdi mdi-volume-high" />
                </button>
                <span lang="ja" class="special-kana">{{ e[0] }}</span>
                <span v-if="e[1] !== e[0]" lang="ja" class="text-medium-emphasis">（{{ e[1] }}）</span>
                <v-spacer />
                <span class="text-body-medium">{{ e[2] }}</span>
              </div>
            </v-card>
          </v-col>
        </v-row>
      </section>

      <section id="quiz" class="mb-8">
        <h2 class="section-title">認字小測驗</h2>
        <v-card color="surface-container" rounded="xl" flat class="pa-6 text-center">
          <div class="d-flex justify-center mb-4">
            <v-btn-toggle v-model="quizScript" mandatory color="primary" variant="outlined" density="compact" rounded="lg">
              <v-btn value="hira">平假名</v-btn>
              <v-btn value="kata">片假名</v-btn>
            </v-btn-toggle>
          </div>
          <div v-if="current" class="quiz-kana" lang="ja">{{ quizScript === 'hira' ? current[0] : current[1] }}</div>
          <div class="d-flex justify-center flex-wrap ga-3 my-4">
            <v-btn
              v-for="c in choices"
              :key="c"
              size="large"
              min-width="96"
              rounded="lg"
              :color="picked ? (c === current?.[2] ? 'success' : c === picked ? 'error' : undefined) : undefined"
              :variant="picked && (c === current?.[2] || c === picked) ? 'flat' : 'outlined'"
              @click="pick(c)"
            >
              {{ c }}
            </v-btn>
          </div>
          <div class="d-flex justify-center align-center ga-4">
            <span class="text-body-medium text-medium-emphasis">答對 {{ stat.right }} / {{ stat.total }}</span>
            <v-btn color="primary" variant="tonal" rounded="lg" append-icon="mdi-arrow-right" @click="nextQuestion">下一題</v-btn>
          </div>
        </v-card>
      </section>

      <v-card to="/chapters/01-exam-overview" variant="outlined" rounded="xl" class="nav-card pa-4 text-right">
        <div class="text-caption text-medium-emphasis">下一步 <v-icon icon="mdi-arrow-right" size="14" /></div>
        <div class="text-title-medium">JLPT N5 考試全攻略</div>
      </v-card>
    </div>
  </v-container>
</template>

<style scoped lang="scss">
.kana-grid {
  display: grid;
  grid-template-columns: 64px repeat(var(--cols), minmax(0, 1fr));
  gap: 6px;
}
.kana-head {
  text-align: center;
  font-size: 0.8rem;
  color: rgb(var(--v-theme-on-surface-variant));
  padding-bottom: 2px;
}
.kana-row-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  border-radius: 12px;
  background: rgb(var(--v-theme-secondary-container));
  color: rgb(var(--v-theme-on-secondary-container));
  font-size: 0.85rem;
  cursor: pointer;
  .mdi { font-size: 18px; }
  &:hover { filter: brightness(0.96); }
}
.kana-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 76px;
  padding: 6px 2px;
  border-radius: 12px;
  background: rgb(var(--v-theme-surface-container));
  cursor: pointer;
  transition: background-color 0.15s, transform 0.1s;
  &:hover, &:focus-visible { background: rgba(var(--v-theme-primary), 0.12); }
  &:active { transform: scale(0.96); }
  &.playing { background: rgb(var(--v-theme-primary-container)); }
  &.is-empty { background: transparent; cursor: default; }
}
.kana-main {
  font-size: 1.7rem;
  line-height: 1.2;
  font-weight: 500;
}
.kana-sub {
  font-size: 1rem;
  color: rgb(var(--v-theme-on-surface-variant));
}
.kana-romaji {
  font-size: 0.75rem;
  color: rgb(var(--v-theme-primary));
}
.special-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
  border-top: 1px solid rgba(var(--v-theme-outline-variant), 0.6);
}
.special-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  color: rgb(var(--v-theme-primary));
  font-size: 18px;
  &:hover { background: rgba(var(--v-theme-primary), 0.12); }
}
.special-kana { font-size: 1.1rem; }
.quiz-kana {
  font-size: 5rem;
  line-height: 1.1;
  font-weight: 500;
}
@media (max-width: 600px) {
  .kana-grid { grid-template-columns: 48px repeat(var(--cols), minmax(0, 1fr)); gap: 4px; }
  .kana-main { font-size: 1.35rem; }
  .kana-cell { min-height: 64px; }
}
</style>
