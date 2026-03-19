// 行程总览页 - 时间轴 + 卡片视图
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TimelineView } from '@/components/itinerary/TimelineView';
import { ItineraryCard } from '@/components/itinerary/ItineraryCard';
import { getAllItineraries, deleteItinerary } from '@/db/api';
import { ArrowLeft, List, Clock, Plus } from 'lucide-react';
import type { Itinerary } from '@/types';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function ItinerariesPage() {
  const navigate = useNavigate();
  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    loadItineraries();
  }, []);

  const loadItineraries = async () => {
    setIsLoading(true);
    const data = await getAllItineraries();
    setItineraries(data);
    setIsLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    
    const success = await deleteItinerary(deleteId);
    if (success) {
      toast.success('已删除行程');
      loadItineraries();
    } else {
      toast.error('删除失败');
    }
    setDeleteId(null);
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
          <h1 className="text-lg font-bold">行程总览</h1>
          <p className="text-xs opacity-90">共 {itineraries.length} 条行程</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/')}
          className="text-primary-foreground hover:bg-primary-foreground/20"
        >
          <Plus className="w-5 h-5" />
        </Button>
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-hidden">
        <Tabs defaultValue="timeline" className="h-full flex flex-col">
          <TabsList className="w-full rounded-none border-b border-border">
            <TabsTrigger value="timeline" className="flex-1">
              <Clock className="w-4 h-4 mr-2" />
              时间轴
            </TabsTrigger>
            <TabsTrigger value="cards" className="flex-1">
              <List className="w-4 h-4 mr-2" />
              卡片视图
            </TabsTrigger>
          </TabsList>

          <TabsContent value="timeline" className="flex-1 overflow-y-auto mt-0">
            <TimelineView
              itineraries={itineraries}
              onItemClick={(id) => navigate(`/itinerary/${id}`)}
            />
          </TabsContent>

          <TabsContent value="cards" className="flex-1 overflow-y-auto mt-0 p-4">
            <div className="space-y-3">
              {itineraries.map((item) => (
                <ItineraryCard
                  key={item.id}
                  itinerary={item}
                  onClick={() => navigate(`/itinerary/${item.id}`)}
                  onEdit={() => navigate(`/itinerary/${item.id}`)}
                  onDelete={() => setDeleteId(item.id)}
                />
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* 删除确认对话框 */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这条行程吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
