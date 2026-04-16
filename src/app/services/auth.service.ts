import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';
import { jwtDecode } from 'jwt-decode';
import { AuthResponse, User } from '../models/user.model';

const USERS_STORAGE_KEY = 'lms-users';
const TOKEN_STORAGE_KEY = 'lms-token';

type JwtPayload = {
  sub: string;
  name: string;
  email: string;
  role: User['role'];
  exp: number;
};

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private currentUserSubject = new BehaviorSubject<User | null>(this.restoreUser());
  readonly currentUser$ = this.currentUserSubject.asObservable();

  constructor() {
    this.seedUsers();
  }

  login(email: string, password: string): Observable<AuthResponse> {
    const user = this.getStoredUsers().find(
      (item) => item.email.toLowerCase() === email.toLowerCase()
    );

    if (!user || password !== 'password') {
      return throwError(() => new Error('Invalid credentials')).pipe(delay(450));
    }

    return of(this.startSession(user)).pipe(delay(450));
  }

  register(name: string, email: string, password: string, role: User['role']): Observable<AuthResponse> {
    const users = this.getStoredUsers();
    const exists = users.some((item) => item.email.toLowerCase() === email.toLowerCase());

    if (exists) {
      return throwError(() => new Error('User already exists')).pipe(delay(450));
    }

    const newUser: User = {
      id: `user-${Date.now()}`,
      name,
      email,
      role,
      title: role === 'instructor' ? 'New Instructor' : 'Learner',
      avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`,
      active: true,
      joinedAt: new Date().toISOString()
    };

    this.persistUsers([...users, newUser]);
    return of(this.startSession(newUser)).pipe(delay(450));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    this.currentUserSubject.next(null);
  }

  isLoggedIn(): boolean {
    return !!this.currentUserSubject.value && !this.isTokenExpired(localStorage.getItem(TOKEN_STORAGE_KEY));
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  getRole(): User['role'] | null {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      return null;
    }

    try {
      const decoded = jwtDecode<JwtPayload>(token);
      return decoded.role;
    } catch {
      return null;
    }
  }

  hasRole(role: User['role']): boolean {
    return this.getRole() === role;
  }

  private generateToken(user: User): string {
    const payload = {
      sub: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24
    };

    return `mock.${btoa(JSON.stringify(payload))}.token`;
  }

  getUsers(): User[] {
    return this.getStoredUsers();
  }

  upsertUser(user: User): void {
    const users = this.getStoredUsers();
    const index = users.findIndex((item) => item.id === user.id);
    const nextUsers = index >= 0
      ? users.map((item) => item.id === user.id ? { ...item, ...user } : item)
      : [...users, user];

    this.persistUsers(nextUsers);
    this.refreshCurrentUser();
  }

  deleteUser(userId: string): void {
    this.persistUsers(this.getStoredUsers().filter((item) => item.id !== userId));
    if (this.currentUserSubject.value?.id === userId) {
      this.logout();
    }
  }

  private startSession(user: User): AuthResponse {
    const token = this.generateToken(user);
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    this.currentUserSubject.next(user);
    return { token, user };
  }

  private restoreUser(): User | null {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token || this.isTokenExpired(token)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      return null;
    }

    try {
      const decoded = jwtDecode<JwtPayload>(token);
      return this.getStoredUsers().find((item) => item.id === decoded.sub) ?? null;
    } catch {
      return null;
    }
  }

  private refreshCurrentUser(): void {
    const currentUser = this.currentUserSubject.value;
    if (!currentUser) {
      return;
    }

    const nextUser = this.getStoredUsers().find((item) => item.id === currentUser.id) ?? null;
    this.currentUserSubject.next(nextUser);
    if (nextUser) {
      localStorage.setItem(TOKEN_STORAGE_KEY, this.generateToken(nextUser));
    }
  }

  private isTokenExpired(token: string | null): boolean {
    if (!token) {
      return true;
    }

    try {
      const payload = token.split('.')[1];
      const decoded = JSON.parse(atob(payload)) as JwtPayload;
      return decoded.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

  private seedUsers(): void {
    if (localStorage.getItem(USERS_STORAGE_KEY)) {
      return;
    }

    this.persistUsers([
      {
        id: 'admin-1',
        name: 'Ariana Patel',
        email: 'admin@lms.com',
        role: 'admin',
        title: 'Platform Administrator',
        avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=Ariana%20Patel',
        active: true,
        joinedAt: '2026-01-08T09:00:00.000Z'
      },
      {
        id: 'instructor-1',
        name: 'John Carter',
        email: 'instructor@lms.com',
        role: 'instructor',
        title: 'Senior Angular Instructor',
        avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=John%20Carter',
        active: true,
        joinedAt: '2026-01-12T09:00:00.000Z'
      },
      {
        id: 'student-1',
        name: 'Jane Rivera',
        email: 'student@lms.com',
        role: 'student',
        title: 'Frontend Student',
        avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=Jane%20Rivera',
        active: true,
        joinedAt: '2026-02-02T09:00:00.000Z'
      },
      {
        id: 'student-2',
        name: 'Michael Kim',
        email: 'michael@lms.com',
        role: 'student',
        title: 'Backend Student',
        avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=Michael%20Kim',
        active: true,
        joinedAt: '2026-02-10T09:00:00.000Z'
      },
      {
        id: 'instructor-2',
        name: 'Sarah Thompson',
        email: 'sarah@lms.com',
        role: 'instructor',
        title: 'Node.js Instructor',
        avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=Sarah%20Thompson',
        active: true,
        joinedAt: '2026-02-15T09:00:00.000Z'
      }
    ]);
  }

  private getStoredUsers(): User[] {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    return raw ? JSON.parse(raw) as User[] : [];
  }

  private persistUsers(users: User[]): void {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  }
}

