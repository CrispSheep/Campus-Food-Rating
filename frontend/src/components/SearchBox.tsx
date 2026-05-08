'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { resolveImageUrl } from '@/lib/api';

interface SearchResult {
  shops: Array<{
    id: number;
    name: string;
    description: string | null;
    image_url: string | null;
    area_name: string;
    avg_rating: number;
  }>;
  dishes: Array<{
    id: number;
    name: string;
    price: number | null;
    image_url: string | null;
    shop_name: string;
  }>;
}

export function SearchBox({ className = '' }: { className?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const base = process.env.NEXT_PUBLIC_API_URL ||
          (typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:3001/api` : '');
        const res = await fetch(`${base}/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) setResults(await res.json());
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  function navigate(path: string) {
    setOpen(false);
    setQuery('');
    router.push(path);
  }

  const hasResults = results && (results.shops.length > 0 || results.dishes.length > 0);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <div className="relative">
        <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
        <Input
          placeholder="搜索店铺或菜品..."
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          className="pl-9 h-9 bg-muted/50 border-0 focus-visible:bg-background focus-visible:ring-1"
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setResults(null); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <i className="fas fa-times text-sm" />
          </button>
        )}
      </div>

      {open && query.trim() && (
        <div className="absolute top-full mt-2 left-0 right-0 bg-popover border rounded-lg shadow-xl z-50 max-h-96 overflow-y-auto">
          {loading && (
            <div className="p-4 text-center text-sm text-muted-foreground">
              <i className="fas fa-spinner fa-spin mr-2" />搜索中...
            </div>
          )}
          {!loading && !hasResults && (
            <div className="p-6 text-center text-sm text-muted-foreground">
              <i className="fas fa-inbox text-2xl mb-2 block" />
              没有找到匹配的内容
            </div>
          )}
          {!loading && hasResults && (
            <>
              {results!.shops.length > 0 && (
                <div className="p-2">
                  <div className="text-xs font-semibold text-muted-foreground px-2 py-1">店铺</div>
                  {results!.shops.map((shop) => (
                    <button
                      key={shop.id}
                      onClick={() => navigate(`/shop/${shop.id}`)}
                      className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-accent text-left"
                    >
                      <div className="w-10 h-10 rounded-md bg-muted overflow-hidden shrink-0">
                        {shop.image_url ? (
                          <img src={resolveImageUrl(shop.image_url)} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="food-placeholder w-full h-full">
                            <i className="fas fa-store text-sm" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{shop.name}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          <i className="fas fa-map-marker-alt mr-1" />{shop.area_name}
                        </div>
                      </div>
                      {shop.avg_rating > 0 && (
                        <Badge variant="secondary" className="shrink-0">
                          <i className="fas fa-star text-yellow-500 mr-1" />
                          {shop.avg_rating.toFixed(1)}
                        </Badge>
                      )}
                    </button>
                  ))}
                </div>
              )}
              {results!.dishes.length > 0 && (
                <div className="p-2 border-t">
                  <div className="text-xs font-semibold text-muted-foreground px-2 py-1">菜品</div>
                  {results!.dishes.map((dish) => (
                    <button
                      key={dish.id}
                      onClick={() => navigate(`/dish/${dish.id}`)}
                      className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-accent text-left"
                    >
                      <div className="w-10 h-10 rounded-md bg-muted overflow-hidden shrink-0">
                        {dish.image_url ? (
                          <img src={resolveImageUrl(dish.image_url)} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="food-placeholder w-full h-full">
                            <i className="fas fa-utensils text-sm" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{dish.name}</div>
                        <div className="text-xs text-muted-foreground truncate">{dish.shop_name}</div>
                      </div>
                      {dish.price !== null && (
                        <span className="text-primary font-semibold shrink-0">¥{dish.price.toFixed(2)}</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
