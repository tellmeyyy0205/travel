// 行程卡片组件
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Plane, Train, Hotel, Calendar, MapPin, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import type { Itinerary } from '@/types';
import { cn } from '@/lib/utils';

interface ItineraryCardProps {
  itinerary: Itinerary;
  onClick?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function ItineraryCard({ itinerary, onClick, onEdit, onDelete }: ItineraryCardProps) {
  const getTypeIcon = () => {
    switch (itinerary.type) {
      case 'flight':
        return <Plane className="w-5 h-5" />;
      case 'train':
        return <Train className="w-5 h-5" />;
      case 'hotel':
        return <Hotel className="w-5 h-5" />;
      case 'meeting':
        return <Calendar className="w-5 h-5" />;
    }
  };

  const getTypeName = () => {
    switch (itinerary.type) {
      case 'flight':
        return '航班';
      case 'train':
        return '高铁';
      case 'hotel':
        return '酒店';
      case 'meeting':
        return '会议';
    }
  };

  const getStatusBadge = () => {
    switch (itinerary.status) {
      case 'delayed':
        return <Badge variant="outline" className="border-yellow-500 text-yellow-600">延误</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">取消</Badge>;
      case 'completed':
        return <Badge variant="secondary">已完成</Badge>;
      default:
        return null;
    }
  };

  return (
    <Card 
      className={cn(
        "cursor-pointer transition-all hover:shadow-md hover:border-primary/50",
        itinerary.needsReview && "border-yellow-500/50"
      )}
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              {getTypeIcon()}
            </div>
            <div>
              <CardTitle className="text-base">{itinerary.title}</CardTitle>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-muted-foreground">{getTypeName()}</span>
                {getStatusBadge()}
              </div>
            </div>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => {
                e.stopPropagation();
                onEdit?.();
              }}>
                <Pencil className="w-4 h-4 mr-2" />
                编辑
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete?.();
                }}
                className="text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                删除
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="space-y-2">
        {/* 时间信息 */}
        <div className="text-sm">
          <div className="font-medium text-foreground">
            {format(new Date(itinerary.startTime), 'yyyy年MM月dd日 HH:mm', { locale: zhCN })}
          </div>
          {itinerary.endTime && (
            <div className="text-xs text-muted-foreground mt-1">
              至 {format(new Date(itinerary.endTime), 'MM月dd日 HH:mm', { locale: zhCN })}
            </div>
          )}
        </div>

        {/* 航班/高铁详情 */}
        {(itinerary.type === 'flight' || itinerary.type === 'train') && (
          <div className="space-y-1 text-sm">
            {itinerary.carrier && (
              <div className="flex items-center gap-2">
                <span className="font-medium">{itinerary.carrier}</span>
                {itinerary.flightNumber && (
                  <span className="text-muted-foreground">{itinerary.flightNumber}</span>
                )}
              </div>
            )}
            {itinerary.departureLocation && itinerary.arrivalLocation && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="w-3 h-3" />
                <span>{itinerary.departureLocation}</span>
                <span>→</span>
                <span>{itinerary.arrivalLocation}</span>
              </div>
            )}
            {itinerary.seatNumber && (
              <div className="text-xs text-muted-foreground">座位：{itinerary.seatNumber}</div>
            )}
            {itinerary.gate && (
              <div className="text-xs text-muted-foreground">登机口：{itinerary.gate}</div>
            )}
          </div>
        )}

        {/* 酒店详情 */}
        {itinerary.type === 'hotel' && (
          <div className="space-y-1 text-sm">
            {itinerary.hotelName && (
              <div className="font-medium">{itinerary.hotelName}</div>
            )}
            {itinerary.roomType && (
              <div className="text-xs text-muted-foreground">房型：{itinerary.roomType}</div>
            )}
          </div>
        )}

        {/* 会议详情 */}
        {itinerary.type === 'meeting' && (
          <div className="space-y-1 text-sm">
            {itinerary.meetingLocation && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="w-3 h-3" />
                <span>{itinerary.meetingLocation}</span>
              </div>
            )}
            {itinerary.participants && (
              <div className="text-xs text-muted-foreground">参会人：{itinerary.participants}</div>
            )}
          </div>
        )}

        {/* 订单号 */}
        {itinerary.orderNumber && (
          <div className="text-xs text-muted-foreground pt-2 border-t border-border">
            订单号：{itinerary.orderNumber}
          </div>
        )}

        {/* 需要核对标记 */}
        {itinerary.needsReview && (
          <div className="text-xs text-yellow-600 flex items-center gap-1 pt-2">
            <span>⚠️</span>
            <span>部分信息需要核对</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
