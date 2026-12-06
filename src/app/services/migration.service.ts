import { Injectable } from '@angular/core';
import { PocketBaseService } from './pocketbase.service';
import { TaskService } from './task.service';
import { ObjectiveService } from './objective.service';
import { AssignmentService } from './assignment.service';
import { ClassNoteService } from './class-note.service';
import { DiagramService } from './diagram.service';

const FLAG = 'academic-os-pb-migrated';
const KEYS = [
  'academic-os-task',
  'academic-os-objectives',
  'academic-os-assignments',
  'academic-os-class-notes',
  'academic-os-diagrams',
];

@Injectable({ providedIn: 'root' })
export class MigrationService {
  private running = false;

  constructor(
    private pbService: PocketBaseService,
    private tasks: TaskService,
    private objectives: ObjectiveService,
    private assignments: AssignmentService,
    private notes: ClassNoteService,
    private diagrams: DiagramService,
  ) {}

  async runIfNeeded(): Promise<void> {
    if (this.running || localStorage.getItem(FLAG)) return;
    if (!KEYS.some((k) => localStorage.getItem(k))) {
      localStorage.setItem(FLAG, '1');
      return;
    }

    this.running = true;
    try {
      const idMap = new Map<string, string>();
      await this.migrateTasks(idMap);
      await this.migrateObjectives();
      await this.migrateAssignments();
      await this.migrateNotes();
      await this.migrateDiagrams(idMap);
      localStorage.setItem(FLAG, '1');
      await Promise.all([
        this.tasks.refresh(),
        this.objectives.refresh(),
        this.assignments.refresh(),
        this.notes.refresh(),
        this.diagrams.refresh(),
      ]);
      console.log('Migración a PocketBase completada');
    } catch (err) {
      console.error('Migración a PocketBase incompleta, se reintentará:', err);
    } finally {
      this.running = false;
    }
  }

  private read<T>(key: string): T[] {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T[]) : [];
    } catch {
      return [];
    }
  }

  private async exists(collection: string, legacyId: string): Promise<boolean> {
    const safe = String(legacyId).replace(/"/g, '');
    const res = await this.pbService.pb
      .collection(collection)
      .getList(1, 1, { filter: `legacyId = "${safe}"` });
    return res.totalItems > 0;
  }

  private dateValue(value?: string): string {
    return value ? `${value} 00:00:00.000Z` : '';
  }

  private async migrateTasks(idMap: Map<string, string>): Promise<void> {
    for (const t of this.read<any>('academic-os-task')) {
      if (!t.id || (await this.exists('tasks', t.id))) continue;
      const rec = await this.pbService.pb.collection('tasks').create({
        type: t.type,
        title: t.title,
        description: t.description || '',
        status: t.status,
        color: t.color || '',
        dueDate: this.dateValue(t.dueDate),
        googleEventId: t.googleEventId || '',
        legacyId: String(t.id),
      });
      idMap.set(String(t.id), rec.id);
    }
  }

  private async migrateObjectives(): Promise<void> {
    for (const o of this.read<any>('academic-os-objectives')) {
      if (!o.id || (await this.exists('objectives', o.id))) continue;
      await this.pbService.pb.collection('objectives').create({
        scope: o.scope,
        title: o.title,
        description: o.description || '',
        status: o.status,
        dueDate: this.dateValue(o.dueDate),
        legacyId: String(o.id),
      });
    }
  }

  private async migrateAssignments(): Promise<void> {
    for (const a of this.read<any>('academic-os-assignments')) {
      if (!a.id || (await this.exists('assignments', a.id))) continue;
      await this.pbService.pb.collection('assignments').create({
        title: a.title,
        course: a.course || '',
        type: a.type,
        status: a.status,
        dueDate: this.dateValue(a.dueDate),
        description: a.description || '',
        legacyId: String(a.id),
      });
    }
  }

  private async migrateNotes(): Promise<void> {
    for (const n of this.read<any>('academic-os-class-notes')) {
      if (!n.id || (await this.exists('class_notes', n.id))) continue;
      await this.pbService.pb.collection('class_notes').create({
        course: n.course || '',
        title: n.title,
        content: n.content || '',
        legacyId: String(n.id),
      });
    }
  }

  private async migrateDiagrams(idMap: Map<string, string>): Promise<void> {
    for (const d of this.read<any>('academic-os-diagrams')) {
      if (!d.id || !d.dataUrl || (await this.exists('diagrams', d.id))) continue;
      const blob = await (await fetch(d.dataUrl)).blob();
      const form = new FormData();
      form.append('file', blob, 'diagram.jpg');
      form.append('title', d.title);
      form.append('sortOrder', String(d.sortOrder ?? 0));
      form.append('legacyId', String(d.id));
      const topic = d.topicId ? idMap.get(String(d.topicId)) : undefined;
      if (topic) form.append('topic', topic);
      await this.pbService.pb.collection('diagrams').create(form);
    }
  }
}
