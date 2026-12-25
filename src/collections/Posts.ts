import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { canPublish, editUnlessLive, isLoggedIn, isStaff, publishedOrStaff, publishersOnly } from '../access'
import { slugField } from '../fields/slug'
import { previewBreakpoints, previewUrl } from '../lib/preview'
import { revalidateOnChange, revalidateOnDelete } from '../hooks/revalidate'
import { redirectOnSlugChange, rememberLiveSlug } from '../hooks/slugRedirect'
import { buildSearchText } from '../lib/rich-text'
import { tagSlug } from '../lib/tags'

// Addresses under /blog that belong to blog features, so no post may use them.
const RESERVED_SLUGS = ['category', 'tag', 'rss']

export const Posts: CollectionConfig = {
  slug: 'posts',
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'author', 'publishedAt', '_status'],
    preview: (doc) => previewUrl({ slug: doc?.slug as string | undefined, collection: 'posts' }),
    livePreview: {
      url: ({ data }) => previewUrl({ slug: data?.slug as string | undefined, collection: 'posts' }),
      breakpoints: previewBreakpoints,
    },
  },
  access: {
    read: publishedOrStaff,
    create: isLoggedIn,
    update: editUnlessLive,
    delete: publishersOnly,
  },
  versions: {
    maxPerDoc: 25,
    drafts: { autosave: { interval: 2000, showSaveDraftButton: true } },
  },
  hooks: {
    beforeChange: [
      ({ data, req, originalDoc }) => {
        // Agents connected over MCP may only save drafts.
        if ((req.payloadAPI as string) === 'MCP' && data._status === 'published') {
          throw new APIError('AI agents cannot publish. Save as a draft and ask a person to publish.', 403)
        }
        if (data._status === 'published' && !canPublish(req.user)) {
          throw new APIError('Only editors and admins can publish. Save as draft instead.', 403)
        }
        if (RESERVED_SLUGS.includes(String(data.slug ?? ''))) {
          throw new APIError(`"${data.slug}" is reserved for blog features. Choose another slug.`, 400)
        }
        if (data._status === 'published' && !data.publishedAt) {
          data.publishedAt = new Date().toISOString()
        }
        if (!data.author && req.user) data.author = req.user.id
        data.searchText = buildSearchText({ ...originalDoc, ...data })
        return data
      },
      rememberLiveSlug('posts'),
    ],
    afterChange: [revalidateOnChange('/blog'), redirectOnSlugChange('posts', '/blog')],
    afterDelete: [revalidateOnDelete('/blog')],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            {
              name: 'excerpt',
              type: 'textarea',
              required: true,
              maxLength: 300,
              label: 'Summary',
              admin: {
                description:
                  'A direct 40 to 60 word answer to what the post covers. Shown in the post list, search results and AI answers.',
              },
            },
            { name: 'heroImage', type: 'upload', relationTo: 'media' },
            { name: 'content', type: 'richText', required: true },
            {
              name: 'faq',
              type: 'array',
              label: 'FAQ',
              labels: { singular: 'question', plural: 'questions' },
              admin: { description: 'Optional. Rendered at the end of the post and published as FAQ structured data.' },
              fields: [
                { name: 'question', type: 'text', required: true },
                { name: 'answer', type: 'textarea', required: true },
              ],
            },
          ],
        },
        {
          label: 'Keywords',
          description:
            'The phrases people type into Google or ask an AI assistant to find this post. They are shown at the end of the post and added to its structured data.',
          fields: [
            {
              name: 'focusKeyword',
              type: 'text',
              maxLength: 80,
              label: 'Focus keyword',
              admin: { description: 'The one main phrase, for example: ERPNext implementation cost' },
            },
            {
              name: 'keywords',
              type: 'text',
              hasMany: true,
              maxRows: 10,
              label: 'Supporting keywords',
              admin: { description: 'Up to 10 related phrases. Press Enter after each one. Only use phrases the post really answers.' },
            },
            {
              name: 'keywordCheck',
              type: 'ui',
              admin: { components: { Field: '/components/admin/KeywordCheck#KeywordCheck' } },
            },
          ],
        },
        {
          label: 'Related',
          fields: [
            {
              name: 'relatedPosts',
              type: 'relationship',
              relationTo: 'posts',
              hasMany: true,
              filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
              admin: {
                description: 'Optional. Shown first under the post. Empty places are filled with posts from the same category or with the same tags.',
              },
            },
          ],
        },
      ],
    },
    slugField({ fallback: 'post' }),
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'tags',
      type: 'array',
      labels: { singular: 'tag', plural: 'tags' },
      admin: {
        position: 'sidebar',
        description: 'Shown on the post. Each tag links to a page that lists every post with that tag.',
        components: { RowLabel: '/components/admin/RowLabel#TagRowLabel' },
      },
      fields: [
        { name: 'tag', type: 'text', required: true, maxLength: 40 },
        {
          // The tag as it appears in the address. Filled in automatically.
          name: 'slug',
          type: 'text',
          index: true,
          admin: { hidden: true },
          hooks: { beforeChange: [({ siblingData }) => tagSlug(siblingData?.tag)] },
        },
      ],
    },
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar' },
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      // Everything the blog search looks through. Rebuilt on every save (see lib/rich-text.ts).
      name: 'searchText',
      type: 'textarea',
      admin: { hidden: true },
      access: { read: ({ req: { user } }) => isStaff(user) },
    },
  ],
}
