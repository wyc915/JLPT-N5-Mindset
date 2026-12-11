<script setup lang="ts">
import type { Exam, ExamQuestion } from '#shared/types/content'

const route = useRoute()
const slug = computed(() => String(route.params.slug))
const { data: exam, error } = await useFetch<Exam>(() => `/api/exams/${slug.value}`, { key: `exam-${slug.value}` })
if (error.value || !exam.value) {
  throw createError({ statusCode: 404, statusMessage: '找不到模擬考', fatal: true })
}

useHead(() => ({
  title: `${exam.value?.title}｜JLPT N5 Mindset`,
  meta: [{ name: 'description', content: exam.value?.summary ?? '' }],
}))

const onContentClick = useInternalLinks()
const { records, start, answer, submit } = useExamRecords()
const record = computed(() => records.value[slug.value])
const status = computed(() => (!record.value ? 'new' : record.value.submittedAt ? 'done' : 'doing'))
const questions = computed(() => exam.value?.questions ?? [])
const total = computed(() => questions.value.length)
const answered = computed(() => questions.value.filter((q) => record.value?.answers[q.id]).length)
const correctCount = computed(
  () => questions.value.filter((q) => record.value?.answers[q.id] === q.answer).length,
)

// 計時（只顯示，不強制交卷）
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => (timer = setInterval(() => (now.value = Date.now()), 1000)))
onBeforeUnmount(() => clearInterval(timer))
const elapsedMs = computed(() => {
  const r = record.value
  if (!r) return 0
  return Math.max(0, (r.submittedAt ?? now.value) - r.startedAt)
})
function fmt(ms: number) {
  const s = Math.floor(ms / 1000)
  const h = Math.floor(s / 3600)
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}
const overTime = computed(() => elapsedMs.value > (exam.value?.minutes ?? 20) * 60 * 1000)
const isVocab = computed(() => exam.value?.kind === 'vocab')

// 聽解題：點播放鍵唸出題目音檔（瀏覽器日文語音）
const { speak } = useSpeakWords()
function onQuestionsClick(e: MouseEvent) {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.speak-btn')
  if (btn) {
    e.preventDefault()
    speak(btn.dataset.say ?? '')
    return
  }
  onContentClick(e)
}
/** 題組大標只在該組第一題顯示（「只看錯題」時依顯示的題目判斷） */
function showSection(i: number) {
  const q = shown.value[i]
  return !!q.section && (i === 0 || shown.value[i - 1].section !== q.section)
}

function choose(q: ExamQuestion, key: string) {
  if (status.value !== 'doing') return
  answer(slug.value, q.id, key)
}

const confirmOpen = ref(false)
function doSubmit() {
  submit(slug.value, correctCount.value, total.value)
  confirmOpen.value = false
  nextTick(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
}

// 交卷後：成績分析
const percent = computed(() => (total.value ? Math.round((correctCount.value / total.value) * 100) : 0))
const comment = computed(() => {
  const p = percent.value
  if (p >= 90) return '非常穩定！這個程度考 N5 綽綽有餘，可以開始往 N4 前進。'
  if (p >= 75) return '已達 N5 的安全範圍，把錯題對應的章節再看一次就更穩。'
  if (p >= 60) return '大約在合格邊緣（N5 合格約需總分 44%，但各科都有門檻），建議複習下方錯題較多的章節。'
  return '建議先回到 50 音、基本單字與助詞，把基礎打穩再來挑戰。'
})
const weakChapters = computed(() => {
  const map = new Map<string, { slug: string; title: string; wrong: number }>()
  for (const q of questions.value) {
    if (!q.chapter || record.value?.answers[q.id] === q.answer) continue
    const c = map.get(q.chapter.slug) ?? { ...q.chapter, wrong: 0 }
    c.wrong++
    map.set(q.chapter.slug, c)
  }
  return [...map.values()].sort((a, b) => b.wrong - a.wrong || a.slug.localeCompare(b.slug))
})
const filter = ref<'all' | 'wrong'>('all')
const shown = computed(() =>
  status.value === 'done' && filter.value === 'wrong'
    ? questions.value.filter((q) => record.value?.answers[q.id] !== q.answer)
    : questions.value,
)

function quizClass(q: ExamQuestion) {
  if (status.value !== 'done') return {}
  const ok = record.value?.answers[q.id] === q.answer
  return { 'is-done': true, 'is-correct': ok, 'is-wrong': !ok }
}
function optClass(q: ExamQuestion, key: string) {
  const mine = record.value?.answers[q.id]
  if (status.value !== 'done') return { selected: mine === key }
  return { correct: key === q.answer, wrong: key === mine && key !== q.answer }
}
</script>

<template>
  <v-container v-if="exam" class="page py-6">
    <div class="exam-wrap">
      <header class="mb-6">
        <v-chip size="small" color="primary" variant="tonal" prepend-icon="mdi-clipboard-text-clock-outline" class="mb-3">
          {{ isVocab ? '單字測驗' : 'N5 模擬考' }}
        </v-chip>
        <h1 class="chapter-title">{{ exam.title }}</h1>
        <p class="text-body-large text-medium-emphasis mt-2">{{ exam.summary }}</p>
      </header>

      <ClientOnly>
        <template #fallback>
          <div class="d-flex justify-center py-10"><v-progress-circular indeterminate color="primary" /></div>
        </template>

        <!-- 尚未開始 -->
        <v-card v-if="status === 'new'" color="surface-container" rounded="xl" flat class="pa-6">
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div class="md-content" v-html="exam.introHtml" />
          <v-alert type="info" variant="tonal" density="comfortable" class="my-4" rounded="lg">
            按下開始後會開始計時。交卷前可以修改答案，<b>交卷後就不能再作答</b>。作答紀錄存在這個瀏覽器。
          </v-alert>
          <v-btn color="primary" size="large" rounded="lg" prepend-icon="mdi-play" @click="start(slug)">開始作答</v-btn>
        </v-card>

        <template v-else>
          <!-- 成績 -->
          <v-card v-if="status === 'done'" color="surface-container" rounded="xl" flat class="pa-6 mb-6">
            <div class="d-flex flex-wrap align-center ga-6">
              <div class="score-ring">
                <v-progress-circular
                  :model-value="percent"
                  :color="percent >= 75 ? 'success' : percent >= 60 ? 'warning' : 'error'"
                  size="112"
                  width="10"
                >
                  <div class="text-center">
                    <div class="text-headline-small font-weight-bold">{{ correctCount }}</div>
                    <div class="text-caption text-medium-emphasis">/ {{ total }} 題</div>
                  </div>
                </v-progress-circular>
              </div>
              <div class="flex-grow-1" style="min-width: 220px">
                <div class="text-title-large font-weight-medium mb-1">答對率 {{ percent }}%</div>
                <div class="text-body-medium text-medium-emphasis mb-2">
                  作答時間 {{ fmt(elapsedMs) }}（建議 {{ exam.minutes }} 分鐘內）· 交卷於
                  {{ new Date(record!.submittedAt!).toLocaleString('zh-TW', { hour12: false }) }}
                </div>
                <div class="text-body-large">{{ comment }}</div>
                <div class="text-caption text-medium-emphasis mt-1">※ 僅就本份練習的表現提供參考，非官方分數換算。</div>
              </div>
            </div>
            <div v-if="weakChapters.length" class="mt-5">
              <div class="text-title-small mb-2">錯題對應章節（點擊回去複習）</div>
              <div class="d-flex flex-wrap ga-2">
                <v-chip
                  v-for="c in weakChapters"
                  :key="c.slug"
                  :to="`/chapters/${c.slug}`"
                  :prepend-icon="chapterIcon(c.slug)"
                  color="error"
                  variant="tonal"
                >
                  {{ c.title }}：錯 {{ c.wrong }} 題
                </v-chip>
              </div>
            </div>
            <v-btn-toggle v-model="filter" mandatory color="primary" variant="outlined" density="comfortable" rounded="lg" class="mt-5">
              <v-btn value="all">全部題目</v-btn>
              <v-btn value="wrong" :disabled="correctCount === total">只看錯題（{{ total - correctCount }}）</v-btn>
            </v-btn-toggle>
          </v-card>

          <!-- 作答中狀態列 -->
          <v-sheet v-if="status === 'doing'" class="exam-bar" color="surface-container-high" rounded="lg" elevation="2">
            <span class="d-flex align-center ga-1">
              <v-icon icon="mdi-pencil-outline" size="18" />已作答 <b>{{ answered }}</b> / {{ total }}
            </span>
            <span class="d-flex align-center ga-1" :class="{ 'text-warning': overTime }">
              <v-icon icon="mdi-timer-outline" size="18" />{{ fmt(elapsedMs) }}
            </span>
            <v-spacer />
            <v-btn color="primary" rounded="lg" prepend-icon="mdi-send" @click="confirmOpen = true">交卷</v-btn>
          </v-sheet>

          <div class="md-content exam-questions" @click="onQuestionsClick">
            <template v-for="(q, i) in shown" :key="q.id">
            <div v-if="showSection(i)" class="exam-section" lang="ja">{{ q.section }}</div>
            <div :id="q.id" class="quiz" :class="quizClass(q)">
              <!-- eslint-disable-next-line vue/no-v-html -->
              <div v-if="q.passage && (i === 0 || shown[i - 1].passage !== q.passage)" class="quiz-passage" lang="ja" v-html="q.passage" />
              <div class="quiz-q">
                <span class="quiz-no">Q{{ q.no }}.</span>
                <!-- eslint-disable-next-line vue/no-v-html -->
                <span v-html="q.stem" />
              </div>
              <div class="quiz-opts">
                <button
                  v-for="o in q.options"
                  :key="o.key"
                  type="button"
                  class="quiz-opt"
                  :class="optClass(q, o.key)"
                  :aria-pressed="record?.answers[q.id] === o.key"
                  :aria-disabled="status === 'done'"
                  @click="choose(q, o.key)"
                >
                  <span class="quiz-key">{{ o.key }}</span>
                  <!-- eslint-disable-next-line vue/no-v-html -->
                  <span class="quiz-text" v-html="o.text" />
                </button>
              </div>
              <div v-if="status === 'done'" class="quiz-result">
                <div class="quiz-feedback">
                  <template v-if="record?.answers[q.id] === q.answer">
                    <span class="mdi mdi-check-circle" />答對了！
                  </template>
                  <template v-else-if="record?.answers[q.id]">
                    <span class="mdi mdi-close-circle" />答錯了，你選 ({{ record.answers[q.id] }})，正確答案是 ({{ q.answer }})
                  </template>
                  <template v-else>
                    <span class="mdi mdi-minus-circle" />未作答，正確答案是 ({{ q.answer }})
                  </template>
                </div>
                <!-- eslint-disable-next-line vue/no-v-html -->
                <div class="qa-answer" v-html="q.explanation" />
              </div>
            </div>
            </template>
          </div>

          <div v-if="status === 'doing'" class="d-flex justify-center mt-6">
            <v-btn color="primary" size="large" rounded="lg" prepend-icon="mdi-send" @click="confirmOpen = true">交卷</v-btn>
          </div>
        </template>

        <v-dialog v-model="confirmOpen" max-width="420">
          <v-card rounded="xl" class="pa-2">
            <v-card-title>確定要交卷嗎？</v-card-title>
            <v-card-text>
              <p v-if="answered < total" class="text-warning mb-2">還有 {{ total - answered }} 題未作答，未作答視為答錯。</p>
              <p>交卷後會顯示分數與詳解，<b>這份考試將無法再作答</b>。</p>
            </v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn variant="text" @click="confirmOpen = false">繼續作答</v-btn>
              <v-btn color="primary" variant="flat" @click="doSubmit">確定交卷</v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>
      </ClientOnly>
    </div>
  </v-container>
</template>
