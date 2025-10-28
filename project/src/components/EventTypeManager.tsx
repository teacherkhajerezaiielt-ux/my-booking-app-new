import { useState, useEffect } from 'react';
import { Calendar, Plus, Edit2, Trash2, Check, X } from 'lucide-react';
import { supabase, EventType } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export function EventTypeManager() {
  const { user } = useAuth();
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    duration_minutes: 30,
    color: '#3B82F6',
  });

  useEffect(() => {
    if (user) {
      loadEventTypes();
    }
  }, [user]);

  const loadEventTypes = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('event_types')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at');

    if (data) {
      setEventTypes(data);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (editingId) {
      const { error } = await supabase
        .from('event_types')
        .update({
          ...formData,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingId);

      if (!error) {
        setEditingId(null);
        resetForm();
        loadEventTypes();
      }
    } else {
      const { error } = await supabase
        .from('event_types')
        .insert({
          ...formData,
          user_id: user.id,
        });

      if (!error) {
        resetForm();
        loadEventTypes();
      }
    }
  };

  const deleteEventType = async (id: string) => {
    const { error } = await supabase
      .from('event_types')
      .delete()
      .eq('id', id);

    if (!error) {
      loadEventTypes();
    }
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    const { error } = await supabase
      .from('event_types')
      .update({ is_active: !isActive })
      .eq('id', id);

    if (!error) {
      loadEventTypes();
    }
  };

  const startEdit = (eventType: EventType) => {
    setEditingId(eventType.id);
    setFormData({
      name: eventType.name,
      description: eventType.description,
      duration_minutes: eventType.duration_minutes,
      color: eventType.color,
    });
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      duration_minutes: 30,
      color: '#3B82F6',
    });
    setEditingId(null);
  };

  if (loading) {
    return <div className="text-center py-8">Loading event types...</div>;
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center gap-2 mb-6">
        <Calendar className="w-5 h-5 text-blue-600" />
        <h2 className="text-xl font-semibold text-gray-900">Event Types</h2>
      </div>

      <form onSubmit={handleSubmit} className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Event Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., 30 Minute Meeting"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Duration (minutes)
            </label>
            <input
              type="number"
              value={formData.duration_minutes}
              onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              min="15"
              step="15"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            rows={2}
            placeholder="Brief description of the event"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {editingId ? 'Update Event Type' : 'Add Event Type'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="space-y-3">
        {eventTypes.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No event types yet. Create one above!</p>
        ) : (
          eventTypes.map((eventType) => (
            <div
              key={eventType.id}
              className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-gray-300"
            >
              <div className="flex items-center gap-3 flex-1">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: eventType.color }}
                />
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{eventType.name}</h3>
                  <p className="text-sm text-gray-600">
                    {eventType.duration_minutes} minutes
                    {eventType.description && ` • ${eventType.description}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleActive(eventType.id, eventType.is_active)}
                  className={`px-3 py-1 text-xs rounded ${
                    eventType.is_active
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {eventType.is_active ? 'Active' : 'Inactive'}
                </button>
                <button
                  onClick={() => startEdit(eventType)}
                  className="p-2 text-gray-600 hover:text-blue-600"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteEventType(eventType.id)}
                  className="p-2 text-gray-600 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
