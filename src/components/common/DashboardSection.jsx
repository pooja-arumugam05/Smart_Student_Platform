export default function DashboardSection({ id, children, className = '' }) {
  return (
    <section id={id} className={className}>
      {children}
    </section>
  );
}

export function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  action,
  iconColor = 'text-indigo-500 dark:text-indigo-400',
}) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          {Icon && <Icon className={`w-5 h-5 flex-shrink-0 ${iconColor}`} />}
          <h2 className="text-lg font-semibold tracking-tight text-gray-900 dark:text-white">
            {title}
          </h2>
        </div>
        {subtitle && (
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 ml-7">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}
