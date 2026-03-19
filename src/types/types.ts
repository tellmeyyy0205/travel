// 差旅管家类型定义

export type ItineraryType = 'flight' | 'train' | 'hotel' | 'meeting';
export type ItineraryStatus = 'normal' | 'delayed' | 'cancelled' | 'completed';
export type ReminderType = 'pre_departure' | 'check_in' | 'gate_change' | 'hotel_checkin' | 'delay_alert';

export interface Itinerary {
  id: string;
  type: ItineraryType;
  status: ItineraryStatus;
  title: string;
  orderNumber?: string;
  startTime: string;
  endTime?: string;
  
  // 航班/高铁字段
  carrier?: string;
  flightNumber?: string;
  departureLocation?: string;
  departureTerminal?: string;
  arrivalLocation?: string;
  arrivalTerminal?: string;
  seatNumber?: string;
  gate?: string;
  
  // 酒店字段
  hotelName?: string;
  roomType?: string;
  latestCheckinTime?: string;
  
  // 会议字段
  meetingLocation?: string;
  participants?: string;
  
  // 解析相关
  imageUrl?: string;
  confidenceScore?: number;
  needsReview?: boolean;
  
  createdAt?: string;
  updatedAt?: string;
}

export interface Reminder {
  id: string;
  itineraryId?: string;
  type: ReminderType;
  title: string;
  content?: string;
  remindTime: string;
  isRead: boolean;
  createdAt?: string;
}

export interface ParsedItinerary {
  type: ItineraryType;
  title: string;
  orderNumber?: string;
  startTime: string;
  endTime?: string;
  carrier?: string;
  flightNumber?: string;
  departureLocation?: string;
  departureTerminal?: string;
  arrivalLocation?: string;
  arrivalTerminal?: string;
  seatNumber?: string;
  hotelName?: string;
  roomType?: string;
  latestCheckinTime?: string;
  meetingLocation?: string;
  participants?: string;
  confidence?: number;
}

export interface FlightInfo {
  flightDate: string;
  flightStatus: string;
  departure: {
    airport?: string;
    iata?: string;
    terminal?: string;
    gate?: string;
    delay?: number;
    scheduled?: string;
    estimated?: string;
    actual?: string;
  };
  arrival: {
    airport?: string;
    iata?: string;
    terminal?: string;
    gate?: string;
    delay?: number;
    scheduled?: string;
    estimated?: string;
    actual?: string;
  };
  airline: {
    name?: string;
    iata?: string;
  };
  flight: {
    number?: string;
    iata?: string;
  };
  live?: any;
}

export interface AlternativeFlight {
  flightNumber: string;
  airline: string;
  departure: {
    time: string;
    terminal?: string;
    gate?: string;
  };
  arrival: {
    time: string;
    terminal?: string;
  };
  status: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string;
  parsedData?: ParsedItinerary[];
  timestamp: string;
}

export interface GapPeriod {
  startTime: string;
  endTime: string;
  durationHours: number;
  location?: string;
}

export interface Recommendation {
  id: string;
  type: 'attraction' | 'restaurant';
  name: string;
  description: string;
  distance?: string;
  location?: string;
  tags?: string[];
}
