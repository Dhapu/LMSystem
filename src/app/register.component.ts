import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from './services/auth.service';
import { AuthResponse, User } from './models/user.model';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule
  ],
  template: `
    <section class="auth-page">
      <div class="auth-copy">
        <span class="eyebrow">Create account</span>
        <h1>Join the LMS as a student or publish as an instructor.</h1>
        <p>Registration signs you in instantly with a mock JWT session.</p>
      </div>

      <mat-card class="auth-card">
        <mat-card-header>
          <mat-card-title>Register</mat-card-title>
        </mat-card-header>
        <mat-card-content>
          <form [formGroup]="registerForm" (ngSubmit)="onSubmit()">
            <mat-form-field appearance="outline">
              <mat-label>Full name</mat-label>
              <input matInput formControlName="name" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput type="email" formControlName="email" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Password</mat-label>
              <input matInput type="password" formControlName="password" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Role</mat-label>
              <mat-select formControlName="role">
                <mat-option value="student">Student</mat-option>
                <mat-option value="instructor">Instructor</mat-option>
              </mat-select>
            </mat-form-field>

            <button mat-flat-button color="primary" class="submit" [disabled]="registerForm.invalid || loading">
              {{ loading ? 'Creating account...' : 'Register' }}
            </button>
          </form>

          @if (error) {
            <p class="error">{{ error }}</p>
          }

          <p class="auth-link">Already registered? <a routerLink="/login">Sign in</a></p>
        </mat-card-content>
      </mat-card>
    </section>
  `,
  styles: `
    .auth-page { min-height: 100vh; display: grid; grid-template-columns: 1.1fr 440px; gap: 2rem; align-items: center; padding: 3rem; background: linear-gradient(135deg, #f8fafc, #eff6ff 55%, #ecfeff); }
    .auth-copy h1 { font-size: clamp(2.1rem, 4vw, 3.8rem); line-height: 1.05; margin: 0.5rem 0 1rem; max-width: 10ch; }
    .eyebrow { display: inline-block; padding: 0.35rem 0.7rem; background: rgba(15,118,110,.12); border-radius: 999px; color: #0f766e; font-weight: 600; }
    .auth-card { padding: 1rem; border-radius: 8px; }
    mat-form-field, .submit { width: 100%; }
    .submit { height: 48px; }
    .error { color: #b91c1c; margin-top: 1rem; }
    .auth-link { margin-top: 1rem; color: var(--muted); }
    @media (max-width: 960px) { .auth-page { grid-template-columns: 1fr; padding: 1.5rem; } .auth-copy h1 { max-width: none; } }
  `
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  protected loading = false;
  protected error = '';
  protected registerForm = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    role: ['student' as User['role'], Validators.required]
  });

  protected onSubmit(): void {
    if (this.registerForm.invalid) {
      return;
    }

    const { name, email, password, role } = this.registerForm.getRawValue();
    this.loading = true;
    this.error = '';

    this.authService.register(name ?? '', email ?? '', password ?? '', role ?? 'student').subscribe({
      next: (response: AuthResponse) => {
        this.loading = false;
        this.router.navigate([`/${response.user?.role ?? 'student'}`]);
      },
      error: (error: Error) => {
        this.loading = false;
        this.error = error.message;
      }
    });
  }
}
