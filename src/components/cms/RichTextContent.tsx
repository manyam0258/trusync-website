import type { ComponentProps } from 'react'
import { LinkJSXConverter, RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'

import { docPath } from '@/lib/cms'

import { ArticleAccordion, ArticleButtons, ArticleCallout, ArticleCta } from './ArticleBlocks'
import { VideoPlayer, type VideoValue } from './VideoPlayer'

type RichTextData = ComponentProps<typeof RichText>['data']
type BlockArgs = { node: { fields: Record<string, unknown> } }

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  ...LinkJSXConverter({
    internalDocToHref: ({ linkNode }) => {
      const doc = linkNode.fields.doc
      const slug = typeof doc?.value === 'object' ? (doc.value as { slug?: string }).slug : undefined
      return slug ? docPath(doc?.relationTo, slug) : '#'
    },
  }),
  // A video picked with the editor's "Upload" button plays in the page instead of showing as a download link.
  upload: (args) => {
    const { node } = args as unknown as { node: { value?: { mimeType?: string; title?: string } } }
    if (node.value?.mimeType?.startsWith('video/')) {
      return <VideoPlayer value={{ source: 'upload', video: node.value, title: node.value.title }} />
    }
    const image = defaultConverters.upload
    return typeof image === 'function' ? image(args) : image
  },
  blocks: {
    video: ({ node }: BlockArgs) => <VideoPlayer value={node.fields as VideoValue} />,
    buttons: ({ node }: BlockArgs) => <ArticleButtons {...node.fields} />,
    ctaBox: ({ node }: BlockArgs) => <ArticleCta {...node.fields} />,
    callout: ({ node }: BlockArgs) => <ArticleCallout {...node.fields} />,
    accordion: ({ node }: BlockArgs) => <ArticleAccordion {...node.fields} />,
  },
})

export function RichTextContent({ data, className = '' }: { data: unknown; className?: string }) {
  if (!data) return null
  return (
    <div className={`rich-text ${className}`}>
      {/* No inner wrapper, so the spacing rules in globals.css reach each paragraph. */}
      <RichText data={data as RichTextData} converters={converters} disableContainer />
    </div>
  )
}
