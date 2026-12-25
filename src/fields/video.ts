import type { Field } from 'payload'

import { parseVideoUrl, VIDEO_URL_HELP } from '../lib/video'

type Sibling = { source?: string; video?: unknown }

/** The fields of a video: either a pasted link or a file from the Videos library. Used in posts and in pages. */
export const videoFields: Field[] = [
  {
    name: 'source',
    type: 'radio',
    required: true,
    defaultValue: 'link',
    options: [
      { label: 'Paste a link', value: 'link' },
      { label: 'Upload a file', value: 'upload' },
    ],
    admin: { layout: 'horizontal' },
  },
  {
    name: 'url',
    type: 'text',
    label: 'Video link',
    admin: { condition: (_, sibling) => (sibling as Sibling)?.source !== 'upload', description: VIDEO_URL_HELP },
    validate: (value: unknown, { siblingData }: { siblingData?: unknown }) =>
      (siblingData as Sibling)?.source === 'upload' || parseVideoUrl(value) ? true : VIDEO_URL_HELP,
  },
  {
    name: 'video',
    type: 'upload',
    relationTo: 'videos',
    label: 'Video file',
    admin: { condition: (_, sibling) => (sibling as Sibling)?.source === 'upload' },
    validate: (value: unknown, { siblingData }: { siblingData?: unknown }) =>
      (siblingData as Sibling)?.source !== 'upload' || value ? true : 'Choose or upload a video.',
  },
  {
    name: 'title',
    type: 'text',
    required: true,
    maxLength: 120,
    admin: { description: 'What the video shows. Read by screen readers, search engines and AI assistants.' },
  },
  { name: 'caption', type: 'text', maxLength: 240, admin: { description: 'Optional line under the video.' } },
  {
    name: 'poster',
    type: 'upload',
    relationTo: 'media',
    label: 'Cover image',
    admin: { description: 'Optional picture shown before the video plays. YouTube links use their own cover when this is empty.' },
  },
  {
    name: 'transcript',
    type: 'textarea',
    admin: {
      description: 'Optional but recommended. Search engines and AI assistants cannot watch a video, so the transcript is what they read.',
    },
  },
]
