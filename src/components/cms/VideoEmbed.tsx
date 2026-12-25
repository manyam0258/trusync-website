'use client'

import { Play } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

type Props = { title: string; embedUrl: string; watchUrl: string; providerName: string; posterUrl?: string }

/**
 * Shows a cover picture first and loads YouTube, Vimeo or Loom only after the visitor presses play.
 * That keeps the page fast and sends nothing to the video site before the visitor asks for it.
 */
export function VideoEmbed({ title, embedUrl, watchUrl, providerName, posterUrl }: Props) {
  const [playing, setPlaying] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)

  // The button that had the keyboard focus is gone, so hand the focus to the player.
  useEffect(() => {
    if (playing) frame.current?.focus()
  }, [playing])

  return (
    <>
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-900">
        {playing ? (
          <iframe
            ref={frame}
            src={embedUrl}
            title={title}
            className="absolute inset-0 h-full w-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play video: ${title}`}
            className="group absolute inset-0 flex h-full w-full cursor-pointer items-center justify-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {posterUrl && (
              <Image src={posterUrl} alt="" fill sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
            )}
            <span className="absolute inset-0 bg-slate-900/25 transition-colors group-hover:bg-slate-900/40" />
            <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white text-slate-900 shadow-lg md:h-20 md:w-20">
              <Play className="ml-1 h-7 w-7 fill-current md:h-8 md:w-8" aria-hidden="true" />
            </span>
          </button>
        )}
      </div>
      <p className="mt-2 text-sm text-slate-500">
        Loads from {providerName} when you press play.{' '}
        <a href={watchUrl} target="_blank" rel="noopener noreferrer" className="text-slate-700 underline underline-offset-2 hover:text-primary">
          Watch on {providerName}
        </a>
      </p>
    </>
  )
}
