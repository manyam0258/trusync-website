import type { CollectionConfig } from 'payload'

import { isLoggedIn, publishersOnly } from '../access'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    group: 'Content',
    // Only what helps to pick an image. The list is shown as a picture grid (src/app/(payload)/custom.scss).
    defaultColumns: ['filename', 'alt'],
  },
  access: {
    read: () => true,
    create: isLoggedIn,
    update: publishersOnly,
    delete: publishersOnly,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      label: 'Description (alt text)',
      admin: { description: 'What the picture shows, in one short sentence. Read by screen readers and search engines.' },
    },
  ],
  upload: {
    // Images only. Other file types are rejected at upload time.
    mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif'],
    // A sharp, light version for the admin, made on demand, so it also works for images uploaded earlier.
    adminThumbnail: ({ doc }) =>
      doc.filename ? `/_next/image?url=${encodeURIComponent(`/api/media/file/${encodeURIComponent(String(doc.filename))}`)}&w=828&q=75` : null,
  },
}
