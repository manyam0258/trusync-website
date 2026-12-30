import Image from 'next/image'
import Link from 'next/link'

import { isMedia } from '@/lib/cms'
import { tagsOf } from '@/lib/tags'

export const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : ''

type Post = {
  id: number | string
  slug?: string | null
  title?: string | null
  excerpt?: string | null
  publishedAt?: string | null
  heroImage?: unknown
  categories?: unknown
  tags?: unknown
}

export function PostCard({ post }: { post: Post }) {
  const hero = isMedia(post.heroImage) ? post.heroImage : null
  const category = ((post.categories as unknown[] | null) ?? []).find((c) => typeof c === 'object' && c !== null) as { title?: string } | undefined
  const tags = tagsOf(post.tags).slice(0, 3)
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <Link href={`/blog/${post.slug}`} aria-label={post.title ?? undefined} className="flex h-full flex-col rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
        {hero?.url ? (
          <Image
            src={hero.url}
            alt={hero.alt || ''}
            width={hero.width || 1200}
            height={hero.height || 630}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="aspect-[16/9] w-full object-cover"
          />
        ) : (
          <div className="aspect-[16/9] w-full bg-slate-100" aria-hidden="true" />
        )}
        <div className="flex flex-1 flex-col p-6">
          <p className="text-sm text-slate-500">
            {category?.title && <span className="font-semibold text-slate-700">{category.title} · </span>}
            <time dateTime={post.publishedAt ?? undefined}>{formatDate(post.publishedAt)}</time>
          </p>
          <h2 className="mt-2 mb-3 text-xl font-semibold text-slate-900 break-words line-clamp-2">{post.title}</h2>
          <p className="text-slate-600 break-words line-clamp-3">{post.excerpt}</p>
          {tags.length > 0 && (
            <p className="mt-auto flex flex-wrap gap-2 pt-5 text-sm text-slate-600">
              {tags.map((t) => (
                <span key={t.slug} className="max-w-full truncate rounded-full bg-slate-100 px-3 py-1">{t.tag}</span>
              ))}
            </p>
          )}
        </div>
      </Link>
    </article>
  )
}
