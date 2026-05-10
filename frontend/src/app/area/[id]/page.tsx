'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getAreaShops, getBuildings, getAreas, resolveImageUrl } from '@/lib/api';
import { ShopCardSkeleton } from '@/components/Skeletons';
import { FoodImage } from '@/components/FoodImage';
import { SearchBox } from '@/components/SearchBox';
import { ThemeToggle } from '@/components/ThemeToggle';

interface Shop {
  id: number;
  name: string;
  description: string;
  image_url: string;
  avg_rating: number;
  rating_count: number;
  created_at: string;
}

interface Area {
  id: number;
  name: string;
  description: string;
  building_id: number | null;
  shop_count: number;
}

interface Building {
  id: number;
  name: string;
  areas: Area[];
}

const PALETTE = [
  'text-red-500',
  'text-blue-500',
  'text-amber-500',
  'text-green-500',
  'text-purple-500',
  'text-pink-500',
  'text-cyan-500',
  'text-orange-500',
];

export default function AreaPage() {
  const params = useParams();
  const [area, setArea] = useState<Area | null>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [orphanAreas, setOrphanAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [layout, setLayout] = useState<'side' | 'top'>('side');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'rating' | 'reviews' | 'newest'>('rating');

  useEffect(() => {
    const saved = localStorage.getItem('nav_layout') as 'side' | 'top' | null;
    if (saved) setLayout(saved);

    if (params.id) {
      Promise.all([getAreaShops(Number(params.id)), getBuildings(), getAreas()])
        .then(([shopData, bs, allAreas]) => {
          setArea(shopData.area);
          setShops(shopData.shops);
          setBuildings(bs);
          setOrphanAreas(allAreas.filter((a: Area) => !a.building_id));
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [params.id]);

  function toggleLayout() {
    const next = layout === 'side' ? 'top' : 'side';
    setLayout(next);
    localStorage.setItem('nav_layout', next);
  }

  function getRatingStars(rating: number) {
    return [1, 2, 3, 4, 5].map((i) => {
      if (i <= Math.floor(rating)) return <i key={i} className="fas fa-star text-yellow-400" />;
      if (i - 0.5 <= rating) return <i key={i} className="fas fa-star-half-alt text-yellow-400" />;
      return <i key={i} className="far fa-star text-yellow-400" />;
    });
  }

  if (loading) {
    return (
      <div className="flex min-h-screen">
        <aside className="hidden md:block w-64 border-r bg-background sticky top-0 h-screen" />
        <main className="flex-1 container mx-auto px-4 md:px-8 py-8 pt-20 md:pt-8">
          <div className="skeleton h-9 w-48 mb-3" />
          <div className="skeleton h-4 w-72 mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => <ShopCardSkeleton key={i} />)}
          </div>
        </main>
      </div>
    );
  }

  const allGroups = [
    ...buildings.map((b, i) => ({ ...b, color: PALETTE[i % PALETTE.length] })),
    ...(orphanAreas.length > 0
      ? [{ id: 0, name: '其他', color: 'text-gray-500', areas: orphanAreas }]
      : []),
  ];

  if (!area) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center px-4">
        <i className="fas fa-exclamation-circle text-6xl text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">区域不存在</h2>
        <Link href="/"><Button>返回首页</Button></Link>
      </div>
    );
  }

  const sortedShops = [...shops].sort((a, b) => {
    if (sortBy === 'rating') return b.avg_rating - a.avg_rating || b.rating_count - a.rating_count;
    if (sortBy === 'reviews') return b.rating_count - a.rating_count;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const mainContent = (
    <>
      <div className="mb-6 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">
            <i className="fas fa-building mr-3 text-primary" />
            {area.name}
          </h1>
          {area.description && <p className="text-muted-foreground mt-2">{area.description}</p>}
        </div>
        {shops.length > 1 && (
          <div className="flex items-center gap-1 bg-muted/50 rounded-lg p-1">
            <SortBtn label="评分" icon="fa-star" active={sortBy === 'rating'} onClick={() => setSortBy('rating')} />
            <SortBtn label="评论数" icon="fa-comments" active={sortBy === 'reviews'} onClick={() => setSortBy('reviews')} />
            <SortBtn label="最新" icon="fa-clock" active={sortBy === 'newest'} onClick={() => setSortBy('newest')} />
          </div>
        )}
      </div>

      {shops.length === 0 ? (
        <div className="text-center py-16">
          <i className="fas fa-store-slash text-6xl text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">暂无店铺</h2>
          <p className="text-muted-foreground mb-4">该区域还没有通过审核的店铺</p>
          <Link href="/submit">
            <Button><i className="fas fa-plus mr-2" />提交新店铺</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in">
          {sortedShops.map((shop, idx) => (
            <Link key={shop.id} href={`/shop/${shop.id}`} style={{ animationDelay: `${idx * 50}ms` }}>
              <Card className="h-full card-hover cursor-pointer overflow-hidden border-0 shadow-md">
                <FoodImage
                  src={shop.image_url}
                  alt={shop.name}
                  className="w-full h-40 object-cover"
                  iconSize="text-5xl"
                />
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between gap-2">
                    <span className="truncate text-lg">{shop.name}</span>
                    {shop.rating_count > 0 ? (
                      <Badge className="bg-primary/10 text-primary border-0 shrink-0">
                        <i className="fas fa-star text-yellow-500 mr-1" />
                        {shop.avg_rating.toFixed(1)}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="shrink-0 text-muted-foreground">
                        暂无评分
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {shop.description && (
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{shop.description}</p>
                  )}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5">
                      {getRatingStars(shop.avg_rating)}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      <i className="fas fa-comments mr-1" />
                      {shop.rating_count}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );

  if (layout === 'top') {
    return (
      <div className="min-h-screen">
        <div className="border-b bg-background sticky top-0 z-40">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between gap-4 h-14">
              <Link href="/" className="text-lg font-bold flex items-center gap-2 shrink-0">
                <i className="fas fa-utensils text-primary" />
                <span className="hidden sm:inline">校园食堂评分</span>
              </Link>
              <SearchBox className="flex-1 max-w-md" />
              <div className="flex items-center gap-1 shrink-0">
                <ThemeToggle />
                <Button variant="ghost" size="sm" onClick={toggleLayout}>
                  <i className="fas fa-columns sm:mr-2" />
                  <span className="hidden sm:inline">切换侧边栏</span>
                </Button>
              </div>
            </div>
            <div className="flex gap-4 pb-2 overflow-x-auto">
              {allGroups.map((group) => (
                <div key={group.id} className="flex items-center gap-2 shrink-0">
                  <span className={`text-sm font-medium ${group.color}`}>{group.name}</span>
                  {group.areas.map((a) => (
                    <Link
                      key={a.id}
                      href={`/area/${a.id}`}
                      className={`px-3 py-1 rounded text-sm transition-colors ${
                        a.id === Number(params.id) ? 'bg-accent font-medium' : 'hover:bg-accent'
                      }`}
                    >
                      {a.name}
                      <span className="text-muted-foreground ml-1">({a.shop_count})</span>
                    </Link>
                  ))}
                </div>
              ))}
              <Link href="/submit" className="px-3 py-1 rounded text-sm text-primary hover:bg-accent">
                <i className="fas fa-plus mr-1" />提交店铺
              </Link>
              <Link href="/messages" className="px-3 py-1 rounded text-sm text-amber-600 hover:bg-accent">
                <i className="fas fa-comments mr-1" />留言板
              </Link>
              <Link href="/tip" className="px-3 py-1 rounded text-sm text-red-500 hover:bg-accent">
                <i className="fas fa-heart mr-1" />打赏
              </Link>
            </div>
          </div>
        </div>
        <div className="container mx-auto px-4 py-8">{mainContent}</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 border-b bg-background z-30 flex items-center justify-between px-4">
        <Button variant="ghost" size="icon" onClick={() => setDrawerOpen(true)}>
          <i className="fas fa-bars" />
        </Button>
        <h1 className="font-bold flex items-center gap-2 truncate">
          <i className="fas fa-utensils text-primary" />
          {area.name}
        </h1>
        <Button variant="ghost" size="icon" onClick={toggleLayout}>
          <i className="fas fa-columns" />
        </Button>
      </div>

      {drawerOpen && (
        <div className="md:hidden fixed inset-0 bg-black/50 z-40" onClick={() => setDrawerOpen(false)} />
      )}

      <aside
        className={`
          fixed md:sticky top-0 left-0 z-50 md:z-auto
          w-64 h-screen border-r bg-background overflow-y-auto
          transition-transform duration-200
          ${drawerOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <NavSidebar
          groups={allGroups}
          currentAreaId={Number(params.id)}
          onToggle={toggleLayout}
          onNavigate={() => setDrawerOpen(false)}
        />
      </aside>
      <main className="flex-1 container mx-auto px-4 md:px-8 py-8 pt-20 md:pt-8">{mainContent}</main>
    </div>
  );
}

function NavSidebar({
  groups,
  currentAreaId,
  onToggle,
  onNavigate,
}: {
  groups: Array<{ id: number; name: string; color: string; areas: Area[] }>;
  currentAreaId: number;
  onToggle: () => void;
  onNavigate?: () => void;
}) {
  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <Link href="/" className="text-lg font-bold flex items-center gap-2">
          <i className="fas fa-utensils text-primary" />
          校园食堂评分
        </Link>
        <div className="flex items-center gap-1">
          <ThemeToggle className="h-8 w-8" />
          <Button variant="ghost" size="icon" className="h-8 w-8 hidden md:flex" onClick={onToggle}>
            <i className="fas fa-grip-horizontal text-sm" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 md:hidden" onClick={onNavigate}>
            <i className="fas fa-times text-sm" />
          </Button>
        </div>
      </div>
      <div className="mb-4">
        <SearchBox />
      </div>
      {groups.map((group) => (
        <div key={group.id} className="mb-4">
          <div className={`flex items-center gap-2 px-3 py-2 font-semibold text-sm ${group.color}`}>
            <i className="fas fa-building" />
            {group.name}
          </div>
          <div className="ml-4 space-y-1">
            {group.areas.map((area) => (
              <Link
                key={area.id}
                href={`/area/${area.id}`}
                onClick={onNavigate}
                className={`flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors ${
                  currentAreaId === area.id ? 'bg-accent font-medium' : 'hover:bg-accent text-muted-foreground'
                }`}
              >
                <span>{area.name}</span>
                <Badge variant="secondary" className="text-xs">
                  {area.shop_count}
                </Badge>
              </Link>
            ))}
          </div>
        </div>
      ))}
      <Link
        href="/submit"
        onClick={onNavigate}
        className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-primary hover:bg-accent mt-4"
      >
        <i className="fas fa-plus" />
        提交新店铺
      </Link>
      <Link
        href="/messages"
        className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-amber-600 hover:bg-accent"
      >
        <i className="fas fa-comments" />
        留言板
      </Link>
      <Link
        href="/tip"
        className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-red-500 hover:bg-accent"
      >
        <i className="fas fa-heart" />
        打赏支持
      </Link>
    </div>
  );
}

function SortBtn({ label, icon, active, onClick }: { label: string; icon: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
        active ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      <i className={`fas ${icon} mr-1.5 text-xs`} />
      {label}
    </button>
  );
}
