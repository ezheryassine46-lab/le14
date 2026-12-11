function Shimmer({ className }) {
  return <div className={`stone-shimmer rounded-lg ${className}`} />;
}

export default function MenuSkeleton() {
  return (
    <div className="max-w-md mx-auto">
      {/* Floating Signature strip skeleton */}
      <div className="px-4 pt-1 pb-4">
        <div className="flex items-center justify-between mb-3">
          <Shimmer className="h-4 w-28" />
          <Shimmer className="h-3 w-16" />
        </div>
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="w-[126px] shrink-0 flex flex-col items-center"
            >
              <Shimmer className="w-24 h-24 rounded-full" />
              <Shimmer className="h-3.5 w-20 mt-3" />
              <Shimmer className="h-2.5 w-14 mt-1.5" />
            </div>
          ))}
        </div>
      </div>

      {/* Category bar skeleton */}
      <div className="px-4 mb-6">
        <div className="backdrop-blur-xl bg-[#161514]/70 border border-white/10 rounded-2xl px-3 py-2.5 flex items-center gap-2">
          <Shimmer className="h-7 w-14 rounded-full" />
          <Shimmer className="h-7 w-24 rounded-full" />
          <Shimmer className="h-7 w-16 rounded-full" />
          <Shimmer className="h-7 w-20 rounded-full" />
        </div>
      </div>

      {/* Floating 2-Column Cutout Grid Skeleton */}
      <div className="px-4">
        <div className="flex items-center gap-3 mb-5">
          <Shimmer className="h-4 w-28" />
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center">
              <Shimmer className="w-28 h-28 rounded-full" />
              <Shimmer className="h-3.5 w-24 mt-3" />
              <Shimmer className="h-2.5 w-20 mt-1.5" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
