import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { liveQuery } from 'dexie';
import { from, lastValueFrom, map, Observable, shareReplay } from 'rxjs';
import { AppDatabase } from '../model/app-database';
import { Todo } from '../model/todo';
import { TodoSyncRequest } from '../model/todo-sync-request';
import { TodoSyncResponse } from '../model/todo-sync-response';

@Service()
export class TodoService {
  private readonly httpClient = inject(HttpClient);
  private readonly db = inject(AppDatabase);
  private readonly rows = from(liveQuery(() => this.db.todos.toArray())).pipe(
    shareReplay({bufferSize: 1, refCount: true}),
  );
  readonly pending = toSignal(this.rows.pipe(map(rows =>
    rows.filter(t => t.revision || (t.id ?? 0) < 0 || t.ts === -1).length
  )), {initialValue: 0});
  private syncing?: Promise<void>;
  private requested = false;

  getTodos(): Observable<Todo[]> {
    return this.rows.pipe(map(rows => rows.filter(todo => todo.ts !== -1)));
  }

  getTodo(id: number): Promise<Todo | undefined> {
    return this.db.todos.get(id);
  }

  async delete(todo: Todo): Promise<void> {
    if (todo.id === null) return;
    const id = todo.id;
    await this.db.transaction('rw', this.db.todos, async () => {
      const row = await this.db.todos.get(id);
      if (row) await this.db.todos.put({...row, ts: -1, revision: (row.revision ?? 0) + 1});
    });
    this.syncInBackground();
  }

  async toggleCompleted(todo: Todo): Promise<void> {
    if (todo.id === null) return;
    const id = todo.id;
    await this.db.transaction('rw', this.db.todos, async () => {
      const row = await this.db.todos.get(id);
      if (row && row.ts !== -1) {
        await this.db.todos.put({...row, completedAt: row.completedAt ? 0 : Date.now(),
          ts: Math.max(row.ts, Math.floor(Date.now() / 1000)), revision: (row.revision ?? 0) + 1});
      }
    });
    this.syncInBackground();
  }

  async save(todo: Todo): Promise<void> {
    await this.db.transaction('rw', this.db.todos, async () => {
      const ts = Math.floor(Date.now() / 1000);
      if (todo.id === null) {
        const first = await this.db.todos.toCollection().first();
        const id = Math.min(0, first?.id ?? 0) - 1;
        await this.db.todos.add({...todo, id, ts, revision: 1, clientKey: crypto.randomUUID()});
        return;
      }
      const row = await this.db.todos.get(todo.id);
      if (row && row.ts !== -1 && (row.subject !== todo.subject || row.description !== todo.description)) {
        await this.db.todos.put({...row, subject: todo.subject, description: todo.description,
          ts: Math.max(row.ts, ts), revision: (row.revision ?? 0) + 1});
      }
    });
    this.syncInBackground();
  }

  private syncInBackground(): void {
    // Keep local edits pending when the server is unreachable.
    void this.requestSync().catch(() => undefined);
  }

  requestSync(): Promise<void> {
    this.requested = true;
    return this.syncing ??= this.drainSync().finally(() => { this.syncing = undefined; });
  }

  private async drainSync(): Promise<void> {
    while (this.requested) {
      this.requested = false;
      await this.syncOnce();
    }
  }

  private async syncOnce(): Promise<void> {
    const view = await lastValueFrom(this.httpClient.get<Record<string, number>>('/be/syncview'));
    const request: TodoSyncRequest = { inserted: [], updated: [], removed: [], removedClientKeys: [], gets: [] };
    const sent = new Map<number, Todo>();
    const deleted: number[] = [];
    const removedByKey: number[] = [];

    await this.db.transaction('rw', this.db.todos, async () => {
      for (const row of await this.db.todos.toArray()) {
        if (row.id === null) continue;
        const id = row.id;
        const remote = view[id];
        delete view[id];
        if (id < 0 && row.ts !== -1 && !row.clientKey) {
          row.clientKey = crypto.randomUUID();
          await this.db.todos.put(row);
        }
        sent.set(id, row);
        const wire = {id, ts: row.ts, subject: row.subject, description: row.description,
          completedAt: row.completedAt, clientKey: row.clientKey};
        if (id < 0 && row.ts !== -1) request.inserted.push(wire);
        else if (id < 0 && row.clientKey) {
          // A previous insert may have committed before its response was lost.
          request.removedClientKeys.push(row.clientKey);
          removedByKey.push(id);
        }
        else if (remote === undefined) deleted.push(id);
        else if (row.ts === -1) request.removed.push(id);
        else if (row.revision || row.ts > remote) request.updated.push(wire);
        else if (row.ts < remote) request.gets.push(id);
      }
      await this.db.todos.bulkDelete(deleted);
    });
    request.gets.push(...Object.keys(view).map(Number));
    if (!(request.gets.length || request.updated.length || request.inserted.length || request.removed.length || request.removedClientKeys.length)) return;

    const response = await lastValueFrom(this.httpClient.post<TodoSyncResponse>('/be/sync', request));
    await this.db.transaction('rw', this.db.todos, async () => {
      for (const incoming of response.gets ?? []) {
        if (incoming.id === null) continue;
        const current = await this.db.todos.get(incoming.id);
        if (current?.revision === sent.get(incoming.id)?.revision) await this.db.todos.put(incoming);
      }
      for (const [key, ack] of Object.entries(response.inserted ?? {})) {
        const id = Number(key);
        const current = await this.db.todos.get(id);
        if (!current) continue;
        const unchanged = sent.get(id)?.revision === current.revision;
        await this.db.todos.delete(id);
        const pending = !unchanged || ack.replayed;
        const ts = current.ts === -1 ? -1 : pending ? Math.max(current.ts, ack.ts) : ack.ts;
        await this.db.todos.put({...current, id: ack.id, ts, revision: pending ? (current.revision || 1) : 0});
        if (pending) this.requested = true;
      }
      for (const [key, ts] of Object.entries(response.updated ?? {})) {
        const id = Number(key);
        const current = await this.db.todos.get(id);
        if (current && current.revision === sent.get(id)?.revision) {
          await this.db.todos.update(id, {ts, revision: 0});
        }
      }
      await this.db.todos.bulkDelete([...removedByKey, ...(response.removed ?? [])]);
    });
  }
}
