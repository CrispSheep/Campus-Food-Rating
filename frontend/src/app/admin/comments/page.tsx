'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { getAllComments, deleteComment } from '@/lib/api';
import { toast } from 'sonner';

interface Comment {
  id: number;
  score: number;
  comment: string;
  created_at: string;
  client_ip: string | null;
  target_id: number;
  target_name: string;
  shop_name?: string;
}

export default function AdminCommentsPage() {
  const router = useRouter();
  const [shopComments, setShopComments] = useState<Comment[]>([]);
  const [dishComments, setDishComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);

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
      const [s, d] = await Promise.all([getAllComments('shop'), getAllComments('dish')]);
      setShopComments(s.items);
      setDishComments(d.items);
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

  async function handleDelete(id: number, type: 'shop' | 'dish') {
    if (!confirm('确定要删除这条评论吗？')) return;
    try {
      await deleteComment(id, type);
      toast.success('删除成功');
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  function renderList(items: Comment[], type: 'shop' | 'dish') {
    if (items.length === 0) {
      return (
        <Card>
          <CardContent className="text-center py-12">
            <i className="fas fa-comments text-5xl text-muted-foreground mb-4" />
            <p className="text-muted-foreground">暂无评论</p>
          </CardContent>
        </Card>
      );
    }
    return (
      <div className="space-y-3">
        {items.map((c) => (
          <Card key={c.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <Link
                      href={type === 'shop' ? `/shop/${c.target_id}` : `/dish/${c.target_id}`}
                      className="font-semibold hover:text-primary"
                    >
                      {c.target_name}
                    </Link>
                    {c.shop_name && (
                      <Badge variant="outline" className="text-xs">
                        <i className="fas fa-store mr-1" />{c.shop_name}
                      </Badge>
                    )}
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <i
                          key={s}
                          className={`fas fa-star text-xs ${s <= c.score ? 'text-yellow-500' : 'text-gray-300'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm break-words">{c.comment}</p>
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    <span><i className="fas fa-clock mr-1" />{new Date(c.created_at).toLocaleString('zh-CN')}</span>
                    {c.client_ip && (
                      <span><i className="fas fa-network-wired mr-1" />{c.client_ip}</span>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-500 hover:text-red-700 shrink-0"
                  onClick={() => handleDelete(c.id, type)}
                >
                  <i className="fas fa-trash" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-4">
        <div className="skeleton h-9 w-48" />
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-20 w-full" />)}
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
            <i className="fas fa-comments mr-2 text-primary" />
            评论管理
          </h1>
        </div>
      </div>

      <Tabs defaultValue="shop">
        <TabsList>
          <TabsTrigger value="shop">
            <i className="fas fa-store mr-2" />
            店铺评论 ({shopComments.length})
          </TabsTrigger>
          <TabsTrigger value="dish">
            <i className="fas fa-utensils mr-2" />
            菜品评论 ({dishComments.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="shop" className="mt-6">{renderList(shopComments, 'shop')}</TabsContent>
        <TabsContent value="dish" className="mt-6">{renderList(dishComments, 'dish')}</TabsContent>
      </Tabs>
    </div>
  );
}
