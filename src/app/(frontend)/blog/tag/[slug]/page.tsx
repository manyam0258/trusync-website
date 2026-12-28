import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Pagination } from '@/components/blog/Pagination'
import { PostCard } from '@/components/blog/PostCard'
import { SearchForm } from '@/components/blog/SearchForm'
import { CategoryNav } from '@/components/blog/CategoryNav'
import { Container } from '@/components/ui/Container'
import { Section } from '@/components/ui/Section'
import { absoluteUrl, getCategories, getPosts } from '@/lib/cms'
import { MIN_POSTS_TO_INDEX, tagPath, tagsOf } from '@/lib/tags'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }

const pageNumber = (v?: string) => Math.max(1, Number.parseInt(v ?? '1', 10) || 1)

const decode = (value: string) => {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

async function load({ params, searchParams }: Props) {
  const slug = decode((await params).slug)
  const result = await getPosts({ page: pageNumber((await searchParams).page), tagSlug: slug })
  // The tag as an editor typed it, for example "ERPNext" for the address "erpnext".
  const name = result.docs.flatMap((d) => tagsOf(d.tags)).find((t) => t.slug === slug)?.tag
  return { slug, name, ...result }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug, page, name, totalDocs } = await load(props)
  if (!name) return {}
  return {
    title: `Posts tagged ${name} | TruSync blog`,
    description: `Guides and notes about ${name} from the TruSync team.`,
    alternates: { canonical: absoluteUrl(page > 1 ? `${tagPath(slug)}?page=${page}` : tagPath(slug)) },
    // A list with a single post adds nothing for search engines.
    robots: totalDocs < MIN_POSTS_TO_INDEX ? { index: false, follow: true } : undefined,
  }
}

export default async function TagPage(props: Props) {
  const [{ slug, page, name, docs, totalPages, totalDocs }, categories] = await Promise.all([load(props), getCategories()])
  if (!name) notFound()
  return (
    <Section className="bg-white pt-32 md:pt-36">
      <Container>
        <header className="mb-8 max-w-3xl">
          <p className="mb-2 text-sm font-semibold text-slate-600">Tag</p>
          <h1 className="mb-4 text-4xl font-bold tracking-tight leading-tight text-slate-900 md:text-5xl">{name}</h1>
          <p className="text-lg text-slate-600">{totalDocs === 1 ? '1 post' : `${totalDocs} posts`}</p>
        </header>
        <SearchForm />
        <CategoryNav categories={categories} activeSlug="" />
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {docs.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
        <Pagination page={page} totalPages={totalPages} basePath={tagPath(slug)} />
      </Container>
    </Section>
  )
}
