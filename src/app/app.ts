import { CommonModule } from '@angular/common';
import { Component, HostListener, ViewChild, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatToolbarModule } from '@angular/material/toolbar';
import { User } from './models/user.model';
import { AuthService } from './services/auth.service';
import { CourseService } from './services/course.service';
import { ThemeService } from './services/theme.service';
import { MatSidenav } from '@angular/material/sidenav';

@Component({
  selector: 'app-root',
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatBadgeModule,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatListModule,
    MatSidenavModule,
    MatSlideToggleModule,
    MatToolbarModule
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private authService = inject(AuthService);
  private courseService = inject(CourseService);
  private themeService = inject(ThemeService);
  private router = inject(Router);

  @ViewChild(MatSidenav) private sidenav?: MatSidenav;

  protected readonly title = signal('Northstar LMS');
  protected readonly currentRoute = signal(this.router.url);
  protected readonly currentUser = signal<User | null>(this.authService.getCurrentUser());
  protected readonly darkMode = signal(localStorage.getItem('lms-dark-mode') === 'true');
  protected readonly notificationsCount = signal(0);
  protected readonly isMobile = signal(typeof window !== 'undefined' ? window.innerWidth < 960 : false);
  protected readonly routeLabel = computed(() => {
    const path = this.currentRoute().replace('/', '') || 'dashboard';
    return path.replace(/-/g, ' ').toUpperCase();
  });

  protected readonly hideShell = computed(() =>
    this.currentRoute().startsWith('/login') || this.currentRoute().startsWith('/register')
  );

  protected readonly navItems = computed(() => {
    const user = this.currentUser();
    if (!user) {
      return [];
    }

    const common = [
      { label: 'Catalog', icon: 'school', route: '/courses' }
    ];

    const byRole: Record<User['role'], Array<{ label: string; icon: string; route: string }>> = {
      admin: [
        { label: 'Admin', icon: 'space_dashboard', route: '/admin' },
        ...common
      ],
      instructor: [
        { label: 'Instructor', icon: 'co_present', route: '/instructor' },
        ...common
      ],
      student: [
        { label: 'Student', icon: 'local_library', route: '/student' },
        ...common
      ]
    };

    return byRole[user.role];
  });

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentRoute.set(event.urlAfterRedirects);
        if (this.isMobile()) {
          this.sidenav?.close();
        }
      });

    this.authService.currentUser$.subscribe((user) => {
      this.currentUser.set(user);
      if (user) {
        this.courseService.getNotifications(user.id).subscribe((items) => {
          this.notificationsCount.set(items.filter((item) => !item.read).length);
        });
      } else {
        this.notificationsCount.set(0);
      }
    });

    this.themeService.darkMode$.subscribe((value) => this.darkMode.set(value));
  }

  protected toggleTheme(): void {
    this.themeService.toggle();
  }

  protected toggleSidebar(): void {
    if (this.isMobile()) {
      this.sidenav?.toggle();
    }
  }

  protected logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  protected closeSidebarIfMobile(): void {
    if (this.isMobile()) {
      this.sidenav?.close();
    }
  }

  @HostListener('window:resize')
  protected onResize(): void {
    const mobile = window.innerWidth < 960;
    this.isMobile.set(mobile);
    if (!mobile) {
      this.sidenav?.open();
    }
  }
}
