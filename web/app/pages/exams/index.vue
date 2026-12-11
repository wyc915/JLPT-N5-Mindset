<script setup lang="ts">
import type { ExamMeta } from '#shared/types/content'

const { data: exams } = await useFetch<ExamMeta[]>('/api/exams', { key: 'exams' })
const { records } = useExamRecords()

useHead({ title: '模擬考・單字測驗｜JLPT N5 Mindset' })

const groups = computed(() => [
  {
    id: 'mock',
    title: 'N5 模擬考',
    icon: 'mdi-clipboard-text-clock-outline',
    desc: '仿照 JLPT N5 題型：文字・語彙、文法、讀解、聽解（按播放鍵聽題目）。第 1 回最簡單，第 5 回最接近正式考試難度。',
    items: exams.value?.filter((e) => e.kind === 'mock') ?? [],
  },
  {
    id: 'vocab',
    title: '單字測驗',
    icon: 'mdi-cards-outline',
    desc: '檢查單字有沒有背熟：讀音、中文意思、片假名與用法。由第 1 回（基本名詞）到第 5 回（動詞・形容詞・副詞綜合）。',
    items: exams.value?.filter((e) => e.kind === 'vocab') ?? [],
  },
])

const LEVEL = ['入門', '基礎', '標準', '進階', '挑戰']

function statusOf(slug: string) {
  const r = records.value[slug]
  if (!r) return { text: '未作答', color: 'default', icon: 'mdi-circle-outline' }
  if (!r.submittedAt) return { text: '作答中', color: 'warning', icon: 'mdi-progress-pencil' }
  return { text: `${r.score} / ${r.total}`, color: 'success', icon: 'mdi-check-circle' }
}
</script>

<template>
  <v-container class="page py-6">
    <div class="exam-wrap">
      <header class="mb-6">
        <h1 class="chapter-title">模擬考・單字測驗</h1>
        <p class="text-body-large text-medium-emphasis mt-2">
          每份只能作答一次，交卷後顯示分數、詳解與該複習的章節。成績存在這個瀏覽器。
        </p>
      </header>
      <section v-for="g in groups" :id="g.id" :key="g.id" class="mb-8">
        <h2 class="section-title d-flex align-center ga-2">
          <v-icon :icon="g.icon" size="22" color="primary" />{{ g.title }}
        </h2>
        <p class="text-body-medium text-medium-emphasis mb-3">{{ g.desc }}</p>
        <v-row dense>
          <v-col v-for="e in g.items" :key="e.slug" cols="12" sm="6">
            <v-card :to="`/exams/${e.slug}`" color="surface-container" rounded="xl" flat class="pa-5 h-100">
              <div class="d-flex align-center ga-2 mb-2">
                <v-avatar color="primary-container" size="36" rounded="lg">
                  <span class="text-title-medium font-weight-bold text-on-primary-container">{{ e.no }}</span>
                </v-avatar>
                <v-chip size="small" variant="outlined">難度：{{ LEVEL[e.no - 1] ?? '—' }}</v-chip>
                <v-spacer />
                <ClientOnly>
                  <v-chip size="small" :color="statusOf(e.slug).color" variant="tonal" :prepend-icon="statusOf(e.slug).icon">
                    {{ statusOf(e.slug).text }}
                  </v-chip>
                </ClientOnly>
              </div>
              <div class="text-title-medium font-weight-medium">{{ e.title }}</div>
              <div class="text-body-medium text-medium-emphasis mt-1">{{ e.summary }}</div>
              <div class="text-caption text-medium-emphasis mt-2">{{ e.total }} 題 · 建議 {{ e.minutes }} 分鐘</div>
            </v-card>
          </v-col>
        </v-row>
      </section>
    </div>
  </v-container>
</template>
