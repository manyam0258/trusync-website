import { draftMode } from 'next/headers'
import { permanentRedirect, redirect } from 'next/navigation'
import type { Where } from 'payload'

import { getPayloadClient } from './payload'
import { serverUrl } from './server-url'
import { richTextToPlain } from './rich-text'
import { isSafeRedirectTarget } from './safe-url'
import { tagsOf } from './tags'

export const SITE_URL = serverUrl()
export const SITE_NAME = 'TruSync'
export const POSTS_PER_PAGE = 12

export type MediaDoc = {
  url?: string | null
  alt?: string | null
  width?: number | null
  height?: number | null
}

export const isMedia = (value: unknown): value is MediaDoc =>
  typeof value === 'object' && value !== null && 'url' in value

export const absoluteUrl = (path: string) => {
  if (/^https?:\/\//.test(path)) return path
  const url = `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
  return url === `${SITE_URL}/` ? SITE_URL : url.replace(/\/$/, '')
}

/** True when an editor opened the site through the admin's Preview or Live Preview button. */
export async function isPreview(): Promise<boolean> {
  try {
    return (await draftMode()).isEnabled
  } catch {
    return false
  }
}

export async function getPage(path: string, preview = false) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'pages',
    where: preview
      ? { slug: { equals: path } }
      : { and: [{ slug: { equals: path } }, { _status: { equals: 'published' } }] },
    limit: 1,
    depth: 2,
    draft: preview,
    overrideAccess: preview,
  })
  return { doc: docs[0] ?? null, preview }
}

export async function getPost(slug: string, preview = false) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'posts',
    where: preview
      ? { slug: { equals: slug } }
      : { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    limit: 1,
    depth: 2,
    draft: preview,
    overrideAccess: preview,
  })
  return { doc: docs[0] ?? null, preview }
}

export async function getPosts({
  page = 1,
  limit = POSTS_PER_PAGE,
  categoryId,
  tagSlug,
}: { page?: number; limit?: number; categoryId?: number | string; tagSlug?: string } = {}) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'posts',
    where: {
      and: [
        { _status: { equals: 'published' } },
        ...(categoryId ? [{ categories: { contains: categoryId } }] : []),
        ...(tagSlug ? [{ 'tags.slug': { equals: tagSlug } }] : []),
      ],
    },
    sort: '-publishedAt',
    page,
    limit,
    depth: 1,
  })
  return { docs: result.docs, totalPages: result.totalPages, totalDocs: result.totalDocs, page: result.page ?? page }
}

export async function getCategories() {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'categories', limit: 100, sort: 'title', depth: 0 })
  return docs
}

export async function getCategoryBySlug(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'categories', where: { slug: { equals: slug } }, limit: 1, depth: 0 })
  return docs[0] ?? null
}

/** Every tag used on a published post, most used first. */
export async function getTags(): Promise<{ tag: string; slug: string; count: number }[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'posts',
    where: { _status: { equals: 'published' } },
    limit: 1000,
    depth: 0,
    pagination: false,
    select: { tags: true },
  })
  const all = new Map<string, { tag: string; slug: string; count: number }>()
  for (const doc of docs) {
    for (const t of tagsOf(doc.tags)) {
      const entry = all.get(t.slug)
      if (entry) entry.count++
      else all.set(t.slug, { ...t, count: 1 })
    }
  }
  return [...all.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}

export const MAX_QUERY = 100

/** The search box text, trimmed and shortened. */
export const cleanQuery = (value: unknown): string =>
  (typeof value === 'string' ? value : '').replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY)

/**
 * Searches published blog posts only. Every word must appear somewhere in the post (title, summary, text, FAQ,
 * tags, keywords) or in its category name. Matches in the title count most, then tags and keywords, then the summary.
 */
export async function searchPosts(query: string, page = 1, limit = POSTS_PER_PAGE) {
  const terms = [...new Set(cleanQuery(query).toLowerCase().split(' ').filter(Boolean))].slice(0, 8)
  if (!terms.length) return { docs: [], totalPages: 0, totalDocs: 0, page: 1 }
  const payload = await getPayloadClient()
  const matches = await payload.find({
    collection: 'posts',
    where: {
      and: [
        { _status: { equals: 'published' } },
        ...terms.map((t): Where => ({ or: [{ searchText: { contains: t } }, { 'categories.title': { contains: t } }] })),
      ],
    },
    sort: '-publishedAt',
    limit: 500,
    depth: 0,
    pagination: false,
    select: { title: true, excerpt: true, tags: true, focusKeyword: true, keywords: true },
  })
  const has = (text: unknown, term: string) => String(text ?? '').toLowerCase().includes(term)
  const ranked = matches.docs
    .map((d) => {
      const labels = [d.focusKeyword, ...((d.keywords as string[] | null) ?? []), ...tagsOf(d.tags).map((t) => t.tag)].join(' ')
      const score = terms.reduce((n, t) => n + (has(d.title, t) ? 4 : 0) + (has(labels, t) ? 2 : 0) + (has(d.excerpt, t) ? 1 : 0), 0)
      return { id: d.id, score }
    })
    // Sorting keeps the order of equal scores, so newer posts stay first.
    .sort((a, b) => b.score - a.score)

  const totalPages = Math.ceil(ranked.length / limit)
  const current = Math.min(Math.max(1, page), Math.max(1, totalPages))
  const ids = ranked.slice((current - 1) * limit, current * limit).map((r) => r.id)
  if (!ids.length) return { docs: [], totalPages: 0, totalDocs: 0, page: 1 }
  const { docs } = await payload.find({ collection: 'posts', where: { id: { in: ids } }, limit: ids.length, depth: 1 })
  const byId = new Map(docs.map((d) => [d.id, d]))
  return { docs: ids.flatMap((id) => byId.get(id) ?? []), totalPages, totalDocs: ranked.length, page: current }
}

const idOf = (value: unknown) => (typeof value === 'object' && value ? (value as { id: number | string }).id : (value as number | string))

/**
 * Posts to show under a post: the ones an editor picked, then posts that share a category or a tag
 * (most in common first, newest first). Empty when nothing is related.
 */
export async function getRelatedPosts(
  post: { id: number | string; relatedPosts?: unknown; categories?: unknown; tags?: unknown },
  max = 3,
) {
  const chosen = ((post.relatedPosts as unknown[]) ?? []).filter(
    (p): p is { id: number | string; _status?: string } =>
      typeof p === 'object' && p !== null && (p as { _status?: string })._status === 'published' && (p as { id: unknown }).id !== post.id,
  )
  if (chosen.length >= max) return chosen.slice(0, max)

  const categoryIds = ((post.categories as unknown[]) ?? []).map(idOf).filter(Boolean)
  const tagSlugs = tagsOf(post.tags).map((t) => t.slug)
  const shared: Where[] = [
    ...(categoryIds.length ? [{ categories: { in: categoryIds } }] : []),
    ...(tagSlugs.length ? [{ 'tags.slug': { in: tagSlugs } }] : []),
  ]
  if (!shared.length) return chosen

  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'posts',
    where: {
      and: [
        { _status: { equals: 'published' } },
        { id: { not_in: [post.id, ...chosen.map((p) => p.id)] } },
        { or: shared },
      ],
    },
    sort: '-publishedAt',
    limit: 50,
    depth: 1,
  })
  const inCommon = (d: Record<string, unknown>) =>
    2 * ((d.categories as unknown[]) ?? []).filter((c) => categoryIds.includes(idOf(c))).length +
    tagsOf(d.tags).filter((t) => tagSlugs.includes(t.slug)).length
  const ranked = docs.map((doc) => ({ doc, n: inCommon(doc) })).sort((a, b) => b.n - a.n)
  return [...chosen, ...ranked.map((r) => r.doc)].slice(0, max)
}

export type SiteSettings = {
  siteName?: string
  legalName?: string
  defaultDescription?: string
  defaultShareImage?: unknown
  blogCta?: { heading?: string; body?: string; buttonLabel?: string; buttonUrl?: string }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const payload = await getPayloadClient()
    return (await payload.findGlobal({ slug: 'site-settings', depth: 1 })) as SiteSettings
  } catch {
    return {}
  }
}

export const wordCount = (content: unknown): number => richTextToPlain(content).split(/\s+/).filter(Boolean).length

/** Minutes to read, from the words in the rich text body. */
export const readingMinutes = (content: unknown): number => Math.max(1, Math.round(wordCount(content) / 200))

const REFERENCE_PREFIX: Record<string, string> = { posts: '/blog', categories: '/blog/category', pages: '' }

/** The public address of a CMS document, for example in a link or a redirect that points at it. */
export const docPath = (collection: string | undefined, slug: string): string =>
  collection === 'pages' && slug === 'home' ? '/' : `${REFERENCE_PREFIX[collection ?? ''] ?? ''}/${slug}`

export async function findRedirect(path: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'redirects',
    where: { from: { in: [`/${path}`, path] } },
    limit: 1,
    depth: 1,
  })
  const doc = docs[0] as
    | { to?: { type?: string; url?: string; reference?: { value?: { slug?: string }; relationTo?: string } }; type?: string }
    | undefined
  if (!doc?.to) return null
  let target = doc.to.url
  if (doc.to.type === 'reference' && doc.to.reference?.value?.slug) {
    target = docPath(doc.to.reference.relationTo, doc.to.reference.value.slug)
  }
  // A redirect that points at the page being requested would loop forever.
  if (!target || target === `/${path}` || target === path) return null
  if (!isSafeRedirectTarget(target)) return null
  return { target, permanent: doc.type !== '302' }
}

/** 301 rules answer with HTTP 308 and 302 rules with 307, so search engines treat them correctly. */
export function followRedirect(moved: { target: string; permanent: boolean }): never {
  if (moved.permanent) permanentRedirect(moved.target)
  redirect(moved.target)
}
