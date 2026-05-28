// src/components/search/SearchSkeleton.jsx
function SkeletonLine({ w = 'w-full', h = 'h-3' }) {
  return (
    <div className={`${w} ${h} rounded bg-zinc-800 animate-pulse`} />
  );
}

function SkeletonCard() {
  return (
    <div className="border border-zinc-800 rounded-lg p-4 space-y-3">
      <div className="flex items-center gap-3">
        <SkeletonLine w="w-16" h="h-2" />
        <SkeletonLine w="w-12" h="h-2" />
        <SkeletonLine w="w-10" h="h-2" />
      </div>
      <SkeletonLine w="w-full" h="h-3" />
      <SkeletonLine w="w-5/6" h="h-3" />
      <SkeletonLine w="w-3/4" h="h-3" />
    </div>
  );
}

export default function SearchSkeleton() {
  return (
    <div className="space-y-6">
      {[0, 1].map((g) => (
        <div key={g} className="space-y-3">
          {/* Group header */}
          <div className="flex items-center gap-3 pb-2 border-b border-zinc-800">
            <SkeletonLine w="w-48" h="h-4" />
            <SkeletonLine w="w-16" h="h-2" />
          </div>
          {/* Cards */}
          {[0, 1].map((c) => (
            <SkeletonCard key={c} />
          ))}
        </div>
      ))}
    </div>
  );
}
