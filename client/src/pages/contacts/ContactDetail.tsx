import { useState, FormEvent } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Pencil, Trash2, Mail, Phone, Building2, Target } from 'lucide-react';
import { TopBar } from '../../components/layout/TopBar';
import { Button, Input, Select, Card, Modal, Skeleton, SkeletonText } from '../../components/ui';
import { SlideOver } from '../../components/forms/SlideOver';
import { useContact, updateContact, deleteContact } from '../../api/contacts';
import { useAccounts } from '../../api/accounts';
import { useUIStore } from '../../stores/uiStore';
import { formatDate, formatCurrency } from '../../utils/format';
import { OPPORTUNITY_STAGES } from '@novacrm/shared';

export function ContactDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const addToast = useUIStore((s) => s.addToast);

  const { data: contact, loading, error, refetch } = useContact(id!);
  const { data: allAccounts } = useAccounts({ limit: 100 });

  // Edit state
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formFirstName, setFormFirstName] = useState('');
  const [formLastName, setFormLastName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formMobile, setFormMobile] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDepartment, setFormDepartment] = useState('');
  const [formAccountId, setFormAccountId] = useState('');

  // Delete state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function openEdit() {
    if (!contact) return;
    setFormFirstName(contact.firstName || '');
    setFormLastName(contact.lastName || '');
    setFormEmail(contact.email || '');
    setFormPhone(contact.phone || '');
    setFormMobile(contact.mobile || '');
    setFormTitle(contact.title || '');
    setFormDepartment(contact.department || '');
    setFormAccountId(contact.accountId || '');
    setEditOpen(true);
  }

  async function handleEdit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (!formFirstName.trim() || !formLastName.trim() || !id) return;

    setSaving(true);
    try {
      await updateContact(id, {
        firstName: formFirstName.trim(),
        lastName: formLastName.trim(),
        email: formEmail.trim() || undefined,
        phone: formPhone.trim() || undefined,
        mobile: formMobile.trim() || undefined,
        title: formTitle.trim() || undefined,
        department: formDepartment.trim() || undefined,
        accountId: formAccountId || undefined,
      });
      addToast('success', 'Contact updated successfully');
      setEditOpen(false);
      refetch();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to update contact');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    setDeleting(true);
    try {
      await deleteContact(id);
      addToast('success', 'Contact deleted successfully');
      navigate('/contacts');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete contact');
    } finally {
      setDeleting(false);
    }
  }

  function getStageInfo(stage: string) {
    return OPPORTUNITY_STAGES.find((s) => s.value === stage);
  }

  const accountOptions = allAccounts.map((a) => ({ value: a.id, label: a.name }));

  // Loading state
  if (loading) {
    return (
      <div>
        <TopBar breadcrumbs={[{ label: 'Contacts', href: '/contacts' }, { label: 'Loading...' }]} />
        <div className="mt-6 space-y-6">
          <div className="flex items-center gap-4">
            <Skeleton width="250px" height="28px" />
            <Skeleton width="120px" height="20px" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow-card border border-gray-100 p-4">
                <SkeletonText lines={5} />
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
  if (error || !contact) {
    return (
      <div>
        <TopBar breadcrumbs={[{ label: 'Contacts', href: '/contacts' }, { label: 'Error' }]} />
        <div className="mt-6">
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {error || 'Contact not found'}
          </div>
        </div>
      </div>
    );
  }

  const fullName = `${contact.firstName} ${contact.lastName}`;

  return (
    <div>
      <TopBar
        breadcrumbs={[{ label: 'Contacts', href: '/contacts' }, { label: fullName }]}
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
        <div className="flex items-center gap-3 sm:gap-4 mb-6">
          <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
            <span className="text-base sm:text-lg font-semibold text-indigo-700">
              {(contact.firstName?.[0] || '').toUpperCase()}
              {(contact.lastName?.[0] || '').toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 truncate">{fullName}</h1>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-0.5">
              {contact.title && <span className="text-sm text-gray-600">{contact.title}</span>}
              {contact.account && (
                <Link
                  to={`/accounts/${contact.account.id}`}
                  className="text-sm text-indigo-600 hover:text-indigo-800 transition-colors duration-150"
                >
                  {contact.account.name}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column - Contact details */}
          <div className="lg:col-span-2">
            <Card title="Contact Information">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">First Name</dt>
                  <dd className="mt-1 text-sm text-gray-900">{contact.firstName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Last Name</dt>
                  <dd className="mt-1 text-sm text-gray-900">{contact.lastName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5" /> Email
                  </dt>
                  <dd className="mt-1 text-sm">
                    {contact.email ? (
                      <a
                        href={`mailto:${contact.email}`}
                        className="text-indigo-600 hover:text-indigo-800 transition-colors duration-150"
                      >
                        {contact.email}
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
                  <dd className="mt-1 text-sm text-gray-900">{contact.phone || '--'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Mobile</dt>
                  <dd className="mt-1 text-sm text-gray-900">{contact.mobile || '--'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Title</dt>
                  <dd className="mt-1 text-sm text-gray-900">{contact.title || '--'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Department</dt>
                  <dd className="mt-1 text-sm text-gray-900">{contact.department || '--'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Created</dt>
                  <dd className="mt-1 text-sm text-gray-900">{formatDate(contact.createdAt)}</dd>
                </div>
              </dl>
            </Card>
          </div>

          {/* Right column - Related data */}
          <div className="space-y-6">
            {/* Account Card */}
            <Card
              title="Account"
              actions={
                <Building2 className="h-3.5 w-3.5 text-gray-400" />
              }
            >
              {contact.account ? (
                <Link
                  to={`/accounts/${contact.account.id}`}
                  className="flex items-center gap-3 py-1 hover:bg-gray-50 -mx-4 px-4 rounded transition-colors duration-150"
                >
                  <div className="h-8 w-8 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0">
                    <Building2 className="h-4 w-4 text-indigo-700" />
                  </div>
                  <span className="text-sm font-medium text-gray-900">{contact.account.name}</span>
                </Link>
              ) : (
                <p className="text-sm text-gray-500 text-center py-2">No account linked</p>
              )}
            </Card>

            {/* Related Opportunities */}
            <Card
              title="Opportunities"
              actions={
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <Target className="h-3.5 w-3.5" />
                  {contact.opportunities?.length ?? 0}
                </span>
              }
            >
              {(!contact.opportunities || contact.opportunities.length === 0) ? (
                <p className="text-sm text-gray-500 text-center py-2">No opportunities linked</p>
              ) : (
                <ul className="divide-y divide-gray-50">
                  {contact.opportunities.map((opp) => {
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
      <SlideOver open={editOpen} onClose={() => setEditOpen(false)} title="Edit Contact">
        <form onSubmit={handleEdit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="First Name"
              value={formFirstName}
              onChange={(e) => setFormFirstName(e.target.value)}
              required
            />
            <Input
              label="Last Name"
              value={formLastName}
              onChange={(e) => setFormLastName(e.target.value)}
              required
            />
          </div>
          <Input
            label="Email"
            type="email"
            value={formEmail}
            onChange={(e) => setFormEmail(e.target.value)}
          />
          <Input
            label="Phone"
            type="tel"
            value={formPhone}
            onChange={(e) => setFormPhone(e.target.value)}
          />
          <Input
            label="Mobile"
            type="tel"
            value={formMobile}
            onChange={(e) => setFormMobile(e.target.value)}
          />
          <Input
            label="Title"
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
          />
          <Input
            label="Department"
            value={formDepartment}
            onChange={(e) => setFormDepartment(e.target.value)}
          />
          <Select
            label="Account"
            options={accountOptions}
            value={formAccountId}
            onChange={(e) => setFormAccountId(e.target.value)}
            placeholder="Select account (optional)"
          />
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={saving}
              disabled={!formFirstName.trim() || !formLastName.trim()}
            >
              Save Changes
            </Button>
          </div>
        </form>
      </SlideOver>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Contact"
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
          Are you sure you want to delete <strong>{fullName}</strong>? This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
