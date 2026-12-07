import { BasePage } from '@zeppos/zml/base-page'
import { createWidget, widget, prop, event, align } from '@zos/ui'
import { scrollTo } from '@zos/page'
import { showToast } from '@zos/interaction'
import { LocalStorage } from '@zos/storage'
import {
  THEME,
  HEADER_LOGO_STYLE,
  BASE_CARD,
  NEXT_CONTROL,
  TEXT_BASE_PROPS,
  STATUS_CARD_STYLE,
  STATUS_TEXT_STYLE,
  computeWordLayout,
  computeStatusLayout
} from './index.r.layout'

const CACHE_KEY = 'cached_word_v1'
const BLE_TIMEOUT_MS = 8000
const TAP_DEBOUNCE_MS = 350

const ICONS = {
  word: 'ic_word.png',
  def: 'ic_def.png',
  pron: 'ic_pron.png',
  next: 'ic_next.png',
  loading: 'ic_loading.png'
}

const CONTROL_CHARS_RE = /[\x00-\x1F\x7F]/g
const storage = new LocalStorage()

function cleanField(value, maxLen) {
  if (typeof value !== 'string') return ''
  return value
    .replace(CONTROL_CHARS_RE, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
}

function sanitizeWordData(raw) {
  if (!raw || typeof raw !== 'object') return null
  const word = cleanField(String(raw.word || ''), 120)
  const definition = cleanField(String(raw.definition || ''), 600)
  const pronunciation = cleanField(String(raw.pronunciation || ''), 160)
  if (!word || !definition) return null

  return {
    id:
      raw.id !== undefined && raw.id !== null
        ? cleanField(String(raw.id), 32)
        : '',
    word,
    definition,
    pronunciation
  }
}

function setGroupVisible(group, visible) {
  group.bg.setProperty(prop.VISIBLE, visible)
  group.accent.setProperty(prop.VISIBLE, visible)
  group.icon.setProperty(prop.VISIBLE, visible)
  group.text.setProperty(prop.VISIBLE, visible)
}

Page(
  BasePage({
    state: {
      wordData: null,
      loading: false,
      destroyed: false,
      lastTapAt: 0,
      hasError: false,
      buttonY: 280,
      buttonIconY: 297,
      labelY: 362,
      statusMessage: 'Fetching random word...',
      timers: null,
      ui: null
    },

    onInit() {
      this.state.destroyed = false
      this.state.timers = new Set()
      this.loadCachedWord()
    },

    build() {
      const logo = createWidget(widget.IMG, HEADER_LOGO_STYLE)
      logo.addEventListener(event.CLICK_UP, () => this.handleNextTap())

      const makeCardGroup = (bgColor, accentColor, textColor, iconSrc) => ({
        bgColor,
        accentColor,
        textColor,
        bg: createWidget(widget.FILL_RECT, {
          x: BASE_CARD.x,
          y: 0,
          w: BASE_CARD.w,
          h: 64,
          radius: BASE_CARD.radius,
          color: bgColor
        }),
        accent: createWidget(widget.FILL_RECT, {
          x: BASE_CARD.accentX,
          y: 0,
          w: BASE_CARD.accentW,
          h: 36,
          radius: 2,
          color: accentColor
        }),
        icon: createWidget(widget.IMG, {
          x: BASE_CARD.iconX,
          y: 0,
          w: BASE_CARD.iconSize,
          h: BASE_CARD.iconSize,
          src: iconSrc
        }),
        text: createWidget(widget.TEXT, {
          ...TEXT_BASE_PROPS,
          x: BASE_CARD.textX,
          y: 0,
          w: BASE_CARD.textW,
          h: 36,
          color: textColor,
          text_size: 24,
          text: ''
        })
      })

      const wordGroup = makeCardGroup(
        THEME.wordBg,
        THEME.wordAccent,
        THEME.wordText,
        ICONS.word
      )
      const defGroup = makeCardGroup(
        THEME.defBg,
        THEME.defAccent,
        THEME.defText,
        ICONS.def
      )
      const pronGroup = makeCardGroup(
        THEME.pronBg,
        THEME.pronAccent,
        THEME.pronText,
        ICONS.pron
      )

      const statusBg = createWidget(widget.FILL_RECT, STATUS_CARD_STYLE)
      const statusText = createWidget(widget.TEXT, STATUS_TEXT_STYLE)

      const initStatus = computeStatusLayout()
      this.state.buttonY = initStatus.buttonY
      this.state.buttonIconY = initStatus.buttonIconY
      this.state.labelY = initStatus.labelY

      const nextBtn = createWidget(widget.BUTTON, {
        x: NEXT_CONTROL.btnX,
        y: initStatus.buttonY,
        w: NEXT_CONTROL.btnSize,
        h: NEXT_CONTROL.btnSize,
        radius: NEXT_CONTROL.btnRadius,
        normal_color: THEME.nextIdle,
        press_color: THEME.nextIdlePress,
        text: '',
        click_func: () => this.handleNextTap()
      })

      const nextIcon = createWidget(widget.IMG, {
        x: NEXT_CONTROL.iconX,
        y: initStatus.buttonIconY,
        w: NEXT_CONTROL.iconSize,
        h: NEXT_CONTROL.iconSize,
        src: ICONS.next,
        auto_scale: true
      })
      nextIcon.addEventListener(event.CLICK_UP, () => this.handleNextTap())

      const nextLabel = createWidget(widget.TEXT, {
        x: NEXT_CONTROL.labelX,
        y: initStatus.labelY,
        w: NEXT_CONTROL.labelW,
        h: NEXT_CONTROL.labelH,
        color: THEME.nextLabel,
        text_size: NEXT_CONTROL.labelSize,
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text: 'Next'
      })

      const spacer = createWidget(widget.FILL_RECT, {
        x: 0,
        y: initStatus.spacerY,
        w: 2,
        h: initStatus.spacerH,
        color: 0x000000
      })

      this.state.ui = {
        wordGroup,
        defGroup,
        pronGroup,
        statusBg,
        statusText,
        nextBtn,
        nextIcon,
        nextLabel,
        spacer
      }

      if (this.state.wordData) {
        this.renderWordView(this.state.wordData)
      } else {
        this.renderStatusView(this.state.statusMessage)
        this.scheduleTimer(() => this.fetchRandomWord(false, 0), 300)
      }
    },

    loadCachedWord() {
      try {
        const raw = storage.getItem(CACHE_KEY, '')
        if (!raw) return
        this.state.wordData = sanitizeWordData(JSON.parse(raw))
      } catch {
        this.state.wordData = null
      }
    },

    saveCachedWord(data) {
      try {
        storage.setItem(CACHE_KEY, JSON.stringify(data))
      } catch {}
    },

    allowTap() {
      const now = Date.now()
      if (now - this.state.lastTapAt < TAP_DEBOUNCE_MS) return false
      this.state.lastTapAt = now
      return true
    },

    safeToast(content) {
      if (this.state.destroyed) return
      try {
        showToast({ content })
      } catch {}
    },

    scrollToTop() {
      try {
        scrollTo({ y: 0 })
      } catch {}
    },

    scheduleTimer(fn, delay) {
      const id = setTimeout(() => {
        this.state.timers.delete(id)
        if (!this.state.destroyed) fn()
      }, delay)
      this.state.timers.add(id)
      return id
    },

    cancelTimer(id) {
      if (!id) return
      clearTimeout(id)
      this.state.timers.delete(id)
    },

    requestWithGuard(payload, timeoutMs) {
      let timer = null
      const timeoutPromise = new Promise((_, reject) => {
        timer = this.scheduleTimer(
          () => reject(new Error('BLE_TIMEOUT')),
          timeoutMs
        )
      })

      return Promise.race([this.request(payload), timeoutPromise]).finally(() => {
        this.cancelTimer(timer)
      })
    },

    syncNextControl() {
      if (this.state.destroyed || !this.state.ui) return
      const { nextBtn, nextIcon, nextLabel } = this.state.ui
      const isLoading = this.state.loading
      const caption = isLoading
        ? 'Loading...'
        : !this.state.wordData && this.state.hasError
        ? 'Retry'
        : 'Next'

      nextBtn.setProperty(prop.MORE, {
        x: NEXT_CONTROL.btnX,
        y: this.state.buttonY,
        w: NEXT_CONTROL.btnSize,
        h: NEXT_CONTROL.btnSize,
        radius: NEXT_CONTROL.btnRadius,
        normal_color: isLoading ? THEME.nextLoading : THEME.nextIdle,
        press_color: isLoading ? THEME.nextLoading : THEME.nextIdlePress,
        text: ''
      })

      nextIcon.setProperty(prop.MORE, {
        x: NEXT_CONTROL.iconX,
        y: this.state.buttonIconY,
        w: NEXT_CONTROL.iconSize,
        h: NEXT_CONTROL.iconSize,
        src: isLoading ? ICONS.loading : ICONS.next,
        auto_scale: true
      })

      nextLabel.setProperty(prop.MORE, {
        x: NEXT_CONTROL.labelX,
        y: this.state.labelY,
        w: NEXT_CONTROL.labelW,
        h: NEXT_CONTROL.labelH,
        color: isLoading ? THEME.nextLabelLoading : THEME.nextLabel,
        text_size: NEXT_CONTROL.labelSize,
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text: caption
      })
    },

    positionNextAndSpacer(layout) {
      this.state.buttonY = layout.buttonY
      this.state.buttonIconY = layout.buttonIconY
      this.state.labelY = layout.labelY

      this.syncNextControl()

      this.state.ui.spacer.setProperty(prop.MORE, {
        x: 0,
        y: layout.spacerY,
        w: 2,
        h: layout.spacerH,
        color: 0x000000
      })
    },

    applyCardGeometry(group, geom, text) {
      const accentPad = 14
      const accentH = Math.max(16, geom.h - accentPad * 2)

      group.bg.setProperty(prop.MORE, {
        x: BASE_CARD.x,
        y: geom.y,
        w: BASE_CARD.w,
        h: geom.h,
        radius: BASE_CARD.radius,
        color: group.bgColor
      })
      group.accent.setProperty(prop.MORE, {
        x: BASE_CARD.accentX,
        y: geom.y + accentPad,
        w: BASE_CARD.accentW,
        h: accentH,
        radius: 2,
        color: group.accentColor
      })
      group.icon.setProperty(prop.MORE, {
        x: BASE_CARD.iconX,
        y: geom.iconY,
        w: BASE_CARD.iconSize,
        h: BASE_CARD.iconSize
      })
      group.text.setProperty(prop.MORE, {
        ...TEXT_BASE_PROPS,
        x: BASE_CARD.textX,
        y: geom.textY,
        w: BASE_CARD.textW,
        h: geom.textH,
        color: group.textColor,
        text_size: geom.textSize,
        text
      })
    },

    renderWordView(data) {
      if (this.state.destroyed || !this.state.ui) return
      const { wordGroup, defGroup, pronGroup, statusBg, statusText } = this.state.ui
      const layout = computeWordLayout(data)

      statusBg.setProperty(prop.VISIBLE, false)
      statusText.setProperty(prop.VISIBLE, false)

      setGroupVisible(wordGroup, true)
      this.applyCardGeometry(wordGroup, layout.word, data.word)

      setGroupVisible(defGroup, true)
      this.applyCardGeometry(defGroup, layout.def, data.definition)

      if (layout.pron.visible) {
        setGroupVisible(pronGroup, true)
        this.applyCardGeometry(pronGroup, layout.pron, data.pronunciation)
      } else {
        setGroupVisible(pronGroup, false)
      }

      this.positionNextAndSpacer(layout)
    },

    renderStatusView(message) {
      if (this.state.destroyed || !this.state.ui) return
      const { wordGroup, defGroup, pronGroup, statusBg, statusText } = this.state.ui
      const layout = computeStatusLayout()

      setGroupVisible(wordGroup, false)
      setGroupVisible(defGroup, false)
      setGroupVisible(pronGroup, false)

      statusBg.setProperty(prop.VISIBLE, true)
      statusText.setProperty(prop.VISIBLE, true)
      statusText.setProperty(prop.TEXT, message)

      this.positionNextAndSpacer(layout)
    },

    handleNextTap() {
      if (this.state.destroyed || !this.allowTap()) return
      if (this.state.loading) return
      this.fetchRandomWord(true, 0)
    },

    fetchRandomWord(userTriggered = false, attempt = 0) {
      if (this.state.destroyed || this.state.loading) return
      this.state.loading = true
      this.state.hasError = false
      this.syncNextControl()

      if (!this.state.wordData) {
        this.renderStatusView(
          attempt > 0 ? 'Reconnecting to phone...' : 'Fetching random word...'
        )
      }

      this.requestWithGuard({ method: 'FETCH_WORD' }, BLE_TIMEOUT_MS)
        .then((res) => {
          this.state.loading = false
          if (this.state.destroyed) return

          const validWord = res && res.ok ? sanitizeWordData(res.data) : null
          if (validWord) {
            this.state.hasError = false
            this.state.wordData = validWord
            this.saveCachedWord(validWord)
            this.renderWordView(validWord)
            this.scrollToTop()
            return
          }

          const errMsg =
            res && typeof res.message === 'string' && res.message
              ? res.message
              : 'Could not load word'

          this.handleFetchError(errMsg, userTriggered, false, attempt)
        })
        .catch((err) => {
          this.state.loading = false
          if (this.state.destroyed) return

          const isTimeout = err && err.message === 'BLE_TIMEOUT'
          const errMsg = isTimeout
            ? 'Phone not responding.\nOpen Zepp App and tap Retry.'
            : 'Check Zepp phone connection.'
          this.handleFetchError(errMsg, userTriggered, true, attempt)
        })
    },

    handleFetchError(message, userTriggered, retryable, attempt) {
      if (retryable && !userTriggered && attempt < 1) {
        this.scheduleTimer(() => this.fetchRandomWord(false, attempt + 1), 1200)
        return
      }

      this.state.hasError = true

      if (this.state.wordData) {
        this.syncNextControl()
        this.safeToast(message.replace('\n', ' '))
      } else {
        this.renderStatusView(message)
      }
    },

    onCall(req) {
      if (this.state.destroyed || !req) return
      if (req.method === 'CONFIG_UPDATED' && req.params) {
        if (req.params.hasUrl) {
          this.fetchRandomWord(false, 0)
        } else {
          this.state.wordData = null
          this.state.hasError = false
          try {
            storage.setItem(CACHE_KEY, '')
          } catch {}
          this.renderStatusView('No API URL set.\nAdd it in Zepp App settings.')
        }
      }
    },

    onDestroy() {
      this.state.destroyed = true
      if (this.state.timers) {
        this.state.timers.forEach((id) => clearTimeout(id))
        this.state.timers.clear()
      }
    }
  })
)