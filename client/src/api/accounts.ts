import { useState, useEffect, useCallback } from 'react';
import { apiClient } from './client';
import type { Account } from '@novacrm/shared';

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

interface AccountWithRelations extends Account {
  contacts?: Array<{ id: string; firstName: string; lastName: string; email?: string; title?: string }>;
  opportunities?: Array<{ id: string; name: string; stage: string; amount?: number }>;
}

export function useAccounts(params?: ListParams) {
  const [data, setData] = useState<Account[]>([]);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient<{ data: Account[]; meta: ListMeta }>('/accounts', {
        params: params as Record<string, string | number | undefined>,
      });
      setData(res.data);
      setMeta(res.meta ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch accounts');
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(params)]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, meta, loading, error, refetch: fetch };
}

export function useAccount(id: string) {
  const [data, setData] = useState<AccountWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient<{ data: AccountWithRelations }>(`/accounts/${id}`);
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch account');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

export async function createAccount(data: Record<string, unknown>) {
  return apiClient<{ data: Account }>('/accounts', {
    method: 'POST',
    body: data,
  });
}

export async function updateAccount(id: string, data: Record<string, unknown>) {
  return apiClient<{ data: Account }>(`/accounts/${id}`, {
    method: 'PATCH',
    body: data,
  });
}

export async function deleteAccount(id: string) {
  return apiClient<{ data: { success: boolean } }>(`/accounts/${id}`, {
    method: 'DELETE',
  });
}
