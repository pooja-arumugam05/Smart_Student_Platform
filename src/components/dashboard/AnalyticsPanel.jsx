import { useState, useEffect } from 'react';
import { TrendingUp, AlertTriangle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Dot } from 'recharts';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import DashboardSection, { SectionHeader } from '../common/DashboardSection';
import { useNavigate } from 'react-router-dom';
import { truncate } from '../../utils/helpers';

export default function AnalyticsPanel() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    async function fetch() {
      const { data } = await supabase
        .from('quiz_results')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(7);
      if (data) setResults(data.reverse());
      setLoading(false);
    }
    fetch();
  }, [user]);

  const chartData = results.map(r => ({
    topic: truncate(r.topic, 10),
    score: Math.round((r.score / r.total) * 100),
    raw: `${r.score}/${r.total}`,
  }));

  const scores = chartData.map(d => d.score);
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const highest = scores.length ? Math.max(...scores) : 0;
  const lowest = scores.length ? Math.min(...scores) : 0;
  const lastThreeAvg = scores.slice(-3).length ? Math.round(scores.slice(-3).reduce((a, b) => a + b, 0) / scores.slice(-3).length) : 100;
  const atRisk = lastThreeAvg < 50 && scores.length >= 3;
  const weakTopics = results.slice(-3).filter(r => (r.score / r.total) < 0.5).map(r => r.topic).join(', ');

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 shadow-lg text-xs">
          <p className="font-semibold text-gray-800 dark:text-gray-200">{label}</p>
          <p className="text-dark-teal dark:text-muted-blue">{payload[0].value}% ({payload[0].payload.raw})</p>
        </div>
      );
    }
    return null;
  };

  return (
    <DashboardSection id="analytics">
      <SectionHeader
        icon={TrendingUp}
        title="My performance"
        subtitle="Quiz scores over your last 7 attempts"
        iconColor="text-dark-teal dark:text-muted-blue"
      />

      {loading ? (
        <div className="h-48 bg-gray-100 dark:bg-gray-700 rounded-xl animate-pulse" />
      ) : results.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <TrendingUp className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-3" />
          <p className="text-gray-500 dark:text-gray-400 text-sm">No quiz results yet. Take a quiz to see your analytics!</p>
        </div>
      ) : (
        <>
          {atRisk && (
            <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-red-700 dark:text-red-400">⚠️ Your recent scores suggest you need extra help.</p>
                <button
                  onClick={() => navigate('/ai-assistant', { state: { preload: `Create a recovery study plan for a student who is struggling. Recent weak topics: ${weakTopics}` } })}
                  className="text-xs text-red-600 dark:text-red-400 underline hover:no-underline mt-1"
                >
                  Click here to get an AI recovery study plan →
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-8 mb-6 text-sm">
            {[
              { label: 'Highest', value: `${highest}%`, color: 'text-green-600 dark:text-green-400' },
              { label: 'Average', value: `${avg}%`, color: 'text-indigo-600 dark:text-indigo-400' },
              { label: 'Lowest', value: `${lowest}%`, color: 'text-red-600 dark:text-red-400' },
            ].map(({ label, value, color }) => (
              <div key={label}>
                <p className={`text-2xl font-bold tabular-nums ${color}`}>{value}</p>
                <p className="text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" className="dark:stroke-gray-700" />
              <XAxis dataKey="topic" tick={{ fontSize: 11, fill: '#9ca3af' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#9ca3af' }} tickFormatter={v => `${v}%`} />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#6366f1"
                strokeWidth={2.5}
                dot={{ r: 5, fill: '#6366f1', strokeWidth: 2, stroke: '#fff' }}
                activeDot={{ r: 7, fill: '#4f46e5' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </>
      )}
    </DashboardSection>
  );
}
