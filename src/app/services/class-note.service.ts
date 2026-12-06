import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ClassNote } from '../../models/class-note.model';
import { PocketBaseService } from './pocketbase.service';
import { RealtimeCollection } from './realtime-collection';

@Injectable({ providedIn: 'root' })
export class ClassNoteService extends RealtimeCollection<ClassNote> {
  public readonly classNotes$ = new BehaviorSubject<ClassNote[]>([]);

  constructor(pbService: PocketBaseService) {
    super(pbService.pb, 'class_notes', 'academic-os-class-notes-cache');
    this.changes$.subscribe((items) => this.classNotes$.next(items));
    this.classNotes$.next(this.getItems());
    pbService.auth$.subscribe((ok) => {
      if (ok) void this.start();
    });
  }

  getNotes(): ClassNote[] {
    return this.getItems();
  }

  addNote(c: ClassNote): void {
    void this.create(c);
  }

  updateNote(id: string, changes: Partial<ClassNote>): void {
    void this.patch(id, changes);
  }

  deleteNote(id: string): void {
    void this.remove(id);
  }

  protected toModel(r: any): ClassNote {
    return {
      id: r.id,
      course: r.course || '',
      title: r.title,
      content: r.content || '',
      createdAt: String(r.created || '').replace(' ', 'T'),
      updatedAt: r.updated ? String(r.updated).replace(' ', 'T') : undefined,
    };
  }

  protected toRecord(m: Partial<ClassNote>): Record<string, unknown> {
    const rec: Record<string, unknown> = {};
    if (m.course !== undefined) rec['course'] = m.course;
    if (m.title !== undefined) rec['title'] = m.title;
    if (m.content !== undefined) rec['content'] = m.content;
    return rec;
  }
}
