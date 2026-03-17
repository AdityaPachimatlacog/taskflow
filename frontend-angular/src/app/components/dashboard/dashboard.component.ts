import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TaskService } from '../../services/task.service';
import { AuthService } from '../../services/auth.service';
import { Task, DashboardStats } from '../../models/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard">
      <div class="page-header">
        <div>
          <h1 class="page-title">Dashboard</h1>
          <p class="page-subtitle">Welcome back, {{ auth.currentUser?.name }}</p>
        </div>
        <a routerLink="/tasks" class="btn btn-primary">+ New Task</a>
      </div>

      <!-- Stats Row -->
      <div class="stats-grid" *ngIf="stats">
        <div class="stat-card">
          <div class="stat-value">{{ stats.total }}</div>
          <div class="stat-label">Total Tasks</div>
          <div class="stat-bar" style="--pct:100%;--color:var(--accent)"></div>
        </div>
        <div class="stat-card">
          <div class="stat-value warning">{{ stats.pending }}</div>
          <div class="stat-label">Pending Review</div>
          <div class="stat-bar" [style]="'--pct:'+(stats.total ? stats.pending/stats.total*100 : 0)+'%;--color:var(--warning)'"></div>
        </div>
        <div class="stat-card">
          <div class="stat-value success">{{ stats.approved }}</div>
          <div class="stat-label">Approved</div>
          <div class="stat-bar" [style]="'--pct:'+(stats.total ? stats.approved/stats.total*100 : 0)+'%;--color:var(--success)'"></div>
        </div>
        <div class="stat-card">
          <div class="stat-value danger">{{ stats.rejected }}</div>
          <div class="stat-label">Rejected</div>
          <div class="stat-bar" [style]="'--pct:'+(stats.total ? stats.rejected/stats.total*100 : 0)+'%;--color:var(--danger)'"></div>
        </div>
      </div>

      <!-- Recent Tasks -->
      <div class="card animate-in" style="animation-delay:0.1s">
        <div class="card-header">
          <h2 class="card-title">Recent Tasks</h2>
          <a routerLink="/tasks" class="btn btn-secondary btn-sm">View All</a>
        </div>
        <div *ngIf="loading" class="loading-center"><div class="spinner"></div></div>
        <div *ngIf="!loading && tasks.length === 0" class="empty-state">
          <div class="empty-state-icon">📋</div>
          <div class="empty-state-title">No tasks yet</div>
          <p class="text-sm text-muted">Create your first task to get started</p>
        </div>
        <div *ngIf="!loading && tasks.length > 0" class="table-container">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Assigned To</th>
                <th>Scheduled</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let task of tasks.slice(0, 8)">
                <td><span class="task-title">{{ task.title }}</span></td>
                <td><span class="badge" [class]="'badge-' + task.status.toLowerCase()">{{ task.status }}</span></td>
                <td><span class="badge" [class]="'badge-' + task.priority.toLowerCase()">{{ task.priority }}</span></td>
                <td>{{ task.assignedUser?.name || '—' }}</td>
                <td class="text-muted text-sm">{{ task.scheduledDate ? (task.scheduledDate | date:'MMM d, y') : '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pending Approvals (Manager/Admin only) -->
      <div class="card animate-in" *ngIf="auth.isManager && pendingTasks.length > 0" style="margin-top:20px;animation-delay:0.2s">
        <div class="card-header">
          <h2 class="card-title">⏳ Awaiting Your Approval</h2>
          <span class="badge badge-pending">{{ pendingTasks.length }} pending</span>
        </div>
        <div class="pending-list">
          <div *ngFor="let task of pendingTasks.slice(0,5)" class="pending-item">
            <div class="pending-info">
              <div class="pending-title">{{ task.title }}</div>
              <div class="pending-meta">Assigned to {{ task.assignedUser?.name }} · <span [class]="'priority-dot priority-' + task.priority.toLowerCase()">●</span> {{ task.priority }}</div>
            </div>
            <a routerLink="/tasks" [queryParams]="{status:'PENDING'}" class="btn btn-secondary btn-sm">Review</a>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard { max-width: 1100px; }
    .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 28px; }
    .page-title { font-family: var(--font-display); font-size: 28px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.02em; }
    .page-subtitle { color: var(--text-muted); font-size: 14px; margin-top: 2px; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
    .stat-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; position: relative; overflow: hidden; }
    .stat-value { font-family: var(--font-display); font-size: 36px; font-weight: 800; color: var(--text-primary); line-height: 1; }
    .stat-value.warning { color: var(--warning); }
    .stat-value.success { color: var(--success); }
    .stat-value.danger { color: var(--danger); }
    .stat-label { font-size: 12px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-top: 6px; }
    .stat-bar { position: absolute; bottom: 0; left: 0; width: var(--pct); height: 3px; background: var(--color); transition: width 0.6s ease; border-radius: 0 2px 0 0; }
    .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
    .card-title { font-family: var(--font-display); font-size: 16px; font-weight: 700; }
    .task-title { font-weight: 500; color: var(--text-primary); }
    .pending-list { display: flex; flex-direction: column; gap: 12px; }
    .pending-item { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px; background: var(--bg-secondary); border-radius: var(--radius-sm); border: 1px solid var(--border); }
    .pending-title { font-weight: 500; font-size: 14px; color: var(--text-primary); }
    .pending-meta { font-size: 12px; color: var(--text-muted); margin-top: 3px; }
    .priority-dot { font-size: 10px; }
    .priority-critical { color: #ff6b6b; }
    .priority-high { color: var(--danger); }
    .priority-medium { color: var(--warning); }
    .priority-low { color: var(--info); }
    @media (max-width: 768px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } .page-header { flex-direction: column; gap: 12px; } }
  `]
})
export class DashboardComponent implements OnInit {
  tasks: Task[] = [];
  pendingTasks: Task[] = [];
  stats: DashboardStats | null = null;
  loading = true;

  constructor(public auth: AuthService, private taskService: TaskService) {}

  ngOnInit() {
    this.taskService.getDashboardStats().subscribe(s => this.stats = s);
    this.taskService.getTasks(undefined, 'createdDate', 'desc').subscribe({
      next: t => { this.tasks = t; this.loading = false; },
      error: () => this.loading = false
    });
    if (this.auth.isManager) {
      this.taskService.getTasks('PENDING').subscribe(t => this.pendingTasks = t);
    }
  }
}
