/**
 * The address form of a tag. Unlike page slugs it keeps letters of any script,
 * so a Telugu or Hindi tag gets a working address too.
 */
export const tagSlug = (tag: unknown): string =>
  String(tag ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')

/** Lowercase percent-encoding, because src/proxy.ts redirects any address with capital letters. */
export const tagPath = (slug: string) => `/blog/tag/${encodeURIComponent(slug).toLowerCase()}`

export type Tag = { tag: string; slug: string }

/** The tags of a post, without empty or repeated ones. */
export const tagsOf = (value: unknown): Tag[] => {
  const seen = new Set<string>()
  const out: Tag[] = []
  for (const row of Array.isArray(value) ? value : []) {
    const tag = String((row as { tag?: unknown })?.tag ?? '').trim()
    const slug = tagSlug(tag)
    if (!slug || seen.has(slug)) continue
    seen.add(slug)
    out.push({ tag, slug })
  }
  return out
}

/** Focus keyword first, then the supporting ones, without repeats. */
export const keywordsOf = (post: Record<string, unknown>): string[] => {
  const all = [post.focusKeyword, ...(Array.isArray(post.keywords) ? post.keywords : [])]
  const seen = new Set<string>()
  return all
    .map((k) => String(k ?? '').trim())
    .filter((k) => k && !seen.has(k.toLowerCase()) && seen.add(k.toLowerCase()))
}

/** Tag pages with fewer posts than this are kept out of search engines and the sitemap. */
export const MIN_POSTS_TO_INDEX = 2
