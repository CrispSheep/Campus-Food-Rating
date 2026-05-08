'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getPendingShops, getAreas, getPendingDishes } from '@/lib/api';

export default function DashboardPage() {
  const router = useRouter();
  const [pendingCount, setPendingCount] = useState(0);
  const [pendingDishCount, setPendingDishCount] = useState(0);
  const [areaCount, setAreaCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      router.push('/admin/login');
      return;
    }

    Promise.all([getPendingShops(), getAreas(), getPendingDishes()])
      .then(([pending, areas, pendingDishes]) => {
        setPendingCount(pending.length);
        setAreaCount(areas.length);
        setPendingDishCount(pendingDishes.length);
      })
      .catch((err) => {
        if (err.message.includes('未授权') || err.message.includes('令牌')) {
          localStorage.removeItem('admin_token');
          router.push('/admin/login');
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-6">
        <div className="skeleton h-9 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => <div key={i} className="skeleton h-24 w-full" />)}
        </div>
        <div className="space-y-4 max-w-2xl">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-32 w-full" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">
          <i className="fas fa-tachometer-alt mr-3 text-primary" />
          管理后台
        </h1>
        <div className="flex gap-2">
          <Link href="/admin/password">
            <Button variant="outline">
              <i className="fas fa-key mr-2" />
              修改密码
            </Button>
          </Link>
          <Button variant="outline" onClick={() => {
            localStorage.removeItem('admin_token');
            router.push('/');
          }}>
            <i className="fas fa-sign-out-alt mr-2" />
            退出登录
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">待审核店铺</CardTitle>
            <i className="fas fa-clock text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{pendingCount}</div>
            <p className="text-xs text-muted-foreground mt-1">需要审核的店铺数量</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">待审核菜品</CardTitle>
            <i className="fas fa-utensils text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{pendingDishCount}</div>
            <p className="text-xs text-muted-foreground mt-1">需要审核的菜品数量</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">区域数量</CardTitle>
            <i className="fas fa-map-marker-alt text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{areaCount}</div>
            <p className="text-xs text-muted-foreground mt-1">已配置的区域数量</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 max-w-2xl">
        <Link href="/admin/shops">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                  <i className="fas fa-store text-xl text-blue-500" />
                </div>
                店铺管理
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">审核用户提交的店铺、添加新店铺、管理已有店铺</p>
              {pendingCount > 0 && (
                <Badge className="mt-3 bg-red-500">
                  <i className="fas fa-exclamation-circle mr-1" />
                  {pendingCount} 个待审核
                </Badge>
              )}
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/areas">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                  <i className="fas fa-map text-xl text-green-500" />
                </div>
                区域管理
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">管理食堂区域，添加新的区域或删除已有区域</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/dishes">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
                  <i className="fas fa-utensils text-xl text-orange-500" />
                </div>
                菜品管理
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">审核用户提交的菜品、添加新菜品</p>
              {pendingDishCount > 0 && (
                <Badge className="mt-3 bg-red-500">
                  <i className="fas fa-exclamation-circle mr-1" />
                  {pendingDishCount} 个待审核
                </Badge>
              )}
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/comments">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                  <i className="fas fa-comments text-xl text-purple-500" />
                </div>
                评论管理
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">查看和删除用户提交的评论</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/settings">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                  <i className="fas fa-cog text-xl text-red-500" />
                </div>
                系统设置
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">管理打赏二维码等系统设置</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/messages">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                  <i className="fas fa-pen-to-square text-xl text-amber-500" />
                </div>
                留言板管理
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">管理用户留言，置顶或删除</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/sensitive">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center">
                  <i className="fas fa-shield-halved text-xl text-rose-500" />
                </div>
                敏感词管理
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">管理敏感词列表，一键清除违规评论和留言</p>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
