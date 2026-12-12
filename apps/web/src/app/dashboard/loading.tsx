export default function DashboardLoading() {
  return (
    <main id="main-content" className="shell-container py-8" aria-busy="true" aria-label="Loading dashboard">
      <div className="glass-panel animate-pulse p-6">
        <div className="h-5 w-56 rounded bg-accent-soft" />
        <div className="mt-5 grid gap-3 lg:grid-cols-[260px_1fr_auto]">
          <div className="h-12 rounded-xl bg-accent-soft" />
          <div className="h-12 rounded-xl bg-accent-soft" />
          <div className="h-12 w-44 rounded-xl bg-accent-soft" />
        </div>
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-2 2xl:grid-cols-3" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div key={index} className="glass-panel animate-pulse p-5">
            <div className="flex gap-3">
              <div className="h-12 w-12 rounded-2xl bg-accent-soft" />
              <div className="flex-1">
                <div className="h-4 w-2/3 rounded bg-accent-soft" />
                <div className="mt-2 h-3 w-1/2 rounded bg-accent-soft" />
              </div>
            </div>
            <div className="mt-5 h-3 w-full rounded bg-accent-soft" />
            <div className="mt-2 h-3 w-5/6 rounded bg-accent-soft" />
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <div className="h-11 rounded-xl bg-accent-soft" />
              <div className="h-11 rounded-xl bg-accent-soft" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
