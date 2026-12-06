import { Component, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faArrowRightToBracket, faRightFromBracket, faUser } from '@fortawesome/free-solid-svg-icons';
import { PocketBaseService } from '../../services/pocketbase.service';

@Component({
  selector: 'app-account',
  imports: [FormsModule, FaIconComponent],
  templateUrl: './account.html',
  styleUrl: './account.scss',
})
export class Account {
  protected readonly faArrowRightToBracket = faArrowRightToBracket;
  protected readonly faRightFromBracket = faRightFromBracket;
  protected readonly faUser = faUser;

  public showModal = false;
  public emailInput = '';
  public passwordInput = '';
  public error = '';
  public loading = false;

  constructor(
    public pbService: PocketBaseService,
    private cdr: ChangeDetectorRef,
  ) {
    this.pbService.auth$.subscribe(() => this.cdr.markForCheck());
  }

  get email(): string {
    return this.pbService.email;
  }

  openModal(): void {
    this.showModal = true;
    this.error = '';
    this.cdr.markForCheck();
  }

  closeModal(): void {
    this.showModal = false;
    this.passwordInput = '';
    this.cdr.markForCheck();
  }

  async submit(): Promise<void> {
    if (!this.emailInput || !this.passwordInput) {
      this.error = 'Introduce email y contraseña';
      return;
    }
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();
    try {
      await this.pbService.login(this.emailInput.trim(), this.passwordInput);
      this.showModal = false;
      this.emailInput = '';
      this.passwordInput = '';
    } catch (err: any) {
      this.error = err?.status === 400 ? 'Credenciales incorrectas' : 'No se pudo conectar con el servidor';
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  logout(): void {
    this.pbService.logout();
    this.cdr.markForCheck();
  }
}
