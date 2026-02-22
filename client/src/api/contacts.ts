import { useState, useEffect, useCallback } from 'react';
import { apiClient } from './client';
import type { Contact } from '@novacrm/shared';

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

interface ContactWithRelations extends Contact {
  account?: { id: string; name: string } | null;
  opportunities?: Array<{ id: string; name: string; stage: string; amount?: number }>;
}

export function useContacts(params?: ListParams) {
  const [data, setData] = useState<Contact[]>([]);
  const [meta, setMeta] = useState<ListMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient<{ data: Contact[]; meta: ListMeta }>('/contacts', {
        params: params as Record<string, string | number | undefined>,
      });
      setData(res.data);
      setMeta(res.meta ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch contacts');
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(params)]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, meta, loading, error, refetch: fetch };
}

export function useContact(id: string) {
  const [data, setData] = useState<ContactWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient<{ data: ContactWithRelations }>(`/contacts/${id}`);
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch contact');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

export async function createContact(data: Record<string, unknown>) {
  return apiClient<{ data: Contact }>('/contacts', {
    method: 'POST',
    body: data,
  });
}

export async function updateContact(id: string, data: Record<string, unknown>) {
  return apiClient<{ data: Contact }>(`/contacts/${id}`, {
    method: 'PATCH',
    body: data,
  });
}

export async function deleteContact(id: string) {
  return apiClient<{ data: { success: boolean } }>(`/contacts/${id}`, {
    method: 'DELETE',
  });
}
