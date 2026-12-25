import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { ImageResponse } from 'next/og'
import sharp from 'sharp'

import { getPost, getSiteSettings, isMedia } from '@/lib/cms'

export const dynamic = 'force-dynamic'

const SIZE = { width: 1200, height: 630 }
// The address changes when the post changes (see shareImageUrl), so the picture itself may be kept for long.
const CACHE = { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' }

/** A picture from the media library, cut to the size every network expects, as a JPEG they can all read. */
async function fromMedia(value: unknown): Promise<Uint8Array<ArrayBuffer> | null> {
  const filename = isMedia(value) ? (value as { filename?: string }).filename : undefined
  if (!filename) return null
  try {
    const file = await readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), 'media', path.basename(filename)))
    const jpeg = await sharp(file).resize(SIZE.width, SIZE.height, { fit: 'cover' }).flatten({ background: '#ffffff' }).jpeg({ quality: 82 }).toBuffer()
    return new Uint8Array(jpeg)
  } catch {
    return null // Missing or unreadable file: use the next choice.
  }
}

/** Link preview picture: the SEO image, else the hero image, else the site's default, else a card with the title. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { doc: post } = await getPost((await params).slug, false)
  if (!post) return new Response('Not found', { status: 404 })
  const settings = await getSiteSettings()
  const meta = (post.meta ?? {}) as { image?: unknown }

  for (const choice of [meta.image, post.heroImage, settings.defaultShareImage]) {
    const jpeg = await fromMedia(choice)
    if (jpeg) return new Response(jpeg, { headers: { 'Content-Type': 'image/jpeg', ...CACHE } })
  }

  const title = String(post.title ?? '')
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#0f172a', padding: 72, color: '#ffffff' }}>
        <div style={{ display: 'flex', fontSize: 34, color: '#7dd3fc' }}>TruSync blog</div>
        <div style={{ display: 'flex', fontSize: title.length > 80 ? 54 : 68, lineHeight: 1.15 }}>
          {title.length > 140 ? `${title.slice(0, 139)}…` : title}
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#cbd5e1' }}>trusync.in</div>
      </div>
    ),
    { ...SIZE, headers: CACHE },
  )
}
