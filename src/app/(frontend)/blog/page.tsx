import type { Metadata } from 'next'

import JsonLd from '@/components/JsonLd'
import { CategoryNav } from '@/components/blog/CategoryNav'
import { Pagination } from '@/components/blog/Pagination'
import { PostCard } from '@/components/blog/PostCard'
import { SearchForm } from '@/components/blog/SearchForm'
import { TagList } from '@/components/blog/TagList'
import { Container } from '@/components/ui/Container'
import { Section } from '@/components/ui/Section'
import { absoluteUrl, cleanQuery, getCategories, getPosts, getTags, searchPosts, SITE_URL } from '@/lib/cms'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ page?: string; q?: string | string[] }> }

const pageNumber = (v?: string) => Math.max(1, Number.parseInt(v ?? '1', 10) || 1)

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams
  const page = pageNumber(params.page)
  const query = cleanQuery(params.q)
  if (query) {
    return {
      title: `Search results for "${query}" | TruSync blog`,
      // Search result pages do not belong in search engines.
      robots: { index: false, follow: true },
      alternates: { canonical: absoluteUrl('/blog') },
    }
  }
  return {
    title: page > 1 ? `ERPNext and Frappe Blog, page ${page} | TruSync` : 'ERPNext and Frappe Blog | TruSync',
    description:
      'Practical guides on ERPNext, Frappe, AI automation and DPDP compliance for growing businesses, from the TruSync team in Hyderabad.',
    alternates: {
      canonical: absoluteUrl(page > 1 ? `/blog?page=${page}` : '/blog'),
      types: { 'application/rss+xml': absoluteUrl('/blog/rss.xml') },
    },
  }
}

export default async function BlogIndex({ searchParams }: Props) {
  const params = await searchParams
  const query = cleanQuery(params.q)
  const wanted = pageNumber(params.page)
  const [{ docs: posts, totalPages, totalDocs, page }, categories] = await Promise.all([
    query ? searchPosts(query, wanted) : getPosts({ page: wanted }),
    getCategories(),
  ])
  const popularTags = query && !posts.length ? (await getTags()).slice(0, 8) : []

  return (
    <Section className="bg-white pt-32 md:pt-36">
      <Container>
        <header className="mb-8 max-w-3xl">
          <h1 className="mb-4 text-4xl font-bold tracking-tight leading-tight text-slate-900 md:text-5xl">Blog</h1>
          <p className="text-lg text-slate-600">
            Guides and notes on ERPNext, Frappe, AI automation and data protection.
          </p>
        </header>

        <SearchForm query={query} />
        <CategoryNav categories={categories} activeSlug={query ? '' : undefined} />

        {query && (
          <h2 role="status" className="mb-8 break-words text-2xl font-semibold text-slate-900">
            {totalDocs === 0 ? 'No posts' : totalDocs === 1 ? '1 post' : `${totalDocs} posts`} found for &ldquo;{query}&rdquo;
          </h2>
        )}

        {posts.length > 0 ? (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : query ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8">
            <p className="mb-6 text-slate-600">Check the spelling, try fewer or more general words, or pick a category above.</p>
            {popularTags.length > 0 && (
              <>
                <p className="mb-3 text-sm font-medium text-slate-700">Popular tags</p>
                <TagList tags={popularTags} label="Popular tags" />
              </>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center">
            <h2 className="mb-2 text-xl font-semibold text-slate-900">No posts yet</h2>
            <p className="text-slate-600">Published posts will appear here.</p>
          </div>
        )}

        <Pagination page={page} totalPages={totalPages} basePath={query ? `/blog?q=${encodeURIComponent(query)}` : '/blog'} />
      </Container>

      {!query && (
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'TruSync blog',
          url: absoluteUrl('/blog'),
          isPartOf: { '@type': 'WebSite', name: 'TruSync', url: SITE_URL },
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: posts.map((post, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: absoluteUrl(`/blog/${post.slug}`),
              name: post.title,
            })),
          },
        }}
      />
      )}
    </Section>
  )
}
