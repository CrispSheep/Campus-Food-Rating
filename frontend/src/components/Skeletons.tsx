export function PageSkeleton() {
  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div className="skeleton h-9 w-32 mb-2" />
      <div className="skeleton h-5 w-72" />
      <div className="space-y-3 pt-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton h-20 w-full" />
        ))}
      </div>
    </div>
  );
}

export function ShopCardSkeleton() {
  return (
    <div className="rounded-xl border bg-card p-6 space-y-4">
      <div className="flex justify-between items-start">
        <div className="skeleton h-6 w-32" />
        <div className="skeleton h-6 w-12 rounded-full" />
      </div>
      <div className="skeleton h-4 w-full" />
      <div className="skeleton h-4 w-2/3" />
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton h-4 w-4 rounded" />
        ))}
      </div>
    </div>
  );
}

export function DishCardSkeleton() {
  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <div className="skeleton h-40 w-full rounded-none" />
      <div className="p-4 space-y-3">
        <div className="flex justify-between">
          <div className="skeleton h-5 w-24" />
          <div className="skeleton h-5 w-12" />
        </div>
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-1/2" />
      </div>
    </div>
  );
}

export function AreaListSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <ShopCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function SidebarSkeleton() {
  return (
    <div className="p-4 space-y-4">
      <div className="skeleton h-6 w-40 mb-6" />
      {[1, 2, 3].map((i) => (
        <div key={i} className="space-y-2">
          <div className="skeleton h-5 w-20" />
          <div className="ml-4 space-y-1">
            <div className="skeleton h-8 w-full" />
            <div className="skeleton h-8 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
