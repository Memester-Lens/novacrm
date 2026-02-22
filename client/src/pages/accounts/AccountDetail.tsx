import { useState, FormEvent } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Pencil, Trash2, Globe, Phone, MapPin, Users, Target } from 'lucide-react';
import { TopBar } from '../../components/layout/TopBar';
import { Button, Input, Select, Textarea, Card, Badge, Modal, Skeleton, SkeletonText } from '../../components/ui';
import { SlideOver } from '../../components/forms/SlideOver';
import { useAccount, updateAccount, deleteAccount } from '../../api/accounts';
import { useUIStore } from '../../stores/uiStore';
import { formatCurrency, formatDate } from '../../utils/format';
import { INDUSTRIES, OPPORTUNITY_STAGES } from '@novacrm/shared';

export function AccountDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const addToast = useUIStore((s) => s.addToast);

  const { data: account, loading, error, refetch } = useAccount(id!);

  // Edit state
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formName, setFormName] = useState('');
  const [formIndustry, setFormIndustry] = useState('');
  const [formWebsite, setFormWebsite] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formAddressStreet, setFormAddressStreet] = useState('');
  const [formAddressCity, setFormAddressCity] = useState('');
  const [formAddressState, setFormAddressState] = useState('');
  const [formAddressZip, setFormAddressZip] = useState('');
  const [formAddressCountry, setFormAddressCountry] = useState('');
  const [formRevenue, setFormRevenue] = useState('');
  const [formEmployees, setFormEmployees] = useState('');
  const [formDescription, setFormDescription] = useState('');

  // Delete state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function openEdit() {
    if (!account) return;
    setFormName(account.name || '');
    setFormIndustry(account.industry || '');
    setFormWebsite(account.website || '');
    setFormPhone(account.phone || '');
    setFormAddressStreet(account.addressStreet || '');
    setFormAddressCity(account.addressCity || '');
    setFormAddressState(account.addressState || '');
    setFormAddressZip(account.addressZip || '');
    setFormAddressCountry(account.addressCountry || '');
    setFormRevenue(account.annualRevenue?.toString() || '');
    setFormEmployees(account.employeeCount?.toString() || '');
    setFormDescription(account.description || '');
    setEditOpen(true);
  }

  async function handleEdit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (!formName.trim() || !id) return;

    setSaving(true);
    try {
      await updateAccount(id, {
        name: formName.trim(),
        industry: formIndustry || undefined,
        website: formWebsite.trim() || undefined,
        phone: formPhone.trim() || undefined,
        addressStreet: formAddressStreet.trim() || undefined,
        addressCity: formAddressCity.trim() || undefined,
        addressState: formAddressState.trim() || undefined,
        addressZip: formAddressZip.trim() || undefined,
        addressCountry: formAddressCountry.trim() || undefined,
        annualRevenue: formRevenue ? Number(formRevenue) : undefined,
        employeeCount: formEmployees ? Number(formEmployees) : undefined,
        description: formDescription.trim() || undefined,
      });
      addToast('success', 'Account updated successfully');
      setEditOpen(false);
      refetch();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to update account');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    setDeleting(true);
    try {
      await deleteAccount(id);
      addToast('success', 'Account deleted successfully');
      navigate('/accounts');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete account');
    } finally {
      setDeleting(false);
    }
  }

  function getStageInfo(stage: string) {
    return OPPORTUNITY_STAGES.find((s) => s.value === stage);
  }

  const industryOptions = INDUSTRIES.map((ind) => ({ value: ind, label: ind }));

  // Loading state
  if (loading) {
    return (
      <div>
        <TopBar breadcrumbs={[{ label: 'Accounts', href: '/accounts' }, { label: 'Loading...' }]} />
        <div className="mt-6 space-y-6">
          <div className="flex items-center gap-4">
            <Skeleton width="250px" height="28px" />
            <Skeleton width="80px" height="24px" rounded="full" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow-card border border-gray-100 p-4">
                <SkeletonText lines={6} />
              </div>
            </div>
            <div className="space-y-6">
              <div className="bg-white rounded-lg shadow-card border border-gray-100 p-4">
                <SkeletonText lines={3} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !account) {
    return (
      <div>
        <TopBar breadcrumbs={[{ label: 'Accounts', href: '/accounts' }, { label: 'Error' }]} />
        <div className="mt-6">
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {error || 'Account not found'}
          </div>
        </div>
      </div>
    );
  }

  const address = [account.addressStreet, account.addressCity, account.addressState, account.addressZip, account.addressCountry]
    .filter(Boolean)
    .join(', ');

  return (
    <div>
      <TopBar
        breadcrumbs={[{ label: 'Accounts', href: '/accounts' }, { label: account.name }]}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" icon={<Pencil className="h-4 w-4" />} onClick={openEdit}>
              Edit
            </Button>
            <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeleteOpen(true)}>
              Delete
            </Button>
          </div>
        }
      />

      <div className="mt-6">
        {/* Header */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-4 mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{account.name}</h1>
          {account.industry && (
            <Badge variant="info">{account.industry}</Badge>
          )}
          <span className="text-sm text-gray-500">Created {formatDate(account.createdAt)}</span>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column - Account details */}
          <div className="lg:col-span-2">
            <Card title="Account Information">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Name</dt>
                  <dd className="mt-1 text-sm text-gray-900">{account.name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Industry</dt>
                  <dd className="mt-1 text-sm text-gray-900">{account.industry || '--'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5" /> Website
                  </dt>
                  <dd className="mt-1 text-sm">
                    {account.website ? (
                      <a
                        href={account.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 hover:text-indigo-800 transition-colors duration-150 break-all"
                      >
                        {account.website}
                      </a>
                    ) : (
                      <span className="text-gray-400">--</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" /> Phone
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">{account.phone || '--'}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> Address
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">{address || '--'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Annual Revenue</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {account.annualRevenue ? formatCurrency(account.annualRevenue) : '--'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Employees</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {account.employeeCount?.toLocaleString() || '--'}
                  </dd>
                </div>
                {account.description && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Description</dt>
                    <dd className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">{account.description}</dd>
                  </div>
                )}
              </dl>
            </Card>
          </div>

          {/* Right column - Related data */}
          <div className="space-y-6">
            {/* Related Contacts */}
            <Card
              title="Contacts"
              actions={
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <Users className="h-3.5 w-3.5" />
                  {account.contacts?.length ?? 0}
                </span>
              }
            >
              {(!account.contacts || account.contacts.length === 0) ? (
                <p className="text-sm text-gray-500 text-center py-2">No contacts linked</p>
              ) : (
                <ul className="divide-y divide-gray-50">
                  {account.contacts.map((contact) => (
                    <li key={contact.id}>
                      <Link
                        to={`/contacts/${contact.id}`}
                        className="flex items-center gap-3 py-2 hover:bg-gray-50 -mx-4 px-4 transition-colors duration-150"
                      >
                        <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-medium text-indigo-700">
                            {(contact.firstName?.[0] || '').toUpperCase()}
                            {(contact.lastName?.[0] || '').toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {contact.firstName} {contact.lastName}
                          </p>
                          {contact.title && (
                            <p className="text-xs text-gray-500 truncate">{contact.title}</p>
                          )}
                          {contact.email && (
                            <p className="text-xs text-gray-400 truncate">{contact.email}</p>
                          )}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* Related Opportunities */}
            <Card
              title="Opportunities"
              actions={
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <Target className="h-3.5 w-3.5" />
                  {account.opportunities?.length ?? 0}
                </span>
              }
            >
              {(!account.opportunities || account.opportunities.length === 0) ? (
                <p className="text-sm text-gray-500 text-center py-2">No opportunities linked</p>
              ) : (
                <ul className="divide-y divide-gray-50">
                  {account.opportunities.map((opp) => {
                    const stageInfo = getStageInfo(opp.stage);
                    return (
                      <li key={opp.id}>
                        <Link
                          to={`/opportunities/${opp.id}`}
                          className="flex items-center justify-between py-2 hover:bg-gray-50 -mx-4 px-4 transition-colors duration-150"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-gray-900 truncate">{opp.name}</p>
                            {stageInfo && (
                              <span
                                className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium mt-0.5"
                                style={{
                                  backgroundColor: `${stageInfo.color}15`,
                                  color: stageInfo.color,
                                }}
                              >
                                {stageInfo.label}
                              </span>
                            )}
                          </div>
                          {opp.amount != null && (
                            <span className="text-sm font-medium text-gray-700 ml-2">
                              {formatCurrency(opp.amount)}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
        </div>
      </div>

      {/* Edit SlideOver */}
      <SlideOver open={editOpen} onClose={() => setEditOpen(false)} title="Edit Account">
        <form onSubmit={handleEdit} className="space-y-4">
          <Input
            label="Account Name"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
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
          />
          <Input
            label="Street Address"
            value={formAddressStreet}
            onChange={(e) => setFormAddressStreet(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="City"
              value={formAddressCity}
              onChange={(e) => setFormAddressCity(e.target.value)}
            />
            <Input
              label="State"
              value={formAddressState}
              onChange={(e) => setFormAddressState(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Zip Code"
              value={formAddressZip}
              onChange={(e) => setFormAddressZip(e.target.value)}
            />
            <Input
              label="Country"
              value={formAddressCountry}
              onChange={(e) => setFormAddressCountry(e.target.value)}
            />
          </div>
          <Input
            label="Annual Revenue"
            type="number"
            value={formRevenue}
            onChange={(e) => setFormRevenue(e.target.value)}
            placeholder="0"
          />
          <Input
            label="Employee Count"
            type="number"
            value={formEmployees}
            onChange={(e) => setFormEmployees(e.target.value)}
            placeholder="0"
          />
          <Textarea
            label="Description"
            value={formDescription}
            onChange={(e) => setFormDescription(e.target.value)}
          />
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving} disabled={!formName.trim()}>
              Save Changes
            </Button>
          </div>
        </form>
      </SlideOver>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Account"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleDelete}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-gray-600">
          Are you sure you want to delete <strong>{account.name}</strong>? This action cannot be undone
          and will remove all associated data.
        </p>
      </Modal>
    </div>
  );
}
