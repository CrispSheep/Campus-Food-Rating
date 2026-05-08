'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ImageUpload } from '@/components/ImageUpload';
import {
  getPendingDishes,
  reviewDish,
  adminAddDish,
  deleteDish,
  getAllShops,
  resolveImageUrl,
} from '@/lib/api';
import { toast } from 'sonner';

interface Dish {
  id: number;
  shop_id: number;
  shop_name: string;
  name: string;
  price: number | null;
  flavor: string | null;
  description: string | null;
  image_url: string | null;
  status: string;
  created_at: string;
}

interface Shop {
  id: number;
  name: string;
  status: string;
}

export default function AdminDishesPage() {
  const router = useRouter();
  const [pending, setPending] = useState<Dish[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [newDish, setNewDish] = useState({
    shop_id: '',
    name: '',
    price: '',
    flavor: '',
    description: '',
    image_url: '',
  });

  function checkAuth() {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      router.push('/admin/login');
      return false;
    }
    return true;
  }

  async function loadData() {
    if (!checkAuth()) return;
    try {
      const [pendingData, allShops] = await Promise.all([getPendingDishes(), getAllShops()]);
      setPending(pendingData);
      setShops(allShops.filter((s: Shop) => s.status === 'approved'));
    } catch (err: any) {
      if (err.message.includes('未授权') || err.message.includes('令牌')) {
        localStorage.removeItem('admin_token');
        router.push('/admin/login');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleReview(id: number, status: 'approved' | 'rejected') {
    try {
      await reviewDish(id, status);
      toast.success(status === 'approved' ? '已通过审核' : '已拒绝');
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('确定要删除这个菜品吗？')) return;
    try {
      await deleteDish(id);
      toast.success('删除成功');
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleAdd() {
    if (!newDish.shop_id || !newDish.name) {
      toast.error('请选择店铺并填写菜品名称');
      return;
    }
    try {
      await adminAddDish({
        shop_id: Number(newDish.shop_id),
        name: newDish.name,
        price: newDish.price ? Number(newDish.price) : undefined,
        flavor: newDish.flavor || undefined,
        description: newDish.description || undefined,
        image_url: newDish.image_url || undefined,
      });
      toast.success('菜品添加成功');
      setAddOpen(false);
      setNewDish({ shop_id: '', name: '', price: '', flavor: '', description: '', image_url: '' });
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-4">
        <div className="skeleton h-9 w-48" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="skeleton h-32 w-full" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link href="/admin/dashboard">
            <Button variant="ghost">
              <i className="fas fa-arrow-left mr-2" />
              返回
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">
            <i className="fas fa-utensils mr-2 text-primary" />
            菜品管理
          </h1>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <i className="fas fa-plus mr-2" />
              添加菜品
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>添加新菜品</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>所属店铺 *</Label>
                <Select value={newDish.shop_id} onValueChange={(v) => setNewDish({ ...newDish, shop_id: v })}>
                  <SelectTrigger><SelectValue placeholder="请选择店铺" /></SelectTrigger>
                  <SelectContent>
                    {shops.map((shop) => (
                      <SelectItem key={shop.id} value={String(shop.id)}>{shop.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>菜品名称 *</Label>
                <Input value={newDish.name} onChange={(e) => setNewDish({ ...newDish, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>价格 (元)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={newDish.price}
                    onChange={(e) => setNewDish({ ...newDish, price: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>口味</Label>
                  <Input
                    placeholder="如：辣 / 甜"
                    value={newDish.flavor}
                    onChange={(e) => setNewDish({ ...newDish, flavor: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>描述</Label>
                <Textarea value={newDish.description} onChange={(e) => setNewDish({ ...newDish, description: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>菜品图片</Label>
                <ImageUpload value={newDish.image_url} onChange={(url) => setNewDish({ ...newDish, image_url: url })} />
              </div>
              <Button className="w-full" onClick={handleAdd}>
                <i className="fas fa-plus mr-2" />
                添加菜品
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <h2 className="text-lg font-semibold mb-4">
        <i className="fas fa-clock mr-2" />
        待审核菜品 ({pending.length})
      </h2>

      {pending.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <i className="fas fa-check-circle text-5xl text-green-500 mb-4" />
            <p className="text-lg">没有待审核的菜品</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {pending.map((dish) => (
            <Card key={dish.id}>
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  {dish.image_url && (
                    <img
                      src={resolveImageUrl(dish.image_url)}
                      alt={dish.name}
                      className="w-24 h-24 object-cover rounded"
                    />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-lg">{dish.name}</h3>
                      {dish.price !== null && (
                        <Badge className="bg-primary">¥{dish.price.toFixed(2)}</Badge>
                      )}
                      {dish.flavor && <Badge variant="secondary">{dish.flavor}</Badge>}
                    </div>
                    <Badge variant="outline" className="mb-2">
                      <i className="fas fa-store mr-1" />
                      {dish.shop_name}
                    </Badge>
                    {dish.description && (
                      <p className="text-sm text-muted-foreground mt-2">{dish.description}</p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <Button size="sm" className="bg-green-500 hover:bg-green-600" onClick={() => handleReview(dish.id, 'approved')}>
                      <i className="fas fa-check mr-1" />
                      通过
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => handleReview(dish.id, 'rejected')}>
                      <i className="fas fa-times mr-1" />
                      拒绝
                    </Button>
                    <Button size="sm" variant="ghost" className="text-red-500" onClick={() => handleDelete(dish.id)}>
                      <i className="fas fa-trash" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
