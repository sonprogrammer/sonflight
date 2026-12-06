export default function Loading() {
  return <main className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8">
    <p role="status" className="flex items-center gap-2 text-lg text-body">
      <svg className="size-5 flex-none animate-spin motion-reduce:animate-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9" /></svg>
      불러오는 중이에요
    </p>
    <div aria-hidden="true" className="space-y-4">
      <div className="h-9 w-40 rounded-xl bg-line" />
      <div className="h-32 rounded-3xl border border-line bg-card" />
      <div className="h-32 rounded-3xl border border-line bg-card" />
    </div>
  </main>;
}
