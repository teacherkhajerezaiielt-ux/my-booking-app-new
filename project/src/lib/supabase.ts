import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  username: string | null;
  bio: string;
  timezone: string;
  created_at: string;
  updated_at: string;
};

export type EventType = {
  id: string;
  user_id: string;
  name: string;
  description: string;
  duration_minutes: number;
  color: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type AvailabilitySchedule = {
  id: string;
  user_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  created_at: string;
};

export type Booking = {
  id: string;
  event_type_id: string;
  user_id: string;
  guest_name: string;
  guest_email: string;
  start_time: string;
  end_time: string;
  status: 'confirmed' | 'cancelled';
  notes: string;
  created_at: string;
  updated_at: string;
};
