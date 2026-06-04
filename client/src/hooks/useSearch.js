import { useState, useMemo } from 'react';

/**
 * useSearch — Client-side search and filter hook
 *
 * Filters array of objects by search term across specified keys.
 */
export default function useSearch(items = [], keys = [], initialTerm = '') {
  const [searchTerm, setSearchTerm] = useState(initialTerm);

  const filtered = useMemo(() => {
    if (!searchTerm.trim()) return items;
    const lower = searchTerm.toLowerCase();
    return items.filter((item) =>
      keys.some((key) => {
        const value = item[key];
        return value && String(value).toLowerCase().includes(lower);
      })
    );
  }, [items, keys, searchTerm]);

  return { searchTerm, setSearchTerm, filtered };
}
