import Link from 'next/link'

import { tagPath, type Tag } from '@/lib/tags'

/** Tags as links to the page that lists every post with that tag. */
export function TagList({ tags, label = 'Tags' }: { tags: Tag[]; label?: string }) {
  if (!tags.length) return null
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {tags.map((t) => (
        <li key={t.slug} className="max-w-full">
          <Link
            href={tagPath(t.slug)}
            rel="tag"
            className="inline-flex min-h-11 max-w-full items-center rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-primary hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t.tag}
          </Link>
        </li>
      ))}
    </ul>
  )
}
