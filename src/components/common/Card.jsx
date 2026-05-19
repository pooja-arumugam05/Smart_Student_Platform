export default function Card({ children, className = '', padding = true }) {
  return (
    <div
      className={`bg-white dark:bg-very-dark-blue rounded-2xl border border-dark-gray/20 dark:border-muted-blue/30 shadow-sm hover:shadow-md transition-shadow duration-200 ${padding ? 'p-6' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ icon: Icon, title, subtitle, action, iconColor = 'text-dark-teal dark:text-muted-blue', iconBg = 'bg-dark-teal/10 dark:bg-muted-blue/20' }) {
  return (
    <div className="flex items-start justify-between mb-5">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className={`p-2 rounded-xl ${iconBg}`}>
            <Icon className={`w-5 h-5 ${iconColor}`} />
          </div>
        )}
        <div>
          <h3 className="font-semibold text-dark-gray dark:text-white text-base">{title}</h3>
          {subtitle && <p className="text-xs text-muted-blue dark:text-muted-blue/60 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}
