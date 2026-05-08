'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageUpload } from '@/components/ImageUpload';
import { getTipQrcode, updateTipQrcode, resolveImageUrl } from '@/lib/api';
import { toast } from 'sonner';

export default function AdminSettingsPage() {
  const router = useRouter();
  const [qrUrl, setQrUrl] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      router.push('/admin/login');
      return;
    }

    getTipQrcode()
      .then((data) => {
        setQrUrl(data.url || '');
        setNewUrl(data.url || '');
      })
      .catch((err) => {
        if (err.message.includes('未授权') || err.message.includes('令牌')) {
          localStorage.removeItem('admin_token');
          router.push('/admin/login');
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function handleSave() {
    setSaving(true);
    try {
      await updateTipQrcode(newUrl);
      setQrUrl(newUrl);
      toast.success('打赏二维码已更新');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-6">
        <div className="skeleton h-9 w-48" />
        <div className="skeleton h-64 w-full max-w-md" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" onClick={() => router.push('/admin/dashboard')}>
          <i className="fas fa-arrow-left mr-2" />
          返回后台
        </Button>
        <h1 className="text-2xl font-bold">
          <i className="fas fa-cog mr-3 text-primary" />
          系统设置
        </h1>
      </div>

      <Card className="max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <i className="fas fa-heart text-red-500" />
            打赏二维码
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            上传或修改打赏二维码图片，前端「打赏」页面会展示此图片
          </p>

          {qrUrl && (
            <div className="bg-white rounded-xl p-3 inline-block">
              <img
                src={resolveImageUrl(qrUrl)}
                alt="当前打赏二维码"
                className="w-40 h-40 object-contain"
              />
            </div>
          )}

          <ImageUpload value={newUrl} onChange={setNewUrl} />

          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={saving || newUrl === qrUrl}>
              {saving ? (
                <i className="fas fa-spinner fa-spin mr-2" />
              ) : (
                <i className="fas fa-save mr-2" />
              )}
              保存
            </Button>
            {qrUrl && (
              <Button
                variant="outline"
                onClick={() => {
                  setNewUrl('');
                  updateTipQrcode('').then(() => {
                    setQrUrl('');
                    toast.success('已清除打赏二维码');
                  });
                }}
              >
                <i className="fas fa-trash mr-2" />
                清除
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
