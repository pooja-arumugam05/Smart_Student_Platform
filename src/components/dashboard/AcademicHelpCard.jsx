import { useState, useEffect } from 'react';
import { BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import DashboardSection, { SectionHeader } from '../common/DashboardSection';

const SUBJECTS = ['Math', 'Science', 'English', 'History', 'Geography'];

export default function AcademicHelpCard() {
  const navigate = useNavigate();

  return (
    <DashboardSection id="academic-help">
      <SectionHeader
        icon={BookOpen}
        title="Academic Help"
        subtitle="Your smart study companion"
        iconColor="text-dark-teal dark:text-muted-blue"
      />

      <div className="space-y-4">
        <div className="prose-custom">
          <h2 className="text-xl font-bold text-dark-gray dark:text-white mb-3">Welcome to ThinkMate! 👋</h2>
          <p className="text-muted-blue dark:text-muted-blue/70 leading-relaxed mb-3">
            Your smart study companion, built just for students.
          </p>
          <p className="text-muted-blue dark:text-muted-blue/70 leading-relaxed mb-3">
            ThinkMate helps you ask doubts instantly with AI, track your assignments, prepare for exams, and stay on top of your studies — all in one place, completely free.
          </p>
          <p className="text-muted-blue dark:text-muted-blue/70 leading-relaxed">
            Whether you're in school, college, or learning on your own — ThinkMate is here to make your academic life simpler, smarter, and stress-free. 🎓
          </p>
        </div>

        <button
          onClick={() => navigate('/ai-assistant')}
          className="inline-flex items-center gap-2 bg-dark-teal hover:bg-opacity-80 text-white font-medium px-5 py-2.5 rounded-lg transition-colors"
        >
          <BookOpen className="w-4 h-4" />
          Ask AI about everything
        </button>
      </div>
    </DashboardSection>
  );
}
