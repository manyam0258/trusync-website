import { postgresAdapter } from '@payloadcms/db-postgres'
import { BlocksFeature, FixedToolbarFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { seoPlugin } from '@payloadcms/plugin-seo'
import path from 'path'
import { APIError, buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { publishersOnly } from './access'
import { articleBlocks } from './blocks/article'
import { Categories } from './collections/Categories'
import { Enquiries } from './collections/Enquiries'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Users } from './collections/Users'
import { Videos } from './collections/Videos'
import { SiteSettings } from './globals/SiteSettings'
import { safeRevalidate } from './hooks/revalidate'
import { isSafeRedirectTarget } from './lib/safe-url'
import { allowedOrigins, serverUrl } from './lib/server-url'
import { pageDescription, pageImage, toDescription } from './lib/seo-generate'
import { mcpTools } from './mcp/tools'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const SITE_NAME = 'TruSync'

const redirectPath = (from: unknown) => `/${String(from ?? '').trim().replace(/^\/+/, '')}`

// Browsers may only send logged-in (cookie) requests from these addresses.
// The public address comes from NEXT_PUBLIC_SERVER_URL (and Coolify's COOLIFY_URL); add any extra address,
// such as a staging site, to PAYLOAD_ALLOWED_ORIGINS (comma separated). See src/lib/server-url.ts.
const ALLOWED_ORIGINS = [...allowedOrigins(), ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:3000'] : [])]

export default buildConfig({
  admin: {
    user: Users.slug,
    components: {
      // Log out button in the top bar of the admin.
      actions: ['/components/admin/LogoutButton#LogoutButton'],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Pages, Posts, Categories, Media, Videos, Users, Enquiries],
  globals: [SiteSettings],
  // Every rich text field: the standard features, a toolbar that is always visible, and the blocks an editor
  // can insert (video, buttons, call to action, callout, accordion).
  editor: lexicalEditor({
    features: ({ defaultFeatures }) => [...defaultFeatures, FixedToolbarFeature(), BlocksFeature({ blocks: articleBlocks })],
  }),
  // Applies to images and videos. Without a limit one huge upload could fill the server's memory.
  upload: { limits: { fileSize: 100 * 1024 * 1024 }, abortOnLimit: true, responseOnLimit: 'The file is larger than 100 MB.' },
  csrf: ALLOWED_ORIGINS,
  cors: ALLOWED_ORIGINS,
  // The website and admin do not use GraphQL, so it is switched off to reduce what is exposed.
  graphQL: { disable: true },
  // Fills a new, empty database with the pages the site ships with (see src/seed/run.ts).
  onInit: async (payload) => {
    if (process.env.SEED_DEFAULT_PAGES === 'false') return
    const { seedDefaultPages } = await import('./seed/run')
    await seedDefaultPages(payload)
  },
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    // In production the tables are created and updated by the migrations in src/migrations, run on start.
    // In development Payload keeps the schema in step on its own.
    prodMigrations: migrations,
  }),
  sharp,
  plugins: [
    seoPlugin({
      collections: ['pages', 'posts'],
      uploadsCollection: 'media',
      tabbedUI: true,
      fields: ({ defaultFields }) => [
        ...defaultFields,
        // How the link looks when shared on LinkedIn, WhatsApp, Facebook or X.
        { name: 'sharePreview', type: 'ui', admin: { components: { Field: '/components/admin/SharePreview#SharePreview' } } },
      ],
      generateTitle: ({ doc }) => (doc?.title ? `${doc.title} | ${SITE_NAME}` : SITE_NAME),
      // Posts use their summary. Pages have no summary, so use the first text in their sections.
      generateDescription: ({ doc, collectionSlug }) =>
        collectionSlug === 'posts' ? toDescription(String(doc?.excerpt ?? '')) : pageDescription(doc),
      generateImage: ({ doc, collectionSlug }) =>
        collectionSlug === 'posts' ? doc?.heroImage : pageImage(doc),
      generateURL: ({ doc, collectionSlug }) => {
        const base = serverUrl()
        if (collectionSlug === 'posts') return `${base}/blog/${doc?.slug ?? ''}`
        return `${base}/${doc?.slug ?? ''}`
      },
    }),
    redirectsPlugin({
      collections: ['pages', 'posts', 'categories'],
      redirectTypes: ['301', '302'],
      overrides: {
        admin: { group: 'Settings' },
        // Redirects go live at once, so only editors and admins may change them.
        access: { create: publishersOnly, update: publishersOnly, delete: publishersOnly },
        hooks: {
          beforeChange: [
            ({ data }) => {
              const norm = (v?: string) => (v ?? '').trim().replace(/^\/+|\/+$/g, '').toLowerCase()
              if (data?.to?.type === 'custom' && norm(data.to.url) === norm(data.from)) {
                throw new APIError('A redirect cannot point to the same address it starts from.', 400)
              }
              if (data?.to?.type === 'custom' && !isSafeRedirectTarget(data.to.url)) {
                throw new APIError('A redirect may only lead to a path on this site (such as /blog/new-post) or to a trusync.in address.', 400)
              }
              return data
            },
          ],
          // The old address may be cached as "not found" (or as the old page), so refresh it at once.
          afterChange: [({ doc }) => { safeRevalidate([redirectPath(doc.from)]); return doc }],
          afterDelete: [({ doc }) => { safeRevalidate([redirectPath(doc?.from)]); return doc }],
        },
      },
    }),
    // Lets AI agents (Claude, Cursor and others) work with the CMS over MCP at /api/mcp.
    // Agents authenticate with an API key that acts as its owner, so create the key while
    // signed in as a user with the "Author" role. Agents can then write drafts but never publish.
    mcpPlugin({
      collections: {
        posts: { enabled: { find: true }, description: 'Blog posts. To write or edit, use createBlogDraft and updateBlogDraft.' },
        pages: { enabled: { find: true }, description: 'Website pages made of sections. To write or edit, use createPageDraft and updatePageDraft.' },
        categories: { enabled: { find: true, create: true }, description: 'Blog categories.' },
        media: { enabled: { find: true }, description: 'Uploaded images.' },
        videos: { enabled: { find: true }, description: 'Uploaded videos.' },
      },
      globals: {
        'site-settings': { enabled: { find: true }, description: 'Site name, contact details and the blog call to action.' },
      },
      mcp: {
        // The plugin bundles zod 3 while the app resolves zod 4, so the declarations differ even
        // though the schemas are compatible at runtime (they use zod/v3). Behaviour is covered by an MCP call test.
        tools: mcpTools as never,
        serverOptions: { serverInfo: { name: 'TruSync CMS', version: '1.0.0' } },
      },
    }),
  ],
})
