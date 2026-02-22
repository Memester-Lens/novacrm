import { useState, useEffect, useRef, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, ArrowUp, ArrowDown, Building2 } from 'lucide-react';
import { TopBar } from '../../components/layout/TopBar';
import { Button, Input, Select, Textarea, SkeletonCard, EmptyState } from '../../components/ui';
import { SlideOver } from '../../components/forms/SlideOver';
import { useAccounts, createAccount } from '../../api/accounts';
import { useUIStore } from '../../stores/uiStore';
import { formatCurrency, formatDate } from '../../utils/format';
import { INDUSTRIES } from '@novacrm/shared';

export function AccountList() {
  const navigate = useNavigate();
  const addToast = useUIStore((s) => s.addToast);

  // Search & sort state
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const limit = 20;

  // SlideOver state
  const [slideOpen, setSlideOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  // Form state
  const [formName, setFormName] = useState('');
  const [formIndustry, setFormIndustry] = useState('');
  const [formWebsite, setFormWebsite] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formDescription, setFormDescription] = useState('');

  // Debounce search
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [search]);

  const { data: accounts, meta, loading, error, refetch } = useAccounts({
    search: debouncedSearch || undefined,
    sort,
    order,
    page,
    limit,
  });

  const totalPages = meta ? Math.ceil(meta.total / meta.limit) : 1;

  function handleSort(column: string) {
    if (sort === column) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSort(column);
      setOrder('asc');
    }
    setPage(1);
  }

  function renderSortIcon(column: string) {
    if (sort !== column) return null;
    return order === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 inline ml-1" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 inline ml-1" />
    );
  }

  function resetForm() {
    setFormName('');
    setFormIndustry('');
    setFormWebsite('');
    setFormPhone('');
    setFormDescription('');
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (creating) return;
    if (!formName.trim()) return;

    setCreating(true);
    try {
      await createAccount({
        name: formName.trim(),
        industry: formIndustry || undefined,
        website: formWebsite.trim() || undefined,
        phone: formPhone.trim() || undefined,
        description: formDescription.trim() || undefined,
      });
      addToast('success', 'Account created successfully');
      setSlideOpen(false);
      resetForm();
      refetch();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to create account');
    } finally {
      setCreating(false);
    }
  }

  const industryOptions = INDUSTRIES.map((ind) => ({ value: ind, label: ind }));

  const sortableColumns = [
    { key: 'name', label: 'Name' },
    { key: 'industry', label: 'Industry' },
    { key: 'phone', label: 'Phone' },
    { key: 'annualRevenue', label: 'Annual Revenue' },
    { key: 'createdAt', label: 'Created' },
  ];

  return (
    <div>
      <TopBar
        breadcrumbs={[{ label: 'Accounts' }]}
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setSlideOpen(true)}>
            New Account
          </Button>
        }
      />

      <div className="mt-6">
        {/* Search */}
        <div className="mb-4 max-w-sm">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search accounts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full rounded-md border border-gray-300 pl-10 pr-3 py-2 text-sm shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:border-indigo-500 focus:ring-indigo-500 transition-colors duration-150"
            />
          </div>
        </div>

        {/* Error state */}
        {error && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 mb-4">
            {error}
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && accounts.length === 0 && (
          <EmptyState
            icon={<Building2 className="h-10 w-10" />}
            title={debouncedSearch ? 'No accounts found' : 'No accounts yet'}
            description={
              debouncedSearch
                ? 'Try adjusting your search terms.'
                : 'Create your first account to start tracking your business relationships.'
            }
            action={
              !debouncedSearch ? (
                <Button icon={<Plus className="h-4 w-4" />} onClick={() => setSlideOpen(true)}>
                  Create Account
                </Button>
              ) : undefined
            }
          />
        )}

        {/* Table (desktop) / Cards (mobile) */}
        {!loading && !error && accounts.length > 0 && (
          <>
            {/* Mobile card layout */}
            <div className="md:hidden space-y-3">
              {accounts.map((account) => (
                <div
                  key={account.id}
                  className="bg-white rounded-lg shadow-card border border-gray-100 p-4 cursor-pointer hover:shadow-md transition-all duration-150 active:bg-gray-50"
                  onClick={() => navigate(`/accounts/${account.id}`)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-sm font-semibold text-gray-900 truncate flex-1 mr-2">{account.name}</h3>
                    {account.industry && (
                      <span className="inline-flex items-center rounded-full bg-indigo-50 text-indigo-700 px-2 py-0.5 text-[11px] font-medium flex-shrink-0">
                        {account.industry}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1 text-xs text-gray-500">
                    {account.phone && <p>{account.phone}</p>}
                    {account.annualRevenue && (
                      <p className="text-sm font-medium text-gray-700">{formatCurrency(account.annualRevenue)}</p>
                    )}
                    <p>{formatDate(account.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table layout */}
            <div className="hidden md:block bg-white rounded-lg shadow-card border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50/50">
                      {sortableColumns.map((col) => (
                        <th
                          key={col.key}
                          className="text-left px-4 py-3 font-medium text-gray-600 cursor-pointer select-none hover:text-gray-900 transition-colors duration-150 whitespace-nowrap"
                          onClick={() => handleSort(col.key)}
                        >
                          {col.label}
                          {renderSortIcon(col.key)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {accounts.map((account) => (
                      <tr
                        key={account.id}
                        className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors duration-150"
                        onClick={() => navigate(`/accounts/${account.id}`)}
                      >
                        <td className="px-4 py-3 font-medium text-gray-900">{account.name}</td>
                        <td className="px-4 py-3 text-gray-600">
                          {account.industry ? (
                            <span className="inline-flex items-center rounded-full bg-indigo-50 text-indigo-700 px-2.5 py-0.5 text-xs font-medium">
                              {account.industry}
                            </span>
                          ) : (
                            <span className="text-gray-400">--</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-600">{account.phone || '--'}</td>
                        <td className="px-4 py-3 text-gray-600">
                          {account.annualRevenue ? formatCurrency(account.annualRevenue) : '--'}
                        </td>
                        <td className="px-4 py-3 text-gray-500">{formatDate(account.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between mt-4 gap-3">
                <p className="text-sm text-gray-500">
                  Page {meta?.page ?? page} of {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Account SlideOver */}
      <SlideOver open={slideOpen} onClose={() => setSlideOpen(false)} title="New Account">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Account Name"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            placeholder="Enter account name"
            required
          />
          <Select
            label="Industry"
            options={industryOptions}
            value={formIndustry}
            onChange={(e) => setFormIndustry(e.target.value)}
            placeholder="Select industry"
          />
          <Input
            label="Website"
            type="url"
            value={formWebsite}
            onChange={(e) => setFormWebsite(e.target.value)}
            placeholder="https://example.com"
          />
          <Input
            label="Phone"
            type="tel"
            value={formPhone}
            onChange={(e) => setFormPhone(e.target.value)}
            placeholder="(555) 123-4567"
          />
          <Textarea
            label="Description"
            value={formDescription}
            onChange={(e) => setFormDescription(e.target.value)}
            placeholder="Brief description of the account..."
          />
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={() => setSlideOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating} disabled={!formName.trim()}>
              Create Account
            </Button>
          </div>
        </form>
      </SlideOver>
    </div>
  );
}
