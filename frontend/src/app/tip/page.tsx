'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { getTipQrcode, resolveImageUrl } from '@/lib/api';

export default function TipPage() {
  const router = useRouter();
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTipQrcode()
      .then((data) => setQrUrl(data.url ? resolveImageUrl(data.url) : null))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container mx-auto px-4 py-6 md:py-8">
      <Button variant="ghost" className="mb-4" onClick={() => router.back()}>
        <i className="fas fa-arrow-left mr-2" />
        返回
      </Button>

      <div className="max-w-md mx-auto text-center">
        <h1 className="text-2xl font-bold mb-2 flex items-center justify-center gap-2">
          <i className="fas fa-heart text-red-500" />
          打赏支持
        </h1>
        <p className="text-muted-foreground mb-8">
          如果这个项目对你有帮助，可以请作者喝杯咖啡
        </p>

        {loading ? (
          <div className="flex flex-col items-center gap-4">
            <div className="skeleton w-64 h-64 rounded-2xl" />
            <div className="skeleton h-4 w-32" />
          </div>
        ) : qrUrl ? (
          <div className="inline-block">
            <div className="bg-white rounded-2xl p-4 shadow-lg">
              <img
                src={qrUrl}
                alt="打赏二维码"
                className="w-64 h-64 object-contain"
              />
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              扫描上方二维码即可打赏
            </p>
          </div>
        ) : (
          <div className="py-12">
            <i className="fas fa-qrcode text-5xl text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">暂未配置打赏二维码</p>
          </div>
        )}
      </div>
    </div>
  );
}
