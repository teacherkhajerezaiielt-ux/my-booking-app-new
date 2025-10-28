# Google Calendar Integration Setup

This guide will help you set up Google Calendar integration for your meeting scheduler.

## Prerequisites

- A Google Cloud account
- Access to your Supabase project

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google Calendar API:
   - Go to "APIs & Services" > "Library"
   - Search for "Google Calendar API"
   - Click "Enable"

## Step 2: Create OAuth 2.0 Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. If prompted, configure the OAuth consent screen:
   - User Type: External
   - App name: Your meeting scheduler name
   - User support email: Your email
   - Developer contact: Your email
   - Add scopes: `https://www.googleapis.com/auth/calendar`
   - Add test users (your email) if in testing mode
4. For OAuth client ID:
   - Application type: Web application
   - Name: Meeting Scheduler
   - Authorized redirect URIs: Add `YOUR_SUPABASE_URL/functions/v1/google-oauth-callback`
     - Example: `https://xxxxx.supabase.co/functions/v1/google-oauth-callback`
5. Click "Create"
6. Copy the Client ID and Client Secret

## Step 3: Configure Environment Variables

### Frontend (.env file)

Add to your `.env` file:

```
VITE_GOOGLE_CLIENT_ID=your_client_id_here.apps.googleusercontent.com
```

### Supabase Edge Functions

You need to set these secrets in your Supabase project:

1. Go to your Supabase project dashboard
2. Navigate to "Edge Functions" > "Secrets"
3. Add the following secrets:
   - `GOOGLE_CLIENT_ID`: Your Google OAuth Client ID
   - `GOOGLE_CLIENT_SECRET`: Your Google OAuth Client Secret

**Note:** If you're using the Supabase CLI locally, you can set these in `supabase/functions/.env`:

```
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here
```

## Step 4: Deploy Edge Functions

The following Edge Functions need to be deployed:
- `google-calendar-sync`: Handles calendar event creation and busy time queries
- `google-oauth-callback`: Handles the OAuth callback after user authorization

These should already be deployed if you followed the main setup.

## Step 5: Test the Integration

1. Sign in to your meeting scheduler
2. Go to the "Integrations" tab in your dashboard
3. Click "Connect Google Calendar"
4. Authorize the application in the popup window
5. You should see "Connected" status

## How It Works

### For Meeting Hosts:

1. **Connect Google Calendar**: One-time OAuth authorization
2. **Automatic Conflict Detection**: When guests view your availability, the system checks both:
   - Your local bookings in the database
   - Your Google Calendar events
3. **Automatic Event Creation**: When someone books a meeting, it's automatically added to your Google Calendar with:
   - Event title (your event type name)
   - Guest email as attendee
   - Meeting notes in the description

### For Guests:

- No changes needed - they'll only see available time slots that don't conflict with your Google Calendar

## Troubleshooting

### "Google Calendar not connected" error
- Make sure you've added the environment variables
- Check that the redirect URI matches exactly in Google Cloud Console
- Verify the Edge Functions are deployed

### No available times showing
- Check if your Google Calendar has events blocking all slots
- Verify your availability schedule is set up correctly
- Check browser console for errors

### Events not syncing to Google Calendar
- Ensure `GOOGLE_CLIENT_SECRET` is set in Supabase Edge Functions secrets
- Check the Edge Function logs in Supabase dashboard
- Verify the access token hasn't expired (it auto-refreshes)

## Security Notes

- OAuth tokens are stored securely in your Supabase database
- Access tokens are automatically refreshed when expired
- Only you can access your calendar data through Row Level Security policies
- Guest data is only shared as meeting attendees in calendar events
