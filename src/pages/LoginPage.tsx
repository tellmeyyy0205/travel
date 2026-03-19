// 登录页
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2, Mail, Lock, UserPlus } from 'lucide-react';

export default function LoginPage() {
  const navigate = useNavigate();
  const { signInWithEmail, signInAnonymously, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [anonSubmitting, setAnonSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('请填写邮箱和密码');
      return;
    }
    setSubmitting(true);
    const { error } = await signInWithEmail(email.trim(), password);
    setSubmitting(false);
    if (error) {
      toast.error(error.message || '登录失败');
      return;
    }
    toast.success('登录成功');
    navigate('/', { replace: true });
  };

  const handleAnonymous = async () => {
    setAnonSubmitting(true);
    const { error } = await signInAnonymously();
    setAnonSubmitting(false);
    if (error) {
      toast.error(error.message || '体验模式不可用，请先启用匿名登录');
      return;
    }
    toast.success('已进入体验模式');
    navigate('/', { replace: true });
  };

  return (
    <div className="flex flex-col min-h-full justify-center p-6">
      <div className="w-full max-w-sm mx-auto space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-primary">差旅管家</h1>
          <p className="text-sm text-muted-foreground">登录后数据将安全保存在您的账号下</p>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">登录</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">邮箱</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                    autoComplete="email"
                    disabled={loading}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">密码</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9"
                    autoComplete="current-password"
                    disabled={loading}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={submitting || loading}>
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : '登录'}
              </Button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">或</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleAnonymous}
              disabled={anonSubmitting || loading}
            >
              {anonSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : '先体验（不注册，数据仅本设备）'}
            </Button>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground">
          还没有账号？{' '}
          <Link to="/signup" className="font-medium text-primary underline-offset-4 hover:underline inline-flex items-center gap-1">
            <UserPlus className="w-3.5 h-3.5" />
            去注册
          </Link>
        </p>
      </div>
    </div>
  );
}
