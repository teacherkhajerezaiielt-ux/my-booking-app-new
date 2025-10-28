import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user } } = await supabase.auth.getUser(token);

    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const url = new URL(req.url);
    const action = url.searchParams.get('action');

    if (action === 'create-event') {
      const { booking } = await req.json();
      const result = await createCalendarEvent(supabase, user.id, booking);
      return new Response(
        JSON.stringify(result),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'get-busy-times') {
      const { timeMin, timeMax } = await req.json();
      const result = await getBusyTimes(supabase, user.id, timeMin, timeMax);
      return new Response(
        JSON.stringify(result),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function getAccessToken(supabase: any, userId: string) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('google_access_token, google_refresh_token, google_token_expires_at')
    .eq('id', userId)
    .single();

  if (!profile?.google_access_token) {
    throw new Error('Google Calendar not connected');
  }

  const expiresAt = new Date(profile.google_token_expires_at);
  if (expiresAt > new Date()) {
    return profile.google_access_token;
  }

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: Deno.env.get('GOOGLE_CLIENT_ID')!,
      client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET')!,
      refresh_token: profile.google_refresh_token,
      grant_type: 'refresh_token',
    }),
  });

  const tokens = await tokenResponse.json();
  const newExpiresAt = new Date(Date.now() + tokens.expires_in * 1000);

  await supabase
    .from('profiles')
    .update({
      google_access_token: tokens.access_token,
      google_token_expires_at: newExpiresAt.toISOString(),
    })
    .eq('id', userId);

  return tokens.access_token;
}

async function createCalendarEvent(supabase: any, userId: string, booking: any) {
  const accessToken = await getAccessToken(supabase, userId);

  const { data: profile } = await supabase
    .from('profiles')
    .select('google_calendar_id')
    .eq('id', userId)
    .single();

  const calendarId = profile?.google_calendar_id || 'primary';

  const event = {
    summary: booking.event_type_name,
    description: `Meeting with ${booking.guest_name}\n\nGuest Email: ${booking.guest_email}${booking.notes ? `\n\nNotes: ${booking.notes}` : ''}`,
    start: {
      dateTime: booking.start_time,
      timeZone: 'UTC',
    },
    end: {
      dateTime: booking.end_time,
      timeZone: 'UTC',
    },
    attendees: [
      { email: booking.guest_email },
    ],
    reminders: {
      useDefault: true,
    },
  };

  const response = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(event),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to create calendar event: ${error}`);
  }

  const calendarEvent = await response.json();

  await supabase
    .from('bookings')
    .update({ google_event_id: calendarEvent.id })
    .eq('id', booking.id);

  return { success: true, eventId: calendarEvent.id };
}

async function getBusyTimes(supabase: any, userId: string, timeMin: string, timeMax: string) {
  const accessToken = await getAccessToken(supabase, userId);

  const { data: profile } = await supabase
    .from('profiles')
    .select('google_calendar_id')
    .eq('id', userId)
    .single();

  const calendarId = profile?.google_calendar_id || 'primary';

  const response = await fetch(
    'https://www.googleapis.com/calendar/v3/freeBusy',
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        timeMin,
        timeMax,
        items: [{ id: calendarId }],
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get busy times: ${error}`);
  }

  const data = await response.json();
  const busyTimes = data.calendars[calendarId]?.busy || [];

  return { busyTimes };
}