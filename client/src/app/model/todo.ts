export interface Todo {
  id: number | null;
  subject: string | null;
  description: string | null;
  ts: number;
  completedAt?: number;
  clientKey?: string;
  revision?: number;
}
