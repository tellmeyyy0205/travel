// 空档期推荐页
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getAllItineraries } from '@/db/api';
import { HeaderActions } from '@/components/layouts/HeaderActions';
import { ArrowLeft, MapPin, Clock, Utensils, Landmark } from 'lucide-react';
import type { Itinerary, GapPeriod, Recommendation } from '@/types';
import { differenceInMinutes, format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export default function RecommendationsPage() {
  const navigate = useNavigate();
  const [gapPeriods, setGapPeriods] = useState<GapPeriod[]>([]);
  const [activeCity, setActiveCity] = useState<string | null>(null);
  const [recommendations] = useState<Recommendation[]>([
    // 兜底：通用推荐（识别不到城市时使用）
    {
      id: 'generic-1',
      type: 'restaurant',
      name: '附近高评分餐厅',
      description: '根据空档期时间，优先推荐评分高、距离近的餐厅',
      distance: '1-3公里',
      location: '行程附近',
      tags: ['就近', '高评分', '不踩雷'],
    },
    {
      id: 'generic-2',
      type: 'attraction',
      name: '城市地标/公园散步',
      description: '适合 1-3 小时的轻松行程，避免赶时间',
      distance: '2-5公里',
      location: '行程附近',
      tags: ['轻松', '打卡', '拍照'],
    },
  ]);

  useEffect(() => {
    analyzeGapPeriods();
  }, []);

  const ROUTINE_START_HOUR = 8;
  const ROUTINE_END_HOUR = 22;
  const MIN_GAP_MINUTES = 60; // 1小时以上就认为是可利用空档

  const KNOWN_CITIES = [
    '北京',
    '上海',
    '广州',
    '深圳',
    '杭州',
    '南京',
    '苏州',
    '成都',
    '重庆',
    '西安',
    '武汉',
    '厦门',
    '长沙',
    '青岛',
  ] as const;

  const extractCity = (text?: string | null) => {
    if (!text) return null;
    for (const c of KNOWN_CITIES) {
      if (text.includes(c)) return c;
    }
    // 常见格式：xx市/xx区/xx省xx市
    const match = text.match(/([\u4e00-\u9fa5]{2,4})(市|州|地区)/);
    if (match?.[1]) return match[1];
    return null;
  };

  const getCityFromItinerary = (it: Itinerary) => {
    return (
      extractCity(it.arrivalLocation) ||
      extractCity(it.departureLocation) ||
      extractCity(it.meetingLocation) ||
      extractCity(it.hotelName) ||
      null
    );
  };

  const getDayBounds = (anchor: Date) => {
    const dayStart = new Date(anchor);
    dayStart.setHours(ROUTINE_START_HOUR, 0, 0, 0);
    const dayEnd = new Date(anchor);
    dayEnd.setHours(ROUTINE_END_HOUR, 0, 0, 0);
    return { dayStart, dayEnd };
  };

  const cityRecommendations: Record<string, Recommendation[]> = {
    杭州: [
      {
        id: 'hz-1',
        type: 'attraction',
        name: '西湖风景区',
        description: '经典环湖散步/骑行路线，适合 1-3 小时空档',
        distance: '2-6公里',
        location: '杭州市',
        tags: ['散步', '湖景', '轻松'],
      },
      {
        id: 'hz-2',
        type: 'restaurant',
        name: '楼外楼（西湖边）',
        description: '杭帮菜代表，适合午晚餐时段',
        distance: '1-4公里',
        location: '杭州市',
        tags: ['杭帮菜', '招牌', '聚餐'],
      },
      {
        id: 'hz-3',
        type: 'attraction',
        name: '灵隐寺/飞来峰',
        description: '文化古迹+轻徒步，建议预留往返时间',
        distance: '5-10公里',
        location: '杭州市西湖区',
        tags: ['文化', '祈福', '景点'],
      },
      {
        id: 'hz-4',
        type: 'restaurant',
        name: '河坊街小吃',
        description: '适合 1-2 小时随逛随吃，不占时间',
        distance: '2-5公里',
        location: '杭州市上城区',
        tags: ['小吃', '夜逛', '不赶'],
      },
    ],
    北京: [
      {
        id: 'bj-1',
        type: 'attraction',
        name: '故宫博物院',
        description: '中国明清两代的皇家宫殿，世界文化遗产',
        distance: '2-6公里',
        location: '北京市东城区',
        tags: ['文化', '历史', '必游'],
      },
      {
        id: 'bj-2',
        type: 'restaurant',
        name: '北京烤鸭（老字号）',
        description: '适合午晚餐时段，建议提前排队/预约',
        distance: '1-4公里',
        location: '北京市',
        tags: ['美食', '特色', '老字号'],
      },
      {
        id: 'bj-3',
        type: 'attraction',
        name: '天坛公园',
        description: '明清两代皇帝祭天祈谷的场所',
        distance: '3-7公里',
        location: '北京市东城区',
        tags: ['文化', '公园', '历史'],
      },
    ],
  };

  const pickRecommendationsForGap = (gap: GapPeriod) => {
    const start = new Date(gap.startTime);
    const hour = start.getHours();
    const isMealTime =
      (hour >= 11 && hour < 13) ||
      (hour >= 17 && hour < 19);

    const primaryType: Recommendation['type'] = isMealTime ? 'restaurant' : 'attraction';
    const base = (activeCity && cityRecommendations[activeCity]) ? cityRecommendations[activeCity] : recommendations;
    const primary = base.filter((r) => r.type === primaryType);
    const secondary = base.filter((r) => r.type !== primaryType);
    return [...primary, ...secondary];
  };

  const analyzeGapPeriods = async () => {
    const itineraries = await getAllItineraries();
    
    // 按时间排序
    const sorted = [...itineraries].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );

    const gaps: GapPeriod[] = [];

    if (sorted.length > 0) {
      // 优先从“当天行程地点”识别城市
      const city =
        extractCity(sorted[0].arrivalLocation || sorted[0].departureLocation || sorted[0].meetingLocation) ||
        getCityFromItinerary(sorted[0]);
      setActiveCity(city);

      // 以第一条行程所在日期为“当天”，按日常作息计算空档
      const anchorDay = new Date(sorted[0].startTime);
      const { dayStart, dayEnd } = getDayBounds(anchorDay);

      // 只分析当天（避免跨天行程导致推荐混乱）
      const dayKey = (d: Date) => d.toISOString().slice(0, 10);
      const targetDay = dayKey(anchorDay);
      const todays = sorted.filter((it) => dayKey(new Date(it.startTime)) === targetDay);

      const segments = todays
        .map((it) => {
          const start = new Date(it.startTime);
          const end = new Date(it.endTime || it.startTime);
          return { it, start, end };
        })
        .sort((a, b) => a.start.getTime() - b.start.getTime());

      // 空档：作息开始 -> 第一条行程开始
      if (segments.length > 0) {
        const first = segments[0];
        const gapStart = dayStart;
        const gapEnd = first.start;
        const minutes = differenceInMinutes(gapEnd, gapStart);
        if (minutes >= MIN_GAP_MINUTES) {
          gaps.push({
            startTime: gapStart.toISOString(),
            endTime: gapEnd.toISOString(),
            durationHours: minutes / 60,
            location: first.it.departureLocation || first.it.meetingLocation,
          });
        }
      }

      // 空档：相邻行程之间
      for (let i = 0; i < segments.length - 1; i++) {
        const current = segments[i];
        const next = segments[i + 1];

        const gapStart = current.end;
        const gapEnd = next.start;
        const minutes = differenceInMinutes(gapEnd, gapStart);

        if (minutes >= MIN_GAP_MINUTES) {
          gaps.push({
            startTime: gapStart.toISOString(),
            endTime: gapEnd.toISOString(),
            durationHours: minutes / 60,
            location: current.it.arrivalLocation || current.it.meetingLocation,
          });
        }
      }

      // 空档：最后一条行程结束 -> 作息结束
      if (segments.length > 0) {
        const last = segments[segments.length - 1];
        const gapStart = last.end;
        const gapEnd = dayEnd;
        const minutes = differenceInMinutes(gapEnd, gapStart);
        if (minutes >= MIN_GAP_MINUTES) {
          gaps.push({
            startTime: gapStart.toISOString(),
            endTime: gapEnd.toISOString(),
            durationHours: minutes / 60,
            location: last.it.arrivalLocation || last.it.meetingLocation,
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
        <HeaderActions inverse />
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {gapPeriods.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Clock className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm">暂无空档期</p>
            <p className="text-xs mt-1">行程安排紧凑，无大块空闲时间</p>
            {activeCity && (
              <p className="text-xs mt-1">当前行程城市：{activeCity}</p>
            )}
          </div>
        ) : (
          <>
            {activeCity && (
              <div className="text-xs text-muted-foreground px-1">
                已根据您的行程地点推荐：{activeCity}
              </div>
            )}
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
                  {pickRecommendationsForGap(gap).map((rec) => (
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
                  <li>推荐内容优先基于您的行程地点（城市/区域）与空档时间段</li>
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
