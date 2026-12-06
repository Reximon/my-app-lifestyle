import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import PocketBase from 'pocketbase';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PocketBaseService {
  public readonly pb = new PocketBase(environment.pocketbaseUrl || 'https://api.reximon.lab');
  public readonly auth$ = new BehaviorSubject<boolean>(this.pb.authStore.isValid);

  constructor() {
    this.pb.authStore.onChange(() => {
      this.auth$.next(this.pb.authStore.isValid);
    });
  }

  public get email(): string {
    return (this.pb.authStore.record?.['email'] as string) || '';
  }

  public async login(email: string, password: string): Promise<void> {
    await this.pb.collection('users').authWithPassword(email, password);
  }

  public logout(): void {
    this.pb.authStore.clear();
  }
}
