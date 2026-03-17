package com.taskflow.service;

import com.taskflow.dto.TaskDto;
import com.taskflow.entity.Task;
import com.taskflow.entity.User;
import com.taskflow.repository.TaskRepository;
import com.taskflow.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("TaskService Unit Tests")
class TaskServiceTest {

    @Mock private TaskRepository taskRepository;
    @Mock private UserRepository userRepository;
    @Mock private NotificationService notificationService;

    @InjectMocks private TaskService taskService;

    private User regularUser, managerUser, adminUser, otherUser;
    private Task pendingTask, approvedTask;

    @BeforeEach
    void setUp() {
        regularUser = User.builder().id(1L).username("alice").name("Alice")
                .email("alice@test.com").role(User.Role.USER).build();
        managerUser = User.builder().id(2L).username("manager").name("Manager")
                .email("mgr@test.com").role(User.Role.MANAGER).build();
        adminUser = User.builder().id(3L).username("admin").name("Admin")
                .email("admin@test.com").role(User.Role.ADMIN).build();
        otherUser = User.builder().id(4L).username("bob").name("Bob")
                .email("bob@test.com").role(User.Role.USER).build();

        pendingTask = Task.builder().id(1L).title("Test Task")
                .description("Description").status(Task.Status.PENDING)
                .priority(Task.Priority.MEDIUM).assignedUser(regularUser)
                .createdBy(regularUser).createdDate(LocalDateTime.now()).build();

        approvedTask = Task.builder().id(2L).title("Approved Task")
                .status(Task.Status.APPROVED).priority(Task.Priority.HIGH)
                .assignedUser(regularUser).createdBy(regularUser)
                .reviewedBy(managerUser).createdDate(LocalDateTime.now()).build();
    }

    // ── CREATE ──────────────────────────────────────────────────────────────

    @Test
    @DisplayName("createTask: should create task and assign to creator when no assignedUserId")
    void createTask_noAssignedUser_assignsToCreator() {
        TaskDto.CreateRequest req = new TaskDto.CreateRequest(
                "New Task", "Desc", Task.Priority.HIGH, null, null);

        when(taskRepository.save(any(Task.class))).thenReturn(pendingTask);
        when(userRepository.findByRole(User.Role.MANAGER)).thenReturn(List.of(managerUser));
        doNothing().when(notificationService).notifyTaskCreated(any());
        doNothing().when(notificationService).notifyManagersPendingTask(any(), any());

        TaskDto.Response result = taskService.createTask(req, regularUser);

        assertThat(result).isNotNull();
        assertThat(result.getTitle()).isEqualTo("Test Task");
        verify(taskRepository, times(1)).save(any(Task.class));
        verify(notificationService).notifyTaskCreated(any());
    }

    @Test
    @DisplayName("createTask: should assign to specified user when assignedUserId provided")
    void createTask_withAssignedUserId_assignsToThatUser() {
        TaskDto.CreateRequest req = new TaskDto.CreateRequest(
                "New Task", "Desc", Task.Priority.MEDIUM, null, otherUser.getId());

        when(userRepository.findById(otherUser.getId())).thenReturn(Optional.of(otherUser));
        when(taskRepository.save(any(Task.class))).thenReturn(pendingTask);
        when(userRepository.findByRole(User.Role.MANAGER)).thenReturn(List.of());
        doNothing().when(notificationService).notifyTaskCreated(any());

        taskService.createTask(req, regularUser);

        verify(userRepository).findById(otherUser.getId());
        verify(taskRepository).save(any(Task.class));
    }

    @Test
    @DisplayName("createTask: should throw when assignedUserId not found")
    void createTask_assignedUserNotFound_throwsException() {
        TaskDto.CreateRequest req = new TaskDto.CreateRequest(
                "Task", "Desc", Task.Priority.LOW, null, 999L);
        when(userRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> taskService.createTask(req, regularUser))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("Assigned user not found");
    }

    // ── APPROVAL ─────────────────────────────────────────────────────────────

    @Test
    @DisplayName("approveOrReject: manager can approve a pending task")
    void approve_managerApprovesPendingTask_succeeds() {
        TaskDto.ApprovalRequest req = new TaskDto.ApprovalRequest(
                TaskDto.ApprovalRequest.ApprovalAction.APPROVE, "Looks good", null);

        when(taskRepository.findById(1L)).thenReturn(Optional.of(pendingTask));
        when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));
        doNothing().when(notificationService).notifyTaskApproved(any());

        TaskDto.Response result = taskService.approveOrRejectTask(1L, req, managerUser);

        assertThat(result.getStatus()).isEqualTo(Task.Status.APPROVED);
        verify(notificationService).notifyTaskApproved(any());
    }

    @Test
    @DisplayName("approveOrReject: manager can reject a pending task with reason")
    void reject_managerRejectsPendingTask_setsRejectionReason() {
        TaskDto.ApprovalRequest req = new TaskDto.ApprovalRequest(
                TaskDto.ApprovalRequest.ApprovalAction.REJECT, null, "Insufficient details");

        when(taskRepository.findById(1L)).thenReturn(Optional.of(pendingTask));
        when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));
        doNothing().when(notificationService).notifyTaskRejected(any());

        TaskDto.Response result = taskService.approveOrRejectTask(1L, req, managerUser);

        assertThat(result.getStatus()).isEqualTo(Task.Status.REJECTED);
        assertThat(pendingTask.getRejectionReason()).isEqualTo("Insufficient details");
        verify(notificationService).notifyTaskRejected(any());
    }

    @Test
    @DisplayName("approveOrReject: regular user cannot approve task - throws AccessDeniedException")
    void approve_regularUserTriesToApprove_throwsAccessDenied() {
        TaskDto.ApprovalRequest req = new TaskDto.ApprovalRequest(
                TaskDto.ApprovalRequest.ApprovalAction.APPROVE, null, null);

        assertThatThrownBy(() -> taskService.approveOrRejectTask(1L, req, regularUser))
                .isInstanceOf(AccessDeniedException.class);

        verify(taskRepository, never()).findById(any());
    }

    @Test
    @DisplayName("approveOrReject: cannot re-approve an already approved task")
    void approve_alreadyApprovedTask_throwsIllegalState() {
        TaskDto.ApprovalRequest req = new TaskDto.ApprovalRequest(
                TaskDto.ApprovalRequest.ApprovalAction.APPROVE, null, null);

        when(taskRepository.findById(2L)).thenReturn(Optional.of(approvedTask));

        assertThatThrownBy(() -> taskService.approveOrRejectTask(2L, req, managerUser))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("already");
    }

    @Test
    @DisplayName("approveOrReject: admin can also approve tasks")
    void approve_adminApprovesPendingTask_succeeds() {
        TaskDto.ApprovalRequest req = new TaskDto.ApprovalRequest(
                TaskDto.ApprovalRequest.ApprovalAction.APPROVE, "Admin approved", null);

        when(taskRepository.findById(1L)).thenReturn(Optional.of(pendingTask));
        when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));
        doNothing().when(notificationService).notifyTaskApproved(any());

        TaskDto.Response result = taskService.approveOrRejectTask(1L, req, adminUser);

        assertThat(result.getStatus()).isEqualTo(Task.Status.APPROVED);
    }

    // ── DELETE ───────────────────────────────────────────────────────────────

    @Test
    @DisplayName("deleteTask: creator can delete their own task")
    void deleteTask_byCreator_succeeds() {
        when(taskRepository.findById(1L)).thenReturn(Optional.of(pendingTask));
        doNothing().when(taskRepository).delete(any(Task.class));

        assertThatNoException().isThrownBy(() -> taskService.deleteTask(1L, regularUser));
        verify(taskRepository).delete(pendingTask);
    }

    @Test
    @DisplayName("deleteTask: another regular user cannot delete someone else's task")
    void deleteTask_byOtherUser_throwsAccessDenied() {
        when(taskRepository.findById(1L)).thenReturn(Optional.of(pendingTask));

        assertThatThrownBy(() -> taskService.deleteTask(1L, otherUser))
                .isInstanceOf(AccessDeniedException.class);
        verify(taskRepository, never()).delete(any());
    }

    // ── DASHBOARD STATS ──────────────────────────────────────────────────────

    @Test
    @DisplayName("getDashboardStats: returns counts for manager across all tasks")
    void getDashboardStats_manager_returnsGlobalCounts() {
        when(taskRepository.count()).thenReturn(10L);
        when(taskRepository.countByStatus(Task.Status.PENDING)).thenReturn(4L);
        when(taskRepository.countByStatus(Task.Status.APPROVED)).thenReturn(5L);
        when(taskRepository.countByStatus(Task.Status.REJECTED)).thenReturn(1L);

        TaskService.DashboardStats stats = taskService.getDashboardStats(managerUser);

        assertThat(stats.total()).isEqualTo(10L);
        assertThat(stats.pending()).isEqualTo(4L);
        assertThat(stats.approved()).isEqualTo(5L);
        assertThat(stats.rejected()).isEqualTo(1L);
    }

    @Test
    @DisplayName("getDashboardStats: regular user sees only their own task counts")
    void getDashboardStats_regularUser_returnsPersonalCounts() {
        when(taskRepository.findByAssignedUser(regularUser))
                .thenReturn(List.of(pendingTask, approvedTask));

        TaskService.DashboardStats stats = taskService.getDashboardStats(regularUser);

        assertThat(stats.total()).isEqualTo(2L);
        assertThat(stats.pending()).isEqualTo(1L);
        assertThat(stats.approved()).isEqualTo(1L);
        assertThat(stats.rejected()).isEqualTo(0L);
    }
}
