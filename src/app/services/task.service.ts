import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Task } from '../models/task.model';
import { PocketBaseService } from './pocketbase.service';
import { RealtimeCollection } from './realtime-collection';

const DATE_ONLY = (value: string | undefined): string =>
  value ? `${value} 00:00:00.000Z` : '';

const FROM_PB_DATE = (value: string | undefined): string | undefined =>
  value ? value.slice(0, 10) : undefined;

@Injectable({ providedIn: 'root' })
export class TaskService extends RealtimeCollection<Task> {
  public readonly tasks$: Observable<Task[]> = this.changes$;

  constructor(pbService: PocketBaseService) {
    super(pbService.pb, 'tasks', 'academic-os-task-cache');
    pbService.auth$.subscribe((ok) => {
      if (ok) void this.start();
    });
  }

  public getTasks(): Task[] {
    return this.getItems();
  }

  public addTask(task: Task): void {
    void this.create(task);
  }

  public updateTasks(id: string, partial: Partial<Task>): void {
    void this.patch(id, partial);
  }

  public deleteTasks(id: string): void {
    void this.remove(id);
  }

  protected toModel(r: any): Task {
    return {
      id: r.id,
      type: r.type,
      title: r.title,
      description: r.description || undefined,
      status: r.status,
      color: r.color || undefined,
      dueDate: FROM_PB_DATE(r.dueDate),
      createdAt: String(r.created || '').replace(' ', 'T'),
      googleEventId: r.googleEventId || undefined,
    };
  }

  protected toRecord(m: Partial<Task>): Record<string, unknown> {
    const rec: Record<string, unknown> = {};
    if (m.type !== undefined) rec['type'] = m.type;
    if (m.title !== undefined) rec['title'] = m.title;
    if (m.description !== undefined) rec['description'] = m.description ?? '';
    if (m.status !== undefined) rec['status'] = m.status;
    if (m.color !== undefined) rec['color'] = m.color ?? '';
    if (m.dueDate !== undefined) rec['dueDate'] = DATE_ONLY(m.dueDate);
    if (m.googleEventId !== undefined) rec['googleEventId'] = m.googleEventId ?? '';
    return rec;
  }
}
