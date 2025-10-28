/*
  # Add Google Calendar Integration

  ## Overview
  This migration adds support for Google Calendar integration to sync bookings.

  ## Changes

  ### 1. Update `profiles` table
  Add columns to store Google Calendar OAuth tokens and settings:
  - `google_calendar_connected` (boolean) - Whether Google Calendar is connected
  - `google_access_token` (text) - OAuth access token (encrypted)
  - `google_refresh_token` (text) - OAuth refresh token (encrypted)
  - `google_token_expires_at` (timestamptz) - Token expiration time
  - `google_calendar_id` (text) - Primary calendar ID to sync with

  ### 2. Update `bookings` table
  Add column to track Google Calendar event:
  - `google_event_id` (text) - Google Calendar event ID for synced bookings

  ## Security Notes
  - Tokens should be encrypted at rest in production
  - Only users can access their own tokens through RLS
*/

-- Add Google Calendar fields to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'google_calendar_connected'
  ) THEN
    ALTER TABLE profiles ADD COLUMN google_calendar_connected boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'google_access_token'
  ) THEN
    ALTER TABLE profiles ADD COLUMN google_access_token text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'google_refresh_token'
  ) THEN
    ALTER TABLE profiles ADD COLUMN google_refresh_token text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'google_token_expires_at'
  ) THEN
    ALTER TABLE profiles ADD COLUMN google_token_expires_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'google_calendar_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN google_calendar_id text DEFAULT 'primary';
  END IF;
END $$;

-- Add Google Calendar event ID to bookings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'bookings' AND column_name = 'google_event_id'
  ) THEN
    ALTER TABLE bookings ADD COLUMN google_event_id text;
  END IF;
END $$;