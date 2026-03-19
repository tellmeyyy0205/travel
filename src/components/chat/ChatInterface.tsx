// 聊天界面组件
import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Send, Image as ImageIcon, Check, AlertCircle } from 'lucide-react';
import { supabase } from '@/db/supabase';
import { createItineraries } from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';
import type { ChatMessage, ParsedItinerary } from '@/types';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

interface ChatInterfaceProps {
  onItinerariesAdded?: () => void;
}

export function ChatInterface({ onItinerariesAdded }: ChatInterfaceProps) {
  const { user } = useAuth();
  const MAX_IMAGE_SIZE_BYTES = 15 * 1024 * 1024;
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: '您好！我是您的差旅管家 🧳\n\n请上传行程单图片或直接输入行程信息，我将为您智能解析并建档。',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // 处理图片选择
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      toast.error('请上传图片文件（JPG、PNG格式）');
      return;
    }

    // 验证文件大小（15MB限制）
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      toast.error('图片大小不能超过15MB，请压缩后上传');
      return;
    }

    setSelectedImage(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  // 上传图片到 Supabase Storage（按用户隔离：路径为 {user_id}/文件名）
  const uploadImage = async (file: File): Promise<string | null> => {
    if (!user?.id) {
      toast.error('会话未就绪，请稍后再试');
      return null;
    }
    try {
      const fileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
      const path = `${user.id}/${fileName}`;
      const { error } = await supabase.storage
        .from('app-ad2lxpsxjhfl_itinerary_images')
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
        });

      if (error) {
        console.error('图片上传失败:', error);
        return null;
      }

      const { data: signed } = await supabase.storage
        .from('app-ad2lxpsxjhfl_itinerary_images')
        .createSignedUrl(path, 7200);

      return signed?.signedUrl ?? null;
    } catch (error) {
      console.error('图片上传异常:', error);
      return null;
    }
  };

  // 发送消息
  const handleSend = async () => {
    if (!input.trim() && !selectedImage) return;

    setIsLoading(true);

    try {
      // 添加用户消息
      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'user',
        content: input || '已上传行程单图片',
        imageUrl: imagePreview || undefined,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, userMessage]);

      // 上传图片（如果有）
      let imageUrl: string | null = null;
      if (selectedImage) {
        imageUrl = await uploadImage(selectedImage);
        if (!imageUrl) {
          throw new Error('图片上传失败');
        }
      }

      // 调用解析Edge Function
      const { data, error } = await supabase.functions.invoke('parse-itinerary', {
        body: {
          imageUrl,
          text: input || undefined,
        },
      });

      if (error) {
        let message = error.message || '行程解析失败，请稍后重试';
        try {
          const res = error.context as Response | undefined;
          if (res) {
            const text = await res.text();
            if (text) {
              try {
                const body = JSON.parse(text) as { error?: string };
                if (body?.error) message = body.error;
              } catch {
                if (text.length < 200) message = text;
              }
            }
          }
        } catch {
          // ignore
        }
        if (message.includes('DOUBAO_API_KEY') || message.includes('API Key')) {
          message += '（请在 Supabase 控制台 → Edge Functions → parse-itinerary → 设置 DOUBAO_API_KEY）';
        }
        console.error('解析失败:', message);
        throw new Error(message);
      }

      if (!data.success) {
        throw new Error(data.error || '解析失败');
      }

      const parsedData = data.data;
      const itineraries: ParsedItinerary[] = parsedData.itineraries || [];

      if (itineraries.length === 0) {
        // 未识别到行程信息
        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: '抱歉，未能识别到有效的行程信息。\n\n请确保：\n• 图片清晰可见\n• 包含完整的行程单信息\n• 或直接输入行程详情',
          timestamp: new Date().toISOString(),
        };
        setMessages(prev => [...prev, assistantMessage]);
      } else {
        // 成功解析
        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `已成功识别 ${itineraries.length} 条行程信息：\n\n${itineraries.map((item, idx) => 
            `${idx + 1}. ${item.title}\n   时间：${format(new Date(item.startTime), 'MM月dd日 HH:mm', { locale: zhCN })}`
          ).join('\n\n')}\n\n${itineraries.some(item => (item.confidence || 1) < 0.8) ? '⚠️ 部分信息置信度较低，已标记需要核对' : '✓ 信息已确认，正在保存...'}`,
          parsedData: itineraries,
          timestamp: new Date().toISOString(),
        };
        setMessages(prev => [...prev, assistantMessage]);

        // 保存到数据库
        const ids = await createItineraries(itineraries, imageUrl || undefined);
        if (ids.length > 0) {
          toast.success(`已成功添加 ${ids.length} 条行程`);
          onItinerariesAdded?.();
        }
      }

      // 清空输入
      setInput('');
      setSelectedImage(null);
      setImagePreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('处理消息失败:', error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `❌ ${error instanceof Error ? error.message : '处理失败，请稍后重试'}`,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMessage]);
      toast.error('处理失败');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* 消息列表 */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <Card className={`max-w-[85%] p-3 ${
                message.role === 'user' 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-card'
              }`}>
                {message.imageUrl && (
                  <img 
                    src={message.imageUrl} 
                    alt="行程单" 
                    className="rounded-md mb-2 max-w-full"
                  />
                )}
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                {message.parsedData && message.parsedData.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-border/50">
                    {message.parsedData.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs mt-1">
                        {(item.confidence || 1) >= 0.8 ? (
                          <Check className="w-3 h-3 text-green-500 mt-0.5 shrink-0" />
                        ) : (
                          <AlertCircle className="w-3 h-3 text-yellow-500 mt-0.5 shrink-0" />
                        )}
                        <span className="text-muted-foreground">
                          {item.type === 'flight' && '航班'}
                          {item.type === 'train' && '高铁'}
                          {item.type === 'hotel' && '酒店'}
                          {item.type === 'meeting' && '会议'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* 输入区域 */}
      <div className="border-t border-border p-4 bg-background">
        {imagePreview && (
          <div className="mb-2 relative inline-block">
            <img src={imagePreview} alt="预览" className="w-20 h-20 object-cover rounded-md" />
            <Button
              size="icon"
              variant="destructive"
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full"
              onClick={() => {
                setSelectedImage(null);
                setImagePreview(null);
                if (fileInputRef.current) {
                  fileInputRef.current.value = '';
                }
              }}
            >
              ×
            </Button>
          </div>
        )}
        
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageSelect}
          />
          <Button
            size="icon"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
          >
            <ImageIcon className="w-4 h-4" />
          </Button>
          
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入行程安排或上传图片"
            className="min-h-[44px] max-h-32 resize-none"
            disabled={isLoading}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          
          <Button
            size="icon"
            onClick={handleSend}
            disabled={isLoading || (!input.trim() && !selectedImage)}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
