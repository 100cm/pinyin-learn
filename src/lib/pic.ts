/**
 * Pictures: emoji characters are used as keys in the data files and rendered as
 * Fluent Emoji 3D artwork (public/pic/<codepoints>.webp, see scripts/pics.ts).
 */

/** One emoji: keycaps, flags, ZWJ sequences, skin tones and VS16 included. */
export const EMOJI_RE =
  /[#*0-9]\uFE0F?\u20E3|[\u{1F1E6}-\u{1F1FF}]{2}|\p{Extended_Pictographic}\uFE0F?[\u{1F3FB}-\u{1F3FF}]?(?:\u200D\p{Extended_Pictographic}\uFE0F?[\u{1F3FB}-\u{1F3FF}]?)*/gu

/** File name for an emoji: lower-case code points without FE0F, joined by '-'. */
export function picName(e: string): string {
  return [...e]
    .map((c) => c.codePointAt(0)!)
    .filter((c) => c !== 0xfe0f)
    .map((c) => c.toString(16))
    .join('-')
}

const BASE = typeof import.meta.env === 'object' ? import.meta.env.BASE_URL : './'

export function picUrl(e: string): string {
  return `${BASE}pic/${picName(e)}.webp`
}
