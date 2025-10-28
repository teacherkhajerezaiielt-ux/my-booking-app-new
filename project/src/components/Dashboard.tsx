import { useState } from 'react';
import { LogOut, Settings, Link as LinkIcon, Copy, Check } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { EventTypeManager } from './EventTypeManager';
import { AvailabilityManager } from './AvailabilityManager';
import { BookingsView } from './BookingsView';
import { GoogleCalendarSettings } from './GoogleCalendarSettings';

export function Dashboard() {
  const { user, profile, signOut, updateProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<'events' | 'availability' | 'bookings' | 'integrations'>('events');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    full_name: profile?.full_name || '',
    username: profile?.username || '',
    bio: profile?.bio || '',
  });
  const [copied, setCopied] = useState(false);

  const bookingUrl = `${window.location.origin}/${profile?.username}`;

  const copyBookingLink = () => {
    navigator.clipboard.writeText(bookingUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await updateProfile(profileForm);
    if (!error) {
      setEditingProfile(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-xl font-bold text-gray-900">Meeting Scheduler</h1>
            <button
              onClick={signOut}
              className="flex items-center gap-2 text-gray-700 hover:text-gray-900"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          {!editingProfile ? (
            <div>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {profile?.full_name || 'User'}
                  </h2>
                  <p className="text-gray-600">{profile?.email}</p>
                  {profile?.bio && <p className="text-gray-700 mt-2">{profile.bio}</p>}
                </div>
                <button
                  onClick={() => {
                    setProfileForm({
                      full_name: profile?.full_name || '',
                      username: profile?.username || '',
                      bio: profile?.bio || '',
                    });
                    setEditingProfile(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                >
                  <Settings className="w-4 h-4" />
                  Edit Profile
                </button>
              </div>

              {profile?.username && (
                <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <LinkIcon className="w-4 h-4 text-blue-600" />
                  <span className="text-sm text-gray-700 flex-1">
                    Your booking page: <span className="font-mono">{bookingUrl}</span>
                  </span>
                  <button
                    onClick={copyBookingLink}
                    className="flex items-center gap-1 px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={profileForm.full_name}
                  onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={profileForm.username}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      username: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''),
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                  pattern="[a-z0-9]+"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Only lowercase letters and numbers allowed
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bio
                </label>
                <textarea
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  rows={3}
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="mb-6">
          <div className="flex gap-2 border-b border-gray-200">
            <button
              onClick={() => setActiveTab('events')}
              className={`px-4 py-2 font-medium border-b-2 transition ${
                activeTab === 'events'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Event Types
            </button>
            <button
              onClick={() => setActiveTab('availability')}
              className={`px-4 py-2 font-medium border-b-2 transition ${
                activeTab === 'availability'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Availability
            </button>
            <button
              onClick={() => setActiveTab('bookings')}
              className={`px-4 py-2 font-medium border-b-2 transition ${
                activeTab === 'bookings'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Bookings
            </button>
            <button
              onClick={() => setActiveTab('integrations')}
              className={`px-4 py-2 font-medium border-b-2 transition ${
                activeTab === 'integrations'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Integrations
            </button>
          </div>
        </div>

        {activeTab === 'events' && <EventTypeManager />}
        {activeTab === 'availability' && <AvailabilityManager />}
        {activeTab === 'bookings' && <BookingsView />}
        {activeTab === 'integrations' && <GoogleCalendarSettings />}
      </div>
    </div>
  );
}
