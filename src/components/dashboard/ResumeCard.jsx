import { useState, useEffect } from 'react';
import { Briefcase, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { callGroq } from '../../lib/groqClient';
import DashboardSection, { SectionHeader } from '../common/DashboardSection';
import { resumeCompletion } from '../../utils/helpers';
import toast from 'react-hot-toast';

export default function ResumeCard() {
  const { user } = useAuth();
  const [resume, setResume] = useState({ education: '', skills: '', projects: '', experience: '', summary: '' });
  const [resumeId, setResumeId] = useState(null);
  const [review, setReview] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    async function fetch() {
      const { data } = await supabase.from('resume_data').select('*').eq('user_id', user.id).maybeSingle();
      if (data) {
        setResumeId(data.id);
        setResume({
          education: data.education || '',
          skills: Array.isArray(data.skills) ? data.skills.join(', ') : (data.skills || ''),
          projects: data.projects || '',
          experience: data.experience || '',
          summary: data.summary || '',
        });
      }
      setLoading(false);
    }
    fetch();
  }, [user]);

  const completion = resumeCompletion(resume);

  async function saveResume() {
    setSaving(true);
    const payload = {
      user_id: user.id,
      education: resume.education,
      skills: resume.skills.split(',').map(s => s.trim()).filter(Boolean),
      projects: resume.projects,
      experience: resume.experience,
      summary: resume.summary,
    };
    if (resumeId) {
      await supabase.from('resume_data').update(payload).eq('id', resumeId);
    } else {
      const { data } = await supabase.from('resume_data').insert(payload).select().single();
      if (data) setResumeId(data.id);
    }
    toast.success('Resume saved!');
    setSaving(false);
  }

  async function getAIReview() {
    if (completion < 40) { toast.error('Fill in more resume details first'); return; }
    setReviewLoading(true);
    setReview('');
    try {
      const result = await callGroq(
        [{ role: 'user', content: `Review this student resume and give 5 specific improvement suggestions. Be direct and helpful.\nResume: ${JSON.stringify(resume)}` }],
        'You are a career counselor. Give numbered actionable tips.',
        1024
      );
      setReview(result);
    } catch {
      toast.error('Failed to get AI review');
    }
    setReviewLoading(false);
  }

  const fields = [
    { key: 'education', label: 'Education', placeholder: 'e.g., B.Tech Computer Science, XYZ University, 2024', multiline: true },
    { key: 'skills', label: 'Skills (comma separated)', placeholder: 'e.g., Python, React, SQL, Communication', multiline: false },
    { key: 'projects', label: 'Projects', placeholder: 'Describe your key projects...', multiline: true },
    { key: 'experience', label: 'Experience', placeholder: 'Internships, part-time jobs, volunteering...', multiline: true },
    { key: 'summary', label: 'Career Summary', placeholder: 'A brief summary of your career goals...', multiline: true },
  ];

  return (
    <DashboardSection id="resume">
      <SectionHeader
        icon={Briefcase}
        title="Resume & career"
        subtitle="Build your profile and get AI feedback"
        iconColor="text-orange-500 dark:text-orange-400"
      />

      {/* Completion bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-500 dark:text-gray-400">Profile completion</span>
          <span className="text-xs font-bold text-dark-teal dark:text-muted-blue">{completion}%</span>
        </div>
        <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
          <div className="bg-dark-teal h-2 rounded-full transition-all duration-500" style={{ width: `${completion}%` }} />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-10 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse" />)}</div>
      ) : (
        <div className="space-y-3 flex-1">
          {fields.map(({ key, label, placeholder, multiline }) => (
            <div key={key}>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">{label}</label>
              {multiline ? (
                <textarea
                  rows={2}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal resize-none"
                  placeholder={placeholder}
                  value={resume[key]}
                  onChange={e => setResume(p => ({ ...p, [key]: e.target.value }))}
                />
              ) : (
                <input
                  className="w-full px-3 py-2 text-sm rounded-lg border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal"
                  placeholder={placeholder}
                  value={resume[key]}
                  onChange={e => setResume(p => ({ ...p, [key]: e.target.value }))}
                />
              )}
            </div>
          ))}

          <div className="flex gap-2 pt-1">
            <button onClick={saveResume} disabled={saving} className="flex-1 bg-dark-teal hover:bg-muted-blue text-white text-sm py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Resume'}
            </button>
            <button onClick={getAIReview} disabled={reviewLoading} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white text-sm py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2">
              {reviewLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : '🤖 AI Review'}
            </button>
          </div>

          {review && (
            <div className="bg-orange-50 dark:bg-orange-900/20 rounded-xl p-4 text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
              {review}
            </div>
          )}
        </div>
      )}
    </DashboardSection>
  );
}
