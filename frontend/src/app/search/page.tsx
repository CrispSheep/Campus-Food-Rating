'use client';

import { Button } from '@/components/ui/button';
import { SearchBox } from '@/components/SearchBox';
import { useRouter } from 'next/navigation';

export default function SearchPage() {
  const router = useRouter();
  return (
    <div className="container mx-auto px-4 py-6 md:py-8">
      <Button variant="ghost" className="mb-4" onClick={() => router.back()}>
        <i className="fas fa-arrow-left mr-2" />
        返回
      </Button>
      <h1 className="text-2xl font-bold mb-4 flex items-center gap-2">
        <i className="fas fa-search text-primary" />
        搜索
      </h1>
      <SearchBox />
      <p className="mt-4 text-sm text-muted-foreground">
        输入关键词搜索店铺或菜品
      </p>
    </div>
  );
}
