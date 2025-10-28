import { useState, useEffect } from 'react';
import { CalendarCheck, Clock, Mail, User, X, MessageSquare } from 'lucide-react';
import { supabase, Booking, EventType } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

type BookingWithEventType = Booking & {
  event_type: EventType;
};

export function BookingsView() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<BookingWithEventType[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'upcoming' | 'past' | 'all'>('upcoming');

  useEffect(() => {
    if (user) {
      loadBookings();
    }
  }, [user, filter]);

  const loadBookings = async () => {
    if (!user) return;

    let query = supabase
      .from('bookings')
      .select(`
        *,
        event_type:event_types(*)
      `)
      .eq('user_id', user.id)
      .eq('status', 'confirmed')
      .order('start_time', { ascending: true });

    const now = new Date().toISOString();

    if (filter === 'upcoming') {
      query = query.gte('start_time', now);
    } else if (filter === 'past') {
      query = query.lt('start_time', now);
    }

    const { data, error } = await query;

    if (data) {
      setBookings(data as BookingWithEventType[]);
    }
    setLoading(false);
  };

  const cancelBooking = async (id: string) => {
    const { error } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', id);

    if (!error) {
      loadBookings();
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      time: date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }),
    };
  };

  if (loading) {
    return <div className="text-center py-8">Loading bookings...</div>;
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <CalendarCheck className="w-5 h-5 text-blue-600" />
          <h2 className="text-xl font-semibold text-gray-900">Bookings</h2>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setFilter('upcoming')}
            className={`px-3 py-1 text-sm rounded ${
              filter === 'upcoming'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Upcoming
          </button>
          <button
            onClick={() => setFilter('past')}
            className={`px-3 py-1 text-sm rounded ${
              filter === 'past'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Past
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 text-sm rounded ${
              filter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All
          </button>
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="text-center py-12">
          <CalendarCheck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No bookings found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const startTime = formatDateTime(booking.start_time);
            const endTime = formatDateTime(booking.end_time);
            const isPast = new Date(booking.start_time) < new Date();

            return (
              <div
                key={booking.id}
                className={`border rounded-lg p-4 ${
                  isPast ? 'border-gray-200 bg-gray-50' : 'border-gray-300'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: booking.event_type.color }}
                      />
                      <h3 className="font-semibold text-gray-900">
                        {booking.event_type.name}
                      </h3>
                    </div>

                    <div className="space-y-1 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span>
                          {startTime.date} • {startTime.time} - {endTime.time}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4" />
                        <span>{booking.guest_name}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        <span>{booking.guest_email}</span>
                      </div>

                      {booking.notes && (
                        <div className="flex items-start gap-2 mt-2">
                          <MessageSquare className="w-4 h-4 mt-0.5" />
                          <span className="text-gray-700">{booking.notes}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {!isPast && (
                    <button
                      onClick={() => {
                        if (confirm('Are you sure you want to cancel this booking?')) {
                          cancelBooking(booking.id);
                        }
                      }}
                      className="text-red-600 hover:text-red-700 p-2"
                      title="Cancel booking"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
