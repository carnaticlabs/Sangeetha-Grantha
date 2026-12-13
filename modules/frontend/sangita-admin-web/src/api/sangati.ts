import { request } from './client';
import type { Decision } from '../types/sangati';

const base = '/admin/sangati';
export const readSangati = <T>(path: string) => request<T>(base + path);
export const decide = (id: string, body: Decision) =>
  request<{ id: string }>(base + '/works/' + id + '/decisions', {
    method: 'POST',
    body: JSON.stringify(body),
  });
