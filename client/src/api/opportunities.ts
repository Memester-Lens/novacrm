import { useState, useEffect, useCallback } from 'react';
import { apiClient } from './client';
import type { Opportunity, Activity } from '@novacrm/shared';

interface ListParams {
  search?: string;
  sort?: string;
  order?: string;
  page?: number;
  limit?: number;
}

interface ListMeta {
  total: number;
  page: number;
  limit: number;
}

interface OpportunityWithRelations extends Opportunity {
  account?: { id: string; name: string } | null;
  contact?: { id: string; firstName: string; lastName: string; email?: string } | null;
  activities?: Activity[];
}

export function useOpportunities(params?: ListParams) {
  const [data, setData] = useState<Opportunity[]>([]);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient<{ data: Opportunity[]; meta: ListMeta }>('/opportunities', {
        params: params as Record<string, string | number | undefined>,
      });
      setData(res.data);
      setMeta(res.meta ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch opportunities');
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(params)]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, meta, loading, error, refetch: fetch };
}

export function useOpportunity(id: string) {
  const [data, setData] = useState<OpportunityWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient<{ data: OpportunityWithRelations }>(`/opportunities/${id}`);
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch opportunity');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

export async function createOpportunity(data: Record<string, unknown>) {
  return apiClient<{ data: Opportunity }>('/opportunities', {
    method: 'POST',
    body: data,
  });
}

export async function updateOpportunity(id: string, data: Record<string, unknown>) {
  return apiClient<{ data: Opportunity }>(`/opportunities/${id}`, {
    method: 'PATCH',
    body: data,
  });
}

export async function deleteOpportunity(id: string) {
  return apiClient<{ data: { success: boolean } }>(`/opportunities/${id}`, {
    method: 'DELETE',
  });
}
