// 异常处理面板组件
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, Plane, Clock, Copy, CheckCircle } from 'lucide-react';
import { supabase } from '@/db/supabase';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { toast } from 'sonner';
import type { Itinerary, AlternativeFlight } from '@/types';

interface AlertPanelProps {
  itinerary: Itinerary;
}

export function AlertPanel({ itinerary }: AlertPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [alternatives, setAlternatives] = useState<AlternativeFlight[]>([]);
  const [flightStatus, setFlightStatus] = useState<string>('');

  useEffect(() => {
    if (itinerary.type === 'flight' && (itinerary.status === 'delayed' || itinerary.status === 'cancelled')) {
      checkFlightStatus();
    }
  }, [itinerary]);

  const checkFlightStatus = async () => {
    setIsLoading(true);
    try {
      const flightDate = format(new Date(itinerary.startTime), 'yyyy-MM-dd');
      
      const { data, error } = await supabase.functions.invoke('check-flight-status', {
        body: {
          flightNumber: itinerary.flightNumber,
          departureIata: extractIataCode(itinerary.departureLocation),
          arrivalIata: extractIataCode(itinerary.arrivalLocation),
          flightDate,
        },
      });

      if (error) {
        const errorMsg = await error?.context?.text();
        console.error('航班查询失败:', errorMsg || error?.message);
        throw new Error('航班状态查询失败');
      }

      if (data.success) {
        const flights = data.data.flights || [];
        const currentFlight = flights[0];
        
        if (currentFlight) {
          setFlightStatus(currentFlight.flightStatus);
        }

        setAlternatives(data.data.alternativeFlights || []);
      }
    } catch (error) {
      console.error('查询航班状态失败:', error);
      toast.error('实时数据暂时无法获取，请手动查询备选航班');
    } finally {
      setIsLoading(false);
    }
  };

  // 简单的IATA代码提取（实际应用中需要更完善的映射）
  const extractIataCode = (location?: string): string | undefined => {
    if (!location) return undefined;
    // 这里简化处理，实际应该有完整的机场代码映射表
    const iataMap: Record<string, string> = {
      '北京': 'PEK',
      '上海': 'PVG',
      '广州': 'CAN',
      '深圳': 'SZX',
      '成都': 'CTU',
      '杭州': 'HGH',
      '西安': 'XIY',
      '重庆': 'CKG',
    };
    
    for (const [city, code] of Object.entries(iataMap)) {
      if (location.includes(city)) {
        return code;
      }
    }
    return undefined;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('已复制到剪贴板');
  };

  const generateSuggestion = () => {
    let suggestion = `【航班异常处理建议】\n\n`;
    suggestion += `原航班：${itinerary.carrier} ${itinerary.flightNumber}\n`;
    suggestion += `${itinerary.departureLocation} → ${itinerary.arrivalLocation}\n`;
    suggestion += `原定时间：${format(new Date(itinerary.startTime), 'yyyy-MM-dd HH:mm', { locale: zhCN })}\n`;
    suggestion += `当前状态：${itinerary.status === 'cancelled' ? '已取消' : '延误'}\n\n`;

    if (alternatives.length > 0) {
      suggestion += `备选航班方案：\n\n`;
      alternatives.slice(0, 3).forEach((alt, idx) => {
        suggestion += `方案${idx + 1}：${alt.flightNumber}\n`;
        suggestion += `  航司：${alt.airline}\n`;
        suggestion += `  起飞：${format(new Date(alt.departure.time), 'HH:mm', { locale: zhCN })}\n`;
        suggestion += `  到达：${format(new Date(alt.arrival.time), 'HH:mm', { locale: zhCN })}\n\n`;
      });
    }

    // 酒店调整建议
    if (itinerary.status === 'delayed') {
      suggestion += `\n酒店入住建议：\n`;
      suggestion += `• 建议联系酒店说明航班延误情况\n`;
      suggestion += `• 如延误超过3小时，建议申请延后入住\n`;
      suggestion += `• 保留航班延误证明以备不时之需\n`;
    }

    return suggestion;
  };

  if (itinerary.type !== 'flight') {
    return null;
  }

  if (itinerary.status !== 'delayed' && itinerary.status !== 'cancelled') {
    return (
      <Card className="border-green-500/50">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <CardTitle className="text-base">航班状态正常</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            当前航班运行正常，请按时前往机场办理值机手续。
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-destructive" />
            <CardTitle className="text-base">航班异常处理</CardTitle>
          </div>
          <Badge variant="destructive">
            {itinerary.status === 'cancelled' ? '已取消' : '延误'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* 当前航班信息 */}
        <div className="p-3 bg-muted rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Plane className="w-4 h-4 text-muted-foreground" />
            <span className="font-medium">{itinerary.carrier} {itinerary.flightNumber}</span>
          </div>
          <div className="text-sm text-muted-foreground">
            {itinerary.departureLocation} → {itinerary.arrivalLocation}
          </div>
          <div className="text-sm text-muted-foreground">
            原定：{format(new Date(itinerary.startTime), 'MM月dd日 HH:mm', { locale: zhCN })}
          </div>
        </div>

        {/* 备选航班 */}
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-20 bg-muted" />
            <Skeleton className="h-20 bg-muted" />
          </div>
        ) : alternatives.length > 0 ? (
          <div className="space-y-2">
            <h4 className="text-sm font-medium flex items-center gap-2">
              <Clock className="w-4 h-4" />
              备选航班方案
            </h4>
            {alternatives.slice(0, 3).map((alt, idx) => (
              <Card key={idx} className="bg-accent">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{alt.flightNumber}</span>
                    <Badge variant="outline">{alt.status}</Badge>
                  </div>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <div>航司：{alt.airline}</div>
                    <div className="flex items-center gap-4">
                      <span>起飞：{format(new Date(alt.departure.time), 'HH:mm', { locale: zhCN })}</span>
                      <span>到达：{format(new Date(alt.arrival.time), 'HH:mm', { locale: zhCN })}</span>
                    </div>
                    {alt.departure.terminal && (
                      <div className="text-xs">航站楼：{alt.departure.terminal}</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground text-center py-4">
            暂无备选航班数据，请手动查询
          </div>
        )}

        {/* 操作按钮 */}
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => copyToClipboard(generateSuggestion())}
          >
            <Copy className="w-4 h-4 mr-2" />
            复制建议方案
          </Button>
          <Button
            variant="outline"
            onClick={checkFlightStatus}
            disabled={isLoading}
          >
            刷新
          </Button>
        </div>

        {/* 温馨提示 */}
        <div className="text-xs text-muted-foreground bg-muted p-3 rounded-lg">
          <p className="font-medium mb-1">温馨提示：</p>
          <ul className="space-y-1 list-disc list-inside">
            <li>建议及时联系航空公司确认改签方案</li>
            <li>如有后续酒店预订，建议提前沟通调整入住时间</li>
            <li>保留航班延误/取消证明，以便后续理赔</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
