import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  useDroppable,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { TopBar } from '../../components/layout/TopBar';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { Skeleton } from '../../components/ui/Skeleton';
import { useOpportunities, updateOpportunity } from '../../api/opportunities';
import { useUIStore } from '../../stores/uiStore';
import { cn } from '../../utils/cn';
import { formatCurrency, formatDate } from '../../utils/format';
import { OPPORTUNITY_STAGES } from '@novacrm/shared';
import type { Opportunity } from '@novacrm/shared';
import { GripVertical, Calendar, Percent, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';

// ── Types ──────────────────────────────────────────────────────

interface OpportunityWithAccount extends Opportunity {
  account?: { id: string; name: string } | null;
}

// ── Opportunity Card (draggable) ───────────────────────────────

interface OpportunityCardProps {
  opportunity: OpportunityWithAccount;
  isDragOverlay?: boolean;
}

function OpportunityCardContent({ opportunity, isDragOverlay = false }: OpportunityCardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-lg border border-gray-100 shadow-card p-3 transition-all duration-150',
        isDragOverlay ? 'shadow-lg ring-2 ring-indigo-200 rotate-2' : 'hover:shadow-md'
      )}
    >
      <div className="flex items-start gap-2">
        <GripVertical className="h-4 w-4 text-gray-300 flex-shrink-0 mt-0.5 cursor-grab" />
        <div className="flex-1 min-w-0">
          <Link
            to={`/opportunities/${opportunity.id}`}
            className="text-sm font-semibold text-gray-900 hover:text-indigo-600 transition-colors duration-150 block truncate"
            onClick={(e) => {
              if (isDragOverlay) e.preventDefault();
            }}
          >
            {opportunity.name}
          </Link>

          {opportunity.account && (
            <div className="flex items-center gap-1 mt-1">
              <Building2 className="h-3 w-3 text-gray-400" />
              <span className="text-xs text-gray-500 truncate">{opportunity.account.name}</span>
            </div>
          )}

          <div className="mt-2 flex items-center gap-3">
            {opportunity.amount != null && (
              <span className="text-sm font-bold text-gray-900">
                {formatCurrency(opportunity.amount)}
              </span>
            )}
            {opportunity.probability != null && (
              <span className="flex items-center gap-0.5 text-xs text-gray-500">
                <Percent className="h-3 w-3" />
                {opportunity.probability}%
              </span>
            )}
          </div>

          {opportunity.closeDate && (
            <div className="mt-1.5 flex items-center gap-1 text-xs text-gray-400">
              <Calendar className="h-3 w-3" />
              <span>{formatDate(opportunity.closeDate)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SortableOpportunityCard({ opportunity }: { opportunity: OpportunityWithAccount }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: opportunity.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <OpportunityCardContent opportunity={opportunity} />
    </div>
  );
}

// ── Stage Column (droppable) ───────────────────────────────────

interface StageColumnProps {
  stage: typeof OPPORTUNITY_STAGES[number];
  opportunities: OpportunityWithAccount[];
}

function StageColumn({ stage, opportunities }: StageColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.value });

  const totalValue = opportunities.reduce((sum, o) => sum + (o.amount ?? 0), 0);
  const opportunityIds = opportunities.map((o) => o.id);

  return (
    <div
      className={cn(
        'flex-shrink-0 w-[240px] sm:w-[280px] flex flex-col bg-gray-50 rounded-lg border border-gray-200 transition-colors duration-150',
        isOver && 'bg-indigo-50/50 border-indigo-200'
      )}
    >
      {/* Column Header */}
      <div
        className="px-3 py-3 border-b border-gray-200 rounded-t-lg"
        style={{ borderTop: `4px solid ${stage.color}` }}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900">{stage.label}</h3>
          <Badge variant="default" size="sm">
            {opportunities.length}
          </Badge>
        </div>
        <p className="text-xs text-gray-500 mt-1">{formatCurrency(totalValue)}</p>
      </div>

      {/* Column Body */}
      <div ref={setNodeRef} className="flex-1 p-2 space-y-2 overflow-y-auto min-h-[200px]">
        <SortableContext items={opportunityIds} strategy={verticalListSortingStrategy}>
          {opportunities.map((opp) => (
            <SortableOpportunityCard key={opp.id} opportunity={opp} />
          ))}
        </SortableContext>

        {opportunities.length === 0 && (
          <div className="flex items-center justify-center h-20 text-xs text-gray-400">
            No opportunities
          </div>
        )}
      </div>
    </div>
  );
}

// ── Pipeline Skeleton ──────────────────────────────────────────

function PipelineSkeleton() {
  return (
    <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-4 -mx-4 px-4 md:mx-0 md:px-0 touch-pan-x">
      {OPPORTUNITY_STAGES.map((stage) => (
        <div
          key={stage.value}
          className="flex-shrink-0 w-[240px] sm:w-[280px] bg-gray-50 rounded-lg border border-gray-200"
          style={{ borderTop: `4px solid ${stage.color}` }}
        >
          <div className="px-3 py-3 border-b border-gray-200">
            <Skeleton height="14px" className="w-20" rounded="sm" />
            <Skeleton height="12px" className="w-16 mt-1" rounded="sm" />
          </div>
          <div className="p-2 space-y-2">
            {Array.from({ length: Math.floor(Math.random() * 3) + 1 }).map((_, i) => (
              <div key={i} className="bg-white rounded-lg border border-gray-100 p-3 space-y-2">
                <Skeleton height="14px" className="w-3/4" rounded="sm" />
                <Skeleton height="10px" className="w-1/2" rounded="sm" />
                <Skeleton height="16px" className="w-20" rounded="sm" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main Pipeline Component ────────────────────────────────────

export function OpportunityPipeline() {
  const { data: opportunities, loading, error, refetch } = useOpportunities({ limit: 100 });
  const addToast = useUIStore((s) => s.addToast);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [localOpportunities, setLocalOpportunities] = useState<Opportunity[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);

  // Sync local state with fetched data
  const opps: Opportunity[] = localOpportunities.length > 0 ? localOpportunities : opportunities;

  // Update local state when data changes from server
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (opportunities.length > 0 && !isUpdating) {
      setLocalOpportunities(opportunities);
    }
  }, [opportunities, isUpdating]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 8,
      },
    })
  );

  // Group opportunities by stage
  const grouped = useMemo(() => {
    const map = new Map<string, OpportunityWithAccount[]>();
    for (const stage of OPPORTUNITY_STAGES) {
      map.set(stage.value, []);
    }
    for (const opp of opps) {
      const stage = opp.stage ?? 'prospecting';
      const list = map.get(stage);
      if (list) {
        list.push(opp as OpportunityWithAccount);
      }
    }
    return map;
  }, [opps]);

  const activeOpportunity = useMemo(
    () => (activeId ? opps.find((o) => o.id === activeId) : null),
    [activeId, opps]
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  }, []);

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      setActiveId(null);

      const { active, over } = event;
      if (!over) return;

      const draggedId = String(active.id);
      const overId = String(over.id);

      // Determine the target stage
      // `over` could be a stage column (droppable) or another opportunity card (sortable)
      const stageValues = OPPORTUNITY_STAGES.map((s) => s.value);
      let targetStage: string;

      if (stageValues.includes(overId as typeof stageValues[number])) {
        targetStage = overId;
      } else {
        // over is another card - find its stage
        const overOpp = opps.find((o) => o.id === overId);
        if (!overOpp) return;
        targetStage = overOpp.stage ?? 'prospecting';
      }

      const draggedOpp = opps.find((o) => o.id === draggedId);
      if (!draggedOpp) return;

      const currentStage = draggedOpp.stage ?? 'prospecting';
      if (currentStage === targetStage) return;

      // Find the new probability for the target stage
      const targetStageDef = OPPORTUNITY_STAGES.find((s) => s.value === targetStage);
      const newProbability = targetStageDef?.probability ?? draggedOpp.probability;

      // Optimistic update
      setIsUpdating(true);
      setLocalOpportunities((prev) =>
        prev.map((o) =>
          o.id === draggedId ? { ...o, stage: targetStage, probability: newProbability } : o
        )
      );

      try {
        await updateOpportunity(draggedId, { stage: targetStage, probability: newProbability });
        addToast('success', `Moved "${draggedOpp.name}" to ${targetStageDef?.label ?? targetStage}`);
        // Refetch to get fresh data
        await refetch();
      } catch (err) {
        // Revert on error
        setLocalOpportunities((prev) =>
          prev.map((o) =>
            o.id === draggedId ? { ...o, stage: currentStage, probability: draggedOpp.probability } : o
          )
        );
        addToast('error', `Failed to update stage: ${err instanceof Error ? err.message : 'Unknown error'}`);
      } finally {
        setIsUpdating(false);
      }
    },
    [opps, addToast, refetch]
  );

  return (
    <div>
      <TopBar
        breadcrumbs={[
          { label: 'Opportunities', href: '/opportunities' },
          { label: 'Pipeline' },
        ]}
        actions={
          isUpdating ? (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Spinner size="sm" />
              <span>Saving...</span>
            </div>
          ) : undefined
        }
      />

      <div className="mt-6">
        {loading && opps.length === 0 && <PipelineSkeleton />}

        {error && (
          <div className="bg-rose-50 text-rose-700 rounded-lg p-4 text-sm">
            {error}
          </div>
        )}

        {!loading || opps.length > 0 ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-4 -mx-4 px-4 md:mx-0 md:px-0 touch-pan-x">
              {OPPORTUNITY_STAGES.map((stage) => (
                <StageColumn
                  key={stage.value}
                  stage={stage}
                  opportunities={grouped.get(stage.value) ?? []}
                />
              ))}
            </div>

            <DragOverlay>
              {activeOpportunity ? (
                <div className="w-[220px] sm:w-[260px]">
                  <OpportunityCardContent
                    opportunity={activeOpportunity as OpportunityWithAccount}
                    isDragOverlay
                  />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        ) : null}
      </div>
    </div>
  );
}
