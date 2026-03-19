-- 创建行程类型枚举
CREATE TYPE itinerary_type AS ENUM ('flight', 'train', 'hotel', 'meeting');

-- 创建行程状态枚举
CREATE TYPE itinerary_status AS ENUM ('normal', 'delayed', 'cancelled', 'completed');

-- 创建提醒类型枚举
CREATE TYPE reminder_type AS ENUM ('pre_departure', 'check_in', 'gate_change', 'hotel_checkin', 'delay_alert');

-- 创建行程表
CREATE TABLE itineraries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type itinerary_type NOT NULL,
  status itinerary_status DEFAULT 'normal',
  
  -- 通用字段
  title TEXT NOT NULL,
  order_number TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  
  -- 航班/高铁字段
  carrier TEXT, -- 航司/车次
  flight_number TEXT, -- 航班号
  departure_location TEXT, -- 出发地
  departure_terminal TEXT, -- 出发航站楼
  arrival_location TEXT, -- 到达地
  arrival_terminal TEXT, -- 到达航站楼
  seat_number TEXT, -- 座位号
  gate TEXT, -- 登机口
  
  -- 酒店字段
  hotel_name TEXT,
  room_type TEXT,
  latest_checkin_time TIMESTAMPTZ,
  
  -- 会议字段
  meeting_location TEXT,
  participants TEXT,
  
  -- 解析相关
  image_url TEXT, -- 原始行程单图片URL
  confidence_score FLOAT, -- 解析置信度
  needs_review BOOLEAN DEFAULT false, -- 是否需要人工核对
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建提醒表
CREATE TABLE reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  itinerary_id UUID REFERENCES itineraries(id) ON DELETE CASCADE,
  type reminder_type NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  remind_time TIMESTAMPTZ NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建图片存储桶
INSERT INTO storage.buckets (id, name, public) 
VALUES ('app-ad2lxpsxjhfl_itinerary_images', 'app-ad2lxpsxjhfl_itinerary_images', true)
ON CONFLICT (id) DO NOTHING;

-- 配置存储桶策略（允许匿名用户上传和读取）
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Allow anonymous upload'
  ) THEN
    CREATE POLICY "Allow anonymous upload"
    ON storage.objects FOR INSERT
    TO anon
    WITH CHECK (bucket_id = 'app-ad2lxpsxjhfl_itinerary_images');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Allow public read'
  ) THEN
    CREATE POLICY "Allow public read"
    ON storage.objects FOR SELECT
    TO anon, authenticated
    USING (bucket_id = 'app-ad2lxpsxjhfl_itinerary_images');
  END IF;
END $$;

-- 配置行程表RLS策略（允许匿名用户完全访问）
ALTER TABLE itineraries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous full access to itineraries"
ON itineraries FOR ALL
TO anon
USING (true)
WITH CHECK (true);

-- 配置提醒表RLS策略
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous full access to reminders"
ON reminders FOR ALL
TO anon
USING (true)
WITH CHECK (true);

-- 创建索引优化查询
CREATE INDEX idx_itineraries_start_time ON itineraries(start_time);
CREATE INDEX idx_itineraries_type ON itineraries(type);
CREATE INDEX idx_itineraries_status ON itineraries(status);
CREATE INDEX idx_reminders_itinerary_id ON reminders(itinerary_id);
CREATE INDEX idx_reminders_remind_time ON reminders(remind_time);

-- 创建更新时间触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_itineraries_updated_at
BEFORE UPDATE ON itineraries
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();