/** 日文發音：用瀏覽器內建語音（Web Speech API，ja-JP）唸出單字與句子，不需音檔 */

/** 表頭為這些名稱的欄位，每格加上發音按鈕 */
const SPEAK_HEADERS = ['單字', '日文', '例句', '說法', '對話', '假名', '辭書形', 'ます形', 'ない形', 'て形', 'た形', '普通形', '禮貌形']
/** 若同一列有「讀音」欄，單字欄改唸讀音（避免漢字被唸錯） */
const READING_HEADERS = ['讀音', '假名讀音']

const KANA = /[぀-ヿ]/
const JP = /[぀-ヿ一-鿿]/

/** 從表格儲存格取出要唸的日文 */
export function speakText(raw: string): string {
  let t = raw.trim()
  // 「漢字（かな）」→ 唸括號內的假名
  const paren = t.match(/^[^（(]+[（(]([぀-ヿー・\s]+)[)）]\s*$/)
  if (paren) return paren[1].trim()
  return t
    .replace(/[（(][^)）]*[)）]/g, ' ') // 去掉括號補充
    .replace(/^[A-ZＡ-Ｚ][：:]\s*/gm, '') // 對話的 A： B：
    .replace(/[〜～~]/g, '')
    .replace(/[＿_]{2,}/g, '、')
    .replace(/\s*[/／]\s*/g, '、')
    .replace(/[★☆→*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function useSpeakWords() {
  const supported = () => import.meta.client && 'speechSynthesis' in window
  const rate = useState('speak-rate', () => 0.85)

  function pickVoice(): SpeechSynthesisVoice | undefined {
    const voices = window.speechSynthesis.getVoices()
    const ja = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('ja'))
    return ja.find((v) => /natural|online|google/i.test(v.name)) ?? ja[0]
  }

  function speak(text: string) {
    if (!supported() || !text) return
    const synth = window.speechSynthesis
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'ja-JP'
    u.rate = rate.value
    const voice = pickVoice()
    if (voice) u.voice = voice
    synth.speak(u)
  }

  /** 是否有可用的日文語音（部分電腦未安裝日文語音套件） */
  function hasJapaneseVoice(): boolean {
    return supported() && !!pickVoice()
  }

  function makeBtn(text: string): HTMLButtonElement {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'speak-btn'
    btn.dataset.say = text
    btn.title = `唸出：${text}`
    btn.setAttribute('aria-label', `唸出 ${text}`)
    btn.innerHTML = '<span class="mdi mdi-volume-high"></span>'
    return btn
  }

  /** 在表頭為「單字 / 日文 / 例句…」的欄位，每格加上發音按鈕 */
  function decorate(root: ParentNode) {
    if (!supported()) return
    window.speechSynthesis.getVoices() // 觸發部分瀏覽器預先載入語音清單
    root.querySelectorAll('table').forEach((table) => {
      const heads = [...table.querySelectorAll('thead th')].map((th) => th.textContent?.trim() ?? '')
      const match = (h: string, list: string[]) => list.some((x) => h === x || h.startsWith(`${x}（`))
      const cols = heads.map((h, i) => (match(h, SPEAK_HEADERS) ? i : -1)).filter((i) => i >= 0)
      if (!cols.length) return
      // 每個單字欄對應它右邊最近的讀音欄
      const readingCols = heads.map((h, i) => (match(h, READING_HEADERS) ? i : -1)).filter((i) => i >= 0)
      const readingOf = (i: number) => readingCols.find((j) => j > i) ?? -1
      table.querySelectorAll('tbody tr').forEach((tr) => {
        cols.forEach((i) => {
          const td = tr.children[i] as HTMLElement | undefined
          if (!td || td.querySelector('.speak-btn')) return
          const raw = td.textContent ?? ''
          if (!JP.test(raw)) return
          td.setAttribute('lang', 'ja')
          let text = speakText(raw)
          const rc = readingOf(i)
          const reading = rc >= 0 ? (tr.children[rc] as HTMLElement | undefined)?.textContent?.trim() : ''
          if (heads[i].startsWith('單字') && reading && KANA.test(reading)) text = speakText(reading)
          if (!text) return
          td.appendChild(makeBtn(text))
        })
        readingCols.forEach((j) => (tr.children[j] as HTMLElement | undefined)?.setAttribute('lang', 'ja'))
      })
    })
  }

  return { speak, decorate, rate, hasJapaneseVoice, supported }
}
