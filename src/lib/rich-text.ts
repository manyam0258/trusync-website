/** Reads the words and the videos out of rich text saved by the editor. Safe to use in the browser and on the server. */

type Node = { type?: string; text?: string; children?: Node[]; root?: Node; fields?: Record<string, unknown>; tag?: string }

/** Fields inside buttons, accordions and other inserted blocks that hold words a reader sees. */
const TEXT_KEYS = ['title', 'heading', 'body', 'caption', 'transcript', 'label']

const blockText = (fields: Record<string, unknown> | undefined): string => {
  if (!fields) return ''
  const own = TEXT_KEYS.map((k) => (typeof fields[k] === 'string' ? (fields[k] as string) : ''))
  const rows = Object.values(fields).flatMap((v) =>
    Array.isArray(v) ? v.map((row) => (row && typeof row === 'object' ? blockText(row as Record<string, unknown>) : '')) : [],
  )
  return [...own, ...rows].filter(Boolean).join(' ')
}

const walk = (node: unknown, visit: (n: Node) => void) => {
  if (!node || typeof node !== 'object') return
  const n = node as Node
  visit(n)
  if (Array.isArray(n.children)) n.children.forEach((c) => walk(c, visit))
  if (n.root) walk(n.root, visit)
}

export const richTextToPlain = (content: unknown): string => {
  const parts: string[] = []
  walk(content, (n) => {
    if (typeof n.text === 'string') parts.push(n.text)
    if (n.type === 'block') parts.push(blockText(n.fields))
    // Keeps the last word of one paragraph apart from the first word of the next.
    if (n.type === 'paragraph' || n.type === 'heading' || n.type === 'listitem' || n.type === 'linebreak') parts.push('\n')
  })
  return parts.join('').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim()
}

export const headingsOf = (content: unknown): string[] => {
  const out: string[] = []
  walk(content, (n) => {
    if (n.type === 'heading') out.push(richTextToPlain({ children: n.children }))
  })
  return out
}

/** The fields of every video inserted in the text, in order. */
export const videosOf = (content: unknown): Record<string, unknown>[] => {
  const out: Record<string, unknown>[] = []
  walk(content, (n) => {
    if (n.type === 'block' && n.fields?.blockType === 'video') out.push(n.fields)
  })
  return out
}

/** Everything the blog search looks through, kept in one hidden field so a search is a single quick query. */
export const buildSearchText = (post: Record<string, unknown>): string => {
  const faq = Array.isArray(post.faq) ? (post.faq as { question?: string; answer?: string }[]) : []
  const tags = Array.isArray(post.tags) ? (post.tags as { tag?: string }[]) : []
  const keywords = Array.isArray(post.keywords) ? (post.keywords as string[]) : []
  return [
    post.title,
    post.excerpt,
    post.focusKeyword,
    ...keywords,
    ...tags.map((t) => t?.tag),
    richTextToPlain(post.content),
    ...faq.flatMap((f) => [f?.question, f?.answer]),
  ]
    .filter((v) => typeof v === 'string' && v)
    .join('\n')
    .slice(0, 200_000)
}
