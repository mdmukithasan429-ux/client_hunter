export default function Loading() {
  return (
    <main id="main-content" className="shell-container py-16" aria-busy="true" aria-label="Loading page">
      <div className="mx-auto max-w-3xl animate-pulse text-center">
        <div className="mx-auto h-4 w-40 rounded-full bg-accent-soft" />
        <div className="mx-auto mt-6 h-12 w-3/4 rounded-2xl bg-accent-soft" />
        <div className="mx-auto mt-4 h-12 w-1/2 rounded-2xl bg-accent-soft" />
        <div className="mx-auto mt-8 h-5 w-2/3 rounded bg-accent-soft" />
        <div className="mx-auto mt-10 flex justify-center gap-3">
          <div className="h-12 w-44 rounded-xl bg-accent-soft" />
          <div className="h-12 w-44 rounded-xl bg-accent-soft" />
        </div>
      </div>
    </main>
  );
}
