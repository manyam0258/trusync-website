/**
 * Video links an editor may paste: YouTube, Vimeo, Loom, or a direct https link to an .mp4 or .webm file.
 * Only these are turned into a player, so a post can never load an arbitrary page in a frame.
 */
export type ParsedVideo = {
  provider: 'youtube' | 'vimeo' | 'loom' | 'file'
  /** Address of the player frame. Empty for a direct file. */
  embedUrl?: string
  /** Direct file address. Only for provider "file". */
  fileUrl?: string
  /** Public page of the video, for people and crawlers that do not load the player. */
  watchUrl: string
  thumbnailUrl?: string
}

export const PROVIDER_NAMES: Record<ParsedVideo['provider'], string> = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  loom: 'Loom',
  file: 'Video file',
}

export const VIDEO_URL_HELP = 'Paste a YouTube, Vimeo or Loom link, or an https link to an .mp4 or .webm file.'

/** "90", "90s" or "1m30s" to seconds. */
const seconds = (value: string | null): number => {
  if (!value) return 0
  if (/^\d+s?$/.test(value)) return Number.parseInt(value, 10)
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value)
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0
}

export function parseVideoUrl(value: unknown): ParsedVideo | null {
  if (typeof value !== 'string') return null
  let url: URL
  try {
    url = new URL(value.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, '')
  const parts = url.pathname.split('/').filter(Boolean)

  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id =
      host === 'youtu.be'
        ? parts[0]
        : ['embed', 'shorts', 'live'].includes(parts[0])
          ? parts[1]
          : url.searchParams.get('v')
    if (!id || !/^[\w-]{11}$/.test(id)) return null
    const start = seconds(url.searchParams.get('t') ?? url.searchParams.get('start'))
    return {
      provider: 'youtube',
      // The "nocookie" player sets no tracking cookie until the visitor presses play.
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${start ? `&start=${start}` : ''}`,
      watchUrl: `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ''}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    }
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const at = parts.findIndex((p) => /^\d{6,}$/.test(p))
    if (at < 0) return null
    const id = parts[at]
    // Unlisted Vimeo videos carry a second key, either as the next path part or as ?h=
    const key = url.searchParams.get('h') ?? parts[at + 1]
    const hash = key && /^[a-f0-9]{6,}$/i.test(key) ? key : ''
    return {
      provider: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1${hash ? `&h=${hash}` : ''}`,
      watchUrl: `https://vimeo.com/${id}${hash ? `/${hash}` : ''}`,
    }
  }

  if (host === 'loom.com') {
    const id = ['share', 'embed'].includes(parts[0]) ? parts[1] : undefined
    if (!id || !/^[a-f0-9]{32}$/i.test(id)) return null
    return { provider: 'loom', embedUrl: `https://www.loom.com/embed/${id}?autoplay=1`, watchUrl: `https://www.loom.com/share/${id}` }
  }

  if (url.protocol === 'https:' && /\.(mp4|webm)$/i.test(url.pathname)) {
    return { provider: 'file', fileUrl: url.toString(), watchUrl: url.toString() }
  }
  return null
}
