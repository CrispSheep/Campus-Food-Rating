'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { getDish, submitDishRating, resolveImageUrl } from '@/lib/api';
import { formatRelativeTime } from '@/lib/time';
import { RatingCelebration } from '@/components/RatingCelebration';
import { toast } from 'sonner';

interface DishData {
  dish: {
    id: number;
    shop_id: number;
    shop_name: string;
    name: string;
    price: number | null;
    flavor: string | null;
    description: string | null;
    image_url: string | null;
    avg_rating: number;
    rating_count: number;
  };
  ratings: Array<{ score: number; comment: string; created_at: string }>;
}

export default function DishPage() {
  const params = useParams();
  const router = useRouter();
  const dishId = Number(params.id);
  const [data, setData] = useState<DishData | null>(null);
  const [loading, setLoading] = useState(true);
  const [score, setScore] = useState(0);
  const [hoverScore, setHoverScore] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [alreadyRated, setAlreadyRated] = useState(false);
  const [celebrate, setCelebrate] = useState(0);

  async function loadData() {
    const result = await getDish(dishId);
    setData(result);
  }

  useEffect(() => {
    if (dishId) {
      const last = localStorage.getItem(`rated_dish_${dishId}`);
      if (last && Date.now() - Number(last) < 24 * 60 * 60 * 1000) {
        setAlreadyRated(true);
      }
      loadData().catch(console.error).finally(() => setLoading(false));
    }
  }, [dishId]);

  async function handleSubmit() {
    if (score === 0) return toast.error('请选择评分');
    if (alreadyRated) return toast.error('您已评价过该菜品，请 24 小时后再来');
    setSubmitting(true);
    try {
      await submitDishRating(dishId, { score, comment: comment || undefined });
      toast.success('评分成功');
      setCelebrate(Date.now());
      localStorage.setItem(`rated_dish_${dishId}`, String(Date.now()));
      setAlreadyRated(true);
      setScore(0);
      setComment('');
      await loadData();
    } catch (err: any) {
      toast.error(err.message || '评分失败');
      if (err.message?.includes('已评价')) {
        localStorage.setItem(`rated_dish_${dishId}`, String(Date.now()));
        setAlreadyRated(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function getRatingStars(rating: number) {
    return [1, 2, 3, 4, 5].map((i) => {
      if (i <= Math.floor(rating)) return <i key={i} className="fas fa-star text-yellow-400" />;
      if (i - 0.5 <= rating) return <i key={i} className="fas fa-star-half-alt text-yellow-400" />;
      return <i key={i} className="far fa-star text-yellow-400" />;
    });
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="skeleton h-9 w-32 mb-4" />
        <div className="skeleton h-80 w-full rounded-xl mb-4" />
        <div className="skeleton h-6 w-40 mb-2" />
        <div className="skeleton h-4 w-72" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <i className="fas fa-exclamation-circle text-6xl text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">菜品不存在</h2>
        <Link href="/"><Button>返回首页</Button></Link>
      </div>
    );
  }

  const { dish, ratings } = data;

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
            {dish.image_url && (
              <img
                src={resolveImageUrl(dish.image_url)}
                alt={dish.name}
                className="w-full max-h-96 object-cover rounded-t-lg"
              />
            )}
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-2xl mb-2">{dish.name}</CardTitle>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">
                      <i className="fas fa-store mr-1" />
                      {dish.shop_name}
                    </Badge>
                    {dish.flavor && (
                      <Badge variant="secondary">
                        <i className="fas fa-pepper-hot mr-1" />
                        {dish.flavor}
                      </Badge>
                    )}
                    {dish.price !== null && (
                      <Badge className="bg-primary">
                        <i className="fas fa-yen-sign mr-1" />
                        {dish.price.toFixed(2)}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-4xl font-bold text-primary">{dish.avg_rating.toFixed(1)}</div>
                  <div className="flex items-center gap-1 justify-end mt-1">{getRatingStars(dish.avg_rating)}</div>
                  <p className="text-sm text-muted-foreground mt-1">{dish.rating_count} 条评价</p>
                </div>
              </div>
            </CardHeader>
            {dish.description && (
              <CardContent>
                <p className="text-muted-foreground">{dish.description}</p>
              </CardContent>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle><i className="fas fa-comments mr-2" />最新评价</CardTitle>
            </CardHeader>
            <CardContent>
              {ratings.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">暂无评价</p>
              ) : (
                <div className="space-y-4">
                  {ratings.map((rating, idx) => (
                    <div key={idx} className="border-b pb-4 last:border-0">
                      <div className="flex items-center gap-2 mb-2">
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
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="sticky top-4">
            <CardHeader>
              <CardTitle><i className="fas fa-pen mr-2" />给菜品评分</CardTitle>
            </CardHeader>
            <CardContent>
              <fieldset disabled={submitting || alreadyRated} className="contents">
              <div className="mb-4">
                <Label className="mb-2 block">评分</Label>
                <div className="flex gap-2 justify-center">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      className="text-3xl transition-transform hover:scale-110"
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
                <Textarea placeholder="说说你对这道菜的感受..." value={comment} onChange={(e) => setComment(e.target.value)} rows={4} />
              </div>
              <Button className="w-full" onClick={handleSubmit} disabled={submitting || score === 0 || alreadyRated}>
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
