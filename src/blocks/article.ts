import type { Block, Field } from 'payload'

import { videoFields } from '../fields/video'
import { isSafeUrl, URL_HELP, validateOptionalUrl } from '../lib/safe-url'

/** Elements an editor can insert into any rich text: type "/" in the text, or use the + button in the toolbar. */

const requiredUrl = (value: unknown) => isSafeUrl(value) || URL_HELP

const buttonFields: Field[] = [
  { name: 'label', type: 'text', required: true, maxLength: 60 },
  { name: 'url', type: 'text', required: true, label: 'Link', validate: requiredUrl, admin: { description: URL_HELP } },
  {
    name: 'style',
    type: 'select',
    defaultValue: 'primary',
    options: [
      { label: 'Filled', value: 'primary' },
      { label: 'Outline', value: 'outline' },
    ],
  },
  { name: 'newTab', type: 'checkbox', label: 'Open in a new tab', defaultValue: false },
]

export const ArticleVideo: Block = {
  slug: 'video',
  labels: { singular: 'Video', plural: 'Videos' },
  fields: videoFields,
}

export const ArticleButtons: Block = {
  slug: 'buttons',
  labels: { singular: 'Buttons', plural: 'Buttons' },
  fields: [
    { name: 'items', type: 'array', label: 'Buttons', required: true, minRows: 1, maxRows: 3, fields: buttonFields },
    {
      name: 'align',
      type: 'select',
      defaultValue: 'left',
      options: [
        { label: 'Left', value: 'left' },
        { label: 'Center', value: 'center' },
      ],
    },
  ],
}

export const ArticleCta: Block = {
  slug: 'ctaBox',
  labels: { singular: 'Call to action', plural: 'Calls to action' },
  fields: [
    { name: 'heading', type: 'text', required: true, maxLength: 120 },
    { name: 'body', type: 'textarea', maxLength: 400 },
    { name: 'buttonLabel', type: 'text', required: true, maxLength: 60, defaultValue: 'Contact us' },
    { name: 'buttonUrl', type: 'text', defaultValue: '/#contact', validate: validateOptionalUrl, admin: { description: URL_HELP } },
  ],
}

export const ArticleCallout: Block = {
  slug: 'callout',
  labels: { singular: 'Callout', plural: 'Callouts' },
  fields: [
    {
      name: 'tone',
      type: 'select',
      defaultValue: 'info',
      options: [
        { label: 'Note', value: 'info' },
        { label: 'Tip', value: 'tip' },
        { label: 'Warning', value: 'warning' },
      ],
    },
    { name: 'title', type: 'text', maxLength: 120 },
    { name: 'body', type: 'textarea', required: true, maxLength: 1000 },
  ],
}

export const ArticleAccordion: Block = {
  slug: 'accordion',
  labels: { singular: 'Accordion', plural: 'Accordions' },
  fields: [
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      maxRows: 20,
      labels: { singular: 'row', plural: 'rows' },
      admin: { description: 'Rows that open and close when clicked. The text stays readable for search engines.' },
      fields: [
        { name: 'title', type: 'text', required: true, maxLength: 200 },
        { name: 'body', type: 'textarea', required: true },
      ],
    },
    { name: 'openFirst', type: 'checkbox', label: 'Start with the first row open', defaultValue: false },
  ],
}

export const articleBlocks: Block[] = [ArticleVideo, ArticleButtons, ArticleCta, ArticleCallout, ArticleAccordion]
