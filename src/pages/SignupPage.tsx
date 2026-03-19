// 注册页
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2, Mail, Lock, LogIn } from 'lucide-react';

export default function SignupPage() {
  const navigate = useNavigate();
  const { signUpWithEmail, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('请填写邮箱和密码');
      return;
    }
    if (password.length < 6) {
      toast.error('密码至少 6 位');
      return;
    }
    setSubmitting(true);
    const { error } = await signUpWithEmail(email.trim(), password);
    setSubmitting(false);
    if (error) {
      toast.error(error.message || '注册失败');
      return;
    }
    toast.success('注册成功，请登录');
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex flex-col min-h-full justify-center p-6">
      <div className="w-full max-w-sm mx-auto space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-primary">差旅管家</h1>
          <p className="text-sm text-muted-foreground">注册后可在多设备同步您的行程</p>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">注册</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signup-email">邮箱</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="signup-email"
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
                <Label htmlFor="signup-password">密码（至少 6 位）</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="signup-password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9"
                    autoComplete="new-password"
                    disabled={loading}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={submitting || loading}>
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : '注册'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground">
          已有账号？{' '}
          <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline inline-flex items-center gap-1">
            <LogIn className="w-3.5 h-3.5" />
            去登录
          </Link>
        </p>
      </div>
    </div>
  );
}
