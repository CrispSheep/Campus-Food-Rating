'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ImageUpload } from '@/components/ImageUpload';
import { getShop, submitRating, getShopDishes, submitDish, resolveImageUrl, getShopRatings } from '@/lib/api';
import { formatRelativeTime } from '@/lib/time';
import { FoodImage } from '@/components/FoodImage';
import { DishCardSkeleton } from '@/components/Skeletons';
import { RatingCelebration } from '@/components/RatingCelebration';
import { toast } from 'sonner';

interface ShopData {
  shop: {
    id: number;
    name: string;
    description: string;
    image_url: string;
    area_name: string;
    avg_rating: number;
    rating_count: number;
  };
  ratings: Array<{ score: number; comment: string; created_at: string }>;
  distribution: Array<{ score: number; count: number }>;
}

interface Dish {
  id: number;
  name: string;
  price: number | null;
  flavor: string | null;
  description: string | null;
  image_url: string | null;
  avg_rating: number;
  rating_count: number;
}

export default function ShopPage() {
  const params = useParams();
  const router = useRouter();
  const shopId = Number(params.id);
  const [data, setData] = useState<ShopData | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [moreRatings, setMoreRatings] = useState<Array<{ id: number; score: number; comment: string; created_at: string }>>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // shop rating
  const [score, setScore] = useState(0);
  const [hoverScore, setHoverScore] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [alreadyRated, setAlreadyRated] = useState(false);
  const [celebrate, setCelebrate] = useState(0);

  useEffect(() => {
    if (shopId) {
      const last = localStorage.getItem(`rated_shop_${shopId}`);
      if (last && Date.now() - Number(last) < 24 * 60 * 60 * 1000) {
        setAlreadyRated(true);
      }
    }
  }, [shopId]);

  // dish submission
  const [dishDialogOpen, setDishDialogOpen] = useState(false);
  const [newDish, setNewDish] = useState({ name: '', price: '', flavor: '', description: '', image_url: '' });
  const [dishSubmitting, setDishSubmitting] = useState(false);

  async function loadData() {
    const [shopData, dishData] = await Promise.all([getShop(shopId), getShopDishes(shopId)]);
    setData(shopData);
    setDishes(dishData);
    setMoreRatings([]);
    // 检测是否还有更多评论
    const total = shopData.shop.rating_count;
    setHasMore(shopData.ratings.length < total);
  }

  async function loadMoreRatings() {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const offset = (data?.ratings.length || 0) + moreRatings.length;
      const result = await getShopRatings(shopId, offset);
      setMoreRatings([...moreRatings, ...result.ratings]);
      setHasMore(result.hasMore);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    if (shopId) {
      loadData().catch(console.error).finally(() => setLoading(false));
    }
  }, [shopId]);

  async function handleSubmitRating() {
    if (score === 0) return toast.error('请选择评分');
    if (alreadyRated) return toast.error('您已评价过该店铺，请 24 小时后再来');
    setSubmitting(true);
    try {
      await submitRating(shopId, { score, comment: comment || undefined });
      toast.success('评分成功');
      setCelebrate(Date.now());
      localStorage.setItem(`rated_shop_${shopId}`, String(Date.now()));
      setAlreadyRated(true);
      setScore(0);
      setComment('');
      await loadData();
    } catch (err: any) {
      toast.error(err.message || '评分失败');
      // 服务端拒绝（已评过），同步标记
      if (err.message?.includes('已评价')) {
        localStorage.setItem(`rated_shop_${shopId}`, String(Date.now()));
        setAlreadyRated(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitDish() {
    if (!newDish.name.trim()) return toast.error('请填写菜品名称');
    setDishSubmitting(true);
    try {
      await submitDish({
        shop_id: shopId,
        name: newDish.name.trim(),
        price: newDish.price ? Number(newDish.price) : undefined,
        flavor: newDish.flavor.trim() || undefined,
        description: newDish.description.trim() || undefined,
        image_url: newDish.image_url || undefined,
      });
      toast.success('菜品已提交，等待审核');
      setDishDialogOpen(false);
      setNewDish({ name: '', price: '', flavor: '', description: '', image_url: '' });
    } catch (err: any) {
      toast.error(err.message || '提交失败');
    } finally {
      setDishSubmitting(false);
    }
  }

  function getRatingStars(rating: number) {
    return [1, 2, 3, 4, 5].map((i) => {
      if (i <= Math.floor(rating)) return <i key={i} className="fas fa-star text-yellow-400" />;
      if (i - 0.5 <= rating) return <i key={i} className="fas fa-star-half-alt text-yellow-400" />;
      return <i key={i} className="far fa-star text-yellow-400" />;
    });
  }

  function getMaxCount() {
    if (!data?.distribution) return 1;
    return Math.max(...data.distribution.map((d) => d.count), 1);
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-6">
        <div className="skeleton h-9 w-24 mb-4" />
        <div className="rounded-lg border bg-card p-6 space-y-4">
          <div className="skeleton h-8 w-48" />
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-40 w-full rounded-lg" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => <DishCardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <i className="fas fa-exclamation-circle text-6xl text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">店铺不存在</h2>
        <Link href="/"><Button><i className="fas fa-arrow-left mr-2" />返回首页</Button></Link>
      </div>
    );
  }

  const { shop, ratings, distribution } = data;

  return (
    <div className="container mx-auto px-4 py-8">
      <RatingCelebration trigger={celebrate} />
      <Button variant="ghost" className="mb-4" onClick={() => router.back()}>
        <i className="fas fa-arrow-left mr-2" />
        返回
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-2xl mb-2">{shop.name}</CardTitle>
                  <Badge variant="outline">
                    <i className="fas fa-map-marker-alt mr-1" />
                    {shop.area_name}
                  </Badge>
                </div>
                <div className="text-right">
                  <div className="text-4xl font-bold text-primary">{shop.avg_rating.toFixed(1)}</div>
                  <div className="flex items-center gap-1 justify-end mt-1">{getRatingStars(shop.avg_rating)}</div>
                  <p className="text-sm text-muted-foreground mt-1">{shop.rating_count} 条评价</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {shop.description && <p className="text-muted-foreground mb-4">{shop.description}</p>}
              {shop.image_url && (
                <img src={resolveImageUrl(shop.image_url)} alt={shop.name} className="w-full max-h-64 object-cover rounded-md" />
              )}
            </CardContent>
          </Card>

          <Tabs defaultValue="dishes">
            <TabsList>
              <TabsTrigger value="dishes">
                <i className="fas fa-utensils mr-2" />
                菜品 ({dishes.length})
              </TabsTrigger>
              <TabsTrigger value="reviews">
                <i className="fas fa-comments mr-2" />
                店铺评价
              </TabsTrigger>
            </TabsList>

            <TabsContent value="dishes" className="space-y-4">
              <div className="flex justify-end">
                <Dialog open={dishDialogOpen} onOpenChange={setDishDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <i className="fas fa-plus mr-2" />
                      提交新菜品
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>提交新菜品</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 mt-4">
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
                            placeholder="如：辣 / 甜 / 咸"
                            value={newDish.flavor}
                            onChange={(e) => setNewDish({ ...newDish, flavor: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>描述</Label>
                        <Textarea
                          value={newDish.description}
                          onChange={(e) => setNewDish({ ...newDish, description: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>菜品图片</Label>
                        <ImageUpload
                          value={newDish.image_url}
                          onChange={(url) => setNewDish({ ...newDish, image_url: url })}
                        />
                      </div>
                      <Button className="w-full" onClick={handleSubmitDish} disabled={dishSubmitting}>
                        {dishSubmitting ? <i className="fas fa-spinner fa-spin mr-2" /> : <i className="fas fa-paper-plane mr-2" />}
                        提交（待审核）
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              {dishes.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <i className="fas fa-utensils text-5xl text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">暂无菜品，欢迎提交</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in">
                  {dishes.map((dish, idx) => {
                    // 招牌：评论数 ≥ 3 且评分 ≥ 4.0 的第一名
                    const isSignature = idx === 0 && dish.rating_count >= 3 && dish.avg_rating >= 4.0;
                    return (
                    <Link key={dish.id} href={`/dish/${dish.id}`} style={{ animationDelay: `${idx * 50}ms` }}>
                      <Card className="card-hover cursor-pointer h-full overflow-hidden border-0 shadow-md relative">
                        {isSignature && (
                          <div className="absolute top-2 left-2 z-10 bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-xs px-2 py-1 rounded-full shadow-lg flex items-center gap-1">
                            <i className="fas fa-crown" />
                            招牌
                          </div>
                        )}
                        <FoodImage
                          src={dish.image_url}
                          alt={dish.name}
                          className="w-full h-40 object-cover"
                        />
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <h3 className="font-semibold flex-1">{dish.name}</h3>
                            {dish.price !== null && (
                              <span className="text-primary font-bold whitespace-nowrap">¥{dish.price.toFixed(2)}</span>
                            )}
                          </div>
                          {dish.flavor && (
                            <Badge variant="secondary" className="mb-2 text-xs">
                              <i className="fas fa-pepper-hot mr-1 text-orange-500" />
                              {dish.flavor}
                            </Badge>
                          )}
                          {dish.description && (
                            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{dish.description}</p>
                          )}
                          <div className="flex items-center justify-between text-sm pt-2 border-t">
                            <div className="flex items-center gap-1">
                              <i className="fas fa-star text-yellow-500" />
                              <span className="font-medium">{dish.avg_rating.toFixed(1)}</span>
                              <span className="text-muted-foreground">({dish.rating_count})</span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="reviews">
              <Card>
                <CardHeader>
                  <CardTitle><i className="fas fa-chart-bar mr-2" />评分分布</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 mb-6">
                    {[5, 4, 3, 2, 1].map((s) => {
                      const item = distribution.find((d) => d.score === s);
                      const count = item?.count || 0;
                      return (
                        <div key={s} className="flex items-center gap-3">
                          <span className="w-8 text-right">
                            {s} <i className="fas fa-star text-yellow-400 text-xs" />
                          </span>
                          <div className="flex-1 bg-muted rounded-full h-4 overflow-hidden">
                            <div className="bg-yellow-400 h-full" style={{ width: `${(count / getMaxCount()) * 100}%` }} />
                          </div>
                          <span className="w-12 text-sm text-muted-foreground">{count}</span>
                        </div>
                      );
                    })}
                  </div>

                  <Separator className="my-4" />

                  <h3 className="font-semibold mb-3"><i className="fas fa-comments mr-2" />最新评价</h3>
                  {ratings.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">暂无评价</p>
                  ) : (
                    <div className="space-y-3">
                      {[...ratings, ...moreRatings].map((rating: any) => (
                        <div key={rating.id} className="border-b pb-3 last:border-0">
                          <div className="flex items-center gap-2 mb-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <i key={s} className={`fas fa-star text-sm ${s <= rating.score ? 'text-yellow-400' : 'text-gray-300'}`} />
                            ))}
                            <span className="text-sm text-muted-foreground ml-2">
                              {formatRelativeTime(rating.created_at)}
                            </span>
                          </div>
                          {rating.comment && <p className="text-sm">{rating.comment}</p>}
                        </div>
                      ))}
                      {hasMore && (
                        <Button
                          variant="ghost"
                          className="w-full"
                          onClick={loadMoreRatings}
                          disabled={loadingMore}
                        >
                          {loadingMore ? (
                            <><i className="fas fa-spinner fa-spin mr-2" />加载中</>
                          ) : (
                            <><i className="fas fa-chevron-down mr-2" />加载更多评价</>
                          )}
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <div>
          <Card className="sticky top-4">
            <CardHeader>
              <CardTitle><i className="fas fa-pen mr-2" />给店铺评分</CardTitle>
            </CardHeader>
            <CardContent>
              <fieldset disabled={submitting || alreadyRated} className="contents">
              <div className="mb-4">
                <Label className="mb-2 block">评分</Label>
                <div className="flex gap-2 justify-center">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="text-3xl transition-transform hover:scale-110 disabled:hover:scale-100 disabled:opacity-60"
                      onClick={() => setScore(s)}
                      onMouseEnter={() => setHoverScore(s)}
                      onMouseLeave={() => setHoverScore(0)}
                    >
                      <i
                        key={`${s}-${score}`}
                        className={`${s <= (hoverScore || score) ? 'fas' : 'far'} fa-star ${s <= (hoverScore || score) ? 'text-yellow-500' : 'text-gray-300'} ${s === score ? 'star-pop' : ''}`}
                      />
                    </button>
                  ))}
                </div>
                {score > 0 && (
                  <p className="text-center text-sm text-muted-foreground mt-2">
                    {['', '很差', '较差', '一般', '不错', '很好'][score]}
                  </p>
                )}
              </div>
              <div className="mb-4">
                <Label className="mb-2 block">评论（可选）</Label>
                <Textarea placeholder="分享你的用餐体验..." value={comment} onChange={(e) => setComment(e.target.value)} rows={4} />
              </div>
              <Button className="w-full" onClick={handleSubmitRating} disabled={submitting || score === 0 || alreadyRated}>
                {alreadyRated ? (
                  <><i className="fas fa-check mr-2" />您已评价过</>
                ) : submitting ? (
                  <><i className="fas fa-spinner fa-spin mr-2" />提交中</>
                ) : (
                  <><i className="fas fa-paper-plane mr-2" />提交评分</>
                )}
              </Button>
              </fieldset>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
