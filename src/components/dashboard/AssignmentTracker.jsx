import { useState, useEffect } from 'react';
import { Calendar, Plus, Loader2, Bell, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import DashboardSection, { SectionHeader } from '../common/DashboardSection';
import Modal from '../common/Modal';
import { useNavigate } from 'react-router-dom';
import { getDaysRemaining, getAssignmentBadge, getDayName } from '../../utils/helpers';
import { useNotifications } from '../../hooks/useNotifications';
import toast from 'react-hot-toast';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export default function AssignmentTracker() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();
  const [assignments, setAssignments] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timetableModal, setTimetableModal] = useState(false);
  const [assignForm, setAssignForm] = useState({ title: '', subject: '', due_date: '' });
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [assignLoading, setAssignLoading] = useState(false);
  const [ttSaving, setTtSaving] = useState(false);
  const [countdown, setCountdown] = useState('');
  const [timetableForm, setTimetableForm] = useState(
    DAYS.reduce((acc, d) => ({ ...acc, [d]: [{ subject: '', start_time: '', end_time: '' }] }), {})
  );

  useEffect(() => { if (user) { fetchAssignments(); fetchSchedule(); } }, [user]);

  useEffect(() => {
    const today = getDayName();
    const todayClasses = (schedules || [])
      .filter(s => s && s.day_of_week === today)
      .sort((a, b) => (a?.start_time || '').localeCompare(b?.start_time || ''));
    if (!todayClasses.length) return;
    const now = new Date();
    const upcoming = todayClasses.find(s => {
      const startTime = s?.start_time || '00:00';
      const [h, m] = startTime.split(':');
      const t = new Date(); t.setHours(+h, +m, 0, 0);
      return t > now;
    });
    if (!upcoming) return;
    const iv = setInterval(() => {
      const n = new Date();
      const startTime = upcoming?.start_time || '00:00';
      const [h, m] = startTime.split(':');
      const t = new Date(); t.setHours(+h, +m, 0, 0);
      const diff = Math.max(0, t - n);
      setCountdown(`${Math.floor(diff / 60000)}m ${Math.floor((diff % 60000) / 1000)}s`);
    }, 1000);
    return () => clearInterval(iv);
  }, [schedules]);

  async function fetchAssignments() {
    const { data } = await supabase.from('assignments').select('*').eq('user_id', user.id).order('due_date');
    if (data) setAssignments(data);
    setLoading(false);
  }

  async function fetchSchedule() {
    const { data } = await supabase.from('schedules').select('*').eq('user_id', user.id);
    if (data) setSchedules(data);
  }

  async function addAssignment() {
    if (!assignForm.title || !assignForm.subject || !assignForm.due_date) { toast.error('Fill all fields'); return; }
    setAssignLoading(true);
    await supabase.from('assignments').insert({ ...assignForm, user_id: user.id, status: 'pending' });
    toast.success('Assignment added!');
    await fetchAssignments();
    setShowAssignForm(false);
    setAssignForm({ title: '', subject: '', due_date: '' });
    setAssignLoading(false);
  }

  async function toggleDone(a) {
    const s = a.status === 'done' ? 'pending' : 'done';
    await supabase.from('assignments').update({ status: s }).eq('id', a.id);
    setAssignments(prev => prev.map(x => x.id === a.id ? { ...x, status: s } : x));
  }

  async function deleteAssignment(id) {
    await supabase.from('assignments').delete().eq('id', id);
    setAssignments(prev => prev.filter(a => a.id !== id));
    toast.success('Assignment deleted!');
  }

  async function saveTimetable() {
    setTtSaving(true);
    await supabase.from('schedules').delete().eq('user_id', user.id);
    const rows = [];
    DAYS.forEach(day => {
      timetableForm[day].forEach(p => {
        if (p.subject && p.start_time && p.end_time)
          rows.push({ user_id: user.id, day_of_week: day, subject: p.subject, start_time: p.start_time, end_time: p.end_time });
      });
    });
    if (rows.length) await supabase.from('schedules').insert(rows);
    await fetchSchedule();
    setTimetableModal(false);
    toast.success('Timetable saved!');
    setTtSaving(false);
  }

  const today = getDayName();
  const todayClasses = (schedules || [])
    .filter(s => s && s.day_of_week === today)
    .sort((a, b) => (a?.start_time || '').localeCompare(b?.start_time || ''));
  const nowStr = new Date().toTimeString().slice(0, 5);
  const pending = (assignments || []).filter(a => a && a.status !== 'done').length;
  const overdue = (assignments || []).filter(a => a && a.status !== 'done' && getDaysRemaining(a.due_date) < 0).length;

  const inputCls = 'w-full px-3 py-2 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal';

  return (
    <>
      <DashboardSection id="schedule">
        <SectionHeader
          icon={Calendar}
          title="My schedule"
          subtitle="Assignments, classes, and reminders"
          iconColor="text-teal-500 dark:text-teal-400"
        />

        {/* Assignments */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">📋 Assignments</h4>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400">{pending} pending · <span className="text-red-500">{overdue} overdue</span></span>
              <button onClick={() => setShowAssignForm(v => !v)} className="text-xs text-dark-teal dark:text-muted-blue font-medium flex items-center gap-1 hover:underline">
                <Plus className="w-3 h-3" /> Add
              </button>
            </div>
          </div>
          {showAssignForm && (
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 mb-3 space-y-2">
              <input className={inputCls} placeholder="Title" value={assignForm.title} onChange={e => setAssignForm(p => ({ ...p, title: e.target.value }))} />
              <input className={inputCls} placeholder="Subject" value={assignForm.subject} onChange={e => setAssignForm(p => ({ ...p, subject: e.target.value }))} />
              <input type="date" className={inputCls} value={assignForm.due_date} onChange={e => setAssignForm(p => ({ ...p, due_date: e.target.value }))} />
              <button onClick={addAssignment} disabled={assignLoading} className="w-full bg-dark-teal text-white text-sm py-2 rounded-lg flex items-center justify-center gap-1.5 font-medium">
                {assignLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
              </button>
            </div>
          )}
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {assignments.length === 0 && <p className="text-xs text-gray-400 italic">No assignments yet</p>}
            {assignments.map(a => (
              <div key={a.id} className={`flex items-center gap-3 p-2.5 rounded-lg border-l-4 ${getDaysRemaining(a.due_date) < 0 && a.status !== 'done' ? 'border-red-400 bg-red-50 dark:bg-red-900/10' : getDaysRemaining(a.due_date) <= 2 && a.status !== 'done' ? 'border-yellow-400 bg-yellow-50 dark:bg-yellow-900/10' : a.status === 'done' ? 'border-green-400 bg-green-50 dark:bg-green-900/10' : 'border-blue-400 bg-blue-50 dark:bg-blue-900/10'}`}>
                <input type="checkbox" checked={a.status === 'done'} onChange={() => toggleDone(a)} className="accent-dark-teal flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${a.status === 'done' ? 'line-through text-gray-400' : 'text-gray-800 dark:text-gray-200'}`}>{a.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{a.subject}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full flex-shrink-0 ${getAssignmentBadge(a.due_date, a.status)}`}>
                    {a.status === 'done' ? 'Done' : getDaysRemaining(a.due_date) < 0 ? 'Late' : `${getDaysRemaining(a.due_date)}d`}
                  </span>
                  <button onClick={() => deleteAssignment(a.id)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Timetable */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">⏰ Today's Classes</h4>
            <button onClick={() => setTimetableModal(true)} className="text-xs text-dark-teal dark:text-muted-blue hover:underline font-medium">Set Up</button>
          </div>
          {countdown && <p className="text-xs text-dark-teal dark:text-muted-blue font-semibold mb-2">⏱ Next class in: {countdown}</p>}
          {todayClasses.length === 0 ? (
            <p className="text-xs text-gray-400 italic">No classes set for today</p>
          ) : (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {todayClasses.map((c, i) => {
                const isCurrent = nowStr >= c.start_time && nowStr <= c.end_time;
                return (
                  <div key={i} className={`flex-shrink-0 px-3 py-2 rounded-xl text-xs font-semibold ${isCurrent ? 'bg-dark-teal text-white shadow-md' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}>
                    <p>{c.subject}</p>
                    <p className="opacity-75">{c.start_time}–{c.end_time}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Notifications badge */}
        <div className="flex items-center justify-between pt-4 mt-4 border-t border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-dark-teal" />
            <span className="text-sm text-gray-700 dark:text-gray-300">Notifications</span>
            {unreadCount > 0 && <span className="w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">{unreadCount}</span>}
          </div>
          <button onClick={() => navigate('/notifications')} className="text-xs text-dark-teal dark:text-muted-blue hover:underline font-medium">View All</button>
        </div>
      </DashboardSection>

      <Modal isOpen={timetableModal} onClose={() => setTimetableModal(false)} title="Set Up Timetable" size="lg">
        <div className="space-y-5">
          {DAYS.map(day => (
            <div key={day}>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">{day}</h4>
                <button onClick={() => setTimetableForm(p => ({ ...p, [day]: [...p[day], { subject: '', start_time: '', end_time: '' }] }))} className="text-xs text-dark-teal dark:text-muted-blue hover:underline font-medium flex items-center gap-1">
                  <Plus className="w-3 h-3" /> Add Period
                </button>
              </div>
              <div className="space-y-2">
                {timetableForm[day].map((period, i) => (
                  <div key={i} className="grid grid-cols-3 gap-2">
                    <input className="px-2 py-1.5 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-1 focus:ring-dark-teal" placeholder="Subject" value={period.subject} onChange={e => setTimetableForm(p => ({ ...p, [day]: p[day].map((x, idx) => idx === i ? { ...x, subject: e.target.value } : x) }))} />
                    <input type="time" className="px-2 py-1.5 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-1 focus:ring-dark-teal" value={period.start_time} onChange={e => setTimetableForm(p => ({ ...p, [day]: p[day].map((x, idx) => idx === i ? { ...x, start_time: e.target.value } : x) }))} />
                    <input type="time" className="px-2 py-1.5 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-1 focus:ring-dark-teal" value={period.end_time} onChange={e => setTimetableForm(p => ({ ...p, [day]: p[day].map((x, idx) => idx === i ? { ...x, end_time: e.target.value } : x) }))} />
                  </div>
                ))}
              </div>
            </div>
          ))}
          <button onClick={saveTimetable} disabled={ttSaving} className="w-full bg-dark-teal hover:bg-muted-blue text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2">
            {ttSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Timetable'}
          </button>
        </div>
      </Modal>
    </>
  );
}
