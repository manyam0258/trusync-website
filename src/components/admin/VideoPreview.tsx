'use client'

import { useDocumentInfo } from '@payloadcms/ui'

/** Plays the uploaded video at the top of its page in the Videos library. */
export const VideoPreview = () => {
  const { savedDocumentData } = useDocumentInfo()
  const url = savedDocumentData?.url as string | undefined
  if (!url) return null
  return <video key={url} className="ts-video-preview" src={url} controls preload="metadata" aria-label="Preview of this video" />
}
