// 手机框布局组件
import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PhoneFrameProps {
  children: ReactNode;
  className?: string;
}

export function PhoneFrame({ children, className }: PhoneFrameProps) {
  return (
    <div className="min-h-screen w-full bg-muted flex items-center justify-center p-4">
      <div className={cn(
        "phone-frame bg-background shadow-2xl rounded-[2.5rem] border-8 border-foreground/10 overflow-hidden relative",
        className
      )}>
        {/* 刘海屏 */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-7 bg-foreground/10 rounded-b-3xl z-50" />
        
        {/* 内容区域 */}
        <div className="h-full w-full overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
