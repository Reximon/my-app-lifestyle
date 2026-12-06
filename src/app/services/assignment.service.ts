import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Assignment } from '../../models/assignment.model';
import { PocketBaseService } from './pocketbase.service';
import { RealtimeCollection } from './realtime-collection';

@Injectable({ providedIn: 'root' })
export class AssignmentService extends RealtimeCollection<Assignment> {
  public readonly assignments$ = new BehaviorSubject<Assignment[]>([]);

  constructor(pbService: PocketBaseService) {
    super(pbService.pb, 'assignments', 'academic-os-assignments-cache');
    this.changes$.subscribe((items) => this.assignments$.next(items));
    this.assignments$.next(this.getItems());
    pbService.auth$.subscribe((ok) => {
      if (ok) void this.start();
    });
  }

  getAssignments(): Assignment[] {
    return this.getItems();
  }

  addAssignment(a: Assignment): void {
    void this.create(a);
  }

  updateAssignment(id: string, changes: Partial<Assignment>): void {
    void this.patch(id, changes);
  }

  deleteAssignment(id: string): void {
    void this.remove(id);
  }

  protected toModel(r: any): Assignment {
    return {
      id: r.id,
      title: r.title,
      course: r.course || '',
      type: r.type,
      status: r.status,
      dueDate: r.dueDate ? String(r.dueDate).slice(0, 10) : undefined,
      description: r.description || undefined,
      createdAt: String(r.created || '').replace(' ', 'T'),
    };
  }

  protected toRecord(m: Partial<Assignment>): Record<string, unknown> {
    const rec: Record<string, unknown> = {};
    if (m.title !== undefined) rec['title'] = m.title;
    if (m.course !== undefined) rec['course'] = m.course;
    if (m.type !== undefined) rec['type'] = m.type;
    if (m.status !== undefined) rec['status'] = m.status;
    if (m.dueDate !== undefined) rec['dueDate'] = m.dueDate ? `${m.dueDate} 00:00:00.000Z` : '';
    if (m.description !== undefined) rec['description'] = m.description ?? '';
    return rec;
  }
}
