// Supabase数据库API封装
import { supabase } from './supabase';
import type { Itinerary, Reminder, ParsedItinerary } from '@/types';

// ==================== 行程相关API ====================

/**
 * 获取所有行程（按开始时间排序）
 */
export async function getAllItineraries(): Promise<Itinerary[]> {
  const { data, error } = await supabase
    .from('itineraries')
    .select('*')
    .order('start_time', { ascending: true });

  if (error) {
    console.error('获取行程列表失败:', error);
    return [];
  }

  return Array.isArray(data) ? data.map(mapItineraryFromDB) : [];
}

/**
 * 获取今日行程
 */
export async function getTodayItineraries(): Promise<Itinerary[]> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const { data, error } = await supabase
    .from('itineraries')
    .select('*')
    .gte('start_time', today.toISOString())
    .lt('start_time', tomorrow.toISOString())
    .order('start_time', { ascending: true });

  if (error) {
    console.error('获取今日行程失败:', error);
    return [];
  }

  return Array.isArray(data) ? data.map(mapItineraryFromDB) : [];
}

/**
 * 获取指定日期范围的行程
 */
export async function getItinerariesByDateRange(startDate: Date, endDate: Date): Promise<Itinerary[]> {
  const { data, error } = await supabase
    .from('itineraries')
    .select('*')
    .gte('start_time', startDate.toISOString())
    .lte('start_time', endDate.toISOString())
    .order('start_time', { ascending: true });

  if (error) {
    console.error('获取日期范围行程失败:', error);
    return [];
  }

  return Array.isArray(data) ? data.map(mapItineraryFromDB) : [];
}

/**
 * 根据ID获取单个行程
 */
export async function getItineraryById(id: string): Promise<Itinerary | null> {
  const { data, error } = await supabase
    .from('itineraries')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('获取行程详情失败:', error);
    return null;
  }

  return data ? mapItineraryFromDB(data) : null;
}

/**
 * 创建新行程
 */
export async function createItinerary(itinerary: Partial<Itinerary>): Promise<string | null> {
  const dbData = mapItineraryToDB(itinerary);
  
  const { data, error } = await supabase
    .from('itineraries')
    .insert(dbData)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('创建行程失败:', error);
    return null;
  }

  return data?.id || null;
}

/**
 * 批量创建行程
 */
export async function createItineraries(itineraries: ParsedItinerary[], imageUrl?: string): Promise<string[]> {
  const dbDataArray = itineraries.map(item => ({
    ...mapItineraryToDB(item),
    image_url: imageUrl,
    confidence_score: item.confidence || 1.0,
    needs_review: (item.confidence || 1.0) < 0.8,
  }));

  const { data, error } = await supabase
    .from('itineraries')
    .insert(dbDataArray)
    .select('id');

  if (error) {
    console.error('批量创建行程失败:', error);
    return [];
  }

  return Array.isArray(data) ? data.map(item => item.id) : [];
}

/**
 * 更新行程
 */
export async function updateItinerary(id: string, updates: Partial<Itinerary>): Promise<boolean> {
  const dbData = mapItineraryToDB(updates);
  
  const { error } = await supabase
    .from('itineraries')
    .update(dbData)
    .eq('id', id);

  if (error) {
    console.error('更新行程失败:', error);
    return false;
  }

  return true;
}

/**
 * 删除行程
 */
export async function deleteItinerary(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('itineraries')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('删除行程失败:', error);
    return false;
  }

  return true;
}

// ==================== 提醒相关API ====================

/**
 * 获取所有提醒（按提醒时间排序）
 */
export async function getAllReminders(): Promise<Reminder[]> {
  const { data, error } = await supabase
    .from('reminders')
    .select('*')
    .order('remind_time', { ascending: false });

  if (error) {
    console.error('获取提醒列表失败:', error);
    return [];
  }

  return Array.isArray(data) ? data.map(mapReminderFromDB) : [];
}

/**
 * 获取未读提醒
 */
export async function getUnreadReminders(): Promise<Reminder[]> {
  const { data, error } = await supabase
    .from('reminders')
    .select('*')
    .eq('is_read', false)
    .order('remind_time', { ascending: false });

  if (error) {
    console.error('获取未读提醒失败:', error);
    return [];
  }

  return Array.isArray(data) ? data.map(mapReminderFromDB) : [];
}

/**
 * 创建提醒
 */
export async function createReminder(reminder: Partial<Reminder>): Promise<string | null> {
  const dbData = mapReminderToDB(reminder);
  
  const { data, error } = await supabase
    .from('reminders')
    .insert(dbData)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('创建提醒失败:', error);
    return null;
  }

  return data?.id || null;
}

/**
 * 标记提醒为已读
 */
export async function markReminderAsRead(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('reminders')
    .update({ is_read: true })
    .eq('id', id);

  if (error) {
    console.error('标记提醒已读失败:', error);
    return false;
  }

  return true;
}

/**
 * 删除提醒
 */
export async function deleteReminder(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('reminders')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('删除提醒失败:', error);
    return false;
  }

  return true;
}

// ==================== 数据映射函数 ====================

function mapItineraryFromDB(data: any): Itinerary {
  return {
    id: data.id,
    type: data.type,
    status: data.status,
    title: data.title,
    orderNumber: data.order_number,
    startTime: data.start_time,
    endTime: data.end_time,
    carrier: data.carrier,
    flightNumber: data.flight_number,
    departureLocation: data.departure_location,
    departureTerminal: data.departure_terminal,
    arrivalLocation: data.arrival_location,
    arrivalTerminal: data.arrival_terminal,
    seatNumber: data.seat_number,
    gate: data.gate,
    hotelName: data.hotel_name,
    roomType: data.room_type,
    latestCheckinTime: data.latest_checkin_time,
    meetingLocation: data.meeting_location,
    participants: data.participants,
    imageUrl: data.image_url,
    confidenceScore: data.confidence_score,
    needsReview: data.needs_review,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

function mapItineraryToDB(data: Partial<Itinerary>): any {
  return {
    type: data.type,
    status: data.status,
    title: data.title,
    order_number: data.orderNumber || null,
    start_time: data.startTime,
    end_time: data.endTime || null,
    carrier: data.carrier || null,
    flight_number: data.flightNumber || null,
    departure_location: data.departureLocation || null,
    departure_terminal: data.departureTerminal || null,
    arrival_location: data.arrivalLocation || null,
    arrival_terminal: data.arrivalTerminal || null,
    seat_number: data.seatNumber || null,
    gate: data.gate || null,
    hotel_name: data.hotelName || null,
    room_type: data.roomType || null,
    latest_checkin_time: data.latestCheckinTime || null,
    meeting_location: data.meetingLocation || null,
    participants: data.participants || null,
    image_url: data.imageUrl || null,
    confidence_score: data.confidenceScore,
    needs_review: data.needsReview,
  };
}

function mapReminderFromDB(data: any): Reminder {
  return {
    id: data.id,
    itineraryId: data.itinerary_id,
    type: data.type,
    title: data.title,
    content: data.content,
    remindTime: data.remind_time,
    isRead: data.is_read,
    createdAt: data.created_at,
  };
}

function mapReminderToDB(data: Partial<Reminder>): any {
  return {
    itinerary_id: data.itineraryId || null,
    type: data.type,
    title: data.title,
    content: data.content || null,
    remind_time: data.remindTime,
    is_read: data.isRead || false,
  };
}
