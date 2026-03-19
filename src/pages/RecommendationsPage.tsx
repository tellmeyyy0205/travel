// 空档期推荐页
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getAllItineraries } from '@/db/api';
import { ArrowLeft, MapPin, Clock, Utensils, Landmark } from 'lucide-react';
import type { Itinerary, GapPeriod, Recommendation } from '@/types';
import { differenceInHours, format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export default function RecommendationsPage() {
  const navigate = useNavigate();
  const [gapPeriods, setGapPeriods] = useState<GapPeriod[]>([]);
  const [recommendations] = useState<Recommendation[]>([
    // 示例推荐数据（实际应用中应根据位置动态获取）
    {
      id: '1',
      type: 'attraction',
      name: '故宫博物院',
      description: '中国明清两代的皇家宫殿，世界文化遗产',
      distance: '2.5公里',
      location: '北京市东城区',
      tags: ['文化', '历史', '必游'],
    },
    {
      id: '2',
      type: 'restaurant',
      name: '全聚德烤鸭店',
      description: '北京著名老字号，正宗北京烤鸭',
      distance: '1.8公里',
      location: '北京市东城区',
      tags: ['美食', '特色', '老字号'],
    },
    {
      id: '3',
      type: 'attraction',
      name: '天坛公园',
      description: '明清两代皇帝祭天祈谷的场所',
      distance: '3.2公里',
      location: '北京市东城区',
      tags: ['文化', '公园', '历史'],
    },
  ]);

  useEffect(() => {
    analyzeGapPeriods();
  }, []);

  const analyzeGapPeriods = async () => {
    const itineraries = await getAllItineraries();
    
    // 按时间排序
    const sorted = [...itineraries].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );

    const gaps: GapPeriod[] = [];
    
    // 分析相邻行程之间的空档
    for (let i = 0; i < sorted.length - 1; i++) {
      const current = sorted[i];
      const next = sorted[i + 1];
      
      const endTime = current.endTime || current.startTime;
      const gapStart = new Date(endTime);
      const gapEnd = new Date(next.startTime);
      
      const hours = differenceInHours(gapEnd, gapStart);
      
      // 空档超过3小时且在08:00-22:00之间
      if (hours >= 3) {
        const startHour = gapStart.getHours();
        const endHour = gapEnd.getHours();
        
        if (startHour >= 8 && endHour <= 22) {
          gaps.push({
            startTime: gapStart.toISOString(),
            endTime: gapEnd.toISOString(),
            durationHours: hours,
            location: current.arrivalLocation || current.meetingLocation,
          });
        }
      }
    }
    
    setGapPeriods(gaps);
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
          <h1 className="text-lg font-bold">空档期推荐</h1>
          <p className="text-xs opacity-90">
            {gapPeriods.length > 0 ? `发现 ${gapPeriods.length} 个空档期` : '暂无空档期'}
          </p>
        </div>
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {gapPeriods.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Clock className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm">暂无空档期</p>
            <p className="text-xs mt-1">行程安排紧凑，无大块空闲时间</p>
          </div>
        ) : (
          <>
            {/* 空档期列表 */}
            {gapPeriods.map((gap, index) => (
              <div key={index} className="space-y-3">
                {/* 空档期信息 */}
                <Card className="border-primary/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      空档期 {index + 1}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="text-sm">
                      <div className="text-muted-foreground">时间段</div>
                      <div className="font-medium">
                        {format(new Date(gap.startTime), 'MM月dd日 HH:mm', { locale: zhCN })}
                        {' - '}
                        {format(new Date(gap.endTime), 'HH:mm', { locale: zhCN })}
                      </div>
                    </div>
                    <div className="text-sm">
                      <div className="text-muted-foreground">时长</div>
                      <div className="font-medium">{gap.durationHours.toFixed(1)} 小时</div>
                    </div>
                    {gap.location && (
                      <div className="text-sm">
                        <div className="text-muted-foreground">位置</div>
                        <div className="font-medium flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {gap.location}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* 推荐内容 */}
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-muted-foreground px-1">
                    为您推荐
                  </h3>
                  {recommendations.map((rec) => (
                    <Card key={rec.id} className="hover:shadow-md transition-shadow cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                            {rec.type === 'attraction' ? (
                              <Landmark className="w-5 h-5" />
                            ) : (
                              <Utensils className="w-5 h-5" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium mb-1">{rec.name}</h4>
                            <p className="text-sm text-muted-foreground mb-2">
                              {rec.description}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                              <MapPin className="w-3 h-3" />
                              <span>{rec.distance}</span>
                              <span>·</span>
                              <span>{rec.location}</span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {rec.tags?.map((tag) => (
                                <Badge key={tag} variant="secondary" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}

            {/* 提示信息 */}
            <Card className="bg-muted">
              <CardContent className="p-4 text-sm text-muted-foreground">
                <p className="mb-2">💡 温馨提示：</p>
                <ul className="space-y-1 list-disc list-inside text-xs">
                  <li>推荐内容基于您的当前位置和偏好</li>
                  <li>请预留充足的往返时间</li>
                  <li>建议提前查看营业时间和门票信息</li>
                </ul>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
