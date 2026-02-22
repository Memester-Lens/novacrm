import { useState, useEffect, useCallback } from 'react';
import { apiClient } from './client';
import type { Activity } from '@novacrm/shared';

interface ListMeta {
  total: number;
  page: number;
  limit: number;
}

interface ActivitiesParams {
  entityType?: string;
  entityId?: string;
  limit?: number;
  page?: number;
}

export function useActivities(params?: ActivitiesParams) {
  const [data, setData] = useState<Activity[]>([]);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient<{ data: Activity[]; meta?: ListMeta }>('/activities', {
        params: params as Record<string, string | number | undefined>,
      });
      setData(res.data);
      setMeta(res.meta ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch activities');
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(params)]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, meta, loading, error, refetch: fetch };
}

export async function createActivity(data: Record<string, unknown>) {
  return apiClient<{ data: Activity }>('/activities', {
    method: 'POST',
    body: data,
  });
}
