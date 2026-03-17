import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { TaskService } from '../../services/task.service';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { Task, CreateTaskRequest, User } from '../../models/models';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="tasks-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Tasks</h1>
          <p class="page-subtitle">{{ filteredTasks.length }} task{{ filteredTasks.length !== 1 ? 's' : '' }} found</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary btn-sm" (click)="exportCsv()">⬇ Export CSV</button>
          <button class="btn btn-primary" (click)="openCreate()">+ New Task</button>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters-bar">
        <div class="filter-tabs">
          <button class="filter-tab" *ngFor="let s of statusFilters"
            [class.active]="activeStatus === s.value" (click)="setStatus(s.value)">
            {{ s.label }}
            <span class="filter-count" *ngIf="getCount(s.value) > 0">{{ getCount(s.value) }}</span>
          </button>
        </div>
        <div class="filter-controls">
          <select class="form-control" style="width:auto" [(ngModel)]="sortBy" (change)="loadTasks()">
            <option value="createdDate">Sort: Date Created</option>
            <option value="scheduledDate">Sort: Scheduled</option>
            <option value="priority">Sort: Priority</option>
            <option value="title">Sort: Title</option>
          </select>
          <select class="form-control" style="width:auto" [(ngModel)]="sortDir" (change)="loadTasks()">
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </div>

      <!-- Task List -->
      <div *ngIf="loading" class="loading-center"><div class="spinner"></div></div>
      <div *ngIf="!loading && filteredTasks.length === 0" class="empty-state">
        <div class="empty-state-icon">🗂️</div>
        <div class="empty-state-title">No tasks found</div>
        <p class="text-sm text-muted">Try changing your filters or create a new task</p>
      </div>

      <div *ngIf="!loading" class="task-list">
        <div *ngFor="let task of filteredTasks" class="task-card animate-in">
          <div class="task-card-header">
            <div class="task-badges">
              <span class="badge" [class]="'badge-' + task.status.toLowerCase()">{{ task.status }}</span>
              <span class="badge" [class]="'badge-' + task.priority.toLowerCase()">{{ task.priority }}</span>
            </div>
            <div class="task-actions">
              <button *ngIf="auth.isManager && task.status === 'PENDING'" class="btn btn-success btn-sm" (click)="openApprove(task)">Review</button>
              <button class="btn btn-secondary btn-sm" (click)="openEdit(task)">Edit</button>
              <button class="btn btn-danger btn-sm" (click)="confirmDelete(task)">Delete</button>
            </div>
          </div>
          <h3 class="task-name">{{ task.title }}</h3>
          <p class="task-desc" *ngIf="task.description">{{ task.description }}</p>
          <div class="task-meta">
            <span *ngIf="task.assignedUser">👤 {{ task.assignedUser.name }}</span>
            <span *ngIf="task.scheduledDate">📅 {{ task.scheduledDate | date:'MMM d, y' }}</span>
            <span>🕐 Created {{ task.createdDate | date:'MMM d' }}</span>
            <span *ngIf="task.reviewedBy" class="review-info">
              {{ task.status === 'APPROVED' ? '✅' : '❌' }} by {{ task.reviewedBy.name }}
            </span>
          </div>
          <div *ngIf="task.rejectionReason" class="rejection-note">
            <strong>Rejection reason:</strong> {{ task.rejectionReason }}
          </div>
          <div *ngIf="task.reviewComment && task.status === 'APPROVED'" class="approval-note">
            <strong>Comment:</strong> {{ task.reviewComment }}
          </div>
        </div>
      </div>
    </div>

    <!-- Create/Edit Modal -->
    <div class="modal-overlay" *ngIf="showFormModal" (click)="closeModals()">
      <div class="modal animate-in" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2 class="modal-title">{{ editingTask ? 'Edit Task' : 'Create Task' }}</h2>
          <button class="modal-close" (click)="closeModals()">✕</button>
        </div>
        <div *ngIf="formError" class="alert alert-error">{{ formError }}</div>
        <div class="form-group">
          <label class="form-label">Title *</label>
          <input class="form-control" [(ngModel)]="form.title" placeholder="Task title">
        </div>
        <div class="form-group">
          <label class="form-label">Description</label>
          <textarea class="form-control" [(ngModel)]="form.description" placeholder="Describe this task..."></textarea>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Priority *</label>
            <select class="form-control" [(ngModel)]="form.priority">
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Scheduled Date</label>
            <input class="form-control" type="datetime-local" [(ngModel)]="form.scheduledDate">
          </div>
        </div>
        <div class="form-group" *ngIf="auth.isManager">
          <label class="form-label">Assign To</label>
          <select class="form-control" [(ngModel)]="form.assignedUserId">
            <option [ngValue]="null">— Assign to myself —</option>
            <option *ngFor="let u of users" [ngValue]="u.id">{{ u.name }} ({{ u.role }})</option>
          </select>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" (click)="closeModals()">Cancel</button>
          <button class="btn btn-primary" (click)="submitForm()" [disabled]="saving">
            {{ saving ? 'Saving…' : (editingTask ? 'Save Changes' : 'Create Task') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Approval Modal -->
    <div class="modal-overlay" *ngIf="showApproveModal" (click)="closeModals()">
      <div class="modal animate-in" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2 class="modal-title">Review Task</h2>
          <button class="modal-close" (click)="closeModals()">✕</button>
        </div>
        <div class="review-task-info" *ngIf="reviewingTask">
          <h3>{{ reviewingTask.title }}</h3>
          <p class="text-muted text-sm">{{ reviewingTask.description }}</p>
          <div style="margin-top:8px">
            <span class="badge" [class]="'badge-' + reviewingTask.priority.toLowerCase()">{{ reviewingTask.priority }}</span>
            <span class="text-muted text-sm" style="margin-left:8px">Assigned to {{ reviewingTask.assignedUser?.name }}</span>
          </div>
        </div>
        <div class="form-group" style="margin-top:20px">
          <label class="form-label">Comment (optional)</label>
          <textarea class="form-control" [(ngModel)]="approvalForm.comment" placeholder="Add a comment..."></textarea>
        </div>
        <div class="form-group" *ngIf="approvalForm.action === 'REJECT'">
          <label class="form-label">Rejection Reason *</label>
          <textarea class="form-control" [(ngModel)]="approvalForm.rejectionReason" placeholder="Why is this being rejected?"></textarea>
        </div>
        <div class="modal-footer" style="flex-direction:column;gap:12px">
          <div style="display:flex;gap:12px;width:100%">
            <button class="btn btn-success" style="flex:1;justify-content:center" (click)="submitApproval('APPROVE')" [disabled]="saving">✓ Approve</button>
            <button class="btn btn-danger" style="flex:1;justify-content:center" (click)="submitApproval('REJECT')" [disabled]="saving">✕ Reject</button>
          </div>
          <button class="btn btn-secondary" style="width:100%;justify-content:center" (click)="closeModals()">Cancel</button>
        </div>
      </div>
    </div>

    <!-- Delete Confirm Modal -->
    <div class="modal-overlay" *ngIf="showDeleteModal" (click)="closeModals()">
      <div class="modal animate-in" style="max-width:400px" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2 class="modal-title">Delete Task</h2>
          <button class="modal-close" (click)="closeModals()">✕</button>
        </div>
        <p style="color:var(--text-secondary)">Are you sure you want to delete <strong style="color:var(--text-primary)">"{{ deletingTask?.title }}"</strong>? This cannot be undone.</p>
        <div class="modal-footer">
          <button class="btn btn-secondary" (click)="closeModals()">Cancel</button>
          <button class="btn btn-danger" (click)="deleteTask()" [disabled]="saving">{{ saving ? 'Deleting…' : 'Delete' }}</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .tasks-page { max-width: 1100px; }
    .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; }
    .page-title { font-family: var(--font-display); font-size: 28px; font-weight: 800; letter-spacing: -0.02em; }
    .page-subtitle { color: var(--text-muted); font-size: 14px; margin-top: 2px; }
    .header-actions { display: flex; gap: 10px; }
    .filters-bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
    .filter-tabs { display: flex; gap: 4px; background: var(--bg-secondary); border-radius: var(--radius-sm); padding: 4px; }
    .filter-tab { padding: 7px 14px; background: none; border: none; color: var(--text-muted); cursor: pointer; border-radius: 6px; font-size: 13px; font-weight: 500; transition: all 0.2s; display: flex; align-items: center; gap: 6px; }
    .filter-tab.active { background: var(--accent); color: #fff; }
    .filter-tab:hover:not(.active) { color: var(--text-primary); background: var(--bg-card); }
    .filter-count { background: rgba(255,255,255,0.2); border-radius: 10px; padding: 1px 6px; font-size: 11px; }
    .filter-tab.active .filter-count { background: rgba(255,255,255,0.25); }
    .filter-controls { display: flex; gap: 8px; }
    .task-list { display: flex; flex-direction: column; gap: 12px; }
    .task-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; transition: border-color 0.2s, transform 0.2s; }
    .task-card:hover { border-color: var(--border-light); transform: translateY(-1px); }
    .task-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .task-badges { display: flex; gap: 6px; }
    .task-actions { display: flex; gap: 6px; }
    .task-name { font-family: var(--font-display); font-size: 16px; font-weight: 700; color: var(--text-primary); margin-bottom: 6px; }
    .task-desc { font-size: 13px; color: var(--text-muted); margin-bottom: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .task-meta { display: flex; gap: 16px; flex-wrap: wrap; font-size: 12px; color: var(--text-muted); }
    .review-info { color: var(--text-secondary); }
    .rejection-note { margin-top: 10px; padding: 10px 14px; background: var(--danger-bg); border: 1px solid rgba(239,68,68,0.2); border-radius: var(--radius-sm); font-size: 13px; color: var(--danger); }
    .approval-note { margin-top: 10px; padding: 10px 14px; background: var(--success-bg); border: 1px solid rgba(34,197,94,0.2); border-radius: var(--radius-sm); font-size: 13px; color: var(--success); }
    .review-task-info { background: var(--bg-secondary); border-radius: var(--radius-sm); padding: 16px; border: 1px solid var(--border); }
    .review-task-info h3 { font-size: 16px; font-weight: 600; margin-bottom: 4px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    @media (max-width: 600px) { .filters-bar { flex-direction: column; align-items: stretch; } .task-card-header { flex-direction: column; align-items: flex-start; gap: 10px; } .form-row { grid-template-columns: 1fr; } }
  `]
})
export class TasksComponent implements OnInit {
  tasks: Task[] = [];
  filteredTasks: Task[] = [];
  users: User[] = [];
  loading = true;
  saving = false;
  formError = '';
  activeStatus: string = '';
  sortBy = 'createdDate';
  sortDir = 'desc';

  showFormModal = false;
  showApproveModal = false;
  showDeleteModal = false;
  editingTask: Task | null = null;
  reviewingTask: Task | null = null;
  deletingTask: Task | null = null;

  form: any = { title: '', description: '', priority: 'MEDIUM', scheduledDate: null, assignedUserId: null };
  approvalForm: any = { action: '', comment: '', rejectionReason: '' };

  statusFilters = [
    { label: 'All', value: '' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Approved', value: 'APPROVED' },
    { label: 'Rejected', value: 'REJECTED' },
  ];

  constructor(
    public auth: AuthService,
    private taskService: TaskService,
    private userService: UserService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['status']) this.activeStatus = params['status'];
      this.loadTasks();
    });
    this.userService.getUsers().subscribe(u => this.users = u);
  }

  loadTasks() {
    this.loading = true;
    this.taskService.getTasks(this.activeStatus || undefined, this.sortBy, this.sortDir).subscribe({
      next: t => { this.tasks = t; this.filteredTasks = t; this.loading = false; },
      error: () => this.loading = false
    });
  }

  setStatus(status: string) { this.activeStatus = status; this.loadTasks(); }

  getCount(status: string): number {
    if (!status) return 0;
    return this.tasks.filter(t => t.status === status).length;
  }

  openCreate() {
    this.editingTask = null;
    this.form = { title: '', description: '', priority: 'MEDIUM', scheduledDate: null, assignedUserId: null };
    this.formError = '';
    this.showFormModal = true;
  }

  openEdit(task: Task) {
    this.editingTask = task;
    this.form = {
      title: task.title, description: task.description || '',
      priority: task.priority,
      scheduledDate: task.scheduledDate ? task.scheduledDate.slice(0, 16) : null,
      assignedUserId: task.assignedUser?.id ?? null
    };
    this.formError = '';
    this.showFormModal = true;
  }

  openApprove(task: Task) {
    this.reviewingTask = task;
    this.approvalForm = { action: '', comment: '', rejectionReason: '' };
    this.showApproveModal = true;
  }

  confirmDelete(task: Task) { this.deletingTask = task; this.showDeleteModal = true; }
  closeModals() { this.showFormModal = false; this.showApproveModal = false; this.showDeleteModal = false; this.saving = false; }

  submitForm() {
    if (!this.form.title?.trim()) { this.formError = 'Title is required'; return; }
    this.saving = true;
    this.formError = '';
    const payload: CreateTaskRequest = {
      title: this.form.title, description: this.form.description,
      priority: this.form.priority,
      scheduledDate: this.form.scheduledDate ? new Date(this.form.scheduledDate).toISOString() : null,
      assignedUserId: this.form.assignedUserId
    };
    const op = this.editingTask
      ? this.taskService.updateTask(this.editingTask.id, payload)
      : this.taskService.createTask(payload);
    op.subscribe({ next: () => { this.closeModals(); this.loadTasks(); }, error: (e) => { this.formError = e.error?.message || 'Failed to save task'; this.saving = false; } });
  }

  submitApproval(action: 'APPROVE' | 'REJECT') {
    if (action === 'REJECT' && !this.approvalForm.rejectionReason?.trim()) {
      this.approvalForm.rejectionReason = this.approvalForm.rejectionReason || '';
      alert('Please provide a rejection reason');
      return;
    }
    this.saving = true;
    this.taskService.approveOrReject(this.reviewingTask!.id, {
      action, comment: this.approvalForm.comment || null, rejectionReason: this.approvalForm.rejectionReason || null
    }).subscribe({ next: () => { this.closeModals(); this.loadTasks(); }, error: (e) => { alert(e.error?.message || 'Action failed'); this.saving = false; } });
  }

  deleteTask() {
    this.saving = true;
    this.taskService.deleteTask(this.deletingTask!.id).subscribe({ next: () => { this.closeModals(); this.loadTasks(); }, error: () => { alert('Delete failed'); this.saving = false; } });
  }

  exportCsv() {
    this.taskService.exportCsv().subscribe(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'tasks_export.csv'; a.click();
      URL.revokeObjectURL(url);
    });
  }
}
