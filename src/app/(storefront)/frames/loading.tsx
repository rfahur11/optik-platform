export default function FramesLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-[#EAE1D3]" />
      <div className="mt-2 h-4 w-80 animate-pulse rounded-lg bg-[#F5EFE6]" />
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className="rounded-xl border border-[#E5DDD0] bg-white p-4"
          >
            <div className="aspect-[4/3] animate-pulse rounded-lg bg-[#F5EFE6]" />
            <div className="mt-4 h-4 w-24 animate-pulse rounded bg-[#EAE1D3]" />
            <div className="mt-2 h-5 w-40 animate-pulse rounded bg-[#F5EFE6]" />
            <div className="mt-4 h-8 w-full animate-pulse rounded bg-[#F5EFE6]" />
          </div>
        ))}
      </div>
    </div>
  );
}
