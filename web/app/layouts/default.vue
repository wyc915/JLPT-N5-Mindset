<script setup lang="ts">
import { useDisplay } from 'vuetify'
import type { ChapterMeta, ExamMeta } from '#shared/types/content'

const { data: chapters } = await useFetch<ChapterMeta[]>('/api/chapters', { key: 'chapters' })
const { data: exams } = await useFetch<ExamMeta[]>('/api/exams', { key: 'exams' })
const { records: examRecords } = useExamRecords()
const { mdAndUp, md } = useDisplay()
const route = useRoute()
const { isRead, read } = useProgress()
const { isComplete, score } = useQuizRecords()
const scoreColor = (s: number) => (s >= 80 ? 'success' : s >= 60 ? 'warning' : 'error')
const themeMode = useThemeMode()

const drawer = ref(false)
const searchOpen = ref(false)

// 平板（md）使用 Navigation Rail，桌機常駐抽屜，手機為暫時抽屜
const rail = computed(() => md.value)
watch(() => route.fullPath, () => {
  if (!mdAndUp.value) drawer.value = false
})

const title = computed(() => {
  // GitHub Pages 會導向帶結尾斜線的網址，比對前先去除
  const path = route.path.replace(/\/$/, "")
  const c = chapters.value?.find((x) => path === `/chapters/${x.slug}`)
  if (c) return c.title
  const e = exams.value?.find((x) => path === `/exams/${x.slug}`)
  if (e) return e.title
  if (path === '/kana') return '50 音表'
  return path === '/exams' ? '模擬考・單字測驗' : 'JLPT N5 Mindset'
})

const mockExams = computed(() => exams.value?.filter((e) => e.kind === 'mock') ?? [])
const vocabExams = computed(() => exams.value?.filter((e) => e.kind === 'vocab') ?? [])
const examGroups = computed(() => [
  { label: '附錄：N5 模擬考', icon: 'mdi-clipboard-text-clock-outline', items: mockExams.value },
  { label: '附錄：單字測驗', icon: 'mdi-cards-outline', items: vocabExams.value },
])
const readCount = computed(() => chapters.value?.filter((c) => read.value.includes(c.slug)).length ?? 0)

onMounted(() => {
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      searchOpen.value = true
    }
  })
})
</script>

<template>
  <v-app>
    <v-navigation-drawer
      v-model="drawer"
      :permanent="mdAndUp"
      :rail="rail"
      :expand-on-hover="rail"
      color="surface-container-low"
      border="0"
      width="300"
    >
      <div class="drawer-header px-4 pt-4 pb-2 d-flex align-center ga-3">
        <v-avatar color="primary-container" size="40" rounded="lg">
          <span class="brand-kana" lang="ja">あ</span>
        </v-avatar>
        <div class="drawer-brand">
          <div class="text-title-medium font-weight-bold">JLPT N5 Mindset</div>
          <div class="text-caption text-medium-emphasis">已讀 {{ readCount }} / {{ chapters?.length ?? 0 }}</div>
        </div>
      </div>

      <v-list nav density="comfortable" class="nav-list px-2">
        <v-list-item to="/" exact prepend-icon="mdi-home-variant" title="首頁" rounded="pill" />
        <v-list-item to="/kana" prepend-icon="mdi-syllabary-hiragana" title="50 音表" rounded="pill" />
        <v-divider class="my-2" />
        <template v-for="(c, i) in chapters" :key="c.slug">
          <v-list-subheader
            v-if="i === 0 || chapterTrack(chapters![i - 1].order) !== chapterTrack(c.order)"
            class="track-subheader"
          >
            {{ TRACK_LABEL[chapterTrack(c.order)] }}
          </v-list-subheader>
          <v-list-item
            :to="`/chapters/${c.slug}`"
            :prepend-icon="chapterIcon(c.slug)"
            rounded="pill"
            :title="c.title"
          >
            <template #append>
              <span class="d-flex align-center ga-1">
                <ClientOnly>
                  <span
                    v-if="score(c.slug, c.quizIds, c.quizAnswers) !== null"
                    class="text-caption font-weight-bold"
                    :class="`text-${scoreColor(score(c.slug, c.quizIds, c.quizAnswers)!)}`"
                  >
                    {{ score(c.slug, c.quizIds, c.quizAnswers) }}分
                    <v-tooltip activator="parent" location="end">練習題得分（滿分 100）</v-tooltip>
                  </span>
                  <v-icon v-if="isComplete(c.slug, c.quizIds)" icon="mdi-pencil-circle" size="16" color="tertiary">
                    <v-tooltip activator="parent" location="end">練習題已全部作答</v-tooltip>
                  </v-icon>
                </ClientOnly>
                <v-icon v-if="isRead(c.slug)" icon="mdi-check-circle" size="16" color="success" />
                <span class="text-caption text-medium-emphasis">{{ chapterLabel(c.order) }}</span>
              </span>
            </template>
          </v-list-item>
        </template>
        <v-list-item v-if="exams?.length" to="/exams" exact prepend-icon="mdi-clipboard-list-outline" rounded="pill" title="考試總覽" class="mt-2" />
        <template v-for="g in examGroups" :key="g.label">
          <v-list-subheader v-if="g.items.length" class="track-subheader">{{ g.label }}</v-list-subheader>
          <v-list-item
            v-for="e in g.items"
            :key="e.slug"
            :to="`/exams/${e.slug}`"
            :prepend-icon="g.icon"
            rounded="pill"
            :title="e.title"
          >
            <template #append>
              <ClientOnly>
                <span v-if="examRecords[e.slug]?.submittedAt" class="d-flex align-center ga-1 text-caption text-success">
                  {{ examRecords[e.slug].score }}/{{ examRecords[e.slug].total }}
                  <v-icon icon="mdi-check-circle" size="16" color="success">
                    <v-tooltip activator="parent" location="end">已交卷</v-tooltip>
                  </v-icon>
                </span>
                <v-icon v-else-if="examRecords[e.slug]" icon="mdi-progress-pencil" size="16" color="warning">
                  <v-tooltip activator="parent" location="end">作答中</v-tooltip>
                </v-icon>
              </ClientOnly>
            </template>
          </v-list-item>
        </template>
      </v-list>
    </v-navigation-drawer>

    <v-app-bar color="surface" flat scroll-behavior="elevate" scroll-threshold="8">
      <template #prepend>
        <v-app-bar-nav-icon v-if="!mdAndUp" @click="drawer = !drawer" />
      </template>
      <v-app-bar-title class="text-truncate">{{ title }}</v-app-bar-title>
      <template #append>
        <v-btn icon="mdi-magnify" aria-label="搜尋" @click="searchOpen = true" />
        <v-btn :icon="themeMode.icon.value" :aria-label="`主題：${themeMode.label.value}`" @click="themeMode.cycle">
          <v-icon :icon="themeMode.icon.value" />
          <v-tooltip activator="parent" location="bottom">主題：{{ themeMode.label.value }}</v-tooltip>
        </v-btn>
      </template>
    </v-app-bar>

    <v-main>
      <slot />
    </v-main>

    <SearchDialog v-model="searchOpen" />
  </v-app>
</template>
