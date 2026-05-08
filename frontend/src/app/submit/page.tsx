'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ImageUpload } from '@/components/ImageUpload';
import { getAreas, submitShop } from '@/lib/api';
import { toast } from 'sonner';

interface Area {
  id: number;
  name: string;
  building_name: string | null;
}

export default function SubmitPage() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [areaId, setAreaId] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    getAreas()
      .then(setAreas)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !areaId) {
      toast.error('请填写店铺名称并选择区域');
      return;
    }
    setSubmitting(true);
    try {
      await submitShop({
        name: name.trim(),
        area_id: Number(areaId),
        description: description.trim() || undefined,
        image_url: imageUrl.trim() || undefined,
      });
      setSubmitted(true);
    } catch (err: any) {
      toast.error(err.message || '提交失败');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="skeleton h-9 w-24 mb-4" />
        <div className="skeleton h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <div className="max-w-md mx-auto">
          <i className="fas fa-check-circle text-6xl text-green-500 mb-4" />
          <h2 className="text-2xl font-bold mb-2">提交成功</h2>
          <p className="text-muted-foreground mb-6">
            您的店铺信息已提交，等待管理员审核后将会显示在列表中。
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/">
              <Button>
                <i className="fas fa-home mr-2" />
                返回首页
              </Button>
            </Link>
            <Button variant="outline" onClick={() => {
              setSubmitted(false);
              setName('');
              setAreaId('');
              setDescription('');
              setImageUrl('');
            }}>
              <i className="fas fa-plus mr-2" />
              继续提交
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Link href="/">
        <Button variant="ghost" className="mb-4">
          <i className="fas fa-arrow-left mr-2" />
          返回首页
        </Button>
      </Link>

      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl">
            <i className="fas fa-plus-circle mr-2 text-primary" />
            提交新店铺
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">
                店铺名称 <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                placeholder="请输入店铺名称"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>
                所在区域 <span className="text-red-500">*</span>
              </Label>
              <Select value={areaId} onValueChange={setAreaId}>
                <SelectTrigger>
                  <SelectValue placeholder="请选择区域" />
                </SelectTrigger>
                <SelectContent>
                  {areas.map((area) => (
                    <SelectItem key={area.id} value={String(area.id)}>
                      {area.building_name ? `${area.building_name} - ${area.name}` : area.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">店铺描述</Label>
              <Textarea
                id="description"
                placeholder="简单描述一下这家店铺..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>店铺图片</Label>
              <ImageUpload value={imageUrl} onChange={setImageUrl} />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <i className="fas fa-spinner fa-spin mr-2" />
              ) : (
                <i className="fas fa-paper-plane mr-2" />
              )}
              提交店铺信息
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
