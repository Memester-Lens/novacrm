import { useState, FormEvent } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Pencil, Trash2, Building2, User, Clock, MessageSquare, PhoneCall, Mail, ArrowRight } from 'lucide-react';
import { TopBar } from '../../components/layout/TopBar';
import { Button, Input, Select, Textarea, Card, Modal, Skeleton, SkeletonText } from '../../components/ui';
import { SlideOver } from '../../components/forms/SlideOver';
import { useOpportunity, updateOpportunity, deleteOpportunity } from '../../api/opportunities';
import { useAccounts } from '../../api/accounts';
import { useContacts } from '../../api/contacts';
import { useUIStore } from '../../stores/uiStore';
import { formatCurrency, formatDate, formatRelativeTime } from '../../utils/format';
import { cn } from '../../utils/cn';
import { OPPORTUNITY_STAGES } from '@novacrm/shared';
import type { Activity } from '@novacrm/shared';

function StageProgression({ currentStage }: { currentStage: string }) {
  // Filter out closed_lost for the progression display; show it separately if current
  const progressionStages = OPPORTUNITY_STAGES.filter((s) => s.value !== 'closed_lost');
  const currentIndex = progressionStages.findIndex((s) => s.value === currentStage);
  const isClosedLost = currentStage === 'closed_lost';

  return (
    <div className="mb-6 overflow-x-auto">
      <div className="flex items-center gap-0 min-w-[500px] sm:min-w-0">
        {progressionStages.map((stage, index) => {
          const isCompleted = !isClosedLost && currentIndex >= 0 && index <= currentIndex;
          const isCurrent = !isClosedLost && stage.value === currentStage;

          return (
            <div key={stage.value} className="flex items-center flex-1 last:flex-initial">
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    'h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors duration-150 border-2',
                    isCurrent
                      ? 'border-indigo-500 bg-indigo-500 text-white'
                      : isCompleted
                        ? 'border-indigo-500 bg-indigo-100 text-indigo-700'
                        : 'border-gray-200 bg-white text-gray-400'
                  )}
                >
                  {index + 1}
                </div>
                <span
                  className={cn(
                    'text-[10px] mt-1 text-center whitespace-nowrap font-medium',
                    isCurrent ? 'text-indigo-700' : isCompleted ? 'text-indigo-600' : 'text-gray-400'
                  )}
                >
                  {stage.label}
                </span>
              </div>
              {index < progressionStages.length - 1 && (
                <div
                  className={cn(
                    'flex-1 h-0.5 mx-1 mt-[-16px]',
                    !isClosedLost && currentIndex >= 0 && index < currentIndex
                      ? 'bg-indigo-500'
                      : 'bg-gray-200'
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
      {isClosedLost && (
        <div className="mt-3 flex items-center gap-2">
          <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
            Closed Lost
          </span>
        </div>
      )}
    </div>
  );
}

function getActivityIcon(type: string) {
  switch (type) {
    case 'note':
      return MessageSquare;
    case 'call':
      return PhoneCall;
    case 'email':
      return Mail;
    case 'stage_change':
      return ArrowRight;
    default:
      return Clock;
  }
}

function getActivityColor(type: string) {
  switch (type) {
    case 'note':
      return 'bg-blue-100 text-blue-600';
    case 'call':
      return 'bg-green-100 text-green-600';
    case 'email':
      return 'bg-purple-100 text-purple-600';
    case 'stage_change':
      return 'bg-amber-100 text-amber-600';
    default:
      return 'bg-gray-100 text-gray-600';
  }
}

function ActivityTimeline({ activities }: { activities: Activity[] }) {
  if (!activities || activities.length === 0) {
    return <p className="text-sm text-gray-500 text-center py-4">No activities yet</p>;
  }

  return (
    <div className="flow-root">
      <ul className="-mb-4">
        {activities.map((activity, index) => {
          const Icon = getActivityIcon(activity.type);
          const colorClass = getActivityColor(activity.type);
          const isLast = index === activities.length - 1;

          return (
            <li key={activity.id} className="relative pb-4">
              {!isLast && (
                <span className="absolute left-4 top-8 -ml-px h-full w-0.5 bg-gray-200" />
              )}
              <div className="relative flex items-start gap-3">
                <div className={cn('h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0', colorClass)}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-900">
                      {activity.subject || activity.type.replace('_', ' ')}
                    </p>
                    <span className="text-xs text-gray-500 whitespace-nowrap ml-2">
                      {formatRelativeTime(activity.createdAt)}
                    </span>
                  </div>
                  {activity.body && (
                    <p className="mt-0.5 text-sm text-gray-600">{activity.body}</p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function OpportunityDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const addToast = useUIStore((s) => s.addToast);

  const { data: opportunity, loading, error, refetch } = useOpportunity(id!);
  const { data: allAccounts } = useAccounts({ limit: 100 });
  const { data: allContacts } = useContacts({ limit: 100 });

  // Edit state
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formName, setFormName] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formStage, setFormStage] = useState('');
  const [formProbability, setFormProbability] = useState('');
  const [formCloseDate, setFormCloseDate] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formAccountId, setFormAccountId] = useState('');
  const [formContactId, setFormContactId] = useState('');

  // Delete state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function openEdit() {
    if (!opportunity) return;
    setFormName(opportunity.name || '');
    setFormAmount(opportunity.amount?.toString() || '');
    setFormStage(opportunity.stage || 'prospecting');
    setFormProbability(opportunity.probability?.toString() || '');
    setFormCloseDate(opportunity.closeDate || '');
    setFormDescription(opportunity.description || '');
    setFormAccountId(opportunity.accountId || '');
    setFormContactId(opportunity.contactId || '');
    setEditOpen(true);
  }

  async function handleEdit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (!formName.trim() || !id) return;

    setSaving(true);
    try {
      await updateOpportunity(id, {
        name: formName.trim(),
        amount: formAmount ? Number(formAmount) : undefined,
        stage: formStage,
        probability: formProbability ? Number(formProbability) : undefined,
        closeDate: formCloseDate || undefined,
        description: formDescription.trim() || undefined,
        accountId: formAccountId || undefined,
        contactId: formContactId || undefined,
      });
      addToast('success', 'Opportunity updated successfully');
      setEditOpen(false);
      refetch();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to update opportunity');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    setDeleting(true);
    try {
      await deleteOpportunity(id);
      addToast('success', 'Opportunity deleted successfully');
      navigate('/opportunities');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete opportunity');
    } finally {
      setDeleting(false);
    }
  }

  function getStageInfo(stage: string) {
    return OPPORTUNITY_STAGES.find((s) => s.value === stage);
  }

  const stageOptions = OPPORTUNITY_STAGES.map((s) => ({ value: s.value, label: s.label }));
  const accountOptions = allAccounts.map((a) => ({ value: a.id, label: a.name }));
  const contactOptions = allContacts.map((c) => ({
    value: c.id,
    label: `${c.firstName} ${c.lastName}`,
  }));

  // Loading state
  if (loading) {
    return (
      <div>
        <TopBar breadcrumbs={[{ label: 'Opportunities', href: '/opportunities' }, { label: 'Loading...' }]} />
        <div className="mt-6 space-y-6">
          <div className="flex items-center gap-4">
            <Skeleton width="250px" height="28px" />
            <Skeleton width="100px" height="28px" />
            <Skeleton width="80px" height="24px" rounded="full" />
          </div>
          <Skeleton width="100%" height="60px" />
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
  if (error || !opportunity) {
    return (
      <div>
        <TopBar breadcrumbs={[{ label: 'Opportunities', href: '/opportunities' }, { label: 'Error' }]} />
        <div className="mt-6">
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {error || 'Opportunity not found'}
          </div>
        </div>
      </div>
    );
  }

  const stageInfo = getStageInfo(opportunity.stage);

  return (
    <div>
      <TopBar
        breadcrumbs={[{ label: 'Opportunities', href: '/opportunities' }, { label: opportunity.name }]}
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
        <div className="flex flex-wrap items-center gap-2 sm:gap-4 mb-4">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{opportunity.name}</h1>
          {opportunity.amount != null && (
            <span className="text-xl sm:text-2xl font-bold text-gray-700">
              {formatCurrency(opportunity.amount)}
            </span>
          )}
          {stageInfo && (
            <span
              className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium"
              style={{
                backgroundColor: `${stageInfo.color}15`,
                color: stageInfo.color,
              }}
            >
              {stageInfo.label}
            </span>
          )}
        </div>

        {/* Stage Progression */}
        <StageProgression currentStage={opportunity.stage} />

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Fields Card */}
            <Card title="Opportunity Details">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Name</dt>
                  <dd className="mt-1 text-sm text-gray-900">{opportunity.name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Amount</dt>
                  <dd className="mt-1 text-sm text-gray-900 font-medium">
                    {opportunity.amount != null ? formatCurrency(opportunity.amount) : '--'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Stage</dt>
                  <dd className="mt-1">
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
                      <span className="text-sm text-gray-900">{opportunity.stage}</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Probability</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {opportunity.probability != null ? `${opportunity.probability}%` : '--'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Close Date</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {opportunity.closeDate ? formatDate(opportunity.closeDate) : '--'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Created</dt>
                  <dd className="mt-1 text-sm text-gray-900">{formatDate(opportunity.createdAt)}</dd>
                </div>
                {opportunity.description && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Description</dt>
                    <dd className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">{opportunity.description}</dd>
                  </div>
                )}
              </dl>
            </Card>

            {/* Activity Timeline */}
            <Card title="Activity Timeline">
              <ActivityTimeline activities={opportunity.activities || []} />
            </Card>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            {/* Account Card */}
            <Card
              title="Account"
              actions={<Building2 className="h-3.5 w-3.5 text-gray-400" />}
            >
              {opportunity.account ? (
                <Link
                  to={`/accounts/${opportunity.account.id}`}
                  className="flex items-center gap-3 py-1 hover:bg-gray-50 -mx-4 px-4 rounded transition-colors duration-150"
                >
                  <div className="h-8 w-8 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0">
                    <Building2 className="h-4 w-4 text-indigo-700" />
                  </div>
                  <span className="text-sm font-medium text-gray-900">{opportunity.account.name}</span>
                </Link>
              ) : (
                <p className="text-sm text-gray-500 text-center py-2">No account linked</p>
              )}
            </Card>

            {/* Contact Card */}
            <Card
              title="Contact"
              actions={<User className="h-3.5 w-3.5 text-gray-400" />}
            >
              {opportunity.contact ? (
                <Link
                  to={`/contacts/${opportunity.contact.id}`}
                  className="flex items-center gap-3 py-1 hover:bg-gray-50 -mx-4 px-4 rounded transition-colors duration-150"
                >
                  <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-medium text-indigo-700">
                      {(opportunity.contact.firstName?.[0] || '').toUpperCase()}
                      {(opportunity.contact.lastName?.[0] || '').toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {opportunity.contact.firstName} {opportunity.contact.lastName}
                    </p>
                    {opportunity.contact.email && (
                      <p className="text-xs text-gray-500 truncate">{opportunity.contact.email}</p>
                    )}
                  </div>
                </Link>
              ) : (
                <p className="text-sm text-gray-500 text-center py-2">No contact linked</p>
              )}
            </Card>
          </div>
        </div>
      </div>

      {/* Edit SlideOver */}
      <SlideOver open={editOpen} onClose={() => setEditOpen(false)} title="Edit Opportunity">
        <form onSubmit={handleEdit} className="space-y-4">
          <Input
            label="Opportunity Name"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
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
        title="Delete Opportunity"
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
          Are you sure you want to delete <strong>{opportunity.name}</strong>? This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
