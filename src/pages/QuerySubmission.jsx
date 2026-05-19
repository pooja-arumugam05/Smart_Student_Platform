import { useState, useEffect } from 'react';
import { MessageSquare, ChevronDown, ChevronUp, Filter } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { callGroq } from '../lib/groqClient';
import { useNotifications } from '../hooks/useNotifications';
import Navbar from '../components/common/Navbar';
import { categoryColor, priorityColor, statusColor, formatDate } from '../utils/helpers';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';

const CATEGORIES = ['Academic', 'Administrative', 'Wellbeing', 'Career', 'Technical'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export default function QuerySubmission() {
  const { user } = useAuth();
  const { insertNotification } = useNotifications();
  const [form, setForm] = useState({ title: '', category: 'Academic', priority: 'Medium', description: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [queries, setQueries] = useState([]);
  const [filter, setFilter] = useState('All');
  const [expanded, setExpanded] = useState(null);
  const [queryResponses, setQueryResponses] = useState({});
  const [loadingQueries, setLoadingQueries] = useState(true);

  useEffect(() => { if (user) fetchQueries(); }, [user]);

  async function fetchQueries() {
    setLoadingQueries(true);
    const { data } = await supabase.from('queries').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (data) setQueries(data);
    setLoadingQueries(false);
  }

  async function fetchResponse(queryId) {
    if (queryResponses[queryId]) return;
    const { data } = await supabase.from('query_responses').select('*').eq('query_id', queryId).order('created_at');
    if (data) setQueryResponses(prev => ({ ...prev, [queryId]: data }));
  }

  function validate() {
    const e = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (form.description.trim().length < 10) e.description = 'Description must be at least 10 characters';
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setSubmitting(true);

    try {
      // Insert query
      const { data: queryData, error } = await supabase.from('queries').insert({
        user_id: user.id,
        title: form.title,
        category: form.category,
        priority: form.priority,
        description: form.description,
        status: 'submitted',
      }).select().single();

      if (error) throw error;

      // Notify: submitted
      await insertNotification({
        title: 'Query Submitted',
        body: 'Your query has been received. AI is generating a response.',
        type: 'admin',
        is_read: false,
      });

      // Get AI response
      const systemPrompt = 'You are a helpful academic support assistant. Provide clear, detailed, empathetic responses.';
      const aiContent = await callGroq(
        [{ role: 'user', content: `A student submitted this query:\nTitle: ${form.title}\nCategory: ${form.category}\nDescription: ${form.description}\nProvide a helpful, detailed response. If it's academic, explain thoroughly. If administrative, guide them on steps. If wellbeing, be empathetic and provide resources.` }],
        systemPrompt, 1024
      );

      // Save response
      await supabase.from('query_responses').insert({
        query_id: queryData.id,
        responder: 'ai',
        response_text: aiContent,
      });

      // Update status
      await supabase.from('queries').update({ status: 'responded' }).eq('id', queryData.id);

      // Notify: answered
      await insertNotification({
        title: 'Query Answered',
        body: 'Your query has received an AI-generated response.',
        type: 'admin',
        is_read: false,
      });

      toast.success('Query submitted and answered!');
      setForm({ title: '', category: 'Academic', priority: 'Medium', description: '' });
      await fetchQueries();
    } catch (err) {
      toast.error(err.message || 'Submission failed');
    }
    setSubmitting(false);
  }

  function toggleExpand(id) {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    fetchResponse(id);
  }

  const filtered = filter === 'All' ? queries : queries.filter(q => q.status === filter.toLowerCase().replace(' ', '_'));

  const inputCls = (err) => `w-full px-4 py-3 text-sm rounded-xl border ${err ? 'border-red-400' : 'border-gray-200 dark:border-gray-600'} bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`;

  const STEPS = ['submitted', 'under_review', 'responded'];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Query Submission</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Submit your questions and get AI-powered responses</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Form */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-dark-teal" /> Submit a Query
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Query Title</label>
                <input type="text" className={inputCls(errors.title)} placeholder="What is your query about?" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} />
                {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Category</label>
                  <select className={inputCls(false)} value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Priority</label>
                  <select className={inputCls(false)} value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}>
                    {PRIORITIES.map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Description <span className="text-gray-400 text-xs">(min 10 chars — {form.description.length} typed)</span>
                </label>
                <textarea rows={5} className={inputCls(errors.description)} placeholder="Describe your query in detail..." value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
                {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
              </div>

              <button type="submit" disabled={submitting} className="w-full bg-gradient-to-r from-dark-teal to-muted-blue hover:from-muted-blue hover:to-dark-teal text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-md">
                {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</> : 'Submit Query'}
              </button>
            </form>
          </div>

          {/* Right: My Queries */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Filter className="w-5 h-5 text-dark-teal" /> My Previous Queries
              </h2>
              <span className="text-sm text-gray-400">{queries.length} total</span>
            </div>

            {/* Filter tabs */}
            <div className="flex gap-2 mb-4 flex-wrap">
              {['All', 'submitted', 'under_review', 'responded'].map(f => (
                <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${filter === f ? 'bg-dark-teal text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'}`}>
                  {f === 'under_review' ? 'Under Review' : f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>

            {loadingQueries ? (
              <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-gray-100 dark:bg-gray-700 rounded-xl animate-pulse" />)}</div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <MessageSquare className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-3" />
                <p className="text-gray-500 dark:text-gray-400 text-sm">No queries yet. Submit your first query!</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                {filtered.map(q => (
                  <div key={q.id} className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                    <div className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors" onClick={() => toggleExpand(q.id)}>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200 flex-1">{q.title}</h3>
                        {expanded === q.id ? <ChevronUp className="w-4 h-4 text-gray-400 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />}
                      </div>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${categoryColor(q.category)}`}>{q.category}</span>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${priorityColor(q.priority)}`}>{q.priority}</span>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusColor(q.status)}`}>{q.status.replace('_', ' ')}</span>
                        <span className="text-xs text-gray-400 ml-auto">{formatDate(q.created_at)}</span>
                      </div>
                    </div>

                    {expanded === q.id && (
                      <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-700/30">
                        {/* Status tracker */}
                        <div className="flex items-center gap-2 mb-4">
                          {STEPS.map((step, i) => {
                            const stepIdx = STEPS.indexOf(q.status);
                            const isActive = i <= stepIdx;
                            return (
                              <div key={step} className="flex items-center gap-2 flex-1">
                                <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${isActive ? 'bg-dark-teal' : 'bg-gray-300 dark:bg-gray-600'}`} />
                                <span className={`text-xs font-medium capitalize ${isActive ? 'text-dark-teal dark:text-muted-blue' : 'text-gray-400'}`}>{step.replace('_', ' ')}</span>
                                {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 ${i < stepIdx ? 'bg-dark-teal' : 'bg-gray-200 dark:bg-gray-600'}`} />}
                              </div>
                            );
                          })}
                        </div>

                        <p className="text-sm text-gray-700 dark:text-gray-300 mb-3 leading-relaxed">{q.description}</p>

                        {queryResponses[q.id]?.map(r => (
                          <div key={r.id} className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-dark-teal/30 dark:border-muted-blue/30">
                            <p className="text-xs font-semibold text-dark-teal dark:text-muted-blue mb-2">
                              🤖 AI Response · {formatDate(r.created_at)}
                            </p>
                            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">{r.response_text}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
