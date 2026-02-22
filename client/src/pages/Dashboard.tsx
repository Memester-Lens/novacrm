import { useState, useEffect, useRef, useCallback } from 'react';
import { TopBar } from '../components/layout/TopBar';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { Badge } from '../components/ui/Badge';
import { apiClient } from '../api/client';
import { formatCurrency, formatRelativeTime } from '../utils/format';
import { cn } from '../utils/cn';
import { OPPORTUNITY_STAGES } from '@novacrm/shared';
import type { Activity } from '@novacrm/shared';
import {
  DollarSign,
  Trophy,
  Building2,
  Target,
  FileText,
  Phone,
  Mail,
  ArrowRightLeft,
  Edit3,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────

interface StageDistribution {
  stage: string;
  count: number;
  value: number;
}

interface DashboardData {
  totalAccounts: number;
  totalContacts: number;
  totalOpportunities: number;
  totalPipelineValue: number;
  wonDealsValue: number;
  lostDealsCount: number;
  stageDistribution: StageDistribution[];
  recentActivities: Activity[];
}

// ── Animated Counter Hook ──────────────────────────────────────

function useAnimatedCounter(target: number, duration = 1200): number {
  const [current, setCurrent] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (target === 0) {
      setCurrent(0);
      return;
    }

    const startTime = performance.now();
    const startValue = 0;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(startValue + (target - startValue) * eased);
      setCurrent(value);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [target, duration]);

  return current;
}

// ── Metric Card Component ──────────────────────────────────────

interface MetricCardProps {
  label: string;
  value: number;
  format?: 'currency' | 'count';
  icon: React.ElementType;
  accentColor: string;
  bgColor: string;
  iconColor: string;
}

function MetricCard({ label, value, format = 'count', icon: Icon, accentColor, bgColor, iconColor }: MetricCardProps) {
  const animated = useAnimatedCounter(value);
  const displayValue = format === 'currency' ? formatCurrency(animated) : animated.toLocaleString();

  return (
    <div className="bg-white rounded-lg shadow-card border border-gray-100 p-4 sm:p-5 transition-all duration-150 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs sm:text-sm font-medium text-gray-500 truncate">{label}</p>
          <p className={cn('mt-1 sm:mt-2 text-2xl sm:text-[32px] font-bold leading-tight truncate', accentColor)}>
            {displayValue}
          </p>
        </div>
        <div className={cn('rounded-lg p-2 sm:p-2.5 flex-shrink-0 ml-2', bgColor)}>
          <Icon className={cn('h-4 w-4 sm:h-5 sm:w-5', iconColor)} />
        </div>
      </div>
    </div>
  );
}

// ── Activity Icon Helper ──────────────────────────────────────

function getActivityIcon(type: string) {
  switch (type) {
    case 'note':
      return { icon: FileText, color: 'text-blue-500', bg: 'bg-blue-50' };
    case 'call':
      return { icon: Phone, color: 'text-emerald-500', bg: 'bg-emerald-50' };
    case 'email':
      return { icon: Mail, color: 'text-purple-500', bg: 'bg-purple-50' };
    case 'stage_change':
      return { icon: ArrowRightLeft, color: 'text-amber-500', bg: 'bg-amber-50' };
    case 'field_change':
      return { icon: Edit3, color: 'text-gray-500', bg: 'bg-gray-100' };
    default:
      return { icon: FileText, color: 'text-gray-500', bg: 'bg-gray-100' };
  }
}

function getActivityBadgeVariant(type: string): 'default' | 'success' | 'warning' | 'danger' | 'info' {
  switch (type) {
    case 'note': return 'info';
    case 'call': return 'success';
    case 'email': return 'default';
    case 'stage_change': return 'warning';
    default: return 'default';
  }
}

// ── Stage Distribution Bar ─────────────────────────────────────

function StageDistributionChart({ distribution }: { distribution: StageDistribution[] }) {
  const maxValue = Math.max(...distribution.map((d) => d.value), 1);

  return (
    <div className="space-y-3">
      {distribution.map((item) => {
        const stageDef = OPPORTUNITY_STAGES.find((s) => s.value === item.stage);
        const color = stageDef?.color ?? '#9CA3AF';
        const label = stageDef?.label ?? item.stage;
        const widthPercent = (item.value / maxValue) * 100;

        return (
          <div key={item.stage} className="group">
            <div className="flex items-center justify-between mb-1 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="h-2.5 w-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: color }}
                />
                <span className="text-xs sm:text-sm font-medium text-gray-700 truncate">{label}</span>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm flex-shrink-0">
                <span className="text-gray-500 hidden sm:inline">{item.count} deal{item.count !== 1 ? 's' : ''}</span>
                <span className="text-gray-500 sm:hidden">{item.count}</span>
                <span className="font-semibold text-gray-900">{formatCurrency(item.value)}</span>
              </div>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${widthPercent}%`,
                  backgroundColor: color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Dashboard Skeleton ─────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div>
      {/* Metric cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-lg shadow-card border border-gray-100 p-5">
            <div className="flex items-start justify-between">
              <div className="flex-1 space-y-3">
                <Skeleton height="14px" className="w-24" rounded="sm" />
                <Skeleton height="32px" className="w-32" rounded="sm" />
              </div>
              <Skeleton height="40px" className="w-10" rounded="lg" />
            </div>
          </div>
        ))}
      </div>

      {/* Distribution + Activities skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-lg shadow-card border border-gray-100 p-4">
          <Skeleton height="14px" className="w-40 mb-4" rounded="sm" />
          <div className="space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i}>
                <div className="flex justify-between mb-1">
                  <Skeleton height="12px" className="w-24" rounded="sm" />
                  <Skeleton height="12px" className="w-20" rounded="sm" />
                </div>
                <Skeleton height="8px" className="w-full" rounded="full" />
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-card border border-gray-100 p-4">
          <Skeleton height="14px" className="w-32 mb-4" rounded="sm" />
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3">
                <Skeleton height="32px" className="w-8 flex-shrink-0" rounded="full" />
                <div className="flex-1 space-y-2">
                  <Skeleton height="12px" className="w-3/4" rounded="sm" />
                  <Skeleton height="10px" className="w-1/2" rounded="sm" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Dashboard Component ───────────────────────────────────

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient<{ data: DashboardData }>('/dashboard');
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  return (
    <div>
      <TopBar breadcrumbs={[{ label: 'Dashboard' }]} />

      <div className="mt-6">
        {loading && <DashboardSkeleton />}

        {error && (
          <div className="bg-rose-50 text-rose-700 rounded-lg p-4 text-sm">
            {error}
          </div>
        )}

        {!loading && !error && data && (
          <>
            {/* Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
              <MetricCard
                label="Total Pipeline Value"
                value={data.totalPipelineValue}
                format="currency"
                icon={DollarSign}
                accentColor="text-indigo-600"
                bgColor="bg-indigo-50"
                iconColor="text-indigo-500"
              />
              <MetricCard
                label="Won Deals Value"
                value={data.wonDealsValue}
                format="currency"
                icon={Trophy}
                accentColor="text-emerald-600"
                bgColor="bg-emerald-50"
                iconColor="text-emerald-500"
              />
              <MetricCard
                label="Total Accounts"
                value={data.totalAccounts}
                format="count"
                icon={Building2}
                accentColor="text-blue-600"
                bgColor="bg-blue-50"
                iconColor="text-blue-500"
              />
              <MetricCard
                label="Total Opportunities"
                value={data.totalOpportunities}
                format="count"
                icon={Target}
                accentColor="text-purple-600"
                bgColor="bg-purple-50"
                iconColor="text-purple-500"
              />
            </div>

            {/* Stage Distribution + Recent Activities */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Stage Distribution */}
              <Card title="Pipeline by Stage" className="lg:col-span-2">
                {data.stageDistribution.length > 0 ? (
                  <StageDistributionChart distribution={data.stageDistribution} />
                ) : (
                  <p className="text-sm text-gray-500 text-center py-8">
                    No opportunities yet
                  </p>
                )}
              </Card>

              {/* Recent Activities */}
              <Card title="Recent Activity">
                {data.recentActivities.length > 0 ? (
                  <div className="space-y-3">
                    {data.recentActivities.slice(0, 10).map((activity) => {
                      const { icon: ActivityIcon, color, bg } = getActivityIcon(activity.type);
                      return (
                        <div
                          key={activity.id}
                          className="flex items-start gap-3 py-2 border-b border-gray-50 last:border-0"
                        >
                          <div className={cn('rounded-full p-1.5 flex-shrink-0 mt-0.5', bg)}>
                            <ActivityIcon className={cn('h-3.5 w-3.5', color)} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5">
                              <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                                {activity.subject || 'Activity'}
                              </p>
                              <Badge
                                variant={getActivityBadgeVariant(activity.type)}
                                size="sm"
                              >
                                {activity.type.replace('_', ' ')}
                              </Badge>
                            </div>
                            <p className="text-xs text-gray-500">
                              {formatRelativeTime(activity.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 text-center py-8">
                    No recent activities
                  </p>
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
