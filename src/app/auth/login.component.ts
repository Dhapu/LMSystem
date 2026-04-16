import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { AuthResponse, User } from '../models/user.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule
  ],
  template: `
    <section class="auth-page">
      <div class="auth-copy">
        <span class="eyebrow">Angular LMS</span>
        <h1>Run classes, content, and progress from one clean dashboard.</h1>
        <p>Demo password for every account: <strong>password</strong></p>
        <div class="demo-list">
          <button mat-stroked-button type="button" (click)="useDemo('admin')">Admin</button>
          <button mat-stroked-button type="button" (click)="useDemo('instructor')">Instructor</button>
          <button mat-stroked-button type="button" (click)="useDemo('student')">Student</button>
        </div>
      </div>

      <mat-card class="auth-card">
        <mat-card-header>
          <mat-card-title>Sign in</mat-card-title>
        </mat-card-header>
        <mat-card-content>
          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput type="email" formControlName="email" />
              <mat-error>Email is required</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Password</mat-label>
              <input matInput type="password" formControlName="password" />
              <mat-error>Password is required</mat-error>
            </mat-form-field>

            <button mat-flat-button color="primary" class="submit" [disabled]="loginForm.invalid || loading">
              {{ loading ? 'Signing in...' : 'Login' }}
            </button>
          </form>

          @if (error) {
            <p class="error">{{ error }}</p>
          }

          <p class="auth-link">New here? <a routerLink="/register">Create an account</a></p>
        </mat-card-content>
      </mat-card>
    </section>
  `,
  styles: `
    .auth-page { min-height: 100vh; display: grid; grid-template-columns: 1.1fr 440px; gap: 2rem; align-items: center; padding: 3rem; background: linear-gradient(135deg, #eff6ff, #ecfeff 55%, #f8fafc); }
    .auth-copy h1 { font-size: clamp(2.2rem, 4vw, 4rem); line-height: 1.05; margin: 0.5rem 0 1rem; max-width: 10ch; }
    .eyebrow { display: inline-block; padding: 0.35rem 0.7rem; background: rgba(37,99,235,.12); border-radius: 999px; color: #1d4ed8; font-weight: 600; }
    .demo-list { display: flex; gap: 0.75rem; flex-wrap: wrap; margin-top: 1rem; }
    .auth-card { padding: 1rem; border-radius: 8px; }
    mat-form-field, .submit { width: 100%; }
    .submit { height: 48px; }
    .error { color: #b91c1c; margin-top: 1rem; }
    .auth-link { margin-top: 1rem; color: var(--muted); }
    @media (max-width: 960px) { .auth-page { grid-template-columns: 1fr; padding: 1.5rem; } .auth-copy h1 { max-width: none; } }
  `
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  protected loading = false;
  protected error = '';
  protected loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  protected useDemo(role: User['role']): void {
    const emailByRole: Record<User['role'], string> = {
      admin: 'admin@lms.com',
      instructor: 'instructor@lms.com',
      student: 'student@lms.com'
    };

    this.loginForm.patchValue({ email: emailByRole[role], password: 'password' });
  }

  protected onSubmit(): void {
    if (this.loginForm.invalid) {
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    this.loading = true;
    this.error = '';

    this.authService.login(email ?? '', password ?? '').subscribe({
      next: (response: AuthResponse) => {
        this.loading = false;
        this.routeByRole(response.user?.role);
      },
      error: (error: Error) => {
        this.loading = false;
        this.error = error.message;
      }
    });
  }

  private routeByRole(role?: User['role']): void {
    if (!role) {
      return;
    }

    this.router.navigate([`/${role}`]);
  }
}
