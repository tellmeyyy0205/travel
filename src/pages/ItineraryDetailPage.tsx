// 行程详情页
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertPanel } from '@/components/alert/AlertPanel';
import { getItineraryById } from '@/db/api';
import { HeaderActions } from '@/components/layouts/HeaderActions';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import {
  ArrowLeft,
  Plane,
  Train,
  Hotel,
  Calendar,
  MapPin,
  Clock,
  User,
  Hash,
  AlertCircle,
} from 'lucide-react';
import type { Itinerary } from '@/types';

export default function ItineraryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadItinerary(id);
    }
  }, [id]);

  const loadItinerary = async (itineraryId: string) => {
    setIsLoading(true);
    const data = await getItineraryById(itineraryId);
    setItinerary(data);
    setIsLoading(false);
  };

  const getTypeIcon = () => {
    if (!itinerary) return null;
    switch (itinerary.type) {
      case 'flight':
        return <Plane className="w-6 h-6" />;
      case 'train':
        return <Train className="w-6 h-6" />;
      case 'hotel':
        return <Hotel className="w-6 h-6" />;
      case 'meeting':
        return <Calendar className="w-6 h-6" />;
    }
  };

  const getTypeName = () => {
    if (!itinerary) return '';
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
    if (!itinerary) return null;
    switch (itinerary.status) {
      case 'delayed':
        return <Badge variant="outline" className="border-yellow-500 text-yellow-600">延误</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">取消</Badge>;
      case 'completed':
        return <Badge variant="secondary">已完成</Badge>;
      default:
        return <Badge variant="default">正常</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <div className="bg-primary text-primary-foreground p-4 flex items-center justify-between">
          <Skeleton className="h-6 w-32 bg-primary-foreground/20" />
          <HeaderActions inverse />
        </div>
        <div className="flex-1 p-4 space-y-4">
          <Skeleton className="h-32 bg-muted" />
          <Skeleton className="h-48 bg-muted" />
        </div>
      </div>
    );
  }

  if (!itinerary) {
    return (
      <div className="flex flex-col h-full">
        <div className="bg-primary text-primary-foreground p-4 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/itineraries')}
            className="text-primary-foreground hover:bg-primary-foreground/20"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-lg font-bold flex-1">行程详情</h1>
          <HeaderActions inverse />
        </div>
        <div className="flex-1 flex items-center justify-center text-muted-foreground">
          <p>行程不存在</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* 头部 */}
      <div className="bg-primary text-primary-foreground p-4 flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/itineraries')}
          className="text-primary-foreground hover:bg-primary-foreground/20"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-lg font-bold">行程详情</h1>
          <p className="text-xs opacity-90">{getTypeName()}</p>
        </div>
        <HeaderActions inverse />
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* 基本信息卡片 */}
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  {getTypeIcon()}
                </div>
                <div>
                  <CardTitle className="text-lg">{itinerary.title}</CardTitle>
                  <div className="flex items-center gap-2 mt-1">
                    {getStatusBadge()}
                  </div>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* 时间信息 */}
            <div className="space-y-2">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div className="flex-1">
                  <div className="text-sm text-muted-foreground">开始时间</div>
                  <div className="font-medium">
                    {format(new Date(itinerary.startTime), 'yyyy年MM月dd日 HH:mm', { locale: zhCN })}
                  </div>
                </div>
              </div>
              {itinerary.endTime && (
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-muted-foreground mt-0.5" />
                  <div className="flex-1">
                    <div className="text-sm text-muted-foreground">结束时间</div>
                    <div className="font-medium">
                      {format(new Date(itinerary.endTime), 'yyyy年MM月dd日 HH:mm', { locale: zhCN })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 航班/高铁详情 */}
            {(itinerary.type === 'flight' || itinerary.type === 'train') && (
              <>
                {itinerary.carrier && (
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 text-muted-foreground mt-0.5">
                      {itinerary.type === 'flight' ? '✈️' : '🚄'}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm text-muted-foreground">
                        {itinerary.type === 'flight' ? '航班信息' : '车次信息'}
                      </div>
                      <div className="font-medium">
                        {itinerary.carrier} {itinerary.flightNumber}
                      </div>
                    </div>
                  </div>
                )}
                {itinerary.departureLocation && itinerary.arrivalLocation && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
                    <div className="flex-1">
                      <div className="text-sm text-muted-foreground">出发地 → 目的地</div>
                      <div className="font-medium">
                        {itinerary.departureLocation}
                        {itinerary.departureTerminal && ` ${itinerary.departureTerminal}`}
                        {' → '}
                        {itinerary.arrivalLocation}
                        {itinerary.arrivalTerminal && ` ${itinerary.arrivalTerminal}`}
                      </div>
                    </div>
                  </div>
                )}
                {itinerary.seatNumber && (
                  <div className="flex items-start gap-3">
                    <User className="w-5 h-5 text-muted-foreground mt-0.5" />
                    <div className="flex-1">
                      <div className="text-sm text-muted-foreground">座位号</div>
                      <div className="font-medium">{itinerary.seatNumber}</div>
                    </div>
                  </div>
                )}
                {itinerary.gate && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
                    <div className="flex-1">
                      <div className="text-sm text-muted-foreground">登机口</div>
                      <div className="font-medium">{itinerary.gate}</div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* 酒店详情 */}
            {itinerary.type === 'hotel' && (
              <>
                {itinerary.hotelName && (
                  <div className="flex items-start gap-3">
                    <Hotel className="w-5 h-5 text-muted-foreground mt-0.5" />
                    <div className="flex-1">
                      <div className="text-sm text-muted-foreground">酒店名称</div>
                      <div className="font-medium">{itinerary.hotelName}</div>
                    </div>
                  </div>
                )}
                {itinerary.roomType && (
                  <div className="flex items-start gap-3">
                    <User className="w-5 h-5 text-muted-foreground mt-0.5" />
                    <div className="flex-1">
                      <div className="text-sm text-muted-foreground">房型</div>
                      <div className="font-medium">{itinerary.roomType}</div>
                    </div>
                  </div>
                )}
                {itinerary.latestCheckinTime && (
                  <div className="flex items-start gap-3">
                    <Clock className="w-5 h-5 text-muted-foreground mt-0.5" />
                    <div className="flex-1">
                      <div className="text-sm text-muted-foreground">最晚入住时间</div>
                      <div className="font-medium">
                        {format(new Date(itinerary.latestCheckinTime), 'HH:mm', { locale: zhCN })}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* 会议详情 */}
            {itinerary.type === 'meeting' && (
              <>
                {itinerary.meetingLocation && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
                    <div className="flex-1">
                      <div className="text-sm text-muted-foreground">会议地点</div>
                      <div className="font-medium">{itinerary.meetingLocation}</div>
                    </div>
                  </div>
                )}
                {itinerary.participants && (
                  <div className="flex items-start gap-3">
                    <User className="w-5 h-5 text-muted-foreground mt-0.5" />
                    <div className="flex-1">
                      <div className="text-sm text-muted-foreground">参会人</div>
                      <div className="font-medium">{itinerary.participants}</div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* 订单号 */}
            {itinerary.orderNumber && (
              <div className="flex items-start gap-3 pt-2 border-t border-border">
                <Hash className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div className="flex-1">
                  <div className="text-sm text-muted-foreground">订单号</div>
                  <div className="font-medium font-mono text-sm">{itinerary.orderNumber}</div>
                </div>
              </div>
            )}

            {/* 需要核对标记 */}
            {itinerary.needsReview && (
              <div className="flex items-start gap-3 p-3 bg-yellow-50 dark:bg-yellow-950/20 rounded-lg">
                <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                <div className="flex-1">
                  <div className="font-medium text-yellow-600">需要核对</div>
                  <div className="text-sm text-yellow-600/80">
                    部分信息的识别置信度较低，建议人工核对确认
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 异常处理面板（仅航班） */}
        {itinerary.type === 'flight' && <AlertPanel itinerary={itinerary} />}
      </div>
    </div>
  );
}
