// 监控与提醒页
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ReminderList } from '@/components/reminder/ReminderList';
import { getAllReminders, getUnreadReminders } from '@/db/api';
import { HeaderActions } from '@/components/layouts/HeaderActions';
import { ArrowLeft, Bell, BellOff } from 'lucide-react';
import type { Reminder } from '@/types';

export default function RemindersPage() {
  const navigate = useNavigate();
  const [allReminders, setAllReminders] = useState<Reminder[]>([]);
  const [unreadReminders, setUnreadReminders] = useState<Reminder[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadReminders();
  }, []);

  const loadReminders = async () => {
    setIsLoading(true);
    const [all, unread] = await Promise.all([
      getAllReminders(),
      getUnreadReminders(),
    ]);
    setAllReminders(all);
    setUnreadReminders(unread);
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col h-full">
      {/* 头部 */}
      <div className="bg-primary text-primary-foreground p-4 flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/')}
          className="text-primary-foreground hover:bg-primary-foreground/20"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-lg font-bold">监控与提醒</h1>
          <p className="text-xs opacity-90">
            {unreadReminders.length > 0 ? `${unreadReminders.length} 条未读` : '暂无未读提醒'}
          </p>
        </div>
        <HeaderActions inverse />
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-hidden">
        <Tabs defaultValue="unread" className="h-full flex flex-col">
          <TabsList className="w-full rounded-none border-b border-border">
            <TabsTrigger value="unread" className="flex-1">
              <Bell className="w-4 h-4 mr-2" />
              未读 ({unreadReminders.length})
            </TabsTrigger>
            <TabsTrigger value="all" className="flex-1">
              <BellOff className="w-4 h-4 mr-2" />
              全部 ({allReminders.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="unread" className="flex-1 overflow-y-auto mt-0 p-4">
            <ReminderList reminders={unreadReminders} onReminderRead={loadReminders} />
          </TabsContent>

          <TabsContent value="all" className="flex-1 overflow-y-auto mt-0 p-4">
            <ReminderList reminders={allReminders} onReminderRead={loadReminders} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
