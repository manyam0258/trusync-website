import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { PostCard, formatDate } from '@/components/blog/PostCard'
import { ShareButtons } from '@/components/blog/ShareButtons'
import { TagList } from '@/components/blog/TagList'
import { DraftBanner } from '@/components/cms/DraftBanner'
import { RichTextContent } from '@/components/cms/RichTextContent'
import { videoJsonLd } from '@/components/cms/VideoPlayer'
import JsonLd from '@/components/JsonLd'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Section } from '@/components/ui/Section'
import {
  absoluteUrl,
  findRedirect,
  followRedirect,
  getPost,
  getRelatedPosts,
  getSiteSettings,
  isMedia,
  readingMinutes,
  SITE_NAME,
  SITE_URL,
  wordCount,
} from '@/lib/cms'
import { videosOf } from '@/lib/rich-text'
import { safeHref } from '@/lib/safe-url'
import { keywordsOf, tagsOf } from '@/lib/tags'

type Seo = { title?: string | null; description?: string | null; image?: unknown }

/** Link preview picture, always 1200 by 630. The number changes with every edit, so networks fetch the new one. */
const shareImageUrl = (post: Record<string, unknown>) =>
  absoluteUrl(`/blog/${post.slug}/share-image?v=${new Date(String(post.updatedAt)).getTime()}`)

export async function postMetadata(slug: string, preview: boolean): Promise<Metadata> {
  const { doc: post } = await getPost(slug, preview)
  if (!post) return {}
  const meta = (post.meta ?? {}) as Seo
  const title = meta.title || `${post.title} | ${SITE_NAME}`
  const description = meta.description || post.excerpt
  const tags = tagsOf(post.tags).map((t) => t.tag)
  const keywords = [...new Set([...keywordsOf(post), ...tags])]
  const section = (post.categories ?? []).find((c: unknown) => typeof c === 'object' && c !== null) as { title?: string } | undefined
  const image = { url: shareImageUrl(post), width: 1200, height: 630, alt: String(post.title ?? '') }
  const url = absoluteUrl(`/blog/${post.slug}`)
  return {
    title,
    description,
    keywords: keywords.length ? keywords : undefined,
    alternates: { canonical: url },
    robots: preview ? { index: false, follow: false } : undefined,
    openGraph: {
      type: 'article',
      siteName: SITE_NAME,
      title,
      description,
      url,
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt ?? undefined,
      section: section?.title,
      tags: tags.length ? tags : undefined,
      images: [image],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  }
}

export async function PostView({ slug, preview }: { slug: string; preview: boolean }) {
  const { doc: post } = await getPost(slug, preview)

  if (!post) {
    const moved = await findRedirect(`blog/${slug}`)
    if (moved) followRedirect(moved)
    notFound()
  }

  const [related, settings] = await Promise.all([getRelatedPosts(post), getSiteSettings()])
  const hero = isMedia(post.heroImage) ? post.heroImage : null
  const author = typeof post.author === 'object' && post.author ? post.author : null
  const categories = (post.categories ?? []).filter((c: unknown) => typeof c === 'object' && c !== null) as {
    id: string; title: string; slug: string
  }[]
  const faq = (post.faq ?? []) as { id?: string; question: string; answer: string }[]
  const url = absoluteUrl(`/blog/${post.slug}`)
  const minutes = readingMinutes(post.content)
  const tags = tagsOf(post.tags)
  const keywords = keywordsOf(post)
  // What the post is about, for structured data: keywords first, then tags.
  const topics = [...new Set([...keywords, ...tags.map((t) => t.tag)])]
  const shareImage = shareImageUrl(post)
  const videos = videosOf(post.content)
    .map((v) => videoJsonLd(v, { description: post.excerpt, date: post.publishedAt, image: shareImage }))
    .filter((v) => v !== null)
  const cta = settings.blogCta
  const updatedDay = post.updatedAt ? new Date(post.updatedAt).toDateString() : ''
  const publishedDay = post.publishedAt ? new Date(post.publishedAt).toDateString() : ''
  const ctaUrl = safeHref(cta?.buttonUrl) || '/#contact'

  return (
    <article>
      {preview && <DraftBanner status={post._status} />}

      <Section className="bg-white pt-32 pb-8 md:pt-36 md:pb-8">
        <Container className="max-w-[808px]">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-slate-500">
            <Link href="/" className="hover:text-primary">Home</Link>
            <span className="mx-2">/</span>
            <Link href="/blog" className="hover:text-primary">Blog</Link>
          </nav>
          {categories.length > 0 && (
            <p className="mb-3 text-sm font-semibold">
              {categories.map((c, i) => (
                <span key={c.id}>
                  {i > 0 && <span className="text-slate-400"> · </span>}
                  <Link href={`/blog/category/${c.slug}`} className="text-primary hover:underline">{c.title}</Link>
                </span>
              ))}
            </p>
          )}
          <h1 className="mb-6 text-4xl font-bold text-slate-900 md:text-5xl">{post.title}</h1>
          <p className="mb-6 text-lg text-slate-600">{post.excerpt}</p>
          <p className="text-sm text-slate-500">
            {author?.name ? `By ${author.name}` : 'By the TruSync team'}
            {post.publishedAt ? ` · Published ${formatDate(post.publishedAt)}` : ' · Draft'}
            {updatedDay && publishedDay && updatedDay !== publishedDay ? ` · Updated ${formatDate(post.updatedAt)}` : ''}
            {` · ${minutes} min read`}
          </p>
          <div className="mt-6">
            <ShareButtons url={url} title={post.title} label="Share" />
          </div>
        </Container>
      </Section>

      {hero?.url && (
        <Container className="max-w-[936px]">
          <Image
            src={hero.url}
            alt={hero.alt || ''}
            width={hero.width || 1600}
            height={hero.height || 900}
            priority
            className="h-auto w-full rounded-2xl"
          />
        </Container>
      )}

      <Section className="bg-white pt-10 md:pt-10">
        <Container className="max-w-[808px]">
          <RichTextContent data={post.content} />

          {faq.length > 0 && (
            <section className="mt-16">
              <h2 className="mb-6 text-3xl font-bold text-slate-900">Frequently asked questions</h2>
              <div className="space-y-4">
                {faq.map((item, i) => (
                  <details key={item.id ?? i} className="rounded-xl border border-slate-200 p-5">
                    <summary className="flex min-h-11 cursor-pointer items-center text-lg font-semibold text-slate-900">{item.question}</summary>
                    <p className="mt-3 text-slate-600">{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {(tags.length > 0 || keywords.length > 0) && (
            <section aria-labelledby="post-topics" className="mt-16 border-t border-slate-200 pt-8">
              <h2 id="post-topics" className="mb-6 text-2xl font-semibold text-slate-900">Topics in this post</h2>
              <TagList tags={tags} />
              {keywords.length > 0 && (
                <p className="mt-4 text-sm leading-6 text-slate-600">
                  <span className="font-medium text-slate-700">Keywords: </span>
                  {keywords.join(', ')}
                </p>
              )}
            </section>
          )}

          <div className="mt-8">
            <ShareButtons url={url} title={post.title} />
          </div>

          {cta?.heading && (
            <aside className="mt-16 rounded-2xl bg-slate-900 p-8 text-white">
              <h2 className="mb-6 text-xl font-bold">{cta.heading}</h2>
              {cta.body && <p className="mb-6 text-slate-300">{cta.body}</p>}
              <Button asChild size="lg">
                <Link href={ctaUrl}>{cta.buttonLabel || 'Contact us'}</Link>
              </Button>
            </aside>
          )}

          {author?.bio && (
            <aside className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="mb-6 text-lg font-semibold text-slate-900">{author.name || 'About the author'}</h2>
              <p className="text-slate-600">{author.bio}</p>
            </aside>
          )}
        </Container>
      </Section>

      {related.length > 0 && (
        <Section className="bg-slate-50">
          <Container>
            <h2 className="mb-8 text-3xl font-bold text-slate-900">Related posts</h2>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <PostCard key={p.id} post={p as never} />
              ))}
            </div>
          </Container>
        </Section>
      )}

      {!preview && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Article',
                headline: post.title,
                description: post.excerpt,
                datePublished: post.publishedAt ?? post.createdAt,
                dateModified: post.updatedAt,
                mainEntityOfPage: url,
                image: hero?.url ? [absoluteUrl(hero.url), shareImage] : [shareImage],
                articleSection: categories.map((c) => c.title),
                keywords: topics.length ? topics : undefined,
                about: topics.length ? topics.slice(0, 5).map((name) => ({ '@type': 'Thing', name })) : undefined,
                wordCount: wordCount(post.content),
                inLanguage: 'en-IN',
                video: videos.length ? videos : undefined,
                author: author?.name
                  ? { '@type': 'Person', name: author.name }
                  : { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
                publisher: {
                  '@type': 'Organization',
                  name: settings.legalName || 'TruSync Technologies LLP',
                  url: SITE_URL,
                  logo: { '@type': 'ImageObject', url: absoluteUrl('/logo.png') },
                },
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
                  { '@type': 'ListItem', position: 2, name: 'Blog', item: absoluteUrl('/blog') },
                  { '@type': 'ListItem', position: 3, name: post.title, item: url },
                ],
              },
              ...(faq.length
                ? [{
                    '@type': 'FAQPage',
                    mainEntity: faq.map((f) => ({
                      '@type': 'Question',
                      name: f.question,
                      acceptedAnswer: { '@type': 'Answer', text: f.answer },
                    })),
                  }]
                : []),
            ],
          }}
        />
      )}
    </article>
  )
}
