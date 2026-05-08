'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getMessages, postMessage } from '@/lib/api';
import { formatRelativeTime } from '@/lib/time';
import { toast } from 'sonner';

interface Message {
  id: number;
  nickname: string;
  content: string;
  pinned: number;
  created_at: string;
}

export default function MessagesPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [nickname, setNickname] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('msg_nickname');
    if (saved) setNickname(saved);

    getMessages()
      .then(setMessages)
      .catch(() => toast.error('加载留言失败'))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nickname.trim() || !content.trim()) return;

    setSubmitting(true);
    try {
      const msg = await postMessage(nickname.trim(), content.trim());
      localStorage.setItem('msg_nickname', nickname.trim());
      setMessages((prev) => [{ ...msg, created_at: new Date().toISOString() }, ...prev]);
      setContent('');
      toast.success('留言成功');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '留言失败');
    } finally {
      setSubmitting(false);
    }
  }

  const pinned = messages.filter((m) => m.pinned);
  const normal = messages.filter((m) => !m.pinned);

  return (
    <div className="container mx-auto px-4 py-6 md:py-8">
      <Button variant="ghost" className="mb-4" onClick={() => router.back()}>
        <i className="fas fa-arrow-left mr-2" />
        返回
      </Button>

      <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
        <i className="fas fa-comments text-primary" />
        留言板
      </h1>
      <p className="text-muted-foreground mb-6">说点什么吧~</p>

      {/* Submit form */}
      <Card className="mb-8">
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="text"
              placeholder="你的昵称"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={20}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <textarea
              placeholder="写下你的留言..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={300}
              rows={3}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{content.length}/300</span>
              <Button type="submit" size="sm" disabled={submitting || !nickname.trim() || !content.trim()}>
                {submitting ? (
                  <i className="fas fa-spinner fa-spin mr-1" />
                ) : (
                  <i className="fas fa-paper-plane mr-1" />
                )}
                发表留言
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Messages */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-24 w-full rounded-lg" />
          ))}
        </div>
      ) : messages.length === 0 ? (
        <div className="text-center py-16">
          <i className="fas fa-inbox text-4xl text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">还没有留言，来抢沙发吧</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pinned.map((msg) => (
            <MessageCard key={msg.id} msg={msg} />
          ))}
          {normal.map((msg) => (
            <MessageCard key={msg.id} msg={msg} />
          ))}
        </div>
      )}
    </div>
  );
}

function MessageCard({ msg }: { msg: Message }) {
  return (
    <div className={`rounded-lg border p-4 ${msg.pinned ? 'bg-primary/5 border-primary/20' : 'bg-card'}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
            {msg.nickname.charAt(0).toUpperCase()}
          </div>
          <span className="font-medium text-sm">{msg.nickname}</span>
          {msg.pinned ? (
            <Badge variant="default" className="text-[10px] px-1.5 py-0">
              <i className="fas fa-thumbtack mr-1" />置顶
            </Badge>
          ) : null}
        </div>
        <span className="text-xs text-muted-foreground">{formatRelativeTime(msg.created_at)}</span>
      </div>
      <p className="text-sm whitespace-pre-wrap break-all">{msg.content}</p>
    </div>
  );
}
