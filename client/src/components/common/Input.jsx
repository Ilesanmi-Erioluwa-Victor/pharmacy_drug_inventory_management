import { ExclamationCircleIcon } from '@heroicons/react/24/outline';

/**
 * Input — Reusable form input with label, error, and icon support
 */
export default function Input({
  label,
  error,
  icon: Icon,
  type = 'text',
  className = '',
  required = false,
  ...props
}) {
  return (
    <div className={`mb-4 ${className}`}>
      {label && (
        <label className="block text-sm font-medium text-neutral-700 mb-1">
          {label}
          {required && <span className="text-status-danger ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Icon className="h-5 w-5 text-neutral-400" />
          </div>
        )}
        <input
          type={type}
          className={`
            block w-full rounded-lg border ${error ? 'border-status-danger' : 'border-neutral-300'}
            bg-white px-3 py-2 text-neutral-900 placeholder-neutral-400
            focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary
            ${Icon ? 'pl-10' : ''}
          `}
          required={required}
          {...props}
        />
        {error && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            <ExclamationCircleIcon className="h-5 w-5 text-status-danger" />
          </div>
        )}
      </div>
      {error && <p className="mt-1 text-sm text-status-danger">{error}</p>}
    </div>
  );
}
