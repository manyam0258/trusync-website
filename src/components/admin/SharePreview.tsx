'use client'

import { useFormFields, usePayloadAPI } from '@payloadcms/ui'

const idOf = (value: unknown): number | string | null => {
  if (typeof value === 'number' || typeof value === 'string') return value || null
  return (value as { id?: number | string } | null)?.id ?? null
}

/** How the link looks when someone shares it on LinkedIn, WhatsApp, Facebook or X. Follows the form as you type. */
export const SharePreview = () => {
  const read = (path: string) => (fields: Record<string, { value?: unknown } | undefined>) => fields[path]?.value
  const metaTitle = useFormFields(([f]) => read('meta.title')(f))
  const docTitle = useFormFields(([f]) => read('title')(f))
  const metaText = useFormFields(([f]) => read('meta.description')(f))
  const excerpt = useFormFields(([f]) => read('excerpt')(f))
  const metaImage = useFormFields(([f]) => read('meta.image')(f))
  const heroImage = useFormFields(([f]) => read('heroImage')(f))
  const imageId = idOf(metaImage) ?? idOf(heroImage)
  const [{ data }] = usePayloadAPI(imageId ? `/api/media/${imageId}` : '', { initialParams: { depth: 0 } })
  const image = imageId && idOf(data) === imageId ? (data as { url?: string; thumbnailURL?: string }) : null

  const title = String(metaTitle || docTitle || 'Title of the post')
  const text = String(metaText || excerpt || '')
  return (
    <div className="ts-share">
      <h3>Social share preview</h3>
      <p className="ts-share__help">
        How the link looks when shared. The picture is the image above, or the hero image when that is empty. 1200 by 630 pixels works best;
        other shapes are cropped to fit.
      </p>
      <div className="ts-share__card">
        {image?.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin-only preview of an uploaded file
          <img src={image.thumbnailURL || image.url} alt="" />
        ) : (
          <div className="ts-share__empty">No image chosen. A card with the title, or the default share image, is used.</div>
        )}
        <div className="ts-share__text">
          <span>trusync.in</span>
          <strong>{title}</strong>
          {text && <p>{text}</p>}
        </div>
      </div>
    </div>
  )
}
