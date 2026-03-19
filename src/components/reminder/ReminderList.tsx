// 提醒列表组件
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Bell, CheckCircle, Clock, AlertCircle, Plane, Hotel } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { markReminderAsRead } from '@/db/api';
import type { Reminder } from '@/types';
import { toast } from 'sonner';

interface ReminderListProps {
  reminders: Reminder[];
  onReminderRead?: () => void;
}

export function ReminderList({ reminders, onReminderRead }: ReminderListProps) {
  const handleMarkAsRead = async (id: string) => {
    const success = await markReminderAsRead(id);
    if (success) {
      toast.success('已标记为已读');
      onReminderRead?.();
    } else {
      toast.error('操作失败');
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'pre_departure':
        return <Clock className="w-4 h-4" />;
      case 'check_in':
        return <Plane className="w-4 h-4" />;
      case 'gate_change':
        return <AlertCircle className="w-4 h-4" />;
      case 'hotel_checkin':
        return <Hotel className="w-4 h-4" />;
      case 'delay_alert':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <Bell className="w-4 h-4" />;
    }
  };

  const getTypeName = (type: string) => {
    switch (type) {
      case 'pre_departure':
        return '行前提醒';
      case 'check_in':
        return '值机提醒';
      case 'gate_change':
        return '登机口变更';
      case 'hotel_checkin':
        return '酒店入住';
      case 'delay_alert':
        return '延误提醒';
      default:
        return '提醒';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'delay_alert':
      case 'gate_change':
        return 'border-destructive/50';
      case 'pre_departure':
        return 'border-primary/50';
      default:
        return 'border-border';
    }
  };

  if (reminders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <Bell className="w-12 h-12 mb-3 opacity-50" />
        <p className="text-sm">暂无提醒记录</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reminders.map((reminder) => (
        <Card
          key={reminder.id}
          className={`${getTypeColor(reminder.type)} ${
            reminder.isRead ? 'opacity-60' : ''
          }`}
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1">
                {/* 图标 */}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  reminder.type === 'delay_alert' || reminder.type === 'gate_change'
                    ? 'bg-destructive/10 text-destructive'
                    : 'bg-primary/10 text-primary'
                }`}>
                  {getTypeIcon(reminder.type)}
                </div>

                {/* 内容 */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline" className="text-xs">
                      {getTypeName(reminder.type)}
                    </Badge>
                    {!reminder.isRead && (
                      <Badge variant="default" className="text-xs">
                        未读
                      </Badge>
                    )}
                  </div>
                  
                  <h4 className="font-medium text-foreground mb-1">
                    {reminder.title}
                  </h4>
                  
                  {reminder.content && (
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {reminder.content}
                    </p>
                  )}
                  
                  <div className="text-xs text-muted-foreground mt-2">
                    {format(new Date(reminder.remindTime), 'yyyy年MM月dd日 HH:mm', { locale: zhCN })}
                  </div>
                </div>
              </div>

              {/* 操作按钮 */}
              {!reminder.isRead && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="shrink-0"
                  onClick={() => handleMarkAsRead(reminder.id)}
                >
                  <CheckCircle className="w-4 h-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
