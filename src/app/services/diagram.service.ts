import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Diagram } from '../../models/diagram.model';
import { PocketBaseService } from './pocketbase.service';
import { RealtimeCollection } from './realtime-collection';

@Injectable({ providedIn: 'root' })
export class DiagramService extends RealtimeCollection<Diagram> {
  public readonly diagrams$ = new BehaviorSubject<Diagram[]>([]);

  constructor(pbService: PocketBaseService) {
    super(pbService.pb, 'diagrams', 'academic-os-diagrams-cache');
    this.changes$.subscribe((items) => this.diagrams$.next(items));
    this.diagrams$.next(this.getItems());
    pbService.auth$.subscribe((ok) => {
      if (ok) void this.start();
    });
  }

  getDiagrams(): Diagram[] {
    return this.getItems();
  }

  addDiagram(d: Diagram): void {
    void this.upload(d);
  }

  updateDiagram(id: string, changes: Partial<Diagram>): void {
    void this.patch(id, changes);
  }

  deleteDiagram(id: string): void {
    void this.remove(id);
  }

  moveUp(id: string): void {
    this.swap(id, -1);
  }

  moveDown(id: string): void {
    this.swap(id, 1);
  }

  protected override sortItems(items: Diagram[]): Diagram[] {
    return items.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }

  private async upload(d: Diagram): Promise<void> {
    try {
      const blob = await (await fetch(d.dataUrl)).blob();
      const form = new FormData();
      form.append('file', blob, 'diagram.jpg');
      form.append('title', d.title);
      form.append('sortOrder', String(this.items.length));
      if (d.topicId) form.append('topic', d.topicId);
      const record = await this.pb.collection(this.collectionName).create(form);
      this.applyEvent('create', record);
    } catch (err) {
      console.error('Error subiendo diagrama:', err);
    }
  }

  private swap(id: string, direction: number): void {
    const idx = this.items.findIndex((d) => d.id === id);
    const other = idx + direction;
    if (idx === -1 || other < 0 || other >= this.items.length) return;

    const reordered = this.items.slice();
    [reordered[idx], reordered[other]] = [reordered[other], reordered[idx]];
    this.items = reordered.map((d, i) => ({ ...d, sortOrder: i }));
    const changed = [this.items[idx], this.items[other]];
    this.emit();
    for (const d of changed) {
      void this.patch(d.id, { sortOrder: d.sortOrder });
    }
  }

  protected toModel(r: any): Diagram {
    return {
      id: r.id,
      title: r.title,
      dataUrl: r.file ? this.pb.files.getURL(r, r.file) : '',
      topicId: r.topic || undefined,
      sortOrder: r.sortOrder ?? 0,
      createdAt: String(r.created || '').replace(' ', 'T'),
    };
  }

  protected toRecord(m: Partial<Diagram>): Record<string, unknown> {
    const rec: Record<string, unknown> = {};
    if (m.title !== undefined) rec['title'] = m.title;
    if (m.sortOrder !== undefined) rec['sortOrder'] = m.sortOrder;
    if (m.topicId !== undefined) rec['topic'] = m.topicId || '';
    return rec;
  }
}
