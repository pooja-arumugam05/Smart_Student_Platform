import LoadingSpinner from './LoadingSpinner';

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  onClick,
  type = 'button',
  className = '',
  icon: Icon,
}) {
  const base = 'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-dark-teal hover:bg-muted-blue text-white focus:ring-dark-teal shadow-sm hover:shadow-md',
    secondary: 'bg-white dark:bg-very-dark-blue border border-dark-gray/30 dark:border-muted-blue/30 text-dark-gray dark:text-muted-blue/80 hover:bg-dark-gray/5 dark:hover:bg-white/5 focus:ring-dark-teal',
    danger: 'bg-dark-gray hover:bg-very-dark-blue text-white focus:ring-dark-gray',
    success: 'bg-muted-blue hover:bg-dark-teal text-white focus:ring-muted-blue',
    ghost: 'text-muted-blue dark:text-muted-blue/70 hover:bg-dark-gray/5 dark:hover:bg-white/5 focus:ring-dark-teal',
    accent: 'bg-dark-teal/10 hover:bg-dark-teal/20 text-dark-teal dark:bg-muted-blue/20 dark:hover:bg-muted-blue/30 dark:text-muted-blue focus:ring-dark-teal',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {loading ? (
        <LoadingSpinner size="sm" />
      ) : Icon ? (
        <Icon className="w-4 h-4" />
      ) : null}
      {children}
    </button>
  );
}
