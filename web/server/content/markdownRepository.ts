import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Chapter, ChapterMeta, ContentRepository, Exam, ExamMeta, HomeContent, SearchEntry } from '#shared/types/content'
import { renderInline, renderMarkdown, slugify, stripLevels, toPlainText } from './markdown'

interface RawDoc {
  slug: string
  order: number | null
  src: string
}

/** 以 docs/*.md 為資料來源的實作 */
export class MarkdownContentRepository implements ContentRepository {
  constructor(
    private docsDir: string,
    private baseURL: string,
  ) {}

  private async loadDocs(): Promise<RawDoc[]> {
    const files = (await readdir(this.docsDir)).filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md')
    const docs = await Promise.all(
      files.map(async (f) => {
        const slug = f.replace(/\.md$/, '')
        const m = slug.match(/^(\d+)-/)
        return { slug, order: m ? Number(m[1]) : null, src: (await readFile(join(this.docsDir, f), 'utf8')).replace(/\r\n/g, '\n') }
      }),
    )
    // 有序號的章節在前，附錄（如名詞速查）在後
    return docs.sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.slug.localeCompare(b.slug))
  }

  private toMeta(d: RawDoc): ChapterMeta {
    const title = (d.src.match(/^#\s+(.+)$/m)?.[1] ?? d.slug).replace(/^\d+\.\s*/, '').trim()
    const quote = d.src.match(/^>\s*(.+)$/m)?.[1] ?? ''
    const summary = toPlainText(quote.replace(/^\*\*一句話\*\*[：:]\s*/, ''))
    return { slug: d.slug, order: d.order, title: stripLevels(title), summary }
  }

  async listChapters(): Promise<ChapterMeta[]> {
    return (await this.loadDocs()).map((d) => {
      const { html } = renderMarkdown(d.src, { baseURL: this.baseURL, dropTitle: true })
      const quiz = [...html.matchAll(/<div class="quiz" id="([^"]+)" data-answer="([A-H])"/g)]
      return { ...this.toMeta(d), quizIds: quiz.map((m) => m[1]), quizAnswers: quiz.map((m) => m[2]) }
    })
  }

  async getChapter(slug: string): Promise<Chapter | null> {
    const docs = await this.loadDocs()
    const idx = docs.findIndex((d) => d.slug === slug)
    if (idx < 0) return null
    const doc = docs[idx]
    const { html, toc } = renderMarkdown(doc.src, { baseURL: this.baseURL, dropTitle: true })
    return {
      ...this.toMeta(doc),
      html,
      toc,
      prev: idx > 0 ? this.toMeta(docs[idx - 1]) : null,
      next: idx < docs.length - 1 ? this.toMeta(docs[idx + 1]) : null,
    }
  }

  async getSearchIndex(): Promise<SearchEntry[]> {
    const entries: SearchEntry[] = []
    for (const d of await this.loadDocs()) {
      const meta = this.toMeta(d)
      // 依 h2 切段
      const parts = d.src.split(/^(?=##\s)/m)
      const used = new Map<string, number>()
      for (const part of parts) {
        const h = part.match(/^##\s+(.+)$/m)
        const heading = h ? stripLevels(h[1]) : meta.title
        let anchor = ''
        if (h) {
          anchor = slugify(h[1]) || 'section'
          const n = used.get(anchor) ?? 0
          used.set(anchor, n + 1)
          if (n) anchor = `${anchor}-${n}`
        }
        const text = toPlainText(part.replace(/^#{1,2}\s+.+$/gm, ''))
        if (text) entries.push({ slug: d.slug, chapterTitle: meta.title, heading, anchor, text })
      }
    }
    return entries
  }

  async getHome(): Promise<HomeContent> {
    const src = await readFile(join(this.docsDir, 'README.md'), 'utf8')
    const section = src.match(/^##\s+學習路線[\s\S]*?(?=^##\s|$(?![\s\S]))/m)?.[0] ?? ''
    const { html } = renderMarkdown(section.replace(/^##\s+.+$/m, ''), { baseURL: this.baseURL })
    return { learningPathHtml: html }
  }

  // ===== 模擬考：docs/exams/exam-N.md；單字測驗：docs/exams/vocab-N.md =====
  private async loadExams(): Promise<Exam[]> {
    const dir = join(this.docsDir, 'exams')
    let files: string[] = []
    try {
      files = (await readdir(dir)).filter((f) => /^(exam|vocab)-\d+\.md$/.test(f))
    } catch {
      return []
    }
    const exams = await Promise.all(
      files.map(async (f) => this.parseExam(f.replace(/\.md$/, ''), (await readFile(join(dir, f), 'utf8')).replace(/\r\n/g, '\n'))),
    )
    return exams.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'mock' ? -1 : 1) || a.no - b.no)
  }

  private parseExam(slug: string, src: string): Exam {
    const no = Number(slug.replace(/\D/g, ''))
    const kind = slug.startsWith('vocab') ? 'vocab' : 'mock'
    const title = src.match(/^#\s+(.+)$/m)?.[1].trim() ?? slug
    const summary = toPlainText(src.match(/^>\s*(.+)$/m)?.[1] ?? '')
    const minutes = Number(src.match(/建議時間：\s*(\d+)/)?.[1] ?? 20)
    const [head, body = ''] = src.split(/^##\s+試題\s*$/m)
    const intro = head.replace(/^#\s+.+$/m, '').replace(/^>.*$/gm, '')
    const questions: Exam['questions'] = []
    // 以 h2 分題組（もんだい），h3 為題目
    let section = ''
    let pending = ''
    const blocks = body.split(/^(?=##\s|###\s)/m)
    for (const block of blocks) {
      const h2 = block.match(/^##\s+(.+)$/m)
      if (h2 && !block.startsWith('###')) {
        section = h2[1].trim()
        // 題組說明 / 共用文章：放在該題組第一題前面
        pending = block.replace(/^##\s+.+$/m, '').trim()
        continue
      }
      const m = block.match(/^###\s+Q(\d+)\.\s+(.+)\n([\s\S]*)$/)
      if (!m) continue
      const [, n, heading, rest] = m
      const start = heading.search(/\(A\)\s/)
      const answer = rest.match(/答案：\s*\(([A-H])\)/)?.[1]
      if (start < 0 || !answer) continue
      const parts = heading.slice(start).split(/\s*\(([A-H])\)\s*/)
      const options: { key: string; text: string }[] = []
      for (let i = 1; i < parts.length; i += 2) options.push({ key: parts[i], text: renderInline(parts[i + 1].trim()) })
      const ansIdx = rest.search(/\*\*答案：/)
      const before = rest.slice(0, Math.max(0, ansIdx)).trim()
      const after = rest.slice(Math.max(0, ansIdx))
      // 題組共用文章（h2 下方）會帶到該組每一題；題目自己的文章（h3 與答案之間）只屬於該題
      const passageSrc = before || pending
      const link = after.match(/\[([^\]]+)\]\(([\w-]+)\.md\)/)
      questions.push({
        id: `q${n}`,
        no: Number(n),
        stem: renderInline(heading.slice(0, start).trim()),
        section,
        passage: passageSrc ? renderMarkdown(passageSrc, { baseURL: this.baseURL }).html : '',
        options,
        answer,
        explanation: renderMarkdown(after.replace(/\*\*答案：\s*\([A-H]\)\*\*。?/, ''), { baseURL: this.baseURL }).html,
        chapter: link ? { slug: link[2], title: link[1].replace(/^第\s*\d+\s*章\s*/, '') } : null,
      })
    }
    return {
      slug,
      kind,
      no,
      title,
      summary,
      total: questions.length,
      minutes,
      introHtml: renderMarkdown(intro, { baseURL: this.baseURL }).html,
      questions,
    }
  }

  async listExams(): Promise<ExamMeta[]> {
    return (await this.loadExams()).map(({ slug, kind, no, title, summary, total, minutes }) => ({ slug, kind, no, title, summary, total, minutes }))
  }

  async getExam(slug: string): Promise<Exam | null> {
    return (await this.loadExams()).find((e) => e.slug === slug) ?? null
  }
}
