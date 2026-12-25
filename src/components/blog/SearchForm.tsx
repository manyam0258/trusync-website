import { Search } from 'lucide-react'
import Form from 'next/form'

import { Button } from '@/components/ui/Button'
import { MAX_QUERY } from '@/lib/cms'

/** Searches the blog only. A plain GET form, so results have their own address and it works without JavaScript. */
export function SearchForm({ query = '' }: { query?: string }) {
  return (
    <Form action="/blog" role="search" className="mb-8 max-w-xl">
      <label htmlFor="blog-search" className="mb-2 block text-sm font-medium text-slate-700">
        Search the blog
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <input
            // Shows the new words when the search changes without a full page load.
            key={query}
            id="blog-search"
            type="search"
            name="q"
            defaultValue={query}
            maxLength={MAX_QUERY}
            required
            autoComplete="off"
            className="h-11 w-full rounded-md border border-slate-300 bg-white pl-10 pr-3 text-base text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <Button type="submit" size="lg" className="px-6">Search</Button>
      </div>
    </Form>
  )
}
