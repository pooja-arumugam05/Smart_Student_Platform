import { useState, useEffect } from 'react';
import { Star, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import DashboardSection, { SectionHeader } from '../common/DashboardSection';
import Modal from '../common/Modal';
import { getScoreColor, formatDate } from '../../utils/helpers';

export default function AIFeedbackCard() {
  const { user } = useAuth();
  const [feedbacks, setFeedbacks] = useState([]);
  const [allFeedbacks, setAllFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  async function deleteFeedback(id) {
    const { error } = await supabase.from('ai_feedback').delete().eq('id', id);
    if (!error) {
      setAllFeedbacks(prev => prev.filter(fb => fb.id !== id));
      setFeedbacks(prev => prev.filter(fb => fb.id !== id));
    }
  }

  useEffect(() => {
    if (!user) return;
    async function fetch() {
      const { data } = await supabase
        .from('ai_feedback')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (data) {
        setAllFeedbacks(data);
        setFeedbacks(data.slice(0, 5));
      }
      setLoading(false);
    }
    fetch();
  }, [user]);

  function scoreLabel(score) {
    if (score >= 4) return `${score}/5`;
    return `${score}/5`;
  }

  return (
    <>
      <DashboardSection id="ai-feedback">
        <SectionHeader
          icon={Star}
          title="My AI Feedback"
          subtitle="Insights from your recent quizzes"
          iconColor="text-amber-500 dark:text-amber-400"
          action={
            allFeedbacks.length > 5 && (
              <button onClick={() => setModalOpen(true)} className="text-xs text-dark-teal dark:text-muted-blue hover:underline font-medium">
                View All ({allFeedbacks.length})
              </button>
            )
          }
        />

        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-16 bg-gray-100 dark:bg-gray-700 rounded-xl animate-pulse" />)}
          </div>
        ) : feedbacks.length === 0 ? (
          <div className="text-center py-8">
            <Star className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
            <p className="text-gray-500 dark:text-gray-400 text-sm">No feedback yet. Take a quiz to get AI feedback!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {feedbacks.map(fb => (
              <FeedbackItem key={fb.id} fb={fb} onDelete={deleteFeedback} />
            ))}
          </div>
        )}
      </DashboardSection>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="All AI Feedback" size="lg">
        <div className="space-y-3">
          {allFeedbacks.map(fb => <FeedbackItem key={fb.id} fb={fb} expanded onDelete={deleteFeedback} />)}
        </div>
      </Modal>
    </>
  );
}

function FeedbackItem({ fb, expanded = false, onDelete }) {
  const [open, setOpen] = useState(expanded);
  const pct = Math.round((fb.score / 5) * 100);

  return (
    <div className="py-3 border-b border-gray-100 dark:border-gray-800 last:border-0">
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="text-sm font-semibold px-2.5 py-1 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 truncate max-w-[60%]">
          {fb.topic}
        </span>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full flex-shrink-0 ${getScoreColor(fb.score, 5)}`}>
            {fb.score}/5
          </span>
          <button
            onClick={() => onDelete(fb.id)}
            className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 w-full text-left"
      >
        {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {open ? 'Hide' : 'Show'} feedback
        <span className="ml-auto text-gray-400 dark:text-gray-500">{formatDate(fb.created_at, 'MMM d')}</span>
      </button>
      {open && (
        <p className="mt-2 text-xs text-gray-600 dark:text-gray-300 leading-relaxed border-t border-gray-100 dark:border-gray-700 pt-2">
          {fb.feedback_text}
        </p>
      )}
    </div>
  );
}
