import { absoluteUrl, isMedia } from '@/lib/cms'
import { parseVideoUrl, PROVIDER_NAMES } from '@/lib/video'

import { VideoEmbed } from './VideoEmbed'

export type VideoValue = {
  source?: string | null
  url?: string | null
  video?: unknown
  title?: string | null
  caption?: string | null
  poster?: unknown
  transcript?: string | null
}

type UploadedVideo = { url?: string | null; mimeType?: string | null; createdAt?: string | null }

/** Works out what to play. Returns null when the link is not usable or the file was deleted. */
const resolve = (v: VideoValue) => {
  const poster = isMedia(v.poster) && v.poster.url ? v.poster.url : undefined
  if (v.source === 'upload') {
    const file = (typeof v.video === 'object' ? v.video : null) as UploadedVideo | null
    return file?.url ? { fileUrl: file.url, mimeType: file.mimeType ?? undefined, poster, uploadedAt: file.createdAt } : null
  }
  const parsed = parseVideoUrl(v.url)
  return parsed ? { ...parsed, poster: poster ?? parsed.thumbnailUrl } : null
}

export function VideoPlayer({ value, className = '' }: { value: VideoValue; className?: string }) {
  const video = resolve(value)
  if (!video) return null
  const title = value.title || 'Video'
  return (
    <figure className={className}>
      {video.fileUrl ? (
        <video
          controls
          playsInline
          preload="metadata"
          poster={video.poster}
          aria-label={title}
          className="aspect-video w-full rounded-2xl bg-slate-900"
        >
          {/* "#t=0.1" makes browsers show the first frame when there is no cover image, instead of an empty box. */}
          <source src={video.poster ? video.fileUrl : `${video.fileUrl}#t=0.1`} type={'mimeType' in video ? video.mimeType : undefined} />
          <a href={video.fileUrl}>Download the video: {title}</a>
        </video>
      ) : (
        'embedUrl' in video &&
        video.embedUrl && (
          <VideoEmbed
            title={title}
            embedUrl={video.embedUrl}
            watchUrl={video.watchUrl}
            providerName={PROVIDER_NAMES[video.provider]}
            posterUrl={video.poster}
          />
        )
      )}
      {value.caption && <figcaption className="mt-2 text-sm text-slate-600">{value.caption}</figcaption>}
      {value.transcript && (
        <details className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-base">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-slate-900">Read the transcript</summary>
          <p className="mt-3 whitespace-pre-line text-slate-600">{value.transcript}</p>
        </details>
      )}
    </figure>
  )
}

/** VideoObject structured data, so search engines can list the video. Null when a required value is missing. */
export function videoJsonLd(value: VideoValue, fallback: { description?: string | null; date?: string | null; image: string }) {
  const video = resolve(value)
  if (!video || !value.title) return null
  return {
    '@type': 'VideoObject',
    name: value.title,
    description: value.caption || fallback.description || value.title,
    thumbnailUrl: [video.poster ? absoluteUrl(video.poster) : fallback.image],
    uploadDate: ('uploadedAt' in video && video.uploadedAt) || fallback.date || undefined,
    ...(video.fileUrl ? { contentUrl: absoluteUrl(video.fileUrl) } : {}),
    // The address without autoplay is the one search engines should use.
    ...('embedUrl' in video && video.embedUrl ? { embedUrl: video.embedUrl.replace('autoplay=1&', '').replace('?autoplay=1', '') } : {}),
    ...(value.transcript ? { transcript: value.transcript } : {}),
  }
}
