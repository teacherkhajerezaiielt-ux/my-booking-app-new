import { useState, useEffect } from 'react';
import { Calendar, Clock, User, Mail, MessageSquare, CheckCircle } from 'lucide-react';
import { supabase, EventType, AvailabilitySchedule, Booking } from '../lib/supabase';

type BookingPageProps = {
  username: string;
};

type TimeSlot = {
  start: Date;
  end: Date;
};

export function BookingPage({ username }: BookingPageProps) {
  const [profile, setProfile] = useState<any>(null);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [selectedEventType, setSelectedEventType] = useState<EventType | null>(null);
  const [availability, setAvailability] = useState<AvailabilitySchedule[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [existingBookings, setExistingBookings] = useState<Booking[]>([]);
  const [googleBusyTimes, setGoogleBusyTimes] = useState<Array<{ start: string; end: string }>>([]);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [bookingComplete, setBookingComplete] = useState(false);
  const [bookingInProgress, setBookingInProgress] = useState(false);

  useEffect(() => {
    loadProfileAndEvents();
  }, [username]);

  useEffect(() => {
    if (selectedEventType && availability.length > 0) {
      generateAvailableSlots();
    }
  }, [selectedDate, selectedEventType, availability, existingBookings, googleBusyTimes]);

  useEffect(() => {
    if (selectedDate && profile?.google_calendar_connected) {
      fetchGoogleBusyTimes();
    }
  }, [selectedDate, profile]);

  const loadProfileAndEvents = async () => {
    const { data: profileData } = await supabase
      .from('profiles')
      .select('*')
      .eq('username', username)
      .maybeSingle();

    if (profileData) {
      setProfile(profileData);

      const { data: eventsData } = await supabase
        .from('event_types')
        .select('*')
        .eq('user_id', profileData.id)
        .eq('is_active', true);

      if (eventsData) {
        setEventTypes(eventsData);
      }

      const { data: availData } = await supabase
        .from('availability_schedules')
        .select('*')
        .eq('user_id', profileData.id);

      if (availData) {
        setAvailability(availData);
      }

      const { data: bookingsData } = await supabase
        .from('bookings')
        .select('*')
        .eq('user_id', profileData.id)
        .eq('status', 'confirmed');

      if (bookingsData) {
        setExistingBookings(bookingsData);
      }
    }

    setLoading(false);
  };

  const fetchGoogleBusyTimes = async () => {
    if (!profile?.id) return;

    const startOfDay = new Date(selectedDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(selectedDate);
    endOfDay.setHours(23, 59, 59, 999);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/google-calendar-sync?action=get-busy-times`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            timeMin: startOfDay.toISOString(),
            timeMax: endOfDay.toISOString(),
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        setGoogleBusyTimes(data.busyTimes || []);
      }
    } catch (error) {
      console.error('Failed to fetch Google Calendar busy times:', error);
    }
  };

  const generateAvailableSlots = () => {
    if (!selectedEventType) return;

    const dayOfWeek = selectedDate.getDay();
    const dayAvailability = availability.filter((a) => a.day_of_week === dayOfWeek);

    if (dayAvailability.length === 0) {
      setAvailableSlots([]);
      return;
    }

    const slots: TimeSlot[] = [];
    const duration = selectedEventType.duration_minutes;

    dayAvailability.forEach((avail) => {
      const [startHour, startMinute] = avail.start_time.split(':').map(Number);
      const [endHour, endMinute] = avail.end_time.split(':').map(Number);

      const startDate = new Date(selectedDate);
      startDate.setHours(startHour, startMinute, 0, 0);

      const endDate = new Date(selectedDate);
      endDate.setHours(endHour, endMinute, 0, 0);

      let currentTime = new Date(startDate);

      while (currentTime < endDate) {
        const slotEnd = new Date(currentTime.getTime() + duration * 60000);

        if (slotEnd <= endDate) {
          const isBooked = existingBookings.some((booking) => {
            const bookingStart = new Date(booking.start_time);
            const bookingEnd = new Date(booking.end_time);
            return (
              (currentTime >= bookingStart && currentTime < bookingEnd) ||
              (slotEnd > bookingStart && slotEnd <= bookingEnd) ||
              (currentTime <= bookingStart && slotEnd >= bookingEnd)
            );
          });

          const isGoogleBusy = googleBusyTimes.some((busyTime) => {
            const busyStart = new Date(busyTime.start);
            const busyEnd = new Date(busyTime.end);
            return (
              (currentTime >= busyStart && currentTime < busyEnd) ||
              (slotEnd > busyStart && slotEnd <= busyEnd) ||
              (currentTime <= busyStart && slotEnd >= busyEnd)
            );
          });

          if (!isBooked && !isGoogleBusy && currentTime > new Date()) {
            slots.push({
              start: new Date(currentTime),
              end: new Date(slotEnd),
            });
          }
        }

        currentTime = new Date(currentTime.getTime() + duration * 60000);
      }
    });

    setAvailableSlots(slots);
  };

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot || !selectedEventType || !profile) return;

    setBookingInProgress(true);

    try {
      const { data: bookingData, error } = await supabase
        .from('bookings')
        .insert({
          event_type_id: selectedEventType.id,
          user_id: profile.id,
          guest_name: guestName,
          guest_email: guestEmail,
          start_time: selectedSlot.start.toISOString(),
          end_time: selectedSlot.end.toISOString(),
          notes: notes,
          status: 'confirmed',
        })
        .select()
        .single();

      if (error) throw error;

      if (profile.google_calendar_connected && bookingData) {
        try {
          await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/google-calendar-sync?action=create-event`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                booking: {
                  id: bookingData.id,
                  event_type_name: selectedEventType.name,
                  guest_name: guestName,
                  guest_email: guestEmail,
                  start_time: selectedSlot.start.toISOString(),
                  end_time: selectedSlot.end.toISOString(),
                  notes: notes,
                },
              }),
            }
          );
        } catch (calendarError) {
          console.error('Failed to sync with Google Calendar:', calendarError);
        }
      }

      setBookingComplete(true);
    } catch (error) {
      console.error('Booking failed:', error);
      alert('Failed to create booking. Please try again.');
    } finally {
      setBookingInProgress(false);
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">User not found</h1>
          <p className="text-gray-600">The booking page you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  if (bookingComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Booking Confirmed!</h1>
          <p className="text-gray-600 mb-4">
            Your meeting with {profile.full_name} has been scheduled for:
          </p>
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <p className="font-medium text-gray-900">{formatDate(selectedSlot!.start)}</p>
            <p className="text-gray-600">
              {formatTime(selectedSlot!.start)} - {formatTime(selectedSlot!.end)}
            </p>
          </div>
          <p className="text-sm text-gray-500">
            A confirmation email has been sent to {guestEmail}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <User className="w-8 h-8 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{profile.full_name}</h1>
              {profile.bio && <p className="text-gray-600 mt-1">{profile.bio}</p>}
            </div>
          </div>
        </div>

        {!selectedEventType ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {eventTypes.map((eventType) => (
              <button
                key={eventType.id}
                onClick={() => setSelectedEventType(eventType)}
                className="bg-white border-2 border-gray-200 rounded-lg p-6 hover:border-blue-500 transition text-left"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-4 h-4 rounded-full mt-1"
                    style={{ backgroundColor: eventType.color }}
                  />
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{eventType.name}</h3>
                    <p className="text-gray-600 mt-1">{eventType.description}</p>
                    <div className="flex items-center gap-2 mt-3 text-sm text-gray-500">
                      <Clock className="w-4 h-4" />
                      {eventType.duration_minutes} minutes
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : !selectedSlot ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
            <button
              onClick={() => setSelectedEventType(null)}
              className="text-blue-600 hover:text-blue-700 mb-4"
            >
              ← Back to event types
            </button>

            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              Select a date and time
            </h2>

            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Date
                </label>
                <input
                  type="date"
                  value={selectedDate.toISOString().split('T')[0]}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setSelectedDate(new Date(e.target.value + 'T00:00:00'))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Available Times
                </label>
                {availableSlots.length === 0 ? (
                  <p className="text-gray-500 text-sm">No available times for this date</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {availableSlots.map((slot, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedSlot(slot)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 text-left"
                      >
                        {formatTime(slot.start)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
            <button
              onClick={() => setSelectedSlot(null)}
              className="text-blue-600 hover:text-blue-700 mb-4"
            >
              ← Back to time selection
            </button>

            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              Enter your details
            </h2>

            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <div className="flex items-center gap-2 text-gray-700 mb-1">
                <Calendar className="w-4 h-4" />
                <span className="font-medium">{formatDate(selectedSlot.start)}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <Clock className="w-4 h-4" />
                <span>
                  {formatTime(selectedSlot.start)} - {formatTime(selectedSlot.end)}
                </span>
              </div>
            </div>

            <form onSubmit={handleBooking} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes (optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  placeholder="Any additional information or questions..."
                />
              </div>

              <button
                type="submit"
                disabled={bookingInProgress}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {bookingInProgress ? 'Booking...' : 'Confirm Booking'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
