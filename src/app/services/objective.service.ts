import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Objective } from '../../models/objective.model';
import { PocketBaseService } from './pocketbase.service';
import { RealtimeCollection } from './realtime-collection';

@Injectable({ providedIn: 'root' })
export class ObjectiveService extends RealtimeCollection<Objective> {
  public readonly objectives$ = new BehaviorSubject<Objective[]>([]);

  constructor(pbService: PocketBaseService) {
    super(pbService.pb, 'objectives', 'academic-os-objectives-cache');
    this.changes$.subscribe((items) => this.objectives$.next(items));
    this.objectives$.next(this.getItems());
    pbService.auth$.subscribe((ok) => {
      if (ok) void this.start();
    });
  }

  getObjectives(): Objective[] {
    return this.getItems();
  }

  addObjective(o: Objective): void {
    void this.create(o);
  }

  updateObjective(id: string, changes: Partial<Objective>): void {
    void this.patch(id, changes);
  }

  deleteObjective(id: string): void {
    void this.remove(id);
  }

  protected toModel(r: any): Objective {
    return {
      id: r.id,
      scope: r.scope,
      title: r.title,
      description: r.description || undefined,
      status: r.status,
      createdAt: String(r.created || '').replace(' ', 'T'),
      dueDate: r.dueDate ? String(r.dueDate).slice(0, 10) : undefined,
    };
  }

  protected toRecord(m: Partial<Objective>): Record<string, unknown> {
    const rec: Record<string, unknown> = {};
    if (m.scope !== undefined) rec['scope'] = m.scope;
    if (m.title !== undefined) rec['title'] = m.title;
    if (m.description !== undefined) rec['description'] = m.description ?? '';
    if (m.status !== undefined) rec['status'] = m.status;
    if (m.dueDate !== undefined) rec['dueDate'] = m.dueDate ? `${m.dueDate} 00:00:00.000Z` : '';
    return rec;
  }
}
