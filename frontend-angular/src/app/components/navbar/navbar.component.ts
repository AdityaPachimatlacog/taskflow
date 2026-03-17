import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { Notification } from '../../models/models';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterOutlet],
  template: `
    <div class="app-layout">
      <aside class="sidebar">
        <div class="sidebar-header">
          <div class="sidebar-logo">
            <span class="logo-icon">⚡</span>
            <span class="logo-text">TaskFlow</span>
          </div>
        </div>

        <nav class="sidebar-nav">
          <a routerLink="/dashboard" routerLinkActive="active" class="nav-item">
            <span class="nav-icon">▦</span> Dashboard
          </a>
          <a routerLink="/tasks" routerLinkActive="active" class="nav-item">
            <span class="nav-icon">✓</span> Tasks
          </a>
          <a routerLink="/calendar" routerLinkActive="active" class="nav-item">
            <span class="nav-icon">◫</span> Calendar
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="user-info">
            <div class="user-avatar">{{ initials }}</div>
            <div class="user-details">
              <div class="user-name">{{ auth.currentUser?.name }}</div>
              <div class="user-role">{{ auth.currentUser?.role }}</div>
            </div>
          </div>
          <button class="logout-btn" (click)="logout()" title="Logout">⇥</button>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button class="mobile-menu-btn" (click)="sidebarOpen = !sidebarOpen">☰</button>
          </div>
          <div class="topbar-right">
            <div class="notif-wrapper">
              <button class="notif-btn" (click)="toggleNotifs()">
                🔔
                <span *ngIf="unreadCount > 0" class="notif-badge">{{ unreadCount }}</span>
              </button>
              <div *ngIf="showNotifs" class="notif-dropdown">
                <div class="notif-header">
                  <span>Notifications</span>
                  <button class="btn btn-sm btn-secondary" (click)="markRead()">Mark all read</button>
                </div>
                <div class="notif-list">
                  <div *ngFor="let n of notifications.slice(0,8)" class="notif-item" [class.unread]="!n.read">
                    <div class="notif-msg">{{ n.message }}</div>
                    <div class="notif-time">{{ n.createdAt | date:'MMM d, h:mm a' }}</div>
                  </div>
                  <div *ngIf="notifications.length === 0" class="notif-empty">No notifications</div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main class="page-content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    .app-layout { display: flex; min-height: 100vh; }
    .sidebar { width: 240px; background: var(--bg-secondary); border-right: 1px solid var(--border); display: flex; flex-direction: column; flex-shrink: 0; position: sticky; top: 0; height: 100vh; }
    .sidebar-header { padding: 24px 20px 16px; }
    .sidebar-logo { display: flex; align-items: center; gap: 10px; }
    .logo-icon { font-size: 22px; }
    .logo-text { font-family: var(--font-display); font-size: 20px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.02em; }
    .sidebar-nav { flex: 1; padding: 8px 12px; display: flex; flex-direction: column; gap: 2px; }
    .nav-item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--radius-sm); color: var(--text-muted); text-decoration: none; font-size: 14px; font-weight: 500; transition: all 0.2s; }
    .nav-item:hover { background: var(--bg-card); color: var(--text-primary); }
    .nav-item.active { background: var(--accent-glow); color: var(--accent); }
    .nav-icon { font-size: 16px; width: 20px; text-align: center; }
    .sidebar-footer { padding: 16px 12px; border-top: 1px solid var(--border); display: flex; align-items: center; gap: 8px; }
    .user-info { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; }
    .user-avatar { width: 34px; height: 34px; border-radius: 50%; background: var(--accent-glow); border: 1px solid var(--accent); color: var(--accent); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; flex-shrink: 0; }
    .user-details { min-width: 0; }
    .user-name { font-size: 13px; font-weight: 500; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .user-role { font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; }
    .logout-btn { background: none; border: none; color: var(--text-muted); cursor: pointer; font-size: 18px; padding: 6px; border-radius: var(--radius-sm); transition: all 0.2s; }
    .logout-btn:hover { color: var(--danger); background: var(--danger-bg); }
    .main-area { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .topbar { height: 56px; background: var(--bg-secondary); border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; padding: 0 24px; position: sticky; top: 0; z-index: 100; }
    .topbar-left { display: flex; align-items: center; gap: 12px; }
    .mobile-menu-btn { display: none; background: none; border: none; color: var(--text-primary); font-size: 20px; cursor: pointer; }
    .topbar-right { display: flex; align-items: center; gap: 12px; }
    .notif-wrapper { position: relative; }
    .notif-btn { background: none; border: none; cursor: pointer; font-size: 18px; padding: 6px; border-radius: var(--radius-sm); color: var(--text-secondary); transition: background 0.2s; position: relative; }
    .notif-btn:hover { background: var(--bg-card); }
    .notif-badge { position: absolute; top: 0; right: 0; background: var(--danger); color: #fff; font-size: 10px; font-weight: 700; min-width: 16px; height: 16px; border-radius: 8px; display: flex; align-items: center; justify-content: center; padding: 0 4px; }
    .notif-dropdown { position: absolute; right: 0; top: calc(100% + 8px); width: 320px; background: var(--bg-card); border: 1px solid var(--border-light); border-radius: var(--radius); box-shadow: var(--shadow); z-index: 200; animation: slideUp 0.15s ease; }
    .notif-header { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid var(--border); font-size: 13px; font-weight: 600; }
    .notif-list { max-height: 360px; overflow-y: auto; }
    .notif-item { padding: 12px 16px; border-bottom: 1px solid var(--border); transition: background 0.15s; }
    .notif-item:last-child { border-bottom: none; }
    .notif-item.unread { background: var(--accent-glow); }
    .notif-item:hover { background: var(--bg-card-hover); }
    .notif-msg { font-size: 13px; color: var(--text-secondary); line-height: 1.5; }
    .notif-time { font-size: 11px; color: var(--text-muted); margin-top: 4px; }
    .notif-empty { padding: 24px; text-align: center; color: var(--text-muted); font-size: 13px; }
    .page-content { flex: 1; padding: 28px; overflow-y: auto; }
    @media (max-width: 768px) {
      .sidebar { display: none; }
      .mobile-menu-btn { display: block; }
      .page-content { padding: 16px; }
    }
  `]
})
export class NavbarComponent implements OnInit {
  showNotifs = false;
  notifications: Notification[] = [];
  unreadCount = 0;
  sidebarOpen = false;

  get initials(): string {
    return (this.auth.currentUser?.name || 'U').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  constructor(public auth: AuthService, private userService: UserService, private router: Router) {}

  ngOnInit() { this.loadNotifications(); }

  loadNotifications() {
    this.userService.getNotifications().subscribe(n => this.notifications = n);
    this.userService.getUnreadCount().subscribe(r => this.unreadCount = r.count);
  }

  toggleNotifs() {
    this.showNotifs = !this.showNotifs;
    if (this.showNotifs) this.loadNotifications();
  }

  markRead() {
    this.userService.markNotificationsRead().subscribe(() => {
      this.unreadCount = 0;
      this.notifications.forEach(n => n.read = true);
    });
  }

  logout() { this.auth.logout(); this.router.navigate(['/login']); }
}
