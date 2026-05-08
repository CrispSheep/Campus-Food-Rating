'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { changePassword } from '@/lib/api';
import { toast } from 'sonner';

export default function ChangePasswordPage() {
  const router = useRouter();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!oldPassword || !newPassword) return toast.error('请填写完整');
    if (newPassword.length < 6) return toast.error('新密码至少 6 位');
    if (newPassword !== confirm) return toast.error('两次输入的新密码不一致');

    setSubmitting(true);
    try {
      await changePassword(oldPassword, newPassword);
      toast.success('密码修改成功，请重新登录');
      localStorage.removeItem('admin_token');
      setTimeout(() => router.push('/admin/login'), 1000);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Link href="/admin/dashboard">
        <Button variant="ghost" className="mb-4">
          <i className="fas fa-arrow-left mr-2" />
          返回
        </Button>
      </Link>

      <Card className="max-w-md mx-auto">
        <CardHeader>
          <CardTitle>
            <i className="fas fa-key mr-2 text-primary" />
            修改密码
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>当前密码</Label>
              <Input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>新密码（至少 6 位）</Label>
              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>确认新密码</Label>
              <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? <i className="fas fa-spinner fa-spin mr-2" /> : <i className="fas fa-check mr-2" />}
              修改密码
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
