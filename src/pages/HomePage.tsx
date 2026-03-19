// 首页 - 智能对话 + 当日行程
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { HeaderActions } from '@/components/layouts/HeaderActions';
import { getTodayItineraries } from '@/db/api';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Calendar, Plane, Train, Hotel, Calendar as CalendarIcon, ArrowRight } from 'lucide-react';
import type { Itinerary } from '@/types';

export default function HomePage() {
  const navigate = useNavigate();
  const [todayItineraries, setTodayItineraries] = useState<Itinerary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTodayItineraries();
  }, []);

  const loadTodayItineraries = async () => {
    setIsLoading(true);
    const data = await getTodayItineraries();
    setTodayItineraries(data);
    setIsLoading(false);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'flight':
        return <Plane className="w-4 h-4" />;
      case 'train':
        return <Train className="w-4 h-4" />;
      case 'hotel':
        return <Hotel className="w-4 h-4" />;
      case 'meeting':
        return <CalendarIcon className="w-4 h-4" />;
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* 头部 */}
      <div className="bg-primary text-primary-foreground p-6 pb-8">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold mb-1">差旅管家</h1>
            <p className="text-sm opacity-90">您的精英级智能出行助手</p>
          </div>
          <HeaderActions inverse showAddButton={false} />
        </div>
      </div>

      {/* 当日行程快览 */}
      {todayItineraries.length > 0 && (
        <div className="px-4 -mt-4 mb-4">
          <Card className="shadow-lg">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  今日行程
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/itineraries')}
                >
                  查看全部
                  <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {todayItineraries.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent cursor-pointer transition-colors"
                  onClick={() => navigate(`/itinerary/${item.id}`)}
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    {getTypeIcon(item.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{item.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(item.startTime), 'HH:mm', { locale: zhCN })}
                      {item.departureLocation && item.arrivalLocation && (
                        <span className="ml-2">
                          {item.departureLocation} → {item.arrivalLocation}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 聊天界面 */}
      <div className="flex-1 overflow-hidden">
        <ChatInterface onItinerariesAdded={loadTodayItineraries} />
      </div>
    </div>
  );
}
