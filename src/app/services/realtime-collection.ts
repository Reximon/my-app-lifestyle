import { BehaviorSubject, Observable } from 'rxjs';
import PocketBase from 'pocketbase';

export interface Model {
  id: string;
}

/**
 * Cache local (primera pintada / offline de lectura) + sincronización en
 * tiempo real con una colección de PocketBase.
 */
export abstract class RealtimeCollection<T extends Model> {
  protected items: T[] = [];
  protected subject = new BehaviorSubject<T[]>([]);
  public readonly changes$: Observable<T[]> = this.subject.asObservable();
  private started = false;

  protected constructor(
    protected pb: PocketBase,
    protected collectionName: string,
    protected cacheKey: string,
  ) {
    this.loadCache();
  }

  protected abstract toModel(record: any): T;
  protected abstract toRecord(model: Partial<T>): Record<string, unknown>;

  protected sortItems(items: T[]): T[] {
    return items;
  }

  public getItems(): T[] {
    return this.items;
  }

  public async start(): Promise<void> {
    if (this.started) return;
    this.started = true;
    await this.refresh();
    try {
      await this.pb.collection(this.collectionName).subscribe('*', (event: any) => {
        this.applyEvent(event.action, event.record);
      });
    } catch {
      this.started = false;
    }
  }

  public async refresh(): Promise<void> {
    try {
      const records = await this.pb.collection(this.collectionName).getFullList({ sort: 'created' });
      this.items = this.sortItems(records.map((r) => this.toModel(r)));
      this.emit();
    } catch {
      // sin sesión o sin red: se conserva el cache local
    }
  }

  protected async create(model: Partial<T>): Promise<T | null> {
    try {
      const record = await this.pb.collection(this.collectionName).create(this.toRecord(model));
      this.applyEvent('create', record);
      return this.toModel(record);
    } catch (err) {
      console.error(`Error creando en ${this.collectionName}:`, err);
      return null;
    }
  }

  protected async patch(id: string, changes: Partial<T>): Promise<void> {
    try {
      const record = await this.pb.collection(this.collectionName).update(id, this.toRecord(changes));
      this.applyEvent('update', record);
    } catch (err) {
      console.error(`Error actualizando ${this.collectionName}:`, err);
    }
  }

  protected async remove(id: string): Promise<void> {
    try {
      await this.pb.collection(this.collectionName).delete(id);
      this.applyEvent('delete', { id });
    } catch (err) {
      console.error(`Error borrando de ${this.collectionName}:`, err);
    }
  }

  protected applyEvent(action: string, record: any): void {
    if (action === 'delete') {
      this.items = this.items.filter((i) => i.id !== record.id);
    } else {
      const model = this.toModel(record);
      const idx = this.items.findIndex((i) => i.id === model.id);
      if (idx === -1) {
        this.items.push(model);
      } else {
        this.items[idx] = model;
      }
      this.items = this.sortItems(this.items);
    }
    this.emit();
  }

  protected emit(): void {
    try {
      localStorage.setItem(this.cacheKey, JSON.stringify(this.items));
    } catch {
      // cuota llena: el cache es solo una optimización
    }
    this.subject.next(this.items.slice());
  }

  private loadCache(): void {
    try {
      const raw = localStorage.getItem(this.cacheKey);
      if (raw) {
        this.items = JSON.parse(raw) as T[];
        this.subject.next(this.items.slice());
      }
    } catch {
      this.items = [];
    }
  }
}
