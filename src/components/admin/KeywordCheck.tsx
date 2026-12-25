'use client'

import { useFormFields } from '@payloadcms/ui'

import { headingsOf, richTextToPlain } from '../../lib/rich-text'

const has = (text: unknown, phrase: string) => String(text ?? '').toLowerCase().replace(/\s+/g, ' ').includes(phrase)

/** Checks where the focus keyword appears, while the editor is writing. Advice only: nothing here blocks publishing. */
export const KeywordCheck = () => {
  const value = (path: string) => (state: [Record<string, { value?: unknown } | undefined>, unknown]) => state[0][path]?.value
  const focus = useFormFields(value('focusKeyword') as never) as unknown
  const title = useFormFields(value('title') as never) as unknown
  const excerpt = useFormFields(value('excerpt') as never) as unknown
  const content = useFormFields(value('content') as never) as unknown
  const metaTitle = useFormFields(value('meta.title') as never) as unknown
  const metaText = useFormFields(value('meta.description') as never) as unknown

  const phrase = String(focus ?? '').toLowerCase().replace(/\s+/g, ' ').trim()
  if (!phrase) return <p className="ts-check__help">Fill in a focus keyword to see where the post already uses it.</p>

  const body = richTextToPlain(content)
  const opening = body.split(/\s+/).slice(0, 100).join(' ')
  const checks = [
    { label: 'Post title', ok: has(title, phrase) },
    { label: 'Summary', ok: has(excerpt, phrase) },
    { label: 'First 100 words of the text', ok: has(opening, phrase) },
    { label: 'At least one heading in the text', ok: headingsOf(content).some((h) => has(h, phrase)) },
    // An empty SEO field falls back to the title or the summary on the website.
    { label: 'SEO title', ok: has(metaTitle || title, phrase) },
    { label: 'SEO description', ok: has(metaText || excerpt, phrase) },
  ]
  return (
    <div className="ts-check">
      <h3>Where the focus keyword is used</h3>
      <ul>
        {checks.map((c) => (
          <li key={c.label} className={c.ok ? 'is-ok' : 'is-missing'}>
            <span aria-hidden="true">{c.ok ? '✓' : '–'}</span> {c.label}
            <em>{c.ok ? 'Found' : 'Not found'}</em>
          </li>
        ))}
      </ul>
      <p className="ts-check__help">Advice, not rules. Use the phrase only where it reads naturally; repeating it does not improve ranking.</p>
    </div>
  )
}
