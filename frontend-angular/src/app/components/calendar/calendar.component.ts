import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TaskService } from '../../services/task.service';
import { Task } from '../../models/models';

interface CalendarDay { date: Date; tasks: Task[]; isToday: boolean; isCurrentMonth: boolean; }

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="calendar-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Calendar</h1>
          <p class="page-subtitle">View tasks by scheduled date</p>
        </div>
      </div>

      <div class="card">
        <div class="cal-header">
          <button class="nav-btn" (click)="prevMonth()">←</button>
          <h2 class="cal-month">{{ currentDate | date:'MMMM yyyy' }}</h2>
          <button class="nav-btn" (click)="nextMonth()">→</button>
          <button class="btn btn-secondary btn-sm" style="margin-left:auto" (click)="goToday()">Today</button>
        </div>

        <div class="cal-grid-header">
          <div *ngFor="let d of dayLabels" class="cal-day-label">{{ d }}</div>
        </div>

        <div class="cal-grid" *ngIf="!loading">
          <div *ngFor="let day of calendarDays" class="cal-cell"
            [class.today]="day.isToday"
            [class.other-month]="!day.isCurrentMonth"
            [class.has-tasks]="day.tasks.length > 0">
            <div class="cal-date">{{ day.date | date:'d' }}</div>
            <div class="cal-tasks">
              <div *ngFor="let task of day.tasks.slice(0,3)" class="cal-task-chip"
                [class]="'cal-task-' + task.priority.toLowerCase()"
                [title]="task.title + ' (' + task.status + ')'">
                <span class="chip-dot"></span>
                <span class="chip-text">{{ task.title }}</span>
              </div>
              <div *ngIf="day.tasks.length > 3" class="cal-task-more">+{{ day.tasks.length - 3 }} more</div>
            </div>
          </div>
        </div>

        <div *ngIf="loading" class="loading-center"><div class="spinner"></div></div>
      </div>

      <!-- Legend -->
      <div class="legend">
        <span class="legend-item"><span class="legend-dot dot-low"></span> Low</span>
        <span class="legend-item"><span class="legend-dot dot-medium"></span> Medium</span>
        <span class="legend-item"><span class="legend-dot dot-high"></span> High</span>
        <span class="legend-item"><span class="legend-dot dot-critical"></span> Critical</span>
      </div>
    </div>
  `,
  styles: [`
    .calendar-page { max-width: 1100px; }
    .page-header { margin-bottom: 24px; }
    .page-title { font-family: var(--font-display); font-size: 28px; font-weight: 800; letter-spacing: -0.02em; }
    .page-subtitle { color: var(--text-muted); font-size: 14px; margin-top: 2px; }
    .cal-header { display: flex; align-items: center; gap: 16px; margin-bottom: 20px; }
    .cal-month { font-family: var(--font-display); font-size: 20px; font-weight: 700; min-width: 180px; text-align: center; }
    .nav-btn { background: var(--bg-secondary); border: 1px solid var(--border); color: var(--text-primary); width: 36px; height: 36px; border-radius: var(--radius-sm); cursor: pointer; font-size: 16px; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
    .nav-btn:hover { border-color: var(--accent); color: var(--accent); }
    .cal-grid-header { display: grid; grid-template-columns: repeat(7, 1fr); gap: 1px; margin-bottom: 1px; }
    .cal-day-label { text-align: center; font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; padding: 8px 0; }
    .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 1px; background: var(--border); border-radius: var(--radius-sm); overflow: hidden; }
    .cal-cell { background: var(--bg-secondary); min-height: 100px; padding: 8px; transition: background 0.2s; }
    .cal-cell:hover { background: var(--bg-card-hover); }
    .cal-cell.today { background: var(--accent-glow); }
    .cal-cell.today .cal-date { color: var(--accent); font-weight: 700; background: var(--accent); color: #fff; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; }
    .cal-cell.other-month { opacity: 0.35; }
    .cal-cell.has-tasks { background: var(--bg-card); }
    .cal-date { font-size: 13px; font-weight: 500; color: var(--text-secondary); margin-bottom: 4px; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; }
    .cal-tasks { display: flex; flex-direction: column; gap: 2px; }
    .cal-task-chip { display: flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 4px; font-size: 11px; overflow: hidden; cursor: default; }
    .cal-task-low { background: rgba(59,130,246,0.15); color: var(--info); }
    .cal-task-medium { background: var(--warning-bg); color: var(--warning); }
    .cal-task-high { background: var(--danger-bg); color: var(--danger); }
    .cal-task-critical { background: rgba(239,68,68,0.2); color: #ff6b6b; }
    .chip-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; flex-shrink: 0; }
    .chip-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cal-task-more { font-size: 10px; color: var(--text-muted); padding: 1px 6px; }
    .legend { display: flex; gap: 16px; margin-top: 16px; padding: 12px 0; }
    .legend-item { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-muted); }
    .legend-dot { width: 8px; height: 8px; border-radius: 50%; }
    .dot-low { background: var(--info); }
    .dot-medium { background: var(--warning); }
    .dot-high { background: var(--danger); }
    .dot-critical { background: #ff6b6b; }
    @media (max-width: 640px) { .cal-cell { min-height: 60px; padding: 4px; } .chip-text { display: none; } }
  `]
})
export class CalendarComponent implements OnInit {
  currentDate = new Date();
  calendarDays: CalendarDay[] = [];
  tasks: Task[] = [];
  loading = false;
  dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  constructor(private taskService: TaskService) {}
  ngOnInit() { this.loadCalendar(); }

  loadCalendar() {
    this.loading = true;
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0, 23, 59, 59);
    // Expand to full calendar weeks
    const gridStart = new Date(start);
    gridStart.setDate(start.getDate() - start.getDay());
    const gridEnd = new Date(end);
    gridEnd.setDate(end.getDate() + (6 - end.getDay()));

    this.taskService.getCalendarTasks(start.toISOString(), end.toISOString()).subscribe({
      next: tasks => {
        this.tasks = tasks;
        this.buildCalendar(gridStart, gridEnd, month);
        this.loading = false;
      },
      error: () => { this.buildCalendar(gridStart, gridEnd, month); this.loading = false; }
    });
  }

  buildCalendar(start: Date, end: Date, month: number) {
    const days: CalendarDay[] = [];
    const today = new Date(); today.setHours(0,0,0,0);
    const cur = new Date(start);
    while (cur <= end) {
      const d = new Date(cur);
      d.setHours(0,0,0,0);
      const dayTasks = this.tasks.filter(t => {
        if (!t.scheduledDate) return false;
        const td = new Date(t.scheduledDate); td.setHours(0,0,0,0);
        return td.getTime() === d.getTime();
      });
      days.push({ date: new Date(d), tasks: dayTasks, isToday: d.getTime() === today.getTime(), isCurrentMonth: d.getMonth() === month });
      cur.setDate(cur.getDate() + 1);
    }
    this.calendarDays = days;
  }

  prevMonth() { this.currentDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() - 1, 1); this.loadCalendar(); }
  nextMonth() { this.currentDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 1, 1); this.loadCalendar(); }
  goToday() { this.currentDate = new Date(); this.loadCalendar(); }
}
