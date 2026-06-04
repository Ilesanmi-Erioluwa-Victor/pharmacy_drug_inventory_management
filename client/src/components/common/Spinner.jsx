/**
 * Spinner — Loading spinner component
 *
 * Full-page: centers in viewport
 * Inline: centered in container
 */
export default function Spinner({ fullPage = false, size = 'md', text = '' }) {
  const sizes = {
    sm: 'w-6 h-6',
    md: 'w-10 h-10',
    lg: 'w-16 h-16',
  };

  if (fullPage) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-neutral-50/80 z-50">
        <div className={`${sizes[size]} border-4 border-neutral-200 border-t-primary rounded-full animate-spin`} />
        {text && <p className="mt-4 text-neutral-600">{text}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className={`${sizes[size]} border-4 border-neutral-200 border-t-primary rounded-full animate-spin`} />
      {text && <p className="mt-4 text-neutral-600">{text}</p>}
    </div>
  );
}
