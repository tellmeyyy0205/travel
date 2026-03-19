// 右上角：＋（跳首页添加行程）+ 头像下拉（用户信息 + 退出登录）
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { Plus, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HeaderActionsProps {
  /** 是否用于深色头部（primary），按钮使用浅色 */
  inverse?: boolean;
  /** 是否显示 ＋ 按钮（首页可隐藏） */
  showAddButton?: boolean;
  className?: string;
}

export function HeaderActions({
  inverse = false,
  showAddButton = true,
  className,
}: HeaderActionsProps) {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const btnClass = inverse
    ? 'text-primary-foreground hover:bg-primary-foreground/20'
    : '';

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const displayName =
    user?.email?.slice(0, 2).toUpperCase() ||
    (user?.is_anonymous ? '体' : '用');

  return (
    <div className={cn('flex items-center gap-1 shrink-0', className)}>
      {showAddButton && (
        <Button
          variant="ghost"
          size="icon"
          className={btnClass}
          onClick={() => navigate('/')}
          aria-label="添加行程"
        >
          <Plus className="w-5 h-5" />
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={cn('rounded-full', btnClass)}
            aria-label="用户菜单"
          >
            <Avatar className="h-8 w-8">
              <AvatarImage src={user?.user_metadata?.avatar_url} />
              <AvatarFallback className="text-xs">{displayName}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <div className="p-2 px-3 text-sm">
            <div className="font-medium truncate">
              {user?.email ?? '体验用户'}
            </div>
            {user?.is_anonymous && (
              <div className="text-xs text-muted-foreground mt-0.5">
                匿名体验，数据仅本设备
              </div>
            )}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
            <LogOut className="w-4 h-4 mr-2" />
            退出登录
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
