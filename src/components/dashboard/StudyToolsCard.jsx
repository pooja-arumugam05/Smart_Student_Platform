import { useState } from 'react';
import { GraduationCap, Search, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { callGroq, callGroqJSON } from '../../lib/groqClient';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabaseClient';
import DashboardSection, { SectionHeader } from '../common/DashboardSection';
import toast from 'react-hot-toast';

export default function StudyToolsCard() {
  const { user } = useAuth();
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [notesLoading, setNotesLoading] = useState(false);
  const [quiz, setQuiz] = useState([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [score, setScore] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | notes | quiz | result

  async function generateNotes() {
    if (!topic.trim()) { toast.error('Enter a topic'); return; }
    setNotesLoading(true);
    setPhase('notes');
    setNotes('');
    setQuiz([]);
    setScore(null);
    setFeedback('');
    try {
      const result = await callGroq(
        [{ role: 'user', content: `Create detailed study notes for a school student on the topic: ${topic}. Include: definition, key concepts, important points, examples. Format with clear headings.` }],
        'You are a study assistant. Format responses clearly with markdown headings and bullet points.',
        1500
      );
      setNotes(result);
    } catch {
      toast.error('Failed to generate notes');
      setPhase('idle');
    }
    setNotesLoading(false);
  }

  async function startQuiz() {
    setQuizLoading(true);
    setCurrentQ(0);
    setSelected(null);
    setAnswers([]);
    setScore(null);
    setFeedback('');
    try {
      const result = await callGroqJSON(
        `Generate exactly 5 multiple choice questions for a school student on the topic: ${topic}. Each question must have 4 options labeled A, B, C, D and one correct answer. Return as JSON array: [{ "question": "...", "options": ["A. ...", "B. ...", "C. ...", "D. ..."], "correct_answer": "A" }]`,
        'You are a quiz generator. Return only valid JSON array.'
      );
      if (Array.isArray(result) && result.length > 0) {
        setQuiz(result);
        setPhase('quiz');
      } else throw new Error('Invalid quiz format');
    } catch {
      toast.error('Failed to generate quiz. Try again.');
    }
    setQuizLoading(false);
  }

  async function handleAnswer(option) {
    if (selected !== null) return;
    const letter = option.charAt(0);
    setSelected(letter);
    const q = quiz[currentQ];
    const isCorrect = letter === q.correct_answer;
    setAnswers(prev => [...prev, { question: q.question, correct: isCorrect, selected: letter, correct_answer: q.correct_answer }]);
  }

  async function nextQuestion() {
    if (currentQ + 1 < quiz.length) {
      setCurrentQ(c => c + 1);
      setSelected(null);
    } else {
      // Done — calculate score
      const totalCorrect = [...answers, { correct: selected === quiz[currentQ].correct_answer }].filter(a => a.correct).length;
      setScore(totalCorrect);
      setPhase('result');

      // Save to DB
      if (user) {
        await supabase.from('quiz_results').insert({ user_id: user.id, topic, score: totalCorrect, total: 5 });
      }

      // Get feedback
      setFeedbackLoading(true);
      try {
        const wrong = answers.filter(a => !a.correct).map(a => a.question.slice(0, 50));
        const fbText = await callGroq(
          [{ role: 'user', content: `A school student scored ${totalCorrect}/5 on a quiz about ${topic}. Wrong answers were on: ${wrong.join(', ') || 'none'}. Give genuine, encouraging feedback in 3-4 sentences with specific improvement tips.` }],
          'You are a supportive academic coach.',
          512
        );
        setFeedback(fbText);
        if (user) {
          await supabase.from('ai_feedback').insert({ user_id: user.id, topic, score: totalCorrect, feedback_text: fbText });
        }
      } catch { setFeedback('Keep practicing! You\'re doing great.'); }
      setFeedbackLoading(false);
    }
  }

  function reset() { setPhase('idle'); setTopic(''); setNotes(''); setQuiz([]); setScore(null); setFeedback(''); setAnswers([]); setSelected(null); }

  return (
    <DashboardSection id="study-tools">
      <SectionHeader
        icon={GraduationCap}
        title="Study Tools"
        subtitle="Generate notes and take a quick quiz on any topic"
        iconColor="text-green-500 dark:text-green-400"
      />

      {phase === 'idle' && (
        <div className="flex gap-2">
          <input
            className="flex-1 px-3 py-2.5 text-sm rounded-xl border border-dark-gray/30 dark:border-muted-blue/30 bg-white dark:bg-very-dark-blue text-dark-gray dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal"
            placeholder="Enter a topic to study..."
            value={topic}
            onChange={e => setTopic(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && generateNotes()}
          />
          <button onClick={generateNotes} disabled={notesLoading} className="px-4 py-2.5 bg-dark-teal hover:bg-muted-blue text-white rounded-xl flex items-center gap-1.5 text-sm font-medium">
            {notesLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          </button>
        </div>
      )}

      {notesLoading && (
        <div className="flex flex-col items-center justify-center py-8 gap-3">
          <Loader2 className="w-8 h-8 text-dark-teal animate-spin" />
          <p className="text-sm text-muted-blue dark:text-muted-blue/70">Generating study notes...</p>
        </div>
      )}

      {phase === 'notes' && notes && (
        <div className="mt-4">
          <div className="rounded-lg p-4 max-h-80 overflow-y-auto bg-gray-50/80 dark:bg-gray-800/40 text-sm leading-relaxed">
            <pre className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-sans leading-relaxed">{notes}</pre>
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={startQuiz} disabled={quizLoading} className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2">
              {quizLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : '🧪 Take Mock Test'}
            </button>
            <button onClick={reset} className="px-3 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">Reset</button>
          </div>
        </div>
      )}

      {phase === 'quiz' && quiz[currentQ] && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-dark-teal dark:text-muted-blue">Question {currentQ + 1} of {quiz.length}</span>
            <div className="flex gap-1">
              {quiz.map((_, i) => <div key={i} className={`w-2 h-2 rounded-full ${i < currentQ ? 'bg-green-500' : i === currentQ ? 'bg-dark-teal' : 'bg-gray-300 dark:bg-gray-600'}`} />)}
            </div>
          </div>
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">{quiz[currentQ].question}</p>
          <div className="space-y-2">
            {quiz[currentQ].options.map((opt, i) => {
              const letter = opt.charAt(0);
              const isCorrect = letter === quiz[currentQ].correct_answer;
              const isSelected = letter === selected;
              return (
                <button
                  key={i}
                  onClick={() => handleAnswer(opt)}
                  disabled={selected !== null}
                  className={`w-full text-left px-4 py-2.5 rounded-xl text-sm border-2 transition-all duration-200 ${
                    selected === null
                      ? 'border-dark-gray/30 dark:border-muted-blue/30 hover:border-dark-teal hover:bg-dark-teal/10 dark:hover:bg-muted-blue/20'
                      : isSelected && isCorrect ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400'
                      : isSelected && !isCorrect ? 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400'
                      : isCorrect ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400'
                      : 'border-gray-200 dark:border-gray-600 opacity-50'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {selected !== null && (
            <button onClick={nextQuestion} className="w-full mt-3 bg-dark-teal hover:bg-muted-blue text-white text-sm py-2.5 rounded-xl font-semibold">
              {currentQ + 1 < quiz.length ? 'Next →' : 'See Results'}
            </button>
          )}
        </div>
      )}

      {phase === 'result' && (
        <div className="mt-4">
          <div className={`p-4 rounded-xl text-center mb-4 ${score >= 4 ? 'bg-green-50 dark:bg-green-900/20' : score >= 2 ? 'bg-yellow-50 dark:bg-yellow-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
            <p className="text-3xl font-bold mb-1">{score >= 4 ? '🎉' : score >= 2 ? '📚' : '💪'}</p>
            <p className={`text-2xl font-bold ${score >= 4 ? 'text-green-600' : score >= 2 ? 'text-yellow-600' : 'text-red-600'}`}>{score}/5</p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Score on {topic}</p>
          </div>
          {feedbackLoading ? (
            <div className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="w-4 h-4 animate-spin" /> Getting feedback...</div>
          ) : feedback && (
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{feedback}</div>
          )}
          <button onClick={reset} className="w-full mt-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 text-sm py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700">Try Another Topic</button>
        </div>
      )}
    </DashboardSection>
  );
}
