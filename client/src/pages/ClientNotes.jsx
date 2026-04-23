import { useState, useEffect } from 'react';
import { useClient } from '../contexts/ClientContext';
import { clients as clientsApi } from '../services/api';
import { FileEdit, Building2, Save } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ClientNotes() {
  const { selectedClientId, selectedClient, refreshClients } = useClient();
  const [notes, setNotes] = useState('');
  const [color, setColor] = useState('#0A66C2');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (selectedClient) {
      setNotes(selectedClient.client_notes || selectedClient.notes || '');
      setColor(selectedClient.color || '#0A66C2');
    }
  }, [selectedClient]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedClientId) return;
    setIsSaving(true);
    try {
      await clientsApi.update(selectedClientId, {
        ...selectedClient,
        client_notes: notes,
        color: color
      });
      toast.success('Notes saved');
      refreshClients();
    } catch (err) {
      toast.error('Failed to save');
    } finally {
      setIsSaving(false);
    }
  };

  if (!selectedClientId) {
    return (
      <div className="card p-10 text-center animate-fadeIn mt-4">
        <Building2 className="w-10 h-10 text-text-disabled mx-auto mb-3" />
        <p className="text-text-secondary text-sm">Select a client from the tabs above to view notes.</p>
      </div>
    );
  }

  const PRESET_COLORS = ['#0A66C2', '#057642', '#E16745', '#7E57C2', '#E7A33E', '#00838F', '#D81B60', '#191919'];

  return (
    <div className="space-y-4 animate-fadeIn mt-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-text-primary flex items-center gap-2">
            <FileEdit className="w-4 h-4 text-linkedin-500" /> Client Notes
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">Notes and preferences for {selectedClient.name}</p>
        </div>
        <button onClick={handleSave} disabled={isSaving} className="bg-[#0a66c2] text-white px-4 py-1.5 rounded-full text-xs font-semibold hover:bg-[#004182] transition-all flex items-center gap-1.5 disabled:opacity-50 self-start sm:self-auto">
          <Save className="w-3.5 h-3.5" /> {isSaving ? 'Saving...' : 'Save'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card p-0 flex flex-col h-[400px]">
          <div className="px-4 py-2.5 border-b border-black/[0.06] bg-surface-50">
            <h3 className="font-medium text-text-primary text-xs">Notes Editor</h3>
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="flex-1 w-full p-4 bg-transparent border-none focus:ring-0 resize-none text-sm font-normal leading-relaxed text-text-primary placeholder:text-text-disabled outline-none"
            placeholder="Type your notes, strategy outlines, or meeting minutes here..."
          />
        </div>

        <div className="space-y-4">
          <div className="card p-4">
            <h3 className="text-xs font-semibold text-text-primary mb-3">Client Color</h3>
            <p className="text-[11px] text-text-secondary mb-2">Assign a unique color for quick identification.</p>
            <div className="flex flex-wrap gap-2">
              {PRESET_COLORS.map(c => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${color === c ? 'border-text-primary scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                  title={c}
                />
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-black/[0.06]">
              <label className="text-[10px] font-medium text-text-secondary mb-1 block">Custom Hex</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={color}
                  onChange={e => setColor(e.target.value)}
                  className="w-6 h-6 rounded cursor-pointer border-0 p-0"
                />
                <input
                  type="text"
                  value={color}
                  onChange={e => setColor(e.target.value)}
                  className="bg-surface-50 border border-black/[0.06] rounded-lg px-2 py-1 text-xs font-mono uppercase flex-1 outline-none"
                  placeholder="#000000"
                />
              </div>
            </div>
          </div>
          
          <div className="card p-4 bg-blue-50 border-blue-100">
            <h3 className="font-medium text-blue-800 mb-2 text-xs">Quick Info</h3>
            <div className="space-y-1.5 text-xs text-blue-700">
              <p><strong>Name:</strong> {selectedClient.name}</p>
              <p><strong>Started:</strong> {new Date(selectedClient.start_date || selectedClient.created_at).toLocaleDateString()}</p>
              <p><strong>Link:</strong> {selectedClient.linkedin_url ? <a href={selectedClient.linkedin_url} className="underline hover:text-blue-900">View LinkedIn</a> : 'Not provided'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
