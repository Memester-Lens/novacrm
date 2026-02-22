import { useState, useEffect, useRef, FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Plus, Search, ArrowUp, ArrowDown, Target } from 'lucide-react';
import { TopBar } from '../../components/layout/TopBar';
import { Button, Input, Select, Textarea, SkeletonCard, EmptyState } from '../../components/ui';
import { SlideOver } from '../../components/forms/SlideOver';
import { useOpportunities, createOpportunity } from '../../api/opportunities';
import { useAccounts } from '../../api/accounts';
import { useContacts } from '../../api/contacts';
import { useUIStore } from '../../stores/uiStore';
import { formatCurrency, formatDate } from '../../utils/format';
import { OPPORTUNITY_STAGES } from '@novacrm/shared';

export function OpportunityList() {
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
  const [formAmount, setFormAmount] = useState('');
  const [formStage, setFormStage] = useState('prospecting');
  const [formProbability, setFormProbability] = useState('');
  const [formCloseDate, setFormCloseDate] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formAccountId, setFormAccountId] = useState('');
  const [formContactId, setFormContactId] = useState('');

  // Fetch accounts and contacts for dropdowns
  const { data: allAccounts } = useAccounts({ limit: 100 });
  const { data: allContacts } = useContacts({ limit: 100 });

  // Debounce search
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [search]);

  const { data: opportunities, meta, loading, error, refetch } = useOpportunities({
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

  function getStageInfo(stage: string) {
    return OPPORTUNITY_STAGES.find((s) => s.value === stage);
  }

  function resetForm() {
    setFormName('');
    setFormAmount('');
    setFormStage('prospecting');
    setFormProbability('');
    setFormCloseDate('');
    setFormDescription('');
    setFormAccountId('');
    setFormContactId('');
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (creating) return;
    if (!formName.trim()) return;

    setCreating(true);
    try {
      await createOpportunity({
        name: formName.trim(),
        amount: formAmount ? Number(formAmount) : undefined,
        stage: formStage,
        probability: formProbability ? Number(formProbability) : undefined,
        closeDate: formCloseDate || undefined,
        description: formDescription.trim() || undefined,
        accountId: formAccountId || undefined,
        contactId: formContactId || undefined,
      });
      addToast('success', 'Opportunity created successfully');
      setSlideOpen(false);
      resetForm();
      refetch();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to create opportunity');
    } finally {
      setCreating(false);
    }
  }

  const stageOptions = OPPORTUNITY_STAGES.map((s) => ({ value: s.value, label: s.label }));
  const accountOptions = allAccounts.map((a) => ({ value: a.id, label: a.name }));
  const contactOptions = allContacts.map((c) => ({
    value: c.id,
    label: `${c.firstName} ${c.lastName}`,
  }));

  // Helper to find account name
  function getAccountInfo(opp: typeof opportunities[number]) {
    const o = opp as typeof opportunities[number] & { account?: { id: string; name: string } };
    if (o.account?.name) return o.account;
    if (o.accountId) {
      const found = allAccounts.find((a) => a.id === o.accountId);
      if (found) return { id: found.id, name: found.name };
    }
    return null;
  }

  const sortableColumns = [
    { key: 'name', label: 'Name' },
    { key: 'accountId', label: 'Account' },
    { key: 'amount', label: 'Amount' },
    { key: 'stage', label: 'Stage' },
    { key: 'probability', label: 'Probability' },
    { key: 'closeDate', label: 'Close Date' },
    { key: 'createdAt', label: 'Created' },
  ];

  return (
    <div>
      <TopBar
        breadcrumbs={[{ label: 'Opportunities' }]}
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setSlideOpen(true)}>
            New Opportunity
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
              placeholder="Search opportunities..."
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
        {!loading && !error && opportunities.length === 0 && (
          <EmptyState
            icon={<Target className="h-10 w-10" />}
            title={debouncedSearch ? 'No opportunities found' : 'No opportunities yet'}
            description={
              debouncedSearch
                ? 'Try adjusting your search terms.'
                : 'Create your first opportunity to start tracking your sales pipeline.'
            }
            action={
              !debouncedSearch ? (
                <Button icon={<Plus className="h-4 w-4" />} onClick={() => setSlideOpen(true)}>
                  Create Opportunity
                </Button>
              ) : undefined
            }
          />
        )}

        {/* Table (desktop) / Cards (mobile) */}
        {!loading && !error && opportunities.length > 0 && (
          <>
            {/* Mobile card layout */}
            <div className="md:hidden space-y-3">
              {opportunities.map((opp) => {
                const stageInfo = getStageInfo(opp.stage);
                const acct = getAccountInfo(opp);
                return (
                  <div
                    key={opp.id}
                    className="bg-white rounded-lg shadow-card border border-gray-100 p-4 cursor-pointer hover:shadow-md transition-all duration-150 active:bg-gray-50"
                    onClick={() => navigate(`/opportunities/${opp.id}`)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-sm font-semibold text-gray-900 truncate flex-1 mr-2">{opp.name}</h3>
                      {stageInfo && (
                        <span
                          className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium flex-shrink-0"
                          style={{
                            backgroundColor: `${stageInfo.color}15`,
                            color: stageInfo.color,
                          }}
                        >
                          {stageInfo.label}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1 text-xs text-gray-500">
                      {acct && <p className="text-indigo-600 font-medium">{acct.name}</p>}
                      <div className="flex items-center gap-3">
                        {opp.amount != null && (
                          <span className="text-sm font-semibold text-gray-900">{formatCurrency(opp.amount)}</span>
                        )}
                        {opp.probability != null && (
                          <span>{opp.probability}%</span>
                        )}
                      </div>
                      {opp.closeDate && <p>Close: {formatDate(opp.closeDate)}</p>}
                    </div>
                  </div>
                );
              })}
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
                    {opportunities.map((opp) => {
                      const stageInfo = getStageInfo(opp.stage);
                      const acct = getAccountInfo(opp);
                      return (
                        <tr
                          key={opp.id}
                          className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors duration-150"
                          onClick={() => navigate(`/opportunities/${opp.id}`)}
                        >
                          <td className="px-4 py-3 font-medium text-gray-900">{opp.name}</td>
                          <td className="px-4 py-3">
                            {acct ? (
                              <Link
                                to={`/accounts/${acct.id}`}
                                className="text-indigo-600 hover:text-indigo-800 transition-colors duration-150"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {acct.name}
                              </Link>
                            ) : (
                              <span className="text-gray-400">--</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-gray-700 font-medium">
                            {opp.amount != null ? formatCurrency(opp.amount) : '--'}
                          </td>
                          <td className="px-4 py-3">
                            {stageInfo ? (
                              <span
                                className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
                                style={{
                                  backgroundColor: `${stageInfo.color}15`,
                                  color: stageInfo.color,
                                }}
                              >
                                {stageInfo.label}
                              </span>
                            ) : (
                              <span className="text-gray-400">{opp.stage}</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {opp.probability != null ? `${opp.probability}%` : '--'}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {opp.closeDate ? formatDate(opp.closeDate) : '--'}
                          </td>
                          <td className="px-4 py-3 text-gray-500">{formatDate(opp.createdAt)}</td>
                        </tr>
                      );
                    })}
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

      {/* Create Opportunity SlideOver */}
      <SlideOver open={slideOpen} onClose={() => setSlideOpen(false)} title="New Opportunity">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Opportunity Name"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            placeholder="Enter opportunity name"
            required
          />
          <Input
            label="Amount"
            type="number"
            value={formAmount}
            onChange={(e) => setFormAmount(e.target.value)}
            placeholder="0"
          />
          <Select
            label="Stage"
            options={stageOptions}
            value={formStage}
            onChange={(e) => setFormStage(e.target.value)}
          />
          <Input
            label="Probability (%)"
            type="number"
            min={0}
            max={100}
            value={formProbability}
            onChange={(e) => setFormProbability(e.target.value)}
            placeholder="0-100"
          />
          <Input
            label="Close Date"
            type="date"
            value={formCloseDate}
            onChange={(e) => setFormCloseDate(e.target.value)}
          />
          <Select
            label="Account"
            options={accountOptions}
            value={formAccountId}
            onChange={(e) => setFormAccountId(e.target.value)}
            placeholder="Select account (optional)"
          />
          <Select
            label="Contact"
            options={contactOptions}
            value={formContactId}
            onChange={(e) => setFormContactId(e.target.value)}
            placeholder="Select contact (optional)"
          />
          <Textarea
            label="Description"
            value={formDescription}
            onChange={(e) => setFormDescription(e.target.value)}
            placeholder="Brief description of the opportunity..."
          />
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={() => setSlideOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating} disabled={!formName.trim()}>
              Create Opportunity
            </Button>
          </div>
        </form>
      </SlideOver>
    </div>
  );
}
