import {
  BookOpen,
  Target,
  GraduationCap,
  Star,
  Heart,
  Calendar,
  TrendingUp,
  Briefcase,
} from 'lucide-react';

export const DASHBOARD_SECTIONS = [
  { id: 'academic-help', label: 'Academic Help', icon: BookOpen },
  { id: 'personalized-learning', label: 'Personalized Learning', icon: Target },
  { id: 'study-tools', label: 'Study Tools', icon: GraduationCap },
  { id: 'ai-feedback', label: 'AI Feedback', icon: Star },
  { id: 'wellness', label: 'Wellness', icon: Heart },
  { id: 'schedule', label: 'My Schedule', icon: Calendar },
  { id: 'analytics', label: 'Performance', icon: TrendingUp },
  { id: 'resume', label: 'Resume & Career', icon: Briefcase, collegeOnly: true },
];

function getVisibleSections(showResume) {
  return DASHBOARD_SECTIONS.filter(s => !s.collegeOnly || showResume);
}

export function DashboardMobileNav({ activeId, onNavigate, showResume }) {
  const items = getVisibleSections(showResume);

  return (
    <nav className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
      {items.map(item => {
        const Icon = item.icon;
        const isActive = activeId === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              isActive
                ? 'bg-dark-teal text-white'
                : 'bg-dark-gray/10 dark:bg-white/10 text-muted-blue dark:text-muted-blue/70'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

export default function DashboardSidebar({ activeId, onNavigate, showResume }) {
  const items = getVisibleSections(showResume);


  return (
    <aside className="hidden lg:block w-52 xl:w-56 flex-shrink-0 bg-dark-teal min-h-[calc(100vh-4rem)] overflow-y-auto">
      <nav className="space-y-0.5 p-4">
        <p className="px-3 mb-3 text-xs font-semibold uppercase tracking-wider text-white/80">
          Sections
        </p>
        {items.map(item => {
          const Icon = item.icon;
          const isActive = activeId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                isActive
                  ? 'bg-white/20 text-white'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon
                className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-white' : 'text-white/80'}`}
              />
              <span className="leading-snug">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
