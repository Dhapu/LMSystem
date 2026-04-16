import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

const THEME_KEY = 'lms-dark-mode';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private darkModeSubject = new BehaviorSubject<boolean>(localStorage.getItem(THEME_KEY) === 'true');
  readonly darkMode$ = this.darkModeSubject.asObservable();

  constructor() {
    this.applyTheme(this.darkModeSubject.value);
  }

  toggle(): void {
    this.setDarkMode(!this.darkModeSubject.value);
  }

  setDarkMode(value: boolean): void {
    localStorage.setItem(THEME_KEY, String(value));
    this.darkModeSubject.next(value);
    this.applyTheme(value);
  }

  private applyTheme(value: boolean): void {
    document.body.classList.toggle('dark-theme', value);
  }
}
