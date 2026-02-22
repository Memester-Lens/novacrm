import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { cn } from '../../utils/cn';
import { formatCurrency } from '../../utils/format';
import { Spinner } from '../ui/Spinner';
import {
  Search,
  Building2,
  Users,
  Target,
  Command,
} from 'lucide-react';
import type { Account, Contact, Opportunity } from '@novacrm/shared';

// ── Types ──────────────────────────────────────────────────────

interface SearchResults {
  accounts: Account[];
  contacts: Contact[];
  opportunities: Opportunity[];
}

interface ResultItem {
  id: string;
  type: 'account' | 'contact' | 'opportunity';
  name: string;
  subtitle: string;
  href: string;
}

// ── Helpers ────────────────────────────────────────────────────

function getContactName(c: Contact): string {
  return `${c.firstName} ${c.lastName}`;
}

function flattenResults(results: SearchResults): ResultItem[] {
  const items: ResultItem[] = [];

  for (const account of results.accounts) {
    items.push({
      id: account.id,
      type: 'account',
      name: account.name,
      subtitle: account.industry ?? 'Account',
      href: `/accounts/${account.id}`,
    });
  }

  for (const contact of results.contacts) {
    items.push({
      id: contact.id,
      type: 'contact',
      name: getContactName(contact),
      subtitle: contact.email ?? contact.title ?? 'Contact',
      href: `/contacts/${contact.id}`,
    });
  }

  for (const opp of results.opportunities) {
    items.push({
      id: opp.id,
      type: 'opportunity',
      name: opp.name,
      subtitle: `${opp.stage ?? 'Unknown'} ${opp.amount != null ? '- ' + formatCurrency(opp.amount) : ''}`,
      href: `/opportunities/${opp.id}`,
    });
  }

  return items;
}

function getTypeIcon(type: string) {
  switch (type) {
    case 'account':
      return { icon: Building2, color: 'text-blue-500', bg: 'bg-blue-50' };
    case 'contact':
      return { icon: Users, color: 'text-emerald-500', bg: 'bg-emerald-50' };
    case 'opportunity':
      return { icon: Target, color: 'text-purple-500', bg: 'bg-purple-50' };
    default:
      return { icon: Search, color: 'text-gray-500', bg: 'bg-gray-100' };
  }
}

// ── Component ──────────────────────────────────────────────────

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults>({ accounts: [], contacts: [], opportunities: [] });
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

  // Flatten results for keyboard navigation
  const flatItems = useMemo(() => flattenResults(results), [results]);

  // Group results for display
  const groupedSections = useMemo(() => {
    const sections: { label: string; type: string; items: ResultItem[] }[] = [];
    const accounts = flatItems.filter((i) => i.type === 'account');
    const contacts = flatItems.filter((i) => i.type === 'contact');
    const opportunities = flatItems.filter((i) => i.type === 'opportunity');

    if (accounts.length > 0) sections.push({ label: 'Accounts', type: 'account', items: accounts });
    if (contacts.length > 0) sections.push({ label: 'Contacts', type: 'contact', items: contacts });
    if (opportunities.length > 0) sections.push({ label: 'Opportunities', type: 'opportunity', items: opportunities });

    return sections;
  }, [flatItems]);

  // Open/close with Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Focus input when opening
  useEffect(() => {
    if (open) {
      // Short delay to allow the modal to render
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } else {
      setQuery('');
      setResults({ accounts: [], contacts: [], opportunities: [] });
      setSelectedIndex(0);
    }
  }, [open]);

  // Lock body scroll when open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // Debounced search
  const search = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults({ accounts: [], contacts: [], opportunities: [] });
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [accountsRes, contactsRes, oppsRes] = await Promise.all([
        apiClient<{ data: Account[] }>('/accounts', { params: { search: searchQuery, limit: 5 } }),
        apiClient<{ data: Contact[] }>('/contacts', { params: { search: searchQuery, limit: 5 } }),
        apiClient<{ data: Opportunity[] }>('/opportunities', { params: { search: searchQuery, limit: 5 } }),
      ]);

      setResults({
        accounts: accountsRes.data,
        contacts: contactsRes.data,
        opportunities: oppsRes.data,
      });
      setSelectedIndex(0);
    } catch {
      // Silently fail search
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInputChange = useCallback(
    (value: string) => {
      setQuery(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => search(value), 200);
    },
    [search]
  );

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const navigateToResult = useCallback(
    (item: ResultItem) => {
      setOpen(false);
      navigate(item.href);
    },
    [navigate]
  );

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, flatItems.length - 1));
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
        return;
      }

      if (e.key === 'Enter' && flatItems[selectedIndex]) {
        e.preventDefault();
        navigateToResult(flatItems[selectedIndex]);
        return;
      }
    },
    [flatItems, selectedIndex, navigateToResult]
  );

  // Scroll selected item into view
  useEffect(() => {
    if (listRef.current) {
      const selectedEl = listRef.current.querySelector(`[data-index="${selectedIndex}"]`);
      if (selectedEl) {
        selectedEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  if (!open) return null;

  // Map flat index for each section item
  let globalIndex = 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity duration-200"
        onClick={() => setOpen(false)}
      />

      {/* Palette */}
      <div
        className="relative z-10 w-full max-w-xl bg-white rounded-xl shadow-elevated border border-gray-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
          <Search className="h-5 w-5 text-gray-400 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Search accounts, contacts, opportunities..."
            className="flex-1 text-sm text-gray-900 placeholder:text-gray-400 outline-none bg-transparent"
          />
          {loading && <Spinner size="sm" />}
          <kbd className="hidden sm:inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[10px] font-medium text-gray-500">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-[400px] overflow-y-auto">
          {!query.trim() && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="rounded-full bg-gray-100 p-3 mb-3">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <p className="text-sm text-gray-500">
                Type to search across accounts, contacts, and opportunities
              </p>
              <div className="mt-3 flex items-center gap-1 text-xs text-gray-400">
                <Command className="h-3 w-3" />
                <span>K to toggle</span>
              </div>
            </div>
          )}

          {query.trim() && !loading && flatItems.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm text-gray-500">
                No results found for &ldquo;{query}&rdquo;
              </p>
            </div>
          )}

          {groupedSections.map((section) => (
            <div key={section.label}>
              <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {section.label}
                </span>
              </div>
              {section.items.map((item) => {
                const currentIndex = globalIndex++;
                const isSelected = currentIndex === selectedIndex;
                const { icon: TypeIcon, color, bg } = getTypeIcon(item.type);

                return (
                  <button
                    key={item.id}
                    data-index={currentIndex}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors duration-150',
                      isSelected ? 'bg-indigo-50' : 'hover:bg-gray-50'
                    )}
                    onClick={() => navigateToResult(item)}
                    onMouseEnter={() => setSelectedIndex(currentIndex)}
                  >
                    <div className={cn('rounded-md p-1.5 flex-shrink-0', bg)}>
                      <TypeIcon className={cn('h-4 w-4', color)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        'text-sm font-medium truncate',
                        isSelected ? 'text-indigo-900' : 'text-gray-900'
                      )}>
                        {item.name}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{item.subtitle}</p>
                    </div>
                    {isSelected && (
                      <kbd className="hidden sm:inline-flex rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-500">
                        Enter
                      </kbd>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-gray-100 bg-gray-50 text-xs text-gray-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-gray-200 bg-white px-1 py-0.5 text-[10px] font-medium">&uarr;</kbd>
              <kbd className="rounded border border-gray-200 bg-white px-1 py-0.5 text-[10px] font-medium">&darr;</kbd>
              <span className="ml-0.5">Navigate</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-gray-200 bg-white px-1 py-0.5 text-[10px] font-medium">Enter</kbd>
              <span className="ml-0.5">Open</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-gray-200 bg-white px-1 py-0.5 text-[10px] font-medium">Esc</kbd>
              <span className="ml-0.5">Close</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
