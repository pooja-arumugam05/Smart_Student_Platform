import { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import DashboardSection, { SectionHeader } from '../common/DashboardSection';
import { getMoodTip, getMoodEmoji, getToday } from '../../utils/helpers';
import toast from 'react-hot-toast';

const EMOJIS = [
  { score: 1, emoji: '😢', label: 'Terrible' },
  { score: 2, emoji: '😔', label: 'Bad' },
  { score: 3, emoji: '😐', label: 'Okay' },
  { score: 4, emoji: '😊', label: 'Good' },
  { score: 5, emoji: '😄', label: 'Great' },
];

export default function MoodCheckinCard() {
  const { user } = useAuth();
  const [todayMood, setTodayMood] = useState(null);
  const [weekMoods, setWeekMoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetchMoods();
  }, [user]);

  async function fetchMoods() {
    const today = getToday();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const fromDate = sevenDaysAgo.toISOString().split('T')[0];

    const { data } = await supabase
      .from('wellness_logs')
      .select('*')
      .eq('user_id', user.id)
      .gte('created_at', `${fromDate}T00:00:00`)
      .order('created_at', { ascending: false });

    if (data) {
      const todayEntry = data.find(d => d.created_at?.startsWith(today));
      setTodayMood(todayEntry || null);
      setWeekMoods(data.slice(0, 7));
    }
    setLoading(false);
  }

  async function logMood(score) {
    if (todayMood || saving) return;
    setSaving(true);
    const tip = getMoodTip(score);
    const { error } = await supabase.from('wellness_logs').insert({
      user_id: user.id,
      mood_score: score,
      ai_tip: tip,
    });
    if (!error) {
      toast.success('Mood logged! 💙');
      await fetchMoods();
    } else {
      toast.error('Failed to log mood');
    }
    setSaving(false);
  }

  return (
    <DashboardSection id="wellness">
      <SectionHeader
        icon={Heart}
        title="Wellness check-in"
        subtitle="How are you feeling today?"
        iconColor="text-pink-500 dark:text-pink-400"
      />

      {loading ? (
        <div className="flex justify-center py-6">
          <div className="w-6 h-6 border-2 border-dark-teal border-t-transparent rounded-full animate-spin" />
        </div>
      ) : todayMood ? (
        <div className="text-center">
          <div className="text-5xl mb-3">{getMoodEmoji(todayMood.mood_score)}</div>
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1">
            You're feeling {EMOJIS.find(e => e.score === todayMood.mood_score)?.label} today
          </p>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 leading-relaxed text-left">
            💡 {todayMood.ai_tip}
          </p>
        </div>
      ) : (
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 text-center">
            Track your daily mood to get personalized wellness tips
          </p>
          <div className="flex justify-center gap-3">
            {EMOJIS.map(({ score, emoji, label }) => (
              <button
                key={score}
                onClick={() => logMood(score)}
                disabled={saving}
                title={label}
                className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 hover:scale-110 disabled:opacity-50"
              >
                <span className="text-3xl">{emoji}</span>
                <span className="text-xs text-gray-400 dark:text-gray-500">{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {weekMoods.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">Last 7 days</p>
          <div className="flex gap-2">
            {weekMoods.slice(0, 7).reverse().map((m, i) => (
              <div key={i} className="flex flex-col items-center gap-1" title={new Date(m.created_at).toLocaleDateString()}>
                <span className="text-lg">{getMoodEmoji(m.mood_score)}</span>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {new Date(m.created_at).toLocaleDateString('en', { weekday: 'narrow' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardSection>
  );
}
