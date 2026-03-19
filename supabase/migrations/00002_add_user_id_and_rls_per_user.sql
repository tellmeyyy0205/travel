-- 多用户隔离：按 auth.uid() 分离每个用户的数据
-- 部署后请启用 Supabase Auth 的「匿名登录」，并在应用启动时调用 signInAnonymously()

-- 1. 行程表：增加 user_id，并只允许访问自己的行
ALTER TABLE itineraries
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_itineraries_user_id ON itineraries(user_id);

-- 插入时自动写入当前用户（匿名登录后 auth.uid() 有值）
CREATE OR REPLACE FUNCTION set_itinerary_user_id()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.user_id IS NULL THEN
    NEW.user_id = auth.uid();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS set_itinerary_user_id_trigger ON itineraries;
CREATE TRIGGER set_itinerary_user_id_trigger
  BEFORE INSERT ON itineraries
  FOR EACH ROW
  EXECUTE FUNCTION set_itinerary_user_id();

-- 删除旧策略，改为按 user_id 隔离
DROP POLICY IF EXISTS "Allow anonymous full access to itineraries" ON itineraries;

CREATE POLICY "Users can only access own itineraries"
  ON itineraries FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- 2. 提醒表：不增加 user_id，通过 itinerary 归属判断
DROP POLICY IF EXISTS "Allow anonymous full access to reminders" ON reminders;

CREATE POLICY "Users can only access reminders for own itineraries"
  ON reminders FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM itineraries i
      WHERE i.id = reminders.itinerary_id AND i.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM itineraries i
      WHERE i.id = reminders.itinerary_id AND i.user_id = auth.uid()
    )
  );

-- 3. 存储桶：按用户目录隔离（路径为 {user_id}/文件名）
-- 删除旧的“所有人可上传/可读”策略
DROP POLICY IF EXISTS "Allow anonymous upload" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read" ON storage.objects;

CREATE POLICY "Users can upload to own folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'app-ad2lxpsxjhfl_itinerary_images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can read own folder"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'app-ad2lxpsxjhfl_itinerary_images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 存储桶改为私有，仅能通过 RLS 按用户目录访问；前端使用 createSignedUrl 展示图片
UPDATE storage.buckets SET public = false WHERE id = 'app-ad2lxpsxjhfl_itinerary_images';

-- 说明：已有数据（user_id 为 NULL）将不可被任何人通过 RLS 看到。
-- 若需将现有数据归属到当前账号，请在 Supabase SQL 编辑器中执行（把 YOUR_USER_ID 换成你的 auth.users.id）：
-- UPDATE itineraries SET user_id = 'YOUR_USER_ID' WHERE user_id IS NULL;
