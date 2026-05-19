import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { callGroq } from '../../lib/groqClient';
import DashboardSection, { SectionHeader } from '../common/DashboardSection';
import { getDaysRemaining, getExamBadgeColor, getToday } from '../../utils/helpers';
import toast from 'react-hot-toast';

export default function PersonalizedLearningCard() {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [schedule, setSchedule] = useState(null);
  const [rankedTopics, setRankedTopics] = useState({});
  const [checkedTopics, setCheckedTopics] = useState({});
  const [topicInput, setTopicInput] = useState('');
  const [rankingFor, setRankingFor] = useState(null);
  const [rankLoading, setRankLoading] = useState(false);
  const [streak, setStreak] = useState(0);

  // Exam form
  const [showExamForm, setShowExamForm] = useState(false);
  const [examForm, setExamForm] = useState({ exam_name: '', subject: '', exam_date: '' });
  const [examLoading, setExamLoading] = useState(false);

  // Learning schedule form
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [schedForm, setSchedForm] = useState({ subject: '', topic: '', scheduled_date: getToday(), scheduled_time: '09:00' });
  const [schedLoading, setSchedLoading] = useState(false);

  useEffect(() => { if (user) { fetchExams(); fetchTodaySchedule(); fetchStreak(); } }, [user]);

  async function fetchExams() {
    const { data } = await supabase.from('exams').select('*').eq('user_id', user.id).order('exam_date');
    if (data) setExams(data);
  }

  async function fetchTodaySchedule() {
    const today = getToday();
    const { data } = await supabase.from('learning_schedule').select('*').eq('user_id', user.id).eq('scheduled_date', today).maybeSingle();
    if (data) setSchedule(data);
  }

  async function fetchStreak() {
    const { data } = await supabase.from('learning_schedule').select('scheduled_date, is_completed').eq('user_id', user.id).eq('is_completed', true).order('scheduled_date', { ascending: false });
    if (!data) return;
    let count = 0;
    const today = new Date();
    for (let i = 0; i < data.length; i++) {
      const d = new Date(data[i].scheduled_date);
      const diff = Math.floor((today - d) / 86400000);
      if (diff === i) count++;
      else break;
    }
    setStreak(count);
  }

  async function addExam() {
    if (!examForm.exam_name || !examForm.subject || !examForm.exam_date) { toast.error('Fill all exam fields'); return; }
    setExamLoading(true);
    const { error } = await supabase.from('exams').insert({ ...examForm, user_id: user.id, topics: [] });
    if (!error) { toast.success('Exam added!'); await fetchExams(); setShowExamForm(false); setExamForm({ exam_name: '', subject: '', exam_date: '' }); }
    else toast.error('Failed to add exam');
    setExamLoading(false);
  }

  async function deleteExam(examId) {
    const { error } = await supabase.from('exams').delete().eq('id', examId);
    if (!error) { toast.success('Exam deleted!'); await fetchExams(); }
    else toast.error('Failed to delete exam');
  }

  async function rankTopics(exam) {
    if (!topicInput.trim()) { toast.error('Enter topics first'); return; }
    setRankLoading(true);
    setRankingFor(exam.id);
    try {
      const result = await callGroq(
        [{ role: 'user', content: `Given these topics: ${topicInput}, rank them by importance for a school exam. Return a numbered list only.` }],
        'You are a study assistant. Return only a numbered list, no other text.',
        512
      );
      const lines = result.split('\n').filter(l => l.trim());
      setRankedTopics(prev => ({ ...prev, [exam.id]: lines }));
      setCheckedTopics(prev => ({ ...prev, [exam.id]: lines.map(() => false) }));
      // Update topics in DB
      const topics = topicInput.split(',').map(t => t.trim()).filter(Boolean);
      await supabase.from('exams').update({ topics }).eq('id', exam.id);
    } catch (err) {
      toast.error('Failed to rank topics');
    }
    setRankLoading(false);
  }

  async function addSchedule() {
    if (!schedForm.subject || !schedForm.topic) { toast.error('Fill all fields'); return; }
    setSchedLoading(true);
    const { error } = await supabase.from('learning_schedule').insert({ ...schedForm, user_id: user.id, is_completed: false });
    if (!error) { toast.success('Schedule added!'); await fetchTodaySchedule(); setShowScheduleForm(false); }
    else toast.error('Failed to add schedule');
    setSchedLoading(false);
  }

  async function markComplete(id) {
    await supabase.from('learning_schedule').update({ is_completed: true }).eq('id', id);
    setSchedule(prev => prev ? { ...prev, is_completed: true } : prev);
    await fetchStreak();
    toast.success('Marked complete! 🎉');
  }

  return (
    <DashboardSection id="personalized-learning">
      <SectionHeader
        title="Personalized Learning"
        subtitle="Exams, topics, and your daily study plan"
      />

      {/* Exam Reminders */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold text-dark-teal dark:text-muted-blue bg-muted-blue/20 dark:bg-muted-blue/30 px-3 py-1.5 rounded-lg">📅 Exam Reminders</h4>
          <button onClick={() => setShowExamForm(v => !v)} className="text-xs text-dark-teal dark:text-muted-blue hover:underline font-medium">
            Add
          </button>
        </div>
        {showExamForm && (
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 mb-3 space-y-2">
            <input className="w-full px-3 py-2 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal" placeholder="Exam name" value={examForm.exam_name} onChange={e => setExamForm(p => ({ ...p, exam_name: e.target.value }))} />
            <input className="w-full px-3 py-2 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal" placeholder="Subject" value={examForm.subject} onChange={e => setExamForm(p => ({ ...p, subject: e.target.value }))} />
            <input type="date" className="w-full px-3 py-2 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal" value={examForm.exam_date} onChange={e => setExamForm(p => ({ ...p, exam_date: e.target.value }))} />
            <button onClick={addExam} disabled={examLoading} className="w-full bg-dark-teal hover:bg-muted-blue text-white text-sm py-2 rounded-lg flex items-center justify-center font-medium">
              {examLoading ? 'Saving...' : 'Save Exam'}
            </button>
          </div>
        )}
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {exams.length === 0 && <p className="text-xs text-gray-400 dark:text-gray-500 italic">No exams added yet</p>}
          {exams.map(exam => {
            const days = getDaysRemaining(exam.exam_date);
            return (
              <div key={exam.id} className="flex items-center justify-between py-2.5 border-b border-gray-100 dark:border-gray-800 last:border-0">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{exam.exam_name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{exam.subject}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full ${getExamBadgeColor(days)}`}>
                    {days === 0 ? 'Today!' : days < 0 ? 'Past' : `${days}d`}
                  </span>
                  <button onClick={() => deleteExam(exam.id)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors text-xs font-semibold">
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Important Topics */}
      {exams.length > 0 && (
        <div className="mb-8">
          <h4 className="text-sm font-semibold text-dark-teal dark:text-muted-blue bg-muted-blue/20 dark:bg-muted-blue/30 px-3 py-1.5 rounded-lg mb-2">🎯 Rank Topics by Importance</h4>
          {exams.slice(0, 1).map(exam => (
            <div key={exam.id}>
              <div className="flex gap-2 mb-2">
                <input
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal"
                  placeholder="Topics (comma separated)"
                  value={topicInput}
                  onChange={e => setTopicInput(e.target.value)}
                />
                <button onClick={() => rankTopics(exam)} disabled={rankLoading} className="px-3 py-2 bg-muted-blue hover:bg-dark-teal text-white text-xs font-semibold rounded-lg">
                  {rankLoading ? 'Ranking...' : 'Rank'}
                </button>
              </div>
              {rankedTopics[exam.id] && (
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {rankedTopics[exam.id].map((topic, i) => {
                    const isChecked = checkedTopics[exam.id]?.[i] || false;
                    if (isChecked) return null; // Hide completed topics
                    return (
                      <label key={i} className="flex items-center gap-2 cursor-pointer text-xs text-gray-700 dark:text-gray-300">
                        <input type="checkbox" checked={isChecked} onChange={e => setCheckedTopics(prev => ({ ...prev, [exam.id]: prev[exam.id].map((v, idx) => idx === i ? e.target.checked : v) }))} className="accent-dark-teal" />
                        <span>{topic}</span>
                      </label>
                    );
                  })}
                  {rankedTopics[exam.id].every((_, i) => checkedTopics[exam.id]?.[i]) && (
                    <p className="text-xs text-green-600 dark:text-green-400 font-semibold">✓ All topics completed!</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Daily Schedule */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-semibold text-dark-teal dark:text-muted-blue bg-muted-blue/20 dark:bg-muted-blue/30 px-3 py-1.5 rounded-lg">📚 Learn One Thing a Day</h4>
          <button onClick={() => setShowScheduleForm(v => !v)} className="text-xs text-dark-teal dark:text-muted-blue hover:underline font-medium">
            Add
          </button>
        </div>
        {showScheduleForm && (
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 mb-3 space-y-2">
            <input className="w-full px-3 py-2 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal" placeholder="Subject" value={schedForm.subject} onChange={e => setSchedForm(p => ({ ...p, subject: e.target.value }))} />
            <input className="w-full px-3 py-2 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal" placeholder="Topic" value={schedForm.topic} onChange={e => setSchedForm(p => ({ ...p, topic: e.target.value }))} />
            <input type="date" className="w-full px-3 py-2 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal" value={schedForm.scheduled_date} onChange={e => setSchedForm(p => ({ ...p, scheduled_date: e.target.value }))} />
            <input type="time" className="w-full px-3 py-2 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal" value={schedForm.scheduled_time} onChange={e => setSchedForm(p => ({ ...p, scheduled_time: e.target.value }))} />
            <button onClick={addSchedule} disabled={schedLoading} className="w-full bg-dark-teal text-white text-sm py-2 rounded-lg flex items-center justify-center font-medium">
              {schedLoading ? 'Saving...' : 'Save Schedule'}
            </button>
          </div>
        )}
        {schedule ? (
          <div className={`p-3 rounded-xl border-l-4 ${schedule.is_completed ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 'border-dark-teal bg-dark-teal/10 dark:bg-muted-blue/20'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{schedule.topic}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{schedule.subject} · {schedule.scheduled_time}</p>
              </div>
              {!schedule.is_completed && (
                <button onClick={() => markComplete(schedule.id)} className="text-xs px-2.5 py-1.5 bg-dark-teal text-white rounded-lg hover:bg-muted-blue">Done</button>
              )}
              {schedule.is_completed && <span className="text-xs text-green-600 dark:text-green-400 font-semibold">✓ Complete</span>}
            </div>
          </div>
        ) : (
          <p className="text-xs text-gray-400 dark:text-gray-500 italic">No topic scheduled for today</p>
        )}
        {streak > 0 && (
          <p className="text-xs text-orange-500 font-semibold mt-2">🔥 {streak}-day streak! Keep it up!</p>
        )}
      </div>
    </DashboardSection>
  );
}
