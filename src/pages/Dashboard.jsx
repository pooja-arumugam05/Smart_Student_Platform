import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/common/Navbar';
import ErrorBoundary from '../components/common/ErrorBoundary';
import DashboardSidebar, { DashboardMobileNav, DASHBOARD_SECTIONS } from '../components/dashboard/DashboardSidebar';
import AcademicHelpCard from '../components/dashboard/AcademicHelpCard';
import PersonalizedLearningCard from '../components/dashboard/PersonalizedLearningCard';
import StudyToolsCard from '../components/dashboard/StudyToolsCard';
import AIFeedbackCard from '../components/dashboard/AIFeedbackCard';
import MoodCheckinCard from '../components/dashboard/MoodCheckinCard';
import AssignmentTracker from '../components/dashboard/AssignmentTracker';
import AnalyticsPanel from '../components/dashboard/AnalyticsPanel';
import ResumeCard from '../components/dashboard/ResumeCard';

const SECTION_CONTENT = {
  'academic-help': { label: 'Academic Help', Component: AcademicHelpCard },
  'personalized-learning': { label: 'Personalized Learning', Component: PersonalizedLearningCard },
  'study-tools': { label: 'Study Tools', Component: StudyToolsCard },
  'ai-feedback': { label: 'AI Feedback', Component: AIFeedbackCard },
  wellness: { label: 'Wellness', Component: MoodCheckinCard },
  schedule: { label: 'My Schedule', Component: AssignmentTracker },
  analytics: { label: 'Performance', Component: AnalyticsPanel },
  resume: { label: 'Career Resume', Component: ResumeCard },
};

export default function Dashboard() {
  const { profile } = useAuth();
  const isCollegeOrGeneral = profile?.education_type === 'college' || profile?.education_type === 'general';
  const [activeSection, setActiveSection] = useState('academic-help');
  const greeting = getGreeting();

  const visibleSectionIds = useMemo(
    () => DASHBOARD_SECTIONS.filter(s => !s.collegeOnly || isCollegeOrGeneral).map(s => s.id),
    [isCollegeOrGeneral]
  );

  useEffect(() => {
    if (!visibleSectionIds.includes(activeSection)) {
      setActiveSection(visibleSectionIds[0] ?? 'academic-help');
    }
  }, [activeSection, visibleSectionIds]);

  const activeMeta = SECTION_CONTENT[activeSection] ?? SECTION_CONTENT['academic-help'];
  const ActiveComponent = activeMeta.Component;

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  return (
    <div className="min-h-screen bg-white dark:bg-very-dark-blue">
      <Navbar />
      <div className="flex min-h-[calc(100vh-4rem)]">
        <DashboardSidebar
          activeId={activeSection}
          onNavigate={setActiveSection}
          showResume={isCollegeOrGeneral}
        />

        <div className="flex-1 max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <header className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-dark-gray dark:text-white">
              {greeting}, {profile?.full_name?.split(' ')[0] || 'Student'}
            </h1>
            <p className="text-muted-blue dark:text-muted-blue/70 mt-2 text-sm sm:text-base">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              {profile?.education_type && (
                <span className="ml-2 text-dark-teal dark:text-muted-blue font-medium capitalize">
                  · {profile.education_type}
                </span>
              )}
            </p>
          </header>

          <div className="lg:hidden mb-6">
            <DashboardMobileNav
              activeId={activeSection}
              onNavigate={setActiveSection}
              showResume={isCollegeOrGeneral}
            />
          </div>

          <div className="flex-1 min-w-0">
            <ErrorBoundary key={activeSection} name={activeMeta.label}>
              <ActiveComponent />
            </ErrorBoundary>
          </div>
        </div>
      </div>
    </div>
  );
}
