import type { CollectionAfterChangeHook, CollectionBeforeChangeHook } from 'payload'

import { safeRevalidate } from './revalidate'

type Slugged = 'posts' | 'pages' | 'categories'

const contextKey = (collection: Slugged, id: unknown) => `liveSlug:${collection}:${id}`

/**
 * Runs just before a change goes live and notes the address visitors use right now.
 *
 * The hook arguments alone are not enough: with autosave, the previous version is usually a draft that already
 * has the new slug, so the change would look like no change at all. The stored document still has the live slug.
 */
export const rememberLiveSlug =
  (collection: Slugged): CollectionBeforeChangeHook =>
  async ({ data, originalDoc, operation, req }) => {
    if (operation !== 'update' || !originalDoc?.id) return data
    const status = data._status ?? originalDoc._status
    if (status && status !== 'published') return data // a draft: nothing changes for visitors yet

    const live = (await req.payload.findByID({
      collection,
      id: originalDoc.id,
      depth: 0,
      draft: false,
      disableErrors: true,
      overrideAccess: true,
      req,
    })) as { slug?: string; _status?: string; publishedAt?: string } | null
    // A post that was public before and is unpublished now still has links pointing at it.
    const wasPublic = live && (!live._status || live._status === 'published' || !!live.publishedAt)
    // Always go through req.context: the lookup above can replace that object, and a value stored in the
    // `context` argument of this hook would then be lost.
    if (wasPublic && live.slug) req.context[contextKey(collection, originalDoc.id)] = live.slug
    return data
  }

/**
 * When something public gets a new slug, the old URL would turn into a 404.
 * This adds a 301 redirect from the old URL to the document, and removes any
 * redirect that points away from the new URL so the two can never loop.
 * The redirect points at the document, not at an address, so it stays right after further renames.
 */
export const redirectOnSlugChange =
  (collection: Slugged, prefix: string): CollectionAfterChangeHook =>
  async ({ doc, req }) => {
    const key = contextKey(collection, doc.id)
    const oldSlug = req.context[key] as string | undefined
    delete req.context[key]
    if (!oldSlug || !doc.slug || oldSlug === doc.slug) return doc

    const urlFor = (slug: string) => `${prefix}/${slug}`.replace(/\/{2,}/g, '/')
    const from = urlFor(oldSlug)
    const current = urlFor(doc.slug)

    try {
      await req.payload.delete({ collection: 'redirects', where: { from: { equals: current } }, req, overrideAccess: true })
      const existing = await req.payload.find({ collection: 'redirects', where: { from: { equals: from } }, limit: 1, req, overrideAccess: true })
      const data = { from, type: '301', to: { type: 'reference', reference: { relationTo: collection, value: doc.id } } }
      if (existing.docs[0]) {
        await req.payload.update({ collection: 'redirects', id: existing.docs[0].id, data, req, overrideAccess: true })
      } else {
        await req.payload.create({ collection: 'redirects', data, req, overrideAccess: true })
      }
      // Refresh the old address (maybe still cached as the page itself) and the addresses of earlier renames,
      // whose cached redirects still lead to the previous slug.
      const earlier = await req.payload.find({
        collection: 'redirects',
        where: { and: [{ 'to.reference.relationTo': { equals: collection } }, { 'to.reference.value': { equals: doc.id } }] },
        depth: 0,
        pagination: false,
        req,
        overrideAccess: true,
      })
      safeRevalidate([...new Set([from, current, ...earlier.docs.map((r) => String(r.from))])])
    } catch (err) {
      req.payload.logger.error({ err, msg: 'Could not create a redirect for the old slug' })
    }
    return doc
  }
