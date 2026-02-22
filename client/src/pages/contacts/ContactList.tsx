import { useState, useEffect, useRef, FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Plus, Search, ArrowUp, ArrowDown, Users } from 'lucide-react';
import { TopBar } from '../../components/layout/TopBar';
import { Button, Input, Select, SkeletonCard, EmptyState } from '../../components/ui';
import { SlideOver } from '../../components/forms/SlideOver';
import { useContacts, createContact } from '../../api/contacts';
import { useAccounts } from '../../api/accounts';
import { useUIStore } from '../../stores/uiStore';
import { formatDate } from '../../utils/format';

export function ContactList() {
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
  const [formFirstName, setFormFirstName] = useState('');
  const [formLastName, setFormLastName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDepartment, setFormDepartment] = useState('');
  const [formAccountId, setFormAccountId] = useState('');

  // Fetch accounts for dropdown
  const { data: allAccounts } = useAccounts({ limit: 100 });

  // Debounce search
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [search]);

  const { data: contacts, meta, loading, error, refetch } = useContacts({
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
    setFormFirstName('');
    setFormLastName('');
    setFormEmail('');
    setFormPhone('');
    setFormTitle('');
    setFormDepartment('');
    setFormAccountId('');
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (creating) return;
    if (!formFirstName.trim() || !formLastName.trim()) return;

    setCreating(true);
    try {
      await createContact({
        firstName: formFirstName.trim(),
        lastName: formLastName.trim(),
        email: formEmail.trim() || undefined,
        phone: formPhone.trim() || undefined,
        title: formTitle.trim() || undefined,
        department: formDepartment.trim() || undefined,
        accountId: formAccountId || undefined,
      });
      addToast('success', 'Contact created successfully');
      setSlideOpen(false);
      resetForm();
      refetch();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to create contact');
    } finally {
      setCreating(false);
    }
  }

  const accountOptions = allAccounts.map((a) => ({ value: a.id, label: a.name }));

  // Helper to find account name by ID from the contact data
  // The API may return account info on the contact itself
  function getAccountName(contact: typeof contacts[number]) {
    const c = contact as typeof contacts[number] & { account?: { id: string; name: string } };
    if (c.account?.name) return c.account;
    if (c.accountId) {
      const found = allAccounts.find((a) => a.id === c.accountId);
      if (found) return { id: found.id, name: found.name };
    }
    return null;
  }

  const sortableColumns = [
    { key: 'firstName', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'title', label: 'Title' },
    { key: 'accountId', label: 'Account' },
    { key: 'createdAt', label: 'Created' },
  ];

  return (
    <div>
      <TopBar
        breadcrumbs={[{ label: 'Contacts' }]}
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setSlideOpen(true)}>
            New Contact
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
              placeholder="Search contacts..."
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
        {!loading && !error && contacts.length === 0 && (
          <EmptyState
            icon={<Users className="h-10 w-10" />}
            title={debouncedSearch ? 'No contacts found' : 'No contacts yet'}
            description={
              debouncedSearch
                ? 'Try adjusting your search terms.'
                : 'Create your first contact to start managing your network.'
            }
            action={
              !debouncedSearch ? (
                <Button icon={<Plus className="h-4 w-4" />} onClick={() => setSlideOpen(true)}>
                  Create Contact
                </Button>
              ) : undefined
            }
          />
        )}

        {/* Table (desktop) / Cards (mobile) */}
        {!loading && !error && contacts.length > 0 && (
          <>
            {/* Mobile card layout */}
            <div className="md:hidden space-y-3">
              {contacts.map((contact) => {
                const acct = getAccountName(contact);
                return (
                  <div
                    key={contact.id}
                    className="bg-white rounded-lg shadow-card border border-gray-100 p-4 cursor-pointer hover:shadow-md transition-all duration-150 active:bg-gray-50"
                    onClick={() => navigate(`/contacts/${contact.id}`)}
                  >
                    <div className="flex items-start justify-between mb-1">
                      <h3 className="text-sm font-semibold text-gray-900 truncate flex-1 mr-2">
                        {contact.firstName} {contact.lastName}
                      </h3>
                    </div>
                    {contact.title && (
                      <p className="text-xs text-gray-600 mb-1">{contact.title}</p>
                    )}
                    <div className="space-y-0.5 text-xs text-gray-500">
                      {contact.email && <p className="truncate">{contact.email}</p>}
                      {contact.phone && <p>{contact.phone}</p>}
                      {acct && (
                        <p className="text-indigo-600 font-medium">{acct.name}</p>
                      )}
                      <p>{formatDate(contact.createdAt)}</p>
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
                    {contacts.map((contact) => {
                      const acct = getAccountName(contact);
                      return (
                        <tr
                          key={contact.id}
                          className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors duration-150"
                          onClick={() => navigate(`/contacts/${contact.id}`)}
                        >
                          <td className="px-4 py-3 font-medium text-gray-900">
                            {contact.firstName} {contact.lastName}
                          </td>
                          <td className="px-4 py-3 text-gray-600">{contact.email || '--'}</td>
                          <td className="px-4 py-3 text-gray-600">{contact.phone || '--'}</td>
                          <td className="px-4 py-3 text-gray-600">{contact.title || '--'}</td>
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
                          <td className="px-4 py-3 text-gray-500">{formatDate(contact.createdAt)}</td>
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

      {/* Create Contact SlideOver */}
      <SlideOver open={slideOpen} onClose={() => setSlideOpen(false)} title="New Contact">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="First Name"
              value={formFirstName}
              onChange={(e) => setFormFirstName(e.target.value)}
              placeholder="First name"
              required
            />
            <Input
              label="Last Name"
              value={formLastName}
              onChange={(e) => setFormLastName(e.target.value)}
              placeholder="Last name"
              required
            />
          </div>
          <Input
            label="Email"
            type="email"
            value={formEmail}
            onChange={(e) => setFormEmail(e.target.value)}
            placeholder="email@example.com"
          />
          <Input
            label="Phone"
            type="tel"
            value={formPhone}
            onChange={(e) => setFormPhone(e.target.value)}
            placeholder="(555) 123-4567"
          />
          <Input
            label="Title"
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            placeholder="e.g. VP of Sales"
          />
          <Input
            label="Department"
            value={formDepartment}
            onChange={(e) => setFormDepartment(e.target.value)}
            placeholder="e.g. Marketing"
          />
          <Select
            label="Account"
            options={accountOptions}
            value={formAccountId}
            onChange={(e) => setFormAccountId(e.target.value)}
            placeholder="Select account (optional)"
          />
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={() => setSlideOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={creating}
              disabled={!formFirstName.trim() || !formLastName.trim()}
            >
              Create Contact
            </Button>
          </div>
        </form>
      </SlideOver>
    </div>
  );
}
