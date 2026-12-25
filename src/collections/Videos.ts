import type { CollectionConfig } from 'payload'

import { isLoggedIn, publishersOnly } from '../access'

/**
 * Uploaded videos. Kept apart from the image library so that image pickers (hero image, logo, share image)
 * can never be given a video by mistake.
 */
export const Videos: CollectionConfig = {
  slug: 'videos',
  admin: {
    group: 'Content',
    useAsTitle: 'title',
    defaultColumns: ['title', 'filename', 'updatedAt'],
    description: 'MP4 or WebM, up to 100 MB. For longer videos, upload to YouTube or Vimeo and paste the link in the post instead.',
  },
  access: {
    read: () => true,
    create: isLoggedIn,
    update: publishersOnly,
    delete: publishersOnly,
  },
  fields: [
    {
      name: 'preview',
      type: 'ui',
      admin: { components: { Field: '/components/admin/VideoPreview#VideoPreview' } },
    },
    { name: 'title', type: 'text', required: true, admin: { description: 'What the video shows.' } },
  ],
  upload: {
    // Inside the media folder, because that is the folder kept on the persistent volume in production.
    staticDir: 'media/videos',
    // The two formats every current browser plays.
    mimeTypes: ['video/mp4', 'video/webm'],
  },
}
