import { align, text_style, getTextLayout } from '@zos/ui'
import { getDeviceInfo, SCREEN_SHAPE_SQUARE } from '@zos/device'

let DEVICE_WIDTH = 466
let DEVICE_HEIGHT = 466
let IS_ROUND = true

try {
  const info = getDeviceInfo()
  if (info && Number(info.width) > 0) DEVICE_WIDTH = Number(info.width)
  if (info && Number(info.height) > 0) DEVICE_HEIGHT = Number(info.height)
  if (info && typeof info.screenShape === 'number') {
    IS_ROUND = info.screenShape !== SCREEN_SHAPE_SQUARE
  }
} catch {}

const SCALE = Math.min(DEVICE_WIDTH, DEVICE_HEIGHT) / 466
export const sc = (val) => Math.max(1, Math.round(val * SCALE))

const CX = Math.floor(DEVICE_WIDTH / 2)
const CARD_W = Math.round(DEVICE_WIDTH * (IS_ROUND ? 0.78 : 0.90))
const CARD_X = Math.floor((DEVICE_WIDTH - CARD_W) / 2)

const LOGO_SIZE = sc(46)
const LOGO_Y = IS_ROUND ? sc(20) : sc(14)
const CONTENT_TOP_Y = LOGO_Y + LOGO_SIZE + sc(16)

const ACCENT_W = sc(4)
const ACCENT_X = CARD_X + sc(10)
const ICON_SIZE = 36
const CARD_PAD_Y = sc(15)
const ICON_X = ACCENT_X + ACCENT_W + sc(12)
const TEXT_X = ICON_X + ICON_SIZE + sc(12)
const TEXT_W = Math.max(120, CARD_X + CARD_W - sc(18) - TEXT_X)

const NEXT_BTN_SIZE = sc(74)
const NEXT_BTN_X = CX - Math.floor(NEXT_BTN_SIZE / 2)
const NEXT_ICON_SIZE = sc(40)
const NEXT_ICON_X = CX - Math.floor(NEXT_ICON_SIZE / 2)
const LABEL_W = sc(180)
const LABEL_H = sc(28)
const LABEL_X = CX - Math.floor(LABEL_W / 2)

export const THEME = {
  wordBg: 0x0d211b,
  wordAccent: 0x22c55e,
  wordText: 0x6ee7b7,
  defBg: 0x1c1812,
  defAccent: 0xf59e0b,
  defText: 0xf8fafc,
  pronBg: 0x0e1d2f,
  pronAccent: 0x38bdf8,
  pronText: 0x7dd3fc,
  statusBg: 0x151924,
  statusText: 0xcbd5e1,
  nextIdle: 0x1e293b,
  nextIdlePress: 0x334155,
  nextLoading: 0x172030,
  nextLabel: 0x94a3b8,
  nextLabelLoading: 0x38bdf8
}

export const HEADER_LOGO_STYLE = {
  x: CX - Math.floor(LOGO_SIZE / 2),
  y: LOGO_Y,
  w: LOGO_SIZE,
  h: LOGO_SIZE,
  src: 'icon.png',
  auto_scale: true
}

export const BASE_CARD = {
  x: CARD_X,
  w: CARD_W,
  radius: sc(24),
  accentX: ACCENT_X,
  accentW: ACCENT_W,
  iconX: ICON_X,
  iconSize: ICON_SIZE,
  textX: TEXT_X,
  textW: TEXT_W,
  padY: CARD_PAD_Y
}

export const NEXT_CONTROL = {
  btnX: NEXT_BTN_X,
  btnSize: NEXT_BTN_SIZE,
  btnRadius: Math.floor(NEXT_BTN_SIZE / 2),
  iconX: NEXT_ICON_X,
  iconSize: NEXT_ICON_SIZE,
  labelX: LABEL_X,
  labelW: LABEL_W,
  labelH: LABEL_H,
  labelSize: sc(20),
  labelGap: sc(8)
}

export const TEXT_BASE_PROPS = {
  align_h: align.LEFT,
  align_v: align.TOP,
  text_style: text_style.WRAP
}

export const STATUS_CARD_STYLE = {
  x: CARD_X,
  y: CONTENT_TOP_Y + sc(10),
  w: CARD_W,
  h: sc(152),
  radius: sc(26),
  color: THEME.statusBg
}

export const STATUS_TEXT_STYLE = {
  x: CARD_X + sc(20),
  y: CONTENT_TOP_Y + sc(24),
  w: CARD_W - sc(40),
  h: sc(124),
  color: THEME.statusText,
  text_size: sc(24),
  align_h: align.CENTER_H,
  align_v: align.CENTER_V,
  text_style: text_style.WRAP,
  text: 'Fetching random word...'
}

export function measureMultilineHeight(text, textSize, textWidth) {
  const safeText = typeof text === 'string' && text ? text : ' '
  try {
    const layout = getTextLayout(safeText, {
      text_size: textSize,
      text_width: textWidth,
      wrapped: 1
    })
    if (layout && Number(layout.height) > 0) {
      return Math.ceil(Number(layout.height)) + sc(14)
    }
  } catch {}

  const charsPerLine = Math.max(6, Math.floor(textWidth / (textSize * 0.56)))
  const lines = Math.max(1, Math.ceil(safeText.length / charsPerLine))
  return lines * Math.ceil(textSize * 1.4) + sc(16)
}

export function computeWordLayout({ word, definition, pronunciation }) {
  const wordSize = word.length > 15 ? sc(24) : sc(28)
  const defSize = sc(23)
  const pronSize = sc(22)

  const wordTextH = measureMultilineHeight(word, wordSize, TEXT_W)
  const wordCardH = Math.max(ICON_SIZE, wordTextH) + CARD_PAD_Y * 2
  const wordY = CONTENT_TOP_Y

  const defTextH = measureMultilineHeight(definition, defSize, TEXT_W)
  const defCardH = Math.max(ICON_SIZE, defTextH) + CARD_PAD_Y * 2
  const defY = wordY + wordCardH + sc(12)

  const hasPron = Boolean(pronunciation)
  let pronY = defY + defCardH
  let pronCardH = 0
  let pronTextH = 0

  if (hasPron) {
    pronY = defY + defCardH + sc(16)
    pronTextH = measureMultilineHeight(pronunciation, pronSize, TEXT_W)
    pronCardH = Math.max(ICON_SIZE, pronTextH) + CARD_PAD_Y * 2
  }

  const lastBottom = hasPron ? pronY + pronCardH : defY + defCardH
  const buttonY = lastBottom + sc(22)
  const buttonIconY = buttonY + Math.floor((NEXT_BTN_SIZE - NEXT_ICON_SIZE) / 2)
  const labelY = buttonY + NEXT_BTN_SIZE + NEXT_CONTROL.labelGap
  const spacerY = labelY + LABEL_H
  const spacerH = IS_ROUND ? sc(66) : sc(24)

  return {
    word: {
      y: wordY,
      h: wordCardH,
      textY: wordY + CARD_PAD_Y,
      textH: wordTextH,
      iconY: wordY + CARD_PAD_Y + Math.max(0, Math.floor((wordSize - ICON_SIZE) / 2)),
      textSize: wordSize
    },
    def: {
      y: defY,
      h: defCardH,
      textY: defY + CARD_PAD_Y,
      textH: defTextH,
      iconY: defY + CARD_PAD_Y,
      textSize: defSize
    },
    pron: {
      visible: hasPron,
      y: pronY,
      h: pronCardH,
      textY: pronY + CARD_PAD_Y,
      textH: pronTextH,
      iconY: pronY + CARD_PAD_Y,
      textSize: pronSize
    },
    buttonY,
    buttonIconY,
    labelY,
    spacerY,
    spacerH
  }
}

export function computeStatusLayout() {
  const buttonY = STATUS_CARD_STYLE.y + STATUS_CARD_STYLE.h + sc(22)
  const buttonIconY = buttonY + Math.floor((NEXT_BTN_SIZE - NEXT_ICON_SIZE) / 2)
  const labelY = buttonY + NEXT_BTN_SIZE + NEXT_CONTROL.labelGap
  return {
    buttonY,
    buttonIconY,
    labelY,
    spacerY: labelY + LABEL_H,
    spacerH: IS_ROUND ? sc(54) : sc(20)
  }
}