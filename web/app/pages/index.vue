<script setup lang="ts">
import type { ChapterMeta, ExamMeta, HomeContent } from '#shared/types/content'

const { data: chapters } = await useFetch<ChapterMeta[]>('/api/chapters', { key: 'chapters' })
const { data: home } = await useFetch<HomeContent>('/api/home', { key: 'home' })
const { data: exams } = await useFetch<ExamMeta[]>('/api/exams', { key: 'exams' })
const { isRead, read } = useProgress()
const onContentClick = useInternalLinks()

const groups = computed(() =>
  TRACK_ORDER.map((track) => ({
    track,
    label: TRACK_LABEL[track],
    icon: TRACK_ICON[track],
    items: chapters.value?.filter((c) => chapterTrack(c.order) === track) ?? [],
  })).filter((g) => g.items.length),
)

const total = computed(() => chapters.value?.length ?? 0)
const done = computed(() => chapters.value?.filter((c) => read.value.includes(c.slug)).length ?? 0)
const nextUp = computed(() => chapters.value?.find((c) => !isRead(c.slug)))
const mockCount = computed(() => exams.value?.filter((e) => e.kind === 'mock').length ?? 0)
const vocabCount = computed(() => exams.value?.filter((e) => e.kind === 'vocab').length ?? 0)

useHead({ title: 'JLPT N5 Mindset｜日檢 N5 一次過 + 日本旅遊會話' })
</script>

<template>
  <v-container class="page py-6">
    <v-card color="primary-container" rounded="xl" class="hero pa-6 pa-md-8 mb-6" flat>
      <div class="text-overline text-on-primary-container opacity-80">Japanese-Language Proficiency Test · N5</div>
      <h1 class="hero-title text-on-primary-container">日檢 N5 一次過，順便去日本玩</h1>
      <p class="text-body-large text-on-primary-container opacity-90 mt-2 mb-6">
        從 50 音開始，依序打底單字、文法與句型，再加上旅遊、住宿、購物、點餐的實用會話。所有單字與例句都能按
        <v-icon icon="mdi-volume-high" size="18" /> 聽發音。
      </p>
      <div class="d-flex flex-wrap align-center ga-4">
        <v-btn to="/kana" size="large" prepend-icon="mdi-syllabary-hiragana" color="primary" variant="flat">從 50 音開始</v-btn>
        <v-btn
          v-if="nextUp"
          :to="`/chapters/${nextUp.slug}`"
          size="large"
          prepend-icon="mdi-play"
          color="primary"
          variant="outlined"
        >
          {{ done ? '繼續閱讀' : '開始閱讀' }}
        </v-btn>
        <div class="progress-wrap flex-grow-1">
          <div class="d-flex justify-space-between text-body-medium text-on-primary-container mb-1">
            <span>閱讀進度</span><span>{{ done }} / {{ total }}</span>
          </div>
          <v-progress-linear :model-value="total ? (done / total) * 100 : 0" color="primary" bg-color="surface" :bg-opacity="0.7" rounded height="8" />
        </div>
      </div>
    </v-card>

    <div class="d-flex flex-wrap ga-2 mb-6">
      <v-chip prepend-icon="mdi-circle" class="chip-basic" variant="tonal">基礎：一定要會</v-chip>
      <v-chip prepend-icon="mdi-circle" class="chip-mid" variant="tonal">N5 必考：考試常出</v-chip>
      <v-chip prepend-icon="mdi-circle" class="chip-adv" variant="tonal">進階加分：有餘力再看</v-chip>
    </div>

    <v-card to="/kana" color="tertiary-container" rounded="xl" flat class="pa-5 mb-8 kana-banner">
      <div class="d-flex align-center ga-4">
        <div class="kana-banner-chars" lang="ja">あ<span>ア</span></div>
        <div class="flex-grow-1">
          <div class="text-overline opacity-80">第一步</div>
          <div class="text-title-large font-weight-medium">50 音表（平假名・片假名）</div>
          <div class="text-body-medium opacity-90">清音、濁音、拗音、促音與長音，每一格點了就會唸，還有認字小測驗。</div>
        </div>
        <v-icon icon="mdi-chevron-right" size="28" />
      </div>
    </v-card>

    <template v-for="g in groups" :key="g.track">
      <h2 class="section-title d-flex align-center ga-2">
        <v-icon :icon="g.icon" size="22" color="primary" />
        {{ g.label }}
        <span class="text-body-medium text-medium-emphasis">（{{ g.items.length }}）</span>
      </h2>
      <v-row dense class="mb-8">
        <v-col v-for="c in g.items" :key="c.slug" cols="12" sm="6" lg="4">
          <v-card :to="`/chapters/${c.slug}`" color="surface-container" rounded="xl" class="chapter-card h-100" flat>
            <v-card-item>
              <template #prepend>
                <v-avatar color="secondary-container" rounded="lg" size="44">
                  <v-icon :icon="chapterIcon(c.slug)" color="on-secondary-container" />
                </v-avatar>
              </template>
              <v-card-subtitle class="pb-0">{{ c.order == null ? '附錄' : `第 ${chapterLabel(c.order)} 章` }}</v-card-subtitle>
              <v-card-title class="text-wrap">{{ c.title }}</v-card-title>
              <template #append>
                <v-icon v-if="isRead(c.slug)" icon="mdi-check-circle" color="success" />
              </template>
            </v-card-item>
            <v-card-text class="text-medium-emphasis line-clamp-3">{{ c.summary }}</v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </template>

    <h2 class="section-title d-flex align-center ga-2">
      <v-icon icon="mdi-clipboard-list-outline" size="22" color="primary" />
      附錄：模擬考與單字測驗
    </h2>
    <v-row dense class="mb-8">
      <v-col cols="12" sm="6">
        <v-card to="/exams#mock" color="surface-container" rounded="xl" flat class="pa-5 h-100">
          <v-icon icon="mdi-clipboard-text-clock-outline" color="primary" size="28" class="mb-2" />
          <div class="text-title-medium font-weight-medium">N5 模擬考 × {{ mockCount }}</div>
          <div class="text-body-medium text-medium-emphasis">文字・語彙、文法、讀解、聽解，由簡單到難，交卷後看詳解。</div>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6">
        <v-card to="/exams#vocab" color="surface-container" rounded="xl" flat class="pa-5 h-100">
          <v-icon icon="mdi-cards-outline" color="primary" size="28" class="mb-2" />
          <div class="text-title-medium font-weight-medium">單字測驗 × {{ vocabCount }}</div>
          <div class="text-body-medium text-medium-emphasis">讀音、意思、用法，由簡單到難，檢查單字有沒有背熟。</div>
        </v-card>
      </v-col>
    </v-row>

    <h2 class="section-title">學習路線</h2>
    <v-card color="surface-container-low" rounded="xl" flat class="pa-4 pa-md-6">
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div class="md-content" @click="onContentClick" v-html="home?.learningPathHtml" />
    </v-card>
  </v-container>
</template>

<style scoped lang="scss">
.kana-banner-chars {
  font-size: 2.6rem;
  font-weight: 700;
  line-height: 1;
  span { font-size: 1.6rem; opacity: 0.7; margin-left: 2px; }
}
</style>
