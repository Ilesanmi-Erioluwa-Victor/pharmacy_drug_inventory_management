import { ExclamationCircleIcon, ChevronDownIcon } from '@heroicons/react/24/outline';

/**
 * Select — Reusable select dropdown with label, error, and placeholder
 */
export default function Select({
  label,
  error,
  options = [],
  placeholder = 'Select an option',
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
        <select
          className={`
            block w-full rounded-lg border ${error ? 'border-status-danger' : 'border-neutral-300'}
            bg-white px-3 py-2 text-neutral-900
            focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary
            appearance-none pr-10
          `}
          required={required}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
          <ChevronDownIcon className="h-5 w-5 text-neutral-400" />
        </div>
      </div>
      {error && <p className="mt-1 text-sm text-status-danger">{error}</p>}
    </div>
  );
}
