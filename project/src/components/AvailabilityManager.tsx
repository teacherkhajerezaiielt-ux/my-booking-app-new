import { useState, useEffect } from 'react';
import { Clock, Plus, Trash2 } from 'lucide-react';
import { supabase, AvailabilitySchedule } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function AvailabilityManager() {
  const { user } = useAuth();
  const [availability, setAvailability] = useState<AvailabilitySchedule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadAvailability();
    }
  }, [user]);

  const loadAvailability = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('availability_schedules')
      .select('*')
      .eq('user_id', user.id)
      .order('day_of_week')
      .order('start_time');

    if (data) {
      setAvailability(data);
    }
    setLoading(false);
  };

  const addTimeSlot = async (dayOfWeek: number) => {
    if (!user) return;

    const { error } = await supabase
      .from('availability_schedules')
      .insert({
        user_id: user.id,
        day_of_week: dayOfWeek,
        start_time: '09:00',
        end_time: '17:00',
      });

    if (!error) {
      loadAvailability();
    }
  };

  const deleteTimeSlot = async (id: string) => {
    const { error } = await supabase
      .from('availability_schedules')
      .delete()
      .eq('id', id);

    if (!error) {
      loadAvailability();
    }
  };

  const updateTimeSlot = async (id: string, field: 'start_time' | 'end_time', value: string) => {
    const { error } = await supabase
      .from('availability_schedules')
      .update({ [field]: value })
      .eq('id', id);

    if (!error) {
      loadAvailability();
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading availability...</div>;
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center gap-2 mb-6">
        <Clock className="w-5 h-5 text-blue-600" />
        <h2 className="text-xl font-semibold text-gray-900">Weekly Availability</h2>
      </div>

      <div className="space-y-4">
        {DAYS.map((day, index) => {
          const daySlots = availability.filter((slot) => slot.day_of_week === index);

          return (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-900">{day}</h3>
                <button
                  onClick={() => addTimeSlot(index)}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
                >
                  <Plus className="w-4 h-4" />
                  Add time
                </button>
              </div>

              {daySlots.length === 0 ? (
                <p className="text-sm text-gray-500">Unavailable</p>
              ) : (
                <div className="space-y-2">
                  {daySlots.map((slot) => (
                    <div key={slot.id} className="flex items-center gap-2">
                      <input
                        type="time"
                        value={slot.start_time}
                        onChange={(e) => updateTimeSlot(slot.id, 'start_time', e.target.value)}
                        className="px-3 py-1.5 border border-gray-300 rounded text-sm"
                      />
                      <span className="text-gray-500">to</span>
                      <input
                        type="time"
                        value={slot.end_time}
                        onChange={(e) => updateTimeSlot(slot.id, 'end_time', e.target.value)}
                        className="px-3 py-1.5 border border-gray-300 rounded text-sm"
                      />
                      <button
                        onClick={() => deleteTimeSlot(slot.id)}
                        className="text-red-600 hover:text-red-700 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
