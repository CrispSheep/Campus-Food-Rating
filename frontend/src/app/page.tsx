'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getBuildings, getAreas } from '@/lib/api';
import { SidebarSkeleton } from '@/components/Skeletons';
import { SearchBox } from '@/components/SearchBox';
import { ThemeToggle } from '@/components/ThemeToggle';

interface Area {
  id: number;
  name: string;
  description: string;
  shop_count: number;
  building_id: number | null;
}

interface Building {
  id: number;
  name: string;
  description: string;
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

export default function HomePage() {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [orphanAreas, setOrphanAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [layout, setLayout] = useState<'side' | 'top'>('side');
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('nav_layout') as 'side' | 'top' | null;
    if (saved) setLayout(saved);

    Promise.all([getBuildings(), getAreas()])
      .then(([bs, allAreas]) => {
        setBuildings(bs);
        setOrphanAreas(allAreas.filter((a: Area) => !a.building_id));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  function toggleLayout() {
    const next = layout === 'side' ? 'top' : 'side';
    setLayout(next);
    localStorage.setItem('nav_layout', next);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen">
        <aside className="hidden md:block w-64 border-r bg-background sticky top-0 h-screen">
          <SidebarSkeleton />
        </aside>
        <main className="flex-1 flex items-center justify-center px-4">
          <div className="text-center">
            <i className="fas fa-spinner fa-spin text-3xl text-primary/50 mb-3" />
            <p className="text-sm text-muted-foreground">正在加载美食地图...</p>
          </div>
        </main>
      </div>
    );
  }

  const allGroups = [
    ...buildings.map((b, i) => ({ ...b, color: PALETTE[i % PALETTE.length] })),
    ...(orphanAreas.length > 0
      ? [{ id: 0, name: '其他', description: '', color: 'text-gray-500', areas: orphanAreas }]
      : []),
  ];

  const sidebarContent = (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-bold flex items-center gap-2">
          <i className="fas fa-utensils text-primary" />
          校园食堂评分
        </h1>
        <div className="flex items-center gap-1">
          <ThemeToggle className="h-8 w-8" />
          <Button variant="ghost" size="icon" className="h-8 w-8 hidden md:flex" onClick={toggleLayout}>
            <i className="fas fa-grip-horizontal text-sm" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 md:hidden" onClick={() => setDrawerOpen(false)}>
            <i className="fas fa-times text-sm" />
          </Button>
        </div>
      </div>
      <div className="mb-4">
        <SearchBox />
      </div>
      {allGroups.map((group) => (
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
                onClick={() => setDrawerOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-md text-sm hover:bg-accent transition-colors"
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

  if (layout === 'top') {
    return (
      <div className="min-h-screen">
        <div className="border-b bg-background sticky top-0 z-40">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between gap-4 h-14">
              <h1 className="text-lg font-bold flex items-center gap-2 shrink-0">
                <i className="fas fa-utensils text-primary" />
                <span className="hidden sm:inline">校园食堂评分</span>
              </h1>
              <SearchBox className="flex-1 max-w-md" />
              <div className="flex items-center gap-1 shrink-0">
                <ThemeToggle />
                <Button variant="ghost" size="sm" onClick={toggleLayout}>
                  <i className="fas fa-columns sm:mr-2" />
                  <span className="hidden sm:inline">切换侧边栏</span>
                </Button>
              </div>
            </div>
            <div className="flex gap-3 sm:gap-4 pb-2 overflow-x-auto">
              {allGroups.map((group) => (
                <div key={group.id} className="flex items-center gap-2 shrink-0">
                  <span className={`text-sm font-medium ${group.color}`}>{group.name}</span>
                  {group.areas.map((area) => (
                    <Link
                      key={area.id}
                      href={`/area/${area.id}`}
                      className="px-2 sm:px-3 py-1 rounded text-sm hover:bg-accent transition-colors whitespace-nowrap"
                    >
                      {area.name}
                      <span className="text-muted-foreground ml-1">({area.shop_count})</span>
                    </Link>
                  ))}
                </div>
              ))}
              <Link href="/submit" className="px-3 py-1 rounded text-sm text-primary hover:bg-accent whitespace-nowrap">
                <i className="fas fa-plus mr-1" />提交店铺
              </Link>
              <Link href="/messages" className="px-3 py-1 rounded text-sm text-amber-600 hover:bg-accent whitespace-nowrap">
                <i className="fas fa-comments mr-1" />留言板
              </Link>
              <Link href="/tip" className="px-3 py-1 rounded text-sm text-red-500 hover:bg-accent whitespace-nowrap">
                <i className="fas fa-heart mr-1" />打赏
              </Link>
            </div>
          </div>
        </div>
        <div className="container mx-auto px-4 py-8">
          <HeroWelcome buildings={buildings} orphanAreas={orphanAreas} />
        </div>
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
        <h1 className="font-bold flex items-center gap-2">
          <i className="fas fa-utensils text-primary" />
          校园食堂评分
        </h1>
        <Button variant="ghost" size="icon" onClick={toggleLayout}>
          <i className="fas fa-columns" />
        </Button>
      </div>

      {/* Mobile drawer overlay */}
      {drawerOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Sidebar — desktop fixed, mobile drawer */}
      <aside
        className={`
          fixed md:sticky top-0 left-0 z-50 md:z-auto
          w-64 h-screen border-r bg-background overflow-y-auto
          transition-transform duration-200
          ${drawerOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        {sidebarContent}
      </aside>

      <main className="flex-1 container mx-auto px-4 md:px-8 py-8 pt-20 md:pt-8">
        <HeroWelcome buildings={buildings} orphanAreas={orphanAreas} />
      </main>
    </div>
  );
}

function HeroWelcome({ buildings, orphanAreas }: { buildings: Building[]; orphanAreas: Area[] }) {
  const totalAreas = buildings.reduce((s, b) => s + b.areas.length, 0) + orphanAreas.length;
  const totalShops =
    buildings.reduce((s, b) => s + b.areas.reduce((ss, a) => ss + a.shop_count, 0), 0) +
    orphanAreas.reduce((s, a) => s + a.shop_count, 0);

  return (
    <div className="animate-in">
      {/* Hero */}
      <div className="relative rounded-3xl overflow-hidden p-8 md:p-12 mb-8"
        style={{
          background: 'linear-gradient(135deg, hsl(18 88% 96%) 0%, hsl(35 95% 92%) 100%)',
        }}
      >
        <div className="absolute -top-12 -right-12 text-[180px] opacity-10">
          <i className="fas fa-utensils text-primary" />
        </div>
        <div className="relative">
          <h1 className="text-3xl md:text-5xl font-bold mb-3 gradient-text">
            发现校园美味
          </h1>
          <p className="text-base md:text-lg text-foreground/70 mb-6 max-w-md">
            从同学们的真实评价中，找到你的下一顿饭
          </p>
          <div className="flex flex-wrap gap-3 md:gap-6 mt-6">
            <div className="bg-white/70 backdrop-blur rounded-2xl px-4 md:px-6 py-3 shadow-sm">
              <div className="text-2xl md:text-3xl font-bold text-primary">{buildings.length}</div>
              <div className="text-xs md:text-sm text-muted-foreground">板块</div>
            </div>
            <div className="bg-white/70 backdrop-blur rounded-2xl px-4 md:px-6 py-3 shadow-sm">
              <div className="text-2xl md:text-3xl font-bold text-primary">{totalAreas}</div>
              <div className="text-xs md:text-sm text-muted-foreground">区域</div>
            </div>
            <div className="bg-white/70 backdrop-blur rounded-2xl px-4 md:px-6 py-3 shadow-sm">
              <div className="text-2xl md:text-3xl font-bold text-primary">{totalShops}</div>
              <div className="text-xs md:text-sm text-muted-foreground">家店铺</div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <i className="fas fa-map-marker-alt text-primary" />
          快速进入
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {buildings.flatMap((b) =>
            b.areas.map((a) => (
              <Link
                key={a.id}
                href={`/area/${a.id}`}
                className="card-hover bg-card border rounded-xl p-4 group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs text-muted-foreground">{b.name}</div>
                  <i className="fas fa-arrow-right text-xs text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <div className="font-semibold mb-1">{a.name}</div>
                <div className="text-xs text-muted-foreground">
                  <i className="fas fa-store mr-1" />
                  {a.shop_count} 家店铺
                </div>
              </Link>
            ))
          )}
          {orphanAreas.map((a) => (
            <Link
              key={a.id}
              href={`/area/${a.id}`}
              className="card-hover bg-card border rounded-xl p-4 group"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs text-muted-foreground">其他</div>
                <i className="fas fa-arrow-right text-xs text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <div className="font-semibold mb-1">{a.name}</div>
              <div className="text-xs text-muted-foreground">
                <i className="fas fa-store mr-1" />
                {a.shop_count} 家店铺
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
