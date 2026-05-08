'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getMessages, togglePinMessage, deleteMessage } from '@/lib/api';
import { formatRelativeTime } from '@/lib/time';
import { toast } from 'sonner';

interface Message {
  id: number;
  nickname: string;
  content: string;
  pinned: number;
  client_ip?: string;
  created_at: string;
}

export default function AdminMessagesPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      router.push('/admin/login');
      return;
    }

    getMessages()
      .then(setMessages)
      .catch((err) => {
        if (err.message.includes('未授权') || err.message.includes('令牌')) {
          localStorage.removeItem('admin_token');
          router.push('/admin/login');
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function handleTogglePin(id: number) {
    try {
      const res = await togglePinMessage(id);
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, pinned: res.pinned } : m))
      );
      toast.success(res.pinned ? '已置顶' : '已取消置顶');
    } catch {
      toast.error('操作失败');
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('确定删除这条留言？')) return;
    try {
      await deleteMessage(id);
      setMessages((prev) => prev.filter((m) => m.id !== id));
      toast.success('已删除');
    } catch {
      toast.error('删除失败');
    }
  }

  const pinned = messages.filter((m) => m.pinned);
  const normal = messages.filter((m) => !m.pinned);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" onClick={() => router.push('/admin/dashboard')}>
          <i className="fas fa-arrow-left mr-2" />
          返回后台
        </Button>
        <h1 className="text-2xl font-bold">
          <i className="fas fa-comments mr-3 text-primary" />
          留言板管理
        </h1>
        <Badge variant="secondary">{messages.length} 条留言</Badge>
      </div>

      {loading ? (
        <div className="space-y-3 max-w-2xl">
          {[1, 2, 3].map((i) => <div key={i} className="skeleton h-24 w-full rounded-lg" />)}
        </div>
      ) : messages.length === 0 ? (
        <div className="text-center py-16">
          <i className="fas fa-inbox text-4xl text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">暂无留言</p>
        </div>
      ) : (
        <div className="space-y-3 max-w-2xl">
          {[...pinned, ...normal].map((msg) => (
            <Card key={msg.id} className={msg.pinned ? 'border-primary/30 bg-primary/5' : ''}>
              <CardContent className="pt-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">{msg.nickname}</span>
                      {msg.pinned ? (
                        <Badge variant="default" className="text-[10px] px-1.5 py-0">
                          <i className="fas fa-thumbtack mr-1" />置顶
                        </Badge>
                      ) : null}
                      <span className="text-xs text-muted-foreground ml-auto shrink-0">
                        {formatRelativeTime(msg.created_at)}
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap break-all mb-2">{msg.content}</p>
                    {msg.client_ip && (
                      <span className="text-[10px] text-muted-foreground">
                        IP: {msg.client_ip}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant={msg.pinned ? 'default' : 'outline'}
                      className="h-8 w-8"
                      onClick={() => handleTogglePin(msg.id)}
                      title={msg.pinned ? '取消置顶' : '置顶'}
                    >
                      <i className="fas fa-thumbtack text-xs" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(msg.id)}
                      title="删除"
                    >
                      <i className="fas fa-trash text-xs" />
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
