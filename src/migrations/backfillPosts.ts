import { sql, type MigrateUpArgs } from '@payloadcms/db-postgres'

import { buildSearchText } from '../lib/rich-text'
import { tagSlug } from '../lib/tags'

type Row = Record<string, unknown>

/**
 * Posts written before the blog had search and tag pages get their search text and tag addresses here.
 * Later saves fill both in (src/collections/Posts.ts). Plain SQL, so it keeps working when the collection changes.
 */
export async function backfillPosts(db: MigrateUpArgs['db']): Promise<void> {
  const rows = async (query: ReturnType<typeof sql>) => (await db.execute(query)).rows as Row[]
  const posts = await rows(sql`SELECT "id", "title", "excerpt", "content" FROM "posts" WHERE "search_text" IS NULL`)
  const tags = await rows(sql`SELECT "id", "_parent_id", "tag" FROM "posts_tags"`)
  const faq = await rows(sql`SELECT "_parent_id", "question", "answer" FROM "posts_faq"`)

  for (const t of tags) {
    await db.execute(sql`UPDATE "posts_tags" SET "slug" = ${tagSlug(t.tag)} WHERE "id" = ${t.id} AND "slug" IS NULL`)
  }
  for (const p of posts) {
    const mine = (list: Row[]) => list.filter((r) => r._parent_id === p.id)
    const text = buildSearchText({ ...p, tags: mine(tags), faq: mine(faq) })
    await db.execute(sql`UPDATE "posts" SET "search_text" = ${text} WHERE "id" = ${p.id}`)
  }
}
