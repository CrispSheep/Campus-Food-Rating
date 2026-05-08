'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getSensitiveWords, addSensitiveWord, deleteSensitiveWord, scanSensitiveWord } from '@/lib/api';
import { toast } from 'sonner';

interface Word {
  id: number;
  word: string;
  created_at: string;
}

interface ScanResult {
  word: string;
  ratings_deleted: number;
  dish_ratings_deleted: number;
  messages_deleted: number;
  total: number;
}

export default function AdminSensitivePage() {
  const router = useRouter();
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [newWord, setNewWord] = useState('');
  const [adding, setAdding] = useState(false);
  const [scanWord, setScanWord] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      router.push('/admin/login');
      return;
    }

    getSensitiveWords()
      .then(setWords)
      .catch((err) => {
        if (err.message.includes('未授权') || err.message.includes('令牌')) {
          localStorage.removeItem('admin_token');
          router.push('/admin/login');
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function handleAdd() {
    const w = newWord.trim();
    if (!w) return;
    setAdding(true);
    try {
      await addSensitiveWord(w);
      const updated = await getSensitiveWords();
      setWords(updated);
      setNewWord('');
      toast.success(`已添加敏感词: ${w}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '添加失败');
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(id: number, word: string) {
    if (!confirm(`确定删除敏感词「${word}」？`)) return;
    try {
      await deleteSensitiveWord(id);
      setWords((prev) => prev.filter((w) => w.id !== id));
      toast.success('已删除');
    } catch {
      toast.error('删除失败');
    }
  }

  async function handleScan() {
    const w = scanWord.trim();
    if (!w) return;
    setScanning(true);
    setScanResult(null);
    try {
      const result = await scanSensitiveWord(w);
      setScanResult(result);
      if (result.total === 0) {
        toast.info(`未找到包含「${w}」的内容`);
      } else {
        toast.success(`已清除 ${result.total} 条违规内容`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '扫描失败');
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" onClick={() => router.push('/admin/dashboard')}>
          <i className="fas fa-arrow-left mr-2" />
          返回后台
        </Button>
        <h1 className="text-2xl font-bold">
          <i className="fas fa-shield-halved mr-3 text-primary" />
          敏感词管理
        </h1>
        <Badge variant="secondary">{words.length} 个</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl">
        {/* Left: word list */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">添加敏感词</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="输入敏感词"
                  value={newWord}
                  onChange={(e) => setNewWord(e.target.value)}
                  maxLength={30}
                  className="flex-1 rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                />
                <Button onClick={handleAdd} disabled={adding || !newWord.trim()}>
                  {adding ? <i className="fas fa-spinner fa-spin" /> : <i className="fas fa-plus" />}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">当前敏感词列表</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => <div key={i} className="skeleton h-8 w-full rounded" />)}
                </div>
              ) : words.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">暂无敏感词</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {words.map((w) => (
                    <div key={w.id} className="flex items-center justify-between px-3 py-2 rounded border bg-card">
                      <span className="text-sm font-mono">{w.word}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => handleDelete(w.id, w.word)}
                        title="删除"
                      >
                        <i className="fas fa-trash text-xs" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: scan & clean */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">一键清除违规内容</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                输入关键词，扫描并删除所有包含该词的评论和留言。可用于清除新发现的违规内容。
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="输入要清除的关键词"
                  value={scanWord}
                  onChange={(e) => setScanWord(e.target.value)}
                  maxLength={30}
                  className="flex-1 rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  onKeyDown={(e) => e.key === 'Enter' && handleScan()}
                />
                <Button onClick={handleScan} disabled={scanning || !scanWord.trim()} variant="destructive">
                  {scanning ? <i className="fas fa-spinner fa-spin mr-1" /> : <i className="fas fa-broom mr-1" />}
                  扫描清除
                </Button>
              </div>

              {scanResult && (
                <div className="rounded-lg border p-4 bg-muted/50 space-y-2">
                  <div className="font-medium text-sm mb-2">
                    扫描结果：「{scanResult.word}」
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded bg-background p-2">
                      <div className="text-lg font-bold">{scanResult.ratings_deleted}</div>
                      <div className="text-xs text-muted-foreground">店铺评论</div>
                    </div>
                    <div className="rounded bg-background p-2">
                      <div className="text-lg font-bold">{scanResult.dish_ratings_deleted}</div>
                      <div className="text-xs text-muted-foreground">菜品评论</div>
                    </div>
                    <div className="rounded bg-background p-2">
                      <div className="text-lg font-bold">{scanResult.messages_deleted}</div>
                      <div className="text-xs text-muted-foreground">留言</div>
                    </div>
                  </div>
                  <div className="text-center text-sm font-medium pt-1">
                    共清除 {scanResult.total} 条
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">使用说明</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p><strong>添加敏感词：</strong>新添加的敏感词会立即生效，后续提交的评论、留言、昵称都会被检测。</p>
              <p><strong>一键清除：</strong>输入关键词后点击扫描，会删除所有已存在的包含该词的评论和留言。</p>
              <p><strong>建议流程：</strong>发现新的违规内容 → 先添加为敏感词（防止新提交） → 再用一键清除删除已有内容。</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
