import { useState, useEffect, useMemo } from 'react';
import { posts as api, clients as clientsApi, tags as tagsApi } from '../services/api';
import { useClient } from '../contexts/ClientContext';
import Modal from '../components/Modal';
import { 
  Plus, Pencil, Trash2, Send, Clock, 
  FileText, Search, ImagePlus, Calendar, 
  X, Download, ExternalLink, CalendarDays, Maximize2,
  Share2, Globe, Bookmark, 
  AlertCircle, User, MoreHorizontal, Eye
} from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const STATUS_CONFIG = {
  draft: { color: 'bg-gray-100 text-gray-600', label: 'Draft', dot: 'bg-gray-400' },
  scheduled: { color: 'bg-blue-50 text-blue-600', label: 'Scheduled', dot: 'bg-blue-500' },
  posted: { color: 'bg-emerald-50 text-emerald-600', label: 'Posted', dot: 'bg-emerald-500' }
};

const CAPTION_LIMIT = 180;

export default function Posts() {
  const [list, setList] = useState([]);
  const [clients, setClients] = useState([]);
  const [tagList, setTagList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [previewMedia, setPreviewMedia] = useState(null);
  const [previewPost, setPreviewPost] = useState(null);
  
  const [form, setForm] = useState({ client_id:'', caption:'', scheduled_date:'', status:'draft', linkedin_post_url:'', tags:[], new_media:[], existing_media:[] });
  const { selectedClientId } = useClient();

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedClientId) params.client_id = selectedClientId;
      if (filterStatus) params.status = filterStatus;
      const res = await api.getAll(params);
      setList(res.data);
    } catch (err) { toast.error('Failed to load posts'); } finally { setLoading(false); }
  };
  
  useEffect(() => { 
    clientsApi.getAll().then(r => setClients(r.data));
    tagsApi.getAll().then(r => setTagList(r.data));
  }, []);
  
  useEffect(() => { load(); }, [selectedClientId, filterStatus]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('client_id', form.client_id);
    fd.append('caption', form.caption);
    fd.append('scheduled_date', form.scheduled_date);
    fd.append('status', form.status);
    fd.append('linkedin_post_url', form.linkedin_post_url || '');
    fd.append('tags', JSON.stringify(form.tags));
    form.new_media.forEach(file => fd.append('media', file));
    if (editing) fd.append('existing_media', JSON.stringify(form.existing_media.map(m => m.id)));

    try {
      if (editing) { await api.update(editing, fd); toast.success('Post updated'); }
      else { await api.create(fd); toast.success('Post created'); }
      setShowModal(false); setEditing(null); load();
    } catch (err) { toast.error('Failed to save post'); }
  };

  const handleEdit = (p) => {
    setEditing(p.id);
    setForm({ 
      client_id: p.client_id, caption: p.caption||'', status: p.status, linkedin_post_url: p.linkedin_post_url||'',
      scheduled_date: p.scheduled_date?.split('T')[0]||'', 
      tags: p.tags?.map(t=>t.id) || [], new_media: [], existing_media: p.media || []
    });
    setShowModal(true);
  };

  const executeDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(deleteConfirm);
      toast.success('Post deleted');
      setDeleteConfirm(null);
      load();
    } catch (err) { toast.error('Delete failed'); }
  };

  const downloadMedia = async (url, filename) => {
    const toastId = toast.loading(`Downloading ${filename}...`);
    try {
      const response = await fetch(`http://localhost:3001${url}`);
      if (!response.ok) throw new Error('Failed to fetch file');
      const blob = await response.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(objectUrl);
      toast.success('Download complete', { id: toastId });
    } catch (error) {
      toast.error('Failed to download', { id: toastId });
    }
  };

  const downloadAllAssets = (media) => {
    media.forEach((m, i) => {
      setTimeout(() => downloadMedia(m.media_url, m.media_filename), i * 500);
    });
    toast.success(`Downloading ${media.length} files...`);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files).map(file => { file.preview = URL.createObjectURL(file); return file; });
    setForm(prev => ({ ...prev, new_media: [...prev.new_media, ...files] }));
  };

  const removeNewMedia = (idx) => {
    setForm(prev => {
      const updated = [...prev.new_media];
      URL.revokeObjectURL(updated[idx].preview);
      updated.splice(idx, 1);
      return { ...prev, new_media: updated };
    });
  };

  const filtered = list.filter(p => (p.caption||'').toLowerCase().includes(search.toLowerCase()) || (p.client_name||'').toLowerCase().includes(search.toLowerCase()));

  const groupedPosts = useMemo(() => {
    const groups = {};
    filtered.forEach(p => {
      const dateTarget = p.scheduled_date || p.created_at || new Date().toISOString();
      const monthKey = format(new Date(dateTarget), 'MMMM yyyy');
      if (!groups[monthKey]) groups[monthKey] = [];
      groups[monthKey].push(p);
    });
    return groups;
  }, [filtered]);

  const truncateCaption = (text) => {
    if (!text || text.length <= CAPTION_LIMIT) return text;
    return text.substring(0, CAPTION_LIMIT) + '...';
  };

  return (
    <>
      <div className="space-y-5 animate-fadeIn pb-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-text-primary">Posts</h2>
            <p className="text-xs text-text-secondary mt-0.5">Create and manage your scheduled posts.</p>
          </div>
          <button onClick={() => { setEditing(null); setForm({client_id:selectedClientId||'',caption:'',scheduled_date:'',status:'draft',linkedin_post_url:'',tags:[],new_media:[],existing_media:[]}); setShowModal(true); }} className="bg-[#0a66c2] text-white px-4 py-2 rounded-full text-xs font-semibold hover:bg-[#004182] transition-all flex items-center gap-1.5 self-start sm:self-auto">
            <Plus className="w-3.5 h-3.5" /> Create Post
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-2 rounded-xl border border-black/[0.06] sticky top-16 z-10 shadow-sm">
          <div className="relative w-full sm:flex-1 sm:min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-disabled" />
            <input value={search} onChange={e => setSearch(e.target.value)} className="w-full bg-surface-50 border-none rounded-lg py-2 pl-9 pr-3 text-xs font-medium text-text-primary focus:ring-1 focus:ring-linkedin-500/30" placeholder="Search posts..." />
          </div>
          <div className="flex items-center gap-0.5 p-0.5 bg-surface-50 rounded-lg overflow-x-auto hide-scrollbar w-full sm:w-auto">
            {['', 'draft', 'scheduled', 'posted'].map(s => (
              <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 rounded-md text-[11px] font-semibold transition-all ${filterStatus === s ? 'bg-white text-linkedin-600 shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}>
                {s ? s.charAt(0).toUpperCase() + s.slice(1) : 'All'}
              </button>
            ))}
          </div>
        </div>

        {/* Post Grid */}
        {loading ? (
          <div className="py-16 flex justify-center"><div className="w-8 h-8 border-3 border-linkedin-500 border-t-transparent rounded-full animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center"><FileText className="w-10 h-10 mx-auto mb-3 text-text-disabled" /><p className="text-sm font-medium text-text-secondary">No posts found.</p></div>
        ) : (
          <div className="space-y-8">
            {Object.entries(groupedPosts).sort((a,b) => new Date(b[0]) - new Date(a[0])).map(([month, postsInMonth]) => (
              <div key={month} className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-black/5" />
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-disabled flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" /> {month}</h3>
                  <div className="h-px flex-1 bg-black/5" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {postsInMonth.map((p) => {
                    const client = clients.find(c => c.id === p.client_id);
                    return (
                      <div key={p.id} className="group card p-0 bg-white border border-black/[0.06] hover:shadow-md transition-all duration-300 flex flex-col h-[240px] sm:h-[280px] overflow-hidden">
                        {/* Card Header */}
                        <div className="px-3 py-2 sm:px-4 sm:py-3 flex items-center justify-between border-b border-black/[0.04]">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-surface-100 flex items-center justify-center text-[10px] sm:text-xs font-bold text-white border border-black/5 overflow-hidden shrink-0" style={{ backgroundColor: client?.color || '#0a66c2' }}>
                              {client?.profile_picture_url ? <img src={`http://localhost:3001${client.profile_picture_url}`} className="w-full h-full object-cover" /> : p.client_name?.[0]}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-[11px] sm:text-xs font-semibold text-text-primary truncate">{p.client_name}</h4>
                              <p className="text-[9px] sm:text-[10px] text-text-disabled flex items-center gap-1 mt-0.5">
                                <Globe className="w-2.5 h-2.5" /> {p.scheduled_date ? format(new Date(p.scheduled_date), 'MMM d, yyyy') : 'No date'}
                              </p>
                            </div>
                          </div>
                          <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] sm:text-[9px] font-semibold ${STATUS_CONFIG[p.status]?.color}`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[p.status]?.dot}`} />
                            {STATUS_CONFIG[p.status]?.label}
                          </div>
                        </div>

                        {/* Card Body — fixed height, truncated */}
                        <div className="px-3 py-2 sm:px-4 sm:py-3 flex-1 overflow-hidden cursor-pointer" onClick={() => setPreviewPost(p)}>
                          <p className="text-xs sm:text-[13px] leading-snug sm:leading-relaxed text-[#191919] whitespace-pre-wrap line-clamp-3 sm:line-clamp-4">{truncateCaption(p.caption)}</p>
                          {p.caption && p.caption.length > 80 && (
                            <button className="text-[11px] sm:text-xs text-linkedin-600 font-semibold mt-1 hover:underline">...more</button>
                          )}
                          {p.tags?.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5 sm:mt-2">
                              {p.tags.map(t => (<span key={t.id} className="text-[9px] sm:text-[10px] font-medium px-1.5 py-0.5 rounded bg-surface-50 text-text-secondary">#{t.name}</span>))}
                            </div>
                          )}
                        </div>

                        {/* Card Media Preview */}
                        {p.media?.length > 0 && (
                          <div className={`mx-3 sm:mx-4 mb-2 grid gap-0.5 sm:gap-1 rounded-md sm:rounded-lg overflow-hidden ${p.media.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`} style={{height: '60px'}}>
                            {p.media.slice(0, 2).map((m, idx) => (
                              <div key={m.id} className="relative bg-surface-100 overflow-hidden cursor-pointer" onClick={() => setPreviewMedia(m)}>
                                {m.media_filename.match(/\.(mp4|webm|mov)$/i) 
                                  ? <video src={`http://localhost:3001${m.media_url}`} className="w-full h-full object-cover" /> 
                                  : <img src={`http://localhost:3001${m.media_url}`} className="w-full h-full object-cover" alt="" />}
                                {idx === 1 && p.media.length > 2 && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><span className="text-white font-bold text-sm">+{p.media.length - 2}</span></div>}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Card Footer */}
                        <div className="px-3 py-2 sm:px-4 sm:py-3 bg-surface-50 border-t border-black/[0.04] flex items-center justify-between shrink-0">
                          <div className="flex gap-1 sm:gap-2">
                            <button className="p-1 sm:p-1.5 rounded hover:bg-black/5 text-text-secondary transition-colors" title="Like"><svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5"/></svg></button>
                            <button className="p-1 sm:p-1.5 rounded hover:bg-black/5 text-text-secondary transition-colors" title="Comment"><svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg></button>
                            <button className="p-1 sm:p-1.5 rounded hover:bg-black/5 text-text-secondary transition-colors" title="Share"><Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /></button>
                          </div>
                          
                          <div className="flex gap-1 sm:gap-2 border-l border-black/10 pl-1 sm:pl-2">
                            {p.linkedin_post_url && <a href={p.linkedin_post_url.startsWith('http') ? p.linkedin_post_url : `https://${p.linkedin_post_url}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[9px] sm:text-[10px] font-semibold text-linkedin-600 hover:underline px-1 sm:px-2 py-1"><ExternalLink className="w-3 h-3 sm:w-3.5 sm:h-3.5"/> View</a>}
                            <button onClick={()=>handleEdit(p)} className="p-1 sm:p-1.5 rounded text-text-secondary hover:text-linkedin-600 hover:bg-linkedin-50" title="Edit"><Pencil className="w-3 h-3 sm:w-3.5 sm:h-3.5"/></button>
                            <button onClick={()=>setDeleteConfirm(p.id)} className="p-1 sm:p-1.5 rounded text-text-secondary hover:text-red-500 hover:bg-red-50" title="Delete"><Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5"/></button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===== CREATE / EDIT POST MODAL (LinkedIn-style) ===== */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit Post' : 'Create Post'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Author Row */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-linkedin-600 flex items-center justify-center text-white text-sm font-bold overflow-hidden" style={{ backgroundColor: clients.find(c=>c.id===form.client_id)?.color }}>
              {clients.find(c=>c.id===form.client_id)?.profile_picture_url 
                ? <img src={`http://localhost:3001${clients.find(c=>c.id===form.client_id).profile_picture_url}`} className="w-full h-full object-cover" /> 
                : <User className="w-4 h-4" />}
            </div>
            <div className="flex-1">
              <select value={form.client_id} onChange={e => setForm({...form, client_id: e.target.value})} className="bg-surface-50 border border-black/[0.06] rounded-lg px-3 py-1.5 text-xs font-semibold text-text-primary outline-none w-full" required>
                <option value="">Select client...</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>

          {/* Caption textarea */}
          <textarea 
            value={form.caption} 
            onChange={e => setForm({...form, caption: e.target.value})} 
            className="w-full text-sm border-none outline-none resize-none text-[#191919] min-h-[120px] font-normal leading-relaxed px-1 placeholder:text-text-disabled" 
            placeholder="What do you want to talk about?"
          />

          {/* Media thumbnails */}
          {(form.existing_media.length > 0 || form.new_media.length > 0) && (
            <div className="flex flex-wrap gap-2">
              {form.existing_media.map(m => (
                <div key={m.id} className="relative w-20 h-20 rounded-lg border overflow-hidden group">
                  {m.media_filename.match(/\.(mp4|webm|mov)$/i) ? <div className="w-full h-full bg-surface-100 flex items-center justify-center text-[8px] font-bold text-text-disabled">VIDEO</div> : <img src={`http://localhost:3001${m.media_url}`} className="w-full h-full object-cover" />}
                  <button type="button" onClick={() => setForm(prev => ({ ...prev, existing_media: prev.existing_media.filter(x => x.id !== m.id) }))} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-all"><X className="w-3 h-3" /></button>
                </div>
              ))}
              {form.new_media.map((file, idx) => (
                <div key={idx} className="relative w-20 h-20 rounded-lg border-dashed border-2 border-linkedin-500/30 overflow-hidden group bg-linkedin-50/30">
                  {file.type.startsWith('video/') ? <video src={file.preview} className="w-full h-full object-cover" /> : <img src={file.preview} className="w-full h-full object-cover" />}
                  <button type="button" onClick={() => removeNewMedia(idx)} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-all"><X className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          )}

          {/* Toolbar */}
          <div className="border-t border-black/[0.06] pt-3 space-y-3">
            <div className="flex items-center gap-1">
              <label className="p-2 cursor-pointer text-text-secondary hover:text-linkedin-500 hover:bg-linkedin-50 rounded-lg transition-all" title="Add photo/video">
                <ImagePlus className="w-4 h-4" />
                <input type="file" accept="image/*,video/*" multiple onChange={handleFileSelect} className="hidden"/>
              </label>
              <div className="flex items-center gap-2 ml-2">
                <Calendar className="w-4 h-4 text-text-secondary" />
                <input 
                  type="date" 
                  value={form.scheduled_date} 
                  onChange={e => setForm({...form, scheduled_date: e.target.value})} 
                  className="bg-surface-50 border border-black/[0.06] rounded-lg px-2 py-1 text-xs font-medium text-text-primary outline-none"
                />
              </div>
              {form.scheduled_date && (
                <button type="button" onClick={() => setForm({...form, scheduled_date: ''})} className="p-1 text-text-disabled hover:text-red-500 transition-all" title="Clear date">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* LinkedIn URL (optional) */}
            <div className="flex items-center gap-2">
              <ExternalLink className="w-4 h-4 text-text-disabled shrink-0" />
              <input 
                type="text" 
                value={form.linkedin_post_url} 
                onChange={e => setForm({...form, linkedin_post_url: e.target.value})} 
                className="flex-1 bg-surface-50 border border-black/[0.06] rounded-lg px-3 py-1.5 text-xs text-text-primary outline-none placeholder:text-text-disabled" 
                placeholder="LinkedIn post URL (optional)"
              />
            </div>

            {/* Footer actions */}
            <div className="flex items-center justify-between pt-2">
              <select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="bg-surface-50 border border-black/[0.06] rounded-lg px-3 py-1.5 text-xs font-medium text-text-primary outline-none">
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="posted">Posted</option>
              </select>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-50 rounded-lg transition-all">Cancel</button>
                <button type="submit" disabled={!form.client_id} className="bg-[#0a66c2] text-white px-5 py-1.5 rounded-full text-xs font-semibold transition-all disabled:opacity-40 hover:bg-[#004182]">
                  {editing ? 'Save' : 'Post'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* ===== FULL POST PREVIEW MODAL (LinkedIn-style) ===== */}
      <Modal isOpen={!!previewPost} onClose={() => setPreviewPost(null)} title="Post Preview" size="lg">
        {previewPost && (() => {
          const client = clients.find(c => c.id === previewPost.client_id);
          return (
            <div>
              {/* Author */}
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-surface-100 flex items-center justify-center text-xs font-bold text-white border border-black/5 overflow-hidden" style={{ backgroundColor: client?.color || '#0a66c2' }}>
                  {client?.profile_picture_url ? <img src={`http://localhost:3001${client.profile_picture_url}`} className="w-full h-full object-cover" /> : previewPost.client_name?.[0]}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-text-primary">{previewPost.client_name}</h4>
                  <p className="text-[11px] text-text-secondary flex items-center gap-1">
                    <Globe className="w-3 h-3" /> {previewPost.scheduled_date ? format(new Date(previewPost.scheduled_date), 'MMM d, yyyy • h:mm a') : 'Draft'}
                    <span className="mx-1">•</span>
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-semibold ${STATUS_CONFIG[previewPost.status]?.color}`}>
                      {STATUS_CONFIG[previewPost.status]?.label}
                    </span>
                  </p>
                </div>
              </div>

              {/* Full caption */}
              <div className="text-sm leading-relaxed text-[#191919] whitespace-pre-wrap mb-4">{previewPost.caption}</div>

              {/* Tags */}
              {previewPost.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {previewPost.tags.map(t => (<span key={t.id} className="text-[11px] font-medium text-linkedin-600">#{t.name}</span>))}
                </div>
              )}

              {/* Media */}
              {previewPost.media?.length > 0 && (
                <div className={`grid gap-1 rounded-lg overflow-hidden mb-4 ${previewPost.media.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {previewPost.media.map(m => (
                    <div key={m.id} className="relative group bg-surface-100 cursor-pointer" style={{height: previewPost.media.length === 1 ? '280px' : '160px'}}>
                      {m.media_filename.match(/\.(mp4|webm|mov)$/i) 
                        ? <video src={`http://localhost:3001${m.media_url}`} controls className="w-full h-full object-cover" /> 
                        : <img src={`http://localhost:3001${m.media_url}`} className="w-full h-full object-cover" alt="" />}
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                        <button onClick={() => { setPreviewPost(null); setPreviewMedia(m); }} className="p-2 bg-white/20 hover:bg-white/40 rounded-lg text-white backdrop-blur-sm"><Maximize2 className="w-4 h-4" /></button>
                        <button onClick={() => downloadMedia(m.media_url, m.media_filename)} className="p-2 bg-white/20 hover:bg-white/40 rounded-lg text-white backdrop-blur-sm"><Download className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* LinkedIn Link */}
              {previewPost.linkedin_post_url && (
                <a href={previewPost.linkedin_post_url.startsWith('http') ? previewPost.linkedin_post_url : `https://${previewPost.linkedin_post_url}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 p-2.5 rounded-lg bg-linkedin-50 border border-linkedin-100 hover:bg-linkedin-100 transition-colors text-xs font-semibold text-linkedin-700">
                  <Share2 className="w-3.5 h-3.5" /> View on LinkedIn
                  <ExternalLink className="w-3 h-3 ml-auto" />
                </a>
              )}

              {/* Actions */}
              <div className="flex gap-2 mt-4 pt-3 border-t border-black/[0.06]">
                <button onClick={() => { setPreviewPost(null); handleEdit(previewPost); }} className="flex-1 py-2 bg-surface-50 rounded-lg text-xs font-semibold text-text-primary hover:bg-surface-100 transition-all flex items-center justify-center gap-1.5"><Pencil className="w-3.5 h-3.5" /> Edit Post</button>
                <button onClick={() => { setPreviewPost(null); setDeleteConfirm(previewPost.id); }} className="py-2 px-4 bg-red-50 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-100 transition-all flex items-center gap-1.5"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* ===== MEDIA PREVIEW MODAL ===== */}
      <Modal isOpen={!!previewMedia} onClose={() => setPreviewMedia(null)} title="Media Preview" size="xl">
        <div className="flex flex-col items-center">
          <div className="w-full bg-black rounded-lg overflow-hidden aspect-video flex items-center justify-center">
            {previewMedia?.media_filename.match(/\.(mp4|webm|mov)$/i) 
              ? <video src={`http://localhost:3001${previewMedia.media_url}`} controls autoPlay className="max-w-full max-h-full" /> 
              : <img src={`http://localhost:3001${previewMedia?.media_url}`} className="max-w-full max-h-full object-contain" alt="" />}
          </div>
          <div className="mt-4 flex gap-2 w-full">
            <button onClick={() => downloadMedia(previewMedia.media_url, previewMedia.media_filename)} className="flex-1 bg-[#191919] text-white py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 hover:bg-black transition-all"><Download className="w-4 h-4" /> Download Original</button>
            <button onClick={() => setPreviewMedia(null)} className="px-4 py-2.5 bg-surface-50 text-text-secondary rounded-lg text-xs font-semibold">Close</button>
          </div>
        </div>
      </Modal>

      {/* ===== DELETE CONFIRM MODAL ===== */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Post" size="sm">
        <div className="text-center py-2">
          <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4"><AlertCircle className="w-6 h-6 text-red-500" /></div>
          <h3 className="text-base font-semibold text-text-primary">Delete this post?</h3>
          <p className="text-xs text-text-secondary mt-1">This action cannot be undone.</p>
          <div className="flex gap-2 mt-6">
            <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-2 text-xs font-semibold text-text-secondary bg-surface-50 rounded-lg hover:bg-surface-100 transition-all">Cancel</button>
            <button onClick={executeDelete} className="flex-1 bg-red-500 text-white py-2 rounded-lg text-xs font-semibold hover:bg-red-600 transition-all">Delete</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
