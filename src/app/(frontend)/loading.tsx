export default function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Loading page">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-primary motion-reduce:animate-none" aria-hidden />
    </div>
  )
}
