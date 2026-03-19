// 时间轴视图组件
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Plane, Train, Hotel, Calendar, MapPin, Clock } from 'lucide-react';
import type { Itinerary } from '@/types';
import { cn } from '@/lib/utils';

interface TimelineViewProps {
  itineraries: Itinerary[];
  onItemClick?: (id: string) => void;
}

export function TimelineView({ itineraries, onItemClick }: TimelineViewProps) {
  if (itineraries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <Calendar className="w-12 h-12 mb-3 opacity-50" />
        <p className="text-sm">暂无行程记录</p>
        <p className="text-xs mt-1">请在首页添加行程信息</p>
      </div>
    );
  }

  return (
    <div className="relative py-4">
      {/* 时间轴线 */}
      <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-border" />

      {/* 行程节点 */}
      <div className="space-y-6">
        {itineraries.map((item, index) => (
          <div
            key={item.id}
            className="relative pl-16 pr-4 cursor-pointer group"
            onClick={() => onItemClick?.(item.id)}
          >
            {/* 节点图标 */}
            <div className={cn(
              "absolute left-5 w-6 h-6 rounded-full flex items-center justify-center border-2 border-background transition-colors",
              item.status === 'cancelled' ? 'bg-destructive' :
              item.status === 'delayed' ? 'bg-yellow-500' :
              item.status === 'completed' ? 'bg-muted' :
              'bg-primary'
            )}>
              {item.type === 'flight' && <Plane className="w-3 h-3 text-primary-foreground" />}
              {item.type === 'train' && <Train className="w-3 h-3 text-primary-foreground" />}
              {item.type === 'hotel' && <Hotel className="w-3 h-3 text-primary-foreground" />}
              {item.type === 'meeting' && <Calendar className="w-3 h-3 text-primary-foreground" />}
            </div>

            {/* 内容卡片 */}
            <div className={cn(
              "bg-card border border-border rounded-lg p-4 transition-all group-hover:shadow-md group-hover:border-primary/50",
              item.needsReview && "border-yellow-500/50"
            )}>
              {/* 时间 */}
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                <Clock className="w-3 h-3" />
                <span>{format(new Date(item.startTime), 'MM月dd日 HH:mm', { locale: zhCN })}</span>
                {item.status === 'delayed' && (
                  <span className="text-yellow-600 font-medium">延误</span>
                )}
                {item.status === 'cancelled' && (
                  <span className="text-destructive font-medium">取消</span>
                )}
              </div>

              {/* 标题 */}
              <h3 className="font-semibold text-foreground mb-2">{item.title}</h3>

              {/* 详细信息 */}
              <div className="space-y-1 text-sm text-muted-foreground">
                {/* 航班/高铁信息 */}
                {(item.type === 'flight' || item.type === 'train') && (
                  <>
                    {item.carrier && (
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{item.carrier}</span>
                        {item.flightNumber && <span>{item.flightNumber}</span>}
                      </div>
                    )}
                    {item.departureLocation && item.arrivalLocation && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3 h-3" />
                        <span>{item.departureLocation}</span>
                        <span>→</span>
                        <span>{item.arrivalLocation}</span>
                      </div>
                    )}
                    {item.seatNumber && (
                      <div className="text-xs">座位：{item.seatNumber}</div>
                    )}
                  </>
                )}

                {/* 酒店信息 */}
                {item.type === 'hotel' && (
                  <>
                    {item.hotelName && (
                      <div className="flex items-center gap-2">
                        <Hotel className="w-3 h-3" />
                        <span className="font-medium text-foreground">{item.hotelName}</span>
                      </div>
                    )}
                    {item.roomType && (
                      <div className="text-xs">房型：{item.roomType}</div>
                    )}
                    {item.endTime && (
                      <div className="text-xs">
                        退房：{format(new Date(item.endTime), 'MM月dd日 HH:mm', { locale: zhCN })}
                      </div>
                    )}
                  </>
                )}

                {/* 会议信息 */}
                {item.type === 'meeting' && (
                  <>
                    {item.meetingLocation && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3 h-3" />
                        <span>{item.meetingLocation}</span>
                      </div>
                    )}
                    {item.participants && (
                      <div className="text-xs">参会人：{item.participants}</div>
                    )}
                  </>
                )}
              </div>

              {/* 需要核对标记 */}
              {item.needsReview && (
                <div className="mt-2 text-xs text-yellow-600 flex items-center gap-1">
                  <span>⚠️</span>
                  <span>部分信息需要核对</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
