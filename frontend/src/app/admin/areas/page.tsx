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
import {
  getBuildings,
  getAreas,
  createBuilding,
  updateBuilding,
  deleteBuilding,
  createArea,
  updateArea,
  deleteArea,
} from '@/lib/api';
import { toast } from 'sonner';

interface Area {
  id: number;
  name: string;
  description: string | null;
  building_id: number | null;
  shop_count: number;
}

interface Building {
  id: number;
  name: string;
  description: string | null;
  areas: Area[];
}

const PALETTE = [
  'border-red-300 bg-red-50',
  'border-blue-300 bg-blue-50',
  'border-amber-300 bg-amber-50',
  'border-green-300 bg-green-50',
  'border-purple-300 bg-purple-50',
  'border-pink-300 bg-pink-50',
  'border-cyan-300 bg-cyan-50',
  'border-orange-300 bg-orange-50',
];

export default function AdminAreasPage() {
  const router = useRouter();
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [orphanAreas, setOrphanAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);

  // building dialogs
  const [bDialog, setBDialog] = useState<{ open: boolean; mode: 'add' | 'edit'; id?: number; name: string; description: string }>({
    open: false, mode: 'add', name: '', description: '',
  });

  // area dialogs
  const [aDialog, setADialog] = useState<{ open: boolean; mode: 'add' | 'edit'; id?: number; name: string; description: string; building_id: string }>({
    open: false, mode: 'add', name: '', description: '', building_id: '',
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
      const [bs, allAreas] = await Promise.all([getBuildings(), getAreas()]);
      setBuildings(bs);
      setOrphanAreas(allAreas.filter((a: Area) => !a.building_id));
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

  // === Building handlers ===
  function openAddBuilding() {
    setBDialog({ open: true, mode: 'add', name: '', description: '' });
  }
  function openEditBuilding(b: Building) {
    setBDialog({ open: true, mode: 'edit', id: b.id, name: b.name, description: b.description || '' });
  }
  async function saveBuilding() {
    if (!bDialog.name.trim()) return toast.error('请输入楼栋名称');
    try {
      if (bDialog.mode === 'add') {
        await createBuilding({ name: bDialog.name.trim(), description: bDialog.description.trim() || undefined });
        toast.success('楼栋添加成功');
      } else if (bDialog.id) {
        await updateBuilding(bDialog.id, { name: bDialog.name.trim(), description: bDialog.description.trim() || undefined });
        toast.success('楼栋更新成功');
      }
      setBDialog({ ...bDialog, open: false });
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  }
  async function handleDeleteBuilding(id: number, name: string) {
    if (!confirm(`确定要删除楼栋"${name}"吗？\n该楼栋下的区域不会被删除，但会变成"未分组"区域。`)) return;
    try {
      await deleteBuilding(id);
      toast.success('删除成功');
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  // === Area handlers ===
  function openAddArea(buildingId?: number) {
    setADialog({ open: true, mode: 'add', name: '', description: '', building_id: buildingId ? String(buildingId) : '' });
  }
  function openEditArea(a: Area) {
    setADialog({
      open: true,
      mode: 'edit',
      id: a.id,
      name: a.name,
      description: a.description || '',
      building_id: a.building_id ? String(a.building_id) : '',
    });
  }
  async function saveArea() {
    if (!aDialog.name.trim()) return toast.error('请输入区域名称');
    try {
      const payload = {
        name: aDialog.name.trim(),
        building_id: aDialog.building_id ? Number(aDialog.building_id) : null,
        description: aDialog.description.trim() || undefined,
      };
      if (aDialog.mode === 'add') {
        await createArea(payload);
        toast.success('区域添加成功');
      } else if (aDialog.id) {
        await updateArea(aDialog.id, payload);
        toast.success('区域更新成功');
      }
      setADialog({ ...aDialog, open: false });
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  }
  async function handleDeleteArea(id: number, name: string) {
    if (!confirm(`确定要删除区域"${name}"吗？该区域下的所有店铺也将被删除。`)) return;
    try {
      await deleteArea(id);
      toast.success('删除成功');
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
          {[1, 2, 3].map((i) => <div key={i} className="skeleton h-40 w-full" />)}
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
            <i className="fas fa-map mr-2 text-primary" />
            区域管理
          </h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => openAddArea()}>
            <i className="fas fa-plus mr-2" />
            添加区域
          </Button>
          <Button onClick={openAddBuilding}>
            <i className="fas fa-building mr-2" />
            添加楼栋
          </Button>
        </div>
      </div>

      <div className="space-y-6">
        {buildings.map((building, idx) => (
          <Card key={building.id} className={`${PALETTE[idx % PALETTE.length]} border`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <i className="fas fa-building" />
                    {building.name}
                    <Badge variant="secondary">{building.areas.length} 个区域</Badge>
                  </h2>
                  {building.description && (
                    <p className="text-sm text-muted-foreground mt-1">{building.description}</p>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => openAddArea(building.id)}>
                    <i className="fas fa-plus mr-1" />
                    添加区域
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => openEditBuilding(building)}>
                    <i className="fas fa-edit" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-500 hover:text-red-700"
                    onClick={() => handleDeleteBuilding(building.id, building.name)}
                  >
                    <i className="fas fa-trash" />
                  </Button>
                </div>
              </div>

              {building.areas.length === 0 ? (
                <p className="text-sm text-muted-foreground italic ml-6">暂无区域</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 ml-6">
                  {building.areas.map((area) => (
                    <div key={area.id} className="flex items-center justify-between bg-white rounded-md px-3 py-2 border">
                      <div>
                        <div className="font-medium text-sm">{area.name}</div>
                        <div className="text-xs text-muted-foreground">
                          <i className="fas fa-store mr-1" />{area.shop_count} 家店铺
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => openEditArea(area)}>
                          <i className="fas fa-edit text-xs" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-red-500"
                          onClick={() => handleDeleteArea(area.id, area.name)}
                        >
                          <i className="fas fa-trash text-xs" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}

        {orphanAreas.length > 0 && (
          <Card className="border-gray-300 bg-gray-50 border">
            <CardContent className="p-4">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <i className="fas fa-folder-open" />
                未分组区域
                <Badge variant="secondary">{orphanAreas.length}</Badge>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 ml-6">
                {orphanAreas.map((area) => (
                  <div key={area.id} className="flex items-center justify-between bg-white rounded-md px-3 py-2 border">
                    <div>
                      <div className="font-medium text-sm">{area.name}</div>
                      <div className="text-xs text-muted-foreground">
                        <i className="fas fa-store mr-1" />{area.shop_count} 家店铺
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => openEditArea(area)}>
                        <i className="fas fa-edit text-xs" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-red-500"
                        onClick={() => handleDeleteArea(area.id, area.name)}
                      >
                        <i className="fas fa-trash text-xs" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Building Dialog */}
      <Dialog open={bDialog.open} onOpenChange={(open) => setBDialog({ ...bDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{bDialog.mode === 'add' ? '添加新楼栋' : '修改楼栋'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>楼栋名称 *</Label>
              <Input
                placeholder="例如：紫楼 / 中骏世界城"
                value={bDialog.name}
                onChange={(e) => setBDialog({ ...bDialog, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>描述</Label>
              <Textarea
                value={bDialog.description}
                onChange={(e) => setBDialog({ ...bDialog, description: e.target.value })}
              />
            </div>
            <Button className="w-full" onClick={saveBuilding}>
              <i className="fas fa-check mr-2" />
              {bDialog.mode === 'add' ? '添加' : '保存'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Area Dialog */}
      <Dialog open={aDialog.open} onOpenChange={(open) => setADialog({ ...aDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{aDialog.mode === 'add' ? '添加新区域' : '修改区域'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>所属楼栋</Label>
              <Select
                value={aDialog.building_id || 'none'}
                onValueChange={(v) => setADialog({ ...aDialog, building_id: v === 'none' ? '' : v })}
              >
                <SelectTrigger><SelectValue placeholder="请选择楼栋（可选）" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">未分组</SelectItem>
                  {buildings.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>区域名称 *</Label>
              <Input
                placeholder="例如：一楼 / 二楼 / 夹层"
                value={aDialog.name}
                onChange={(e) => setADialog({ ...aDialog, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>描述</Label>
              <Textarea
                value={aDialog.description}
                onChange={(e) => setADialog({ ...aDialog, description: e.target.value })}
              />
            </div>
            <Button className="w-full" onClick={saveArea}>
              <i className="fas fa-check mr-2" />
              {aDialog.mode === 'add' ? '添加' : '保存'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
