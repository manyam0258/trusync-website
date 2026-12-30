import { Info, Lightbulb, TriangleAlert } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import { safeHref } from '@/lib/safe-url'

/** The elements an editor can insert into rich text (defined in src/blocks/article.ts). */

type ButtonValue = { id?: string; label?: string; url?: string; style?: string; newTab?: boolean }

function ActionButton({ button, className }: { button: ButtonValue; className?: string }) {
  const url = safeHref(button.url)
  if (!url || !button.label) return null
  const outside = !/^[/#?]/.test(url)
  const target = button.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : outside ? { rel: 'noopener noreferrer' } : {}
  // Long labels wrap on small screens instead of running off the page.
  const shape = cn('h-auto min-h-11 whitespace-normal px-6 py-2.5 text-center text-base', className)
  return (
    <Button asChild size="lg" variant={button.style === 'outline' ? 'outline' : 'default'} className={shape}>
      {outside ? (
        <a href={url} data-button="" {...target}>{button.label}</a>
      ) : (
        <Link href={url} data-button="" {...target}>{button.label}</Link>
      )}
    </Button>
  )
}

export function ArticleButtons({ items, align }: { items?: ButtonValue[]; align?: string }) {
  return (
    <div className={cn('flex flex-wrap gap-3', align === 'center' && 'justify-center')}>
      {(items ?? []).map((b, i) => (
        <ActionButton key={b.id ?? i} button={b} />
      ))}
    </div>
  )
}

export function ArticleCta({ heading, body, buttonLabel, buttonUrl }: { heading?: string; body?: string; buttonLabel?: string; buttonUrl?: string }) {
  return (
    <aside className="rounded-2xl bg-slate-900 p-6 text-white md:p-8">
      <p className="text-xl font-bold md:text-2xl">{heading}</p>
      {body && <p className="mt-2 text-slate-300">{body}</p>}
      <ActionButton button={{ label: buttonLabel || 'Contact us', url: buttonUrl || '/#contact' }} className="mt-5" />
    </aside>
  )
}

const TONES = {
  info: { icon: Info, label: 'Note', box: 'border-sky-200 bg-sky-50', mark: 'text-sky-700' },
  tip: { icon: Lightbulb, label: 'Tip', box: 'border-emerald-200 bg-emerald-50', mark: 'text-emerald-700' },
  warning: { icon: TriangleAlert, label: 'Warning', box: 'border-amber-300 bg-amber-50', mark: 'text-amber-800' },
} as const

export function ArticleCallout({ tone, title, body }: { tone?: string; title?: string; body?: string }) {
  const t = TONES[tone as keyof typeof TONES] ?? TONES.info
  return (
    <aside className={cn('flex gap-4 rounded-xl border p-5', t.box)}>
      <t.icon className={cn('mt-1 h-5 w-5 shrink-0', t.mark)} aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold text-slate-900">{title || t.label}</p>
        <p className="mt-1 whitespace-pre-line text-slate-700">{body}</p>
      </div>
    </aside>
  )
}

export function ArticleAccordion({ items, openFirst }: { items?: { id?: string; title?: string; body?: string }[]; openFirst?: boolean }) {
  return (
    <div className="space-y-3">
      {(items ?? []).map((item, i) => (
        <details key={item.id ?? i} open={openFirst && i === 0} className="rounded-xl border border-slate-200 bg-white p-5">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-slate-900">{item.title}</summary>
          <p className="mt-3 whitespace-pre-line text-slate-600">{item.body}</p>
        </details>
      ))}
    </div>
  )
}
