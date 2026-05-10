'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ImageUpload } from '@/components/ImageUpload';
import { getPendingShops, getAllShops, getAreas, reviewShop, adminAddShop, adminEditShop, deleteShop } from '@/lib/api';
import { toast } from 'sonner';

interface Shop {
  id: number;
  name: string;
  area_id: number;
  area_name: string;
  building_name: string | null;
  description: string;
  image_url: string;
  status: string;
  avg_rating: number;
  rating_count: number;
  created_at: string;
}

interface Area {
  id: number;
  name: string;
  building_name: string | null;
}

export default function AdminShopsPage() {
  const router = useRouter();
  const [pendingShops, setPendingShops] = useState<Shop[]>([]);
  const [allShops, setAllShops] = useState<Shop[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newShop, setNewShop] = useState({ name: '', area_id: '', description: '', image_url: '' });
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editShop, setEditShop] = useState<{ id: number; name: string; area_id: string; description: string; image_url: string }>({ id: 0, name: '', area_id: '', description: '', image_url: '' });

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
      const [pending, all, areasData] = await Promise.all([
        getPendingShops(),
        getAllShops(),
        getAreas(),
      ]);
      setPendingShops(pending);
      setAllShops(all);
      setAreas(areasData);
    } catch (err: any) {
      if (err.message.includes('未授权') || err.message.includes('令牌')) {
        localStorage.removeItem('admin_token');
        router.push('/admin/login');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  async function handleReview(id: number, status: 'approved' | 'rejected') {
    try {
      await reviewShop(id, status);
      toast.success(status === 'approved' ? '已通过审核' : '已拒绝');
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('确定要删除这个店铺吗？')) return;
    try {
      await deleteShop(id);
      toast.success('删除成功');
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleAddShop() {
    if (!newShop.name || !newShop.area_id) {
      toast.error('请填写店铺名称并选择区域');
      return;
    }
    try {
      await adminAddShop({
        name: newShop.name,
        area_id: Number(newShop.area_id),
        description: newShop.description || undefined,
        image_url: newShop.image_url || undefined,
      });
      toast.success('店铺添加成功');
      setAddDialogOpen(false);
      setNewShop({ name: '', area_id: '', description: '', image_url: '' });
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  function openEditDialog(shop: Shop) {
    setEditShop({
      id: shop.id,
      name: shop.name,
      area_id: String(shop.area_id),
      description: shop.description || '',
      image_url: shop.image_url || '',
    });
    setEditDialogOpen(true);
  }

  async function handleEditShop() {
    if (!editShop.name || !editShop.area_id) {
      toast.error('请填写店铺名称并选择区域');
      return;
    }
    try {
      await adminEditShop(editShop.id, {
        name: editShop.name,
        area_id: Number(editShop.area_id),
        description: editShop.description || undefined,
        image_url: editShop.image_url || undefined,
      });
      toast.success('店铺信息已更新');
      setEditDialogOpen(false);
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-500"><i className="fas fa-check mr-1" />已通过</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><i className="fas fa-times mr-1" />已拒绝</Badge>;
      default:
        return <Badge variant="secondary"><i className="fas fa-clock mr-1" />待审核</Badge>;
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-4">
        <div className="skeleton h-9 w-48" />
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-24 w-full" />)}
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
            <i className="fas fa-store mr-2 text-primary" />
            店铺管理
          </h1>
        </div>
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <i className="fas fa-plus mr-2" />
              添加店铺
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>添加新店铺</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>店铺名称 *</Label>
                <Input
                  placeholder="请输入店铺名称"
                  value={newShop.name}
                  onChange={(e) => setNewShop({ ...newShop, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>所在区域 *</Label>
                <Select value={newShop.area_id} onValueChange={(v) => setNewShop({ ...newShop, area_id: v })}>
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
                <Label>店铺描述</Label>
                <Textarea
                  placeholder="简单描述一下..."
                  value={newShop.description}
                  onChange={(e) => setNewShop({ ...newShop, description: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>店铺图片</Label>
                <ImageUpload
                  value={newShop.image_url}
                  onChange={(url) => setNewShop({ ...newShop, image_url: url })}
                />
              </div>
              <Button className="w-full" onClick={handleAddShop}>
                <i className="fas fa-plus mr-2" />
                添加店铺
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">
            <i className="fas fa-clock mr-2" />
            待审核 ({pendingShops.length})
          </TabsTrigger>
          <TabsTrigger value="all">
            <i className="fas fa-list mr-2" />
            全部店铺 ({allShops.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-6">
          {pendingShops.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <i className="fas fa-check-circle text-5xl text-green-500 mb-4" />
                <p className="text-lg">没有待审核的店铺</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {pendingShops.map((shop) => (
                <Card key={shop.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">{shop.name}</h3>
                        <Badge variant="outline" className="mt-1">
                          <i className="fas fa-map-marker-alt mr-1" />
                          {shop.building_name ? `${shop.building_name} - ${shop.area_name}` : shop.area_name}
                        </Badge>
                        {shop.description && (
                          <p className="text-sm text-muted-foreground mt-2">{shop.description}</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEditDialog(shop)}>
                          <i className="fas fa-pen mr-1" />
                          编辑
                        </Button>
                        <Button size="sm" className="bg-green-500 hover:bg-green-600" onClick={() => handleReview(shop.id, 'approved')}>
                          <i className="fas fa-check mr-1" />
                          通过
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleReview(shop.id, 'rejected')}>
                          <i className="fas fa-times mr-1" />
                          拒绝
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="all" className="mt-6">
          <div className="space-y-4">
            {allShops.map((shop) => (
              <Card key={shop.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold">{shop.name}</h3>
                        {getStatusBadge(shop.status)}
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <span><i className="fas fa-map-marker-alt mr-1" />{shop.building_name ? `${shop.building_name} - ${shop.area_name}` : shop.area_name}</span>
                        <span><i className="fas fa-star text-yellow-400 mr-1" />{shop.avg_rating.toFixed(1)}</span>
                        <span><i className="fas fa-comments mr-1" />{shop.rating_count} 条评价</span>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openEditDialog(shop)}>
                        <i className="fas fa-pen" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-700" onClick={() => handleDelete(shop.id)}>
                        <i className="fas fa-trash" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑店铺</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>店铺名称 *</Label>
              <Input
                placeholder="请输入店铺名称"
                value={editShop.name}
                onChange={(e) => setEditShop({ ...editShop, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>所在区域 *</Label>
              <Select value={editShop.area_id} onValueChange={(v) => setEditShop({ ...editShop, area_id: v })}>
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
              <Label>店铺描述</Label>
              <Textarea
                placeholder="简单描述一下..."
                value={editShop.description}
                onChange={(e) => setEditShop({ ...editShop, description: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>店铺图片</Label>
              <ImageUpload
                value={editShop.image_url}
                onChange={(url) => setEditShop({ ...editShop, image_url: url })}
              />
            </div>
            <Button className="w-full" onClick={handleEditShop}>
              <i className="fas fa-save mr-2" />
              保存修改
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
