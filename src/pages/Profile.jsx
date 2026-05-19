import { useState, useEffect, useRef } from 'react';
import { User, Settings, Camera, Loader2, Eye, EyeOff, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Navbar from '../components/common/Navbar';
import Modal from '../components/common/Modal';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const LEARNING_STYLES = ['Visual', 'Reading', 'Practice-based'];

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();
  const { theme, changeTheme } = useTheme();
  const navigate = useNavigate();
  const [tab, setTab] = useState('profile');
  const [form, setForm] = useState({ full_name: '', learning_style: '', academic_goals: '', department: '', year: '' });
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState('');
  const fileRef = useRef(null);

  // Settings
  const [newPassword, setNewPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState(() => {
    try { return JSON.parse(localStorage.getItem('notification_prefs') || '{}'); }
    catch { return {}; }
  });

  // Learning schedule
  const [scheduleItems, setScheduleItems] = useState([]);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [newTopic, setNewTopic] = useState({ subject: '', topic: '', scheduled_date: '', scheduled_time: '' });
  const [addingTopic, setAddingTopic] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        learning_style: profile.learning_style || '',
        academic_goals: profile.academic_goals || '',
        department: profile.department || '',
        year: profile.year || '',
      });
    }
    if (profile?.avatar_url) {
      const { data } = supabase.storage.from('avatars').getPublicUrl(profile.avatar_url);
      setAvatarUrl(data.publicUrl);
    }
  }, [profile]);

  useEffect(() => {
    if (user) fetchSchedule();
  }, [user]);

  async function fetchSchedule() {
    const { data } = await supabase.from('learning_schedule').select('*').eq('user_id', user.id).order('scheduled_date');
    if (data) setScheduleItems(data);
    setScheduleLoading(false);
  }

  async function handleAvatarUpload(e) {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadProgress(0);
    const path = `${user.id}/avatar.${file.name.split('.').pop()}`;
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (error) { toast.error('Upload failed'); setUploadProgress(null); return; }
    await supabase.from('profiles').update({ avatar_url: path }).eq('id', user.id);
    const { data } = supabase.storage.from('avatars').getPublicUrl(path);
    setAvatarUrl(data.publicUrl);
    setUploadProgress(100);
    await refreshProfile();
    toast.success('Avatar updated!');
    setTimeout(() => setUploadProgress(null), 1500);
  }

  async function saveProfile() {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').update(form).eq('id', user.id);
    if (!error) { await refreshProfile(); toast.success('Profile saved! ✨'); }
    else toast.error('Failed to save profile');
    setSaving(false);
  }

  async function changePassword() {
    if (newPassword.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setPwdLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (!error) { toast.success('Password updated!'); setNewPassword(''); }
    else toast.error(error.message);
    setPwdLoading(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate('/auth');
  }

  async function deleteAccount() {
    toast.error('Account deletion requires admin action. Contact support.');
    setDeleteModal(false);
  }

  function saveNotifPref(key, val) {
    const prefs = { ...notifPrefs, [key]: val };
    setNotifPrefs(prefs);
    localStorage.setItem('notification_prefs', JSON.stringify(prefs));
  }

  async function deleteScheduleItem(id) {
    await supabase.from('learning_schedule').delete().eq('id', id);
    setScheduleItems(prev => prev.filter(s => s.id !== id));
    toast.success('Removed');
  }

  async function addScheduleItem() {
    if (!newTopic.subject || !newTopic.topic) { toast.error('Fill subject and topic'); return; }
    setAddingTopic(true);
    const { data } = await supabase.from('learning_schedule').insert({ ...newTopic, user_id: user.id, is_completed: false }).select().single();
    if (data) setScheduleItems(prev => [...prev, data]);
    setNewTopic({ subject: '', topic: '', scheduled_date: '', scheduled_time: '' });
    setAddingTopic(false);
    toast.success('Schedule added!');
  }

  const inputCls = 'w-full px-4 py-3 text-sm rounded-xl border border-gray-200 dark:border-muted-blue bg-white dark:bg-dark-gray text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal';

  return (
    <div className="min-h-screen bg-white dark:bg-very-dark-blue">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-dark-gray dark:text-white mb-6">Account</h1>

        {/* Tab switcher */}
        <div className="flex gap-2 mb-6 bg-white dark:bg-dark-gray p-1 rounded-xl shadow-sm border border-gray-200 dark:border-muted-blue w-fit">
          {[{ id: 'profile', icon: User, label: 'Profile' }, { id: 'settings', icon: Settings, label: 'Settings' }].map(({ id, icon: Icon, label }) => (
            <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${tab === id ? 'bg-dark-teal text-white shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-dark-gray/50'}`}>
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>

        {tab === 'profile' && (
          <div className="bg-white dark:bg-dark-gray rounded-2xl shadow-md p-6 space-y-6">
            {/* Avatar */}
            <div className="flex items-center gap-5">
              <div className="relative">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="avatar" className="w-20 h-20 rounded-2xl object-cover shadow-md" />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-muted-blue/20 dark:bg-muted-blue/30 flex items-center justify-center shadow-md">
                    <span className="text-2xl font-bold text-dark-teal dark:text-muted-blue">
                      {profile?.full_name?.[0]?.toUpperCase() || 'U'}
                    </span>
                  </div>
                )}
                <button onClick={() => fileRef.current?.click()} className="absolute -bottom-1 -right-1 w-7 h-7 bg-dark-teal hover:bg-opacity-80 text-white rounded-lg flex items-center justify-center shadow-sm transition-colors">
                  <Camera className="w-3.5 h-3.5" />
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
              </div>
              <div>
                <h3 className="font-semibold text-dark-gray dark:text-white">{profile?.full_name || 'User'}</h3>
                <p className="text-sm text-muted-blue dark:text-muted-blue/70">{user?.email}</p>
                <span className="inline-block mt-1 px-2 py-0.5 bg-muted-blue/20 dark:bg-muted-blue/30 text-dark-teal dark:text-muted-blue text-xs font-semibold rounded-full capitalize">{profile?.education_type}</span>
              </div>
            </div>
            {uploadProgress !== null && (
              <div className="w-full bg-gray-100 dark:bg-muted-blue/30 rounded-full h-1.5">
                <div className="bg-dark-teal h-1.5 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} />
              </div>
            )}

            {/* Form fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Full Name</label>
                <input className={inputCls} value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Email</label>
                <input className={`${inputCls} opacity-60 cursor-not-allowed`} value={user?.email || ''} readOnly />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Education Type</label>
                <input className={`${inputCls} opacity-60 cursor-not-allowed capitalize`} value={profile?.education_type || ''} readOnly />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Department / School</label>
                <input className={inputCls} placeholder="e.g., Engineering / St. Mary's High School" value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Year / Grade</label>
                <input className={inputCls} placeholder="e.g., 3rd Year / Grade 10" value={form.year} onChange={e => setForm(p => ({ ...p, year: e.target.value }))} />
              </div>
            </div>

            {/* Learning style */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Learning Style</label>
              <div className="flex flex-wrap gap-3">
                {LEARNING_STYLES.map(style => (
                  <label key={style} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="learning_style" value={style} checked={form.learning_style === style} onChange={() => setForm(p => ({ ...p, learning_style: style }))} className="accent-dark-teal" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{style}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Academic Goals */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Academic Goals</label>
              <textarea rows={3} className={`${inputCls} resize-none`} placeholder="Describe your academic goals..." value={form.academic_goals} onChange={e => setForm(p => ({ ...p, academic_goals: e.target.value }))} />
            </div>

            <button onClick={saveProfile} disabled={saving} className="w-full bg-dark-teal hover:bg-opacity-80 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Profile'}
            </button>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-5">
            {/* Appearance */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6">
              <h3 className="text-base font-semibold text-dark-gray dark:text-white mb-4">🎨 Appearance</h3>
              <div className="flex gap-3">
                {[{ val: 'light', label: '☀️ Light' }, { val: 'dark', label: '🌙 Dark' }, { val: 'system', label: '🖥 System' }].map(({ val, label }) => (
                  <button key={val} onClick={() => changeTheme(val)} className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${theme === val ? 'border-dark-teal bg-muted-blue/20 dark:bg-muted-blue/30 text-dark-teal dark:text-muted-blue' : 'border-gray-200 dark:border-muted-blue text-gray-600 dark:text-gray-400 hover:border-gray-300'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Notifications */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6">
              <h3 className="text-base font-semibold text-dark-gray dark:text-white mb-4">🔔 Notifications</h3>
              <div className="space-y-3">
                {[
                  { key: 'exam_reminders', label: 'Exam reminders' },
                  { key: 'daily_learning', label: 'Daily learning alerts' },
                  { key: 'assignment_deadlines', label: 'Assignment deadline alerts' },
                  { key: 'wellness_checkin', label: 'Wellness check-in reminders' },
                ].map(({ key, label }) => (
                  <div key={key} className="flex items-center justify-between py-2">
                    <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
                    <button
                      onClick={() => saveNotifPref(key, !notifPrefs[key])}
                      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${notifPrefs[key] ? 'bg-dark-teal' : 'bg-gray-300 dark:bg-gray-600'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${notifPrefs[key] ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Learning Schedule */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6">
              <h3 className="text-base font-semibold text-dark-gray dark:text-white mb-4">📚 Learning Schedule</h3>
              {scheduleLoading ? (
                <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-10 bg-gray-100 dark:bg-muted-blue/30 rounded-lg animate-pulse" />)}</div>
              ) : (
                <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
                  {scheduleItems.length === 0 && <p className="text-sm text-muted-blue italic">No schedule items yet</p>}
                  {scheduleItems.map(s => (
                    <div key={s.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-dark-gray/50 rounded-xl">
                      <div>
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{s.topic}</p>
                        <p className="text-xs text-muted-blue dark:text-muted-blue/70">{s.subject} · {s.scheduled_date}</p>
                      </div>
                      <button onClick={() => deleteScheduleItem(s.id)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <input className="col-span-2 px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-muted-blue bg-white dark:bg-dark-gray text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal" placeholder="Subject" value={newTopic.subject} onChange={e => setNewTopic(p => ({ ...p, subject: e.target.value }))} />
                <input className="col-span-2 px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-muted-blue bg-white dark:bg-dark-gray text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal" placeholder="Topic" value={newTopic.topic} onChange={e => setNewTopic(p => ({ ...p, topic: e.target.value }))} />
                <input type="date" className="px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-muted-blue bg-white dark:bg-dark-gray text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal" value={newTopic.scheduled_date} onChange={e => setNewTopic(p => ({ ...p, scheduled_date: e.target.value }))} />
                <input type="time" className="px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-muted-blue bg-white dark:bg-dark-gray text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal" value={newTopic.scheduled_time} onChange={e => setNewTopic(p => ({ ...p, scheduled_time: e.target.value }))} />
              </div>
              <button onClick={addScheduleItem} disabled={addingTopic} className="w-full mt-3 bg-dark-teal text-white text-sm py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2">
                {addingTopic ? <Loader2 className="w-4 h-4 animate-spin" /> : '+ Add Topic'}
              </button>
            </div>

            {/* Account */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6">
              <h3 className="text-base font-semibold text-dark-gray dark:text-white mb-4">🔐 Account</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Change Password</label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        type={showPwd ? 'text' : 'password'}
                        className={`${inputCls} pr-10`}
                        placeholder="New password"
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                      />
                      <button onClick={() => setShowPwd(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                        {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <button onClick={changePassword} disabled={pwdLoading} className="px-4 py-2.5 bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900 rounded-xl text-sm font-semibold hover:bg-gray-700 dark:hover:bg-gray-300 transition-colors flex items-center gap-2">
                      {pwdLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-gray-200 dark:border-muted-blue">
                  <button onClick={signOut} className="flex-1 py-2.5 rounded-xl border-2 border-gray-300 dark:border-muted-blue text-gray-700 dark:text-gray-300 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-dark-gray/50 transition-colors">
                    Sign Out
                  </button>
                  <button onClick={() => setDeleteModal(true)} className="flex-1 py-2.5 rounded-xl border-2 border-red-300 text-red-600 text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex items-center justify-center gap-2">
                    <Trash2 className="w-4 h-4" /> Delete Account
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Delete confirmation modal */}
      <Modal isOpen={deleteModal} onClose={() => setDeleteModal(false)} title="Delete Account" size="sm">
        <div className="text-center">
          <div className="w-14 h-14 bg-red-100 dark:bg-red-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Trash2 className="w-7 h-7 text-red-600 dark:text-red-400" />
          </div>
          <h3 className="text-lg font-semibold text-dark-gray dark:text-white mb-2">Are you sure?</h3>
          <p className="text-muted-blue dark:text-muted-blue/70 text-sm mb-6">This action cannot be undone. All your data will be permanently deleted.</p>
          <div className="flex gap-3">
            <button onClick={() => setDeleteModal(false)} className="flex-1 py-2.5 border border-gray-300 dark:border-muted-blue rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-dark-gray/50">
              Cancel
            </button>
            <button onClick={deleteAccount} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold">
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
