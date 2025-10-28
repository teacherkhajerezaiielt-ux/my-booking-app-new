import { useState, useEffect } from 'react';
import { Calendar, CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export function GoogleCalendarSettings() {
  const { user, profile } = useAuth();
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile) {
      setConnected(profile.google_calendar_connected || false);
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'google-calendar-connected') {
        setConnected(true);
        window.location.reload();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const connectGoogleCalendar = () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!clientId) {
      alert('Google Calendar integration is not configured. Please add VITE_GOOGLE_CLIENT_ID to your environment variables.');
      return;
    }

    const redirectUri = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/google-oauth-callback`;
    const scope = 'https://www.googleapis.com/auth/calendar';

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: scope,
      access_type: 'offline',
      prompt: 'consent',
      state: user?.id || '',
    })}`;

    window.open(authUrl, 'Google Calendar', 'width=600,height=700');
  };

  const disconnectGoogleCalendar = async () => {
    if (!confirm('Are you sure you want to disconnect Google Calendar?')) {
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        google_calendar_connected: false,
        google_access_token: null,
        google_refresh_token: null,
        google_token_expires_at: null,
      })
      .eq('id', user?.id);

    if (!error) {
      setConnected(false);
    }
  };

  if (loading) {
    return <div className="text-center py-4">Loading...</div>;
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center gap-2 mb-4">
        <Calendar className="w-5 h-5 text-blue-600" />
        <h2 className="text-xl font-semibold text-gray-900">Google Calendar Integration</h2>
      </div>

      <div className="mb-6">
        <p className="text-gray-600 mb-4">
          Connect your Google Calendar to automatically:
        </p>
        <ul className="list-disc list-inside space-y-2 text-gray-600 ml-2">
          <li>Check for conflicts with existing calendar events</li>
          <li>Add new bookings to your Google Calendar</li>
          <li>Prevent double-booking across platforms</li>
        </ul>
      </div>

      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-3">
          {connected ? (
            <>
              <CheckCircle className="w-6 h-6 text-green-600" />
              <div>
                <p className="font-medium text-gray-900">Connected</p>
                <p className="text-sm text-gray-600">Your Google Calendar is synced</p>
              </div>
            </>
          ) : (
            <>
              <XCircle className="w-6 h-6 text-gray-400" />
              <div>
                <p className="font-medium text-gray-900">Not Connected</p>
                <p className="text-sm text-gray-600">Connect to sync your calendar</p>
              </div>
            </>
          )}
        </div>

        {connected ? (
          <button
            onClick={disconnectGoogleCalendar}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
          >
            Disconnect
          </button>
        ) : (
          <button
            onClick={connectGoogleCalendar}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            Connect Google Calendar
          </button>
        )}
      </div>
    </div>
  );
}
