import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-page">
      <div class="login-bg">
        <div class="orb orb-1"></div>
        <div class="orb orb-2"></div>
        <div class="grid-overlay"></div>
      </div>

      <div class="login-container animate-in">
        <div class="login-brand">
          <div class="brand-icon">⚡</div>
          <h1 class="brand-name">TaskFlow</h1>
          <p class="brand-tagline">Approval workflow, simplified.</p>
        </div>

        <div class="login-card">
          <div class="tab-row">
            <button class="tab" [class.active]="mode==='login'" (click)="mode='login'">Sign In</button>
            <button class="tab" [class.active]="mode==='register'" (click)="mode='register'">Register</button>
          </div>

          <div *ngIf="error" class="alert alert-error">{{ error }}</div>

          <!-- Login Form -->
          <form *ngIf="mode==='login'" (ngSubmit)="onLogin()">
            <div class="form-group">
              <label class="form-label">Username</label>
              <input class="form-control" [(ngModel)]="loginForm.username" name="username" placeholder="e.g. alice" required>
            </div>
            <div class="form-group">
              <label class="form-label">Password</label>
              <input class="form-control" type="password" [(ngModel)]="loginForm.password" name="password" placeholder="••••••••" required>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center" [disabled]="loading">
              <span *ngIf="loading" class="spinner" style="width:16px;height:16px;border-width:2px"></span>
              {{ loading ? 'Signing in…' : 'Sign In' }}
            </button>
          </form>

          <!-- Register Form -->
          <form *ngIf="mode==='register'" (ngSubmit)="onRegister()">
            <div class="form-group">
              <label class="form-label">Full Name</label>
              <input class="form-control" [(ngModel)]="regForm.name" name="name" placeholder="Your full name" required>
            </div>
            <div class="form-group">
              <label class="form-label">Username</label>
              <input class="form-control" [(ngModel)]="regForm.username" name="username" placeholder="Choose a username" required>
            </div>
            <div class="form-group">
              <label class="form-label">Email</label>
              <input class="form-control" type="email" [(ngModel)]="regForm.email" name="email" placeholder="you@company.com" required>
            </div>
            <div class="form-group">
              <label class="form-label">Password</label>
              <input class="form-control" type="password" [(ngModel)]="regForm.password" name="password" placeholder="Min. 6 characters" required>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center" [disabled]="loading">
              {{ loading ? 'Creating account…' : 'Create Account' }}
            </button>
          </form>

          <div class="demo-credentials">
            <p class="demo-title">Demo Credentials</p>
            <div class="demo-grid">
              <button class="demo-chip" (click)="fillDemo('admin','admin123')">Admin</button>
              <button class="demo-chip" (click)="fillDemo('manager1','manager123')">Manager</button>
              <button class="demo-chip" (click)="fillDemo('alice','user123')">User</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
    .login-bg { position: fixed; inset: 0; z-index: 0; }
    .orb { position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.15; }
    .orb-1 { width: 500px; height: 500px; background: var(--accent); top: -100px; left: -100px; animation: drift 12s ease-in-out infinite alternate; }
    .orb-2 { width: 400px; height: 400px; background: #ff6b6b; bottom: -80px; right: -80px; animation: drift 10s ease-in-out 2s infinite alternate-reverse; }
    @keyframes drift { from { transform: translate(0,0); } to { transform: translate(30px, 20px); } }
    .grid-overlay { position: absolute; inset: 0; background-image: linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px); background-size: 48px 48px; opacity: 0.3; }
    .login-container { position: relative; z-index: 1; width: 100%; max-width: 420px; padding: 24px; }
    .login-brand { text-align: center; margin-bottom: 32px; }
    .brand-icon { font-size: 40px; margin-bottom: 8px; }
    .brand-name { font-family: var(--font-display); font-size: 32px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.03em; }
    .brand-tagline { color: var(--text-muted); font-size: 14px; margin-top: 4px; }
    .login-card { background: var(--bg-card); border: 1px solid var(--border-light); border-radius: var(--radius-lg); padding: 28px; box-shadow: 0 24px 64px rgba(0,0,0,0.5); }
    .tab-row { display: flex; gap: 4px; background: var(--bg-secondary); border-radius: var(--radius-sm); padding: 4px; margin-bottom: 24px; }
    .tab { flex: 1; padding: 8px; background: none; border: none; color: var(--text-muted); cursor: pointer; border-radius: 6px; font-size: 14px; font-weight: 500; transition: all 0.2s; }
    .tab.active { background: var(--accent); color: #fff; }
    .demo-credentials { margin-top: 20px; padding-top: 20px; border-top: 1px solid var(--border); }
    .demo-title { font-size: 12px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px; }
    .demo-grid { display: flex; gap: 8px; }
    .demo-chip { flex: 1; padding: 7px; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-sm); color: var(--text-secondary); cursor: pointer; font-size: 12px; font-weight: 500; transition: all 0.2s; }
    .demo-chip:hover { border-color: var(--accent); color: var(--accent); }
  `]
})
export class LoginComponent {
  mode: 'login' | 'register' = 'login';
  loading = false;
  error = '';
  loginForm = { username: '', password: '' };
  regForm = { name: '', username: '', email: '', password: '', role: 'USER' };

  constructor(private auth: AuthService, private router: Router) {
    if (this.auth.isLoggedIn) this.router.navigate(['/dashboard']);
  }

  fillDemo(username: string, password: string) {
    this.mode = 'login';
    this.loginForm = { username, password };
  }

  onLogin() {
    this.error = '';
    this.loading = true;
    this.auth.login(this.loginForm.username, this.loginForm.password).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => { this.error = e.error?.message || 'Invalid credentials'; this.loading = false; }
    });
  }

  onRegister() {
    this.error = '';
    this.loading = true;
    this.auth.register(this.regForm).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => { this.error = e.error?.message || 'Registration failed'; this.loading = false; }
    });
  }
}
