package com.taskflow.service;

import com.taskflow.dto.TaskDto;
import com.taskflow.entity.Task;
import com.taskflow.entity.User;
import com.taskflow.repository.TaskRepository;
import com.taskflow.repository.UserRepository;
import com.opencsv.CSVWriter;
import jakarta.persistence.criteria.Predicate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.StringWriter;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class TaskService {

    private static final Logger logger = LoggerFactory.getLogger(TaskService.class);

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private NotificationService notificationService;

    public TaskDto.Response createTask(TaskDto.CreateRequest request, User creator) {
        User assignedUser = request.getAssignedUserId() != null
                ? userRepository.findById(request.getAssignedUserId())
                    .orElseThrow(() -> new RuntimeException("Assigned user not found"))
                : creator;

        Task task = Task.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .priority(request.getPriority())
                .scheduledDate(request.getScheduledDate())
                .assignedUser(assignedUser)
                .createdBy(creator)
                .status(Task.Status.PENDING)
                .build();

        Task saved = taskRepository.save(task);
        logger.info("Task created: '{}' by {} (ID: {})", saved.getTitle(), creator.getName(), saved.getId());

        // Notify assigned user and managers
        notificationService.notifyTaskCreated(saved);
        List<User> managers = userRepository.findByRole(User.Role.MANAGER);
        if (!managers.isEmpty()) {
            notificationService.notifyManagersPendingTask(saved, managers);
        }

        return toResponse(saved);
    }

    public TaskDto.Response updateTask(Long taskId, TaskDto.UpdateRequest request, User currentUser) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("Task not found with id: " + taskId));

        if (!canModifyTask(task, currentUser)) {
            throw new AccessDeniedException("You don't have permission to modify this task");
        }

        if (request.getTitle() != null) task.setTitle(request.getTitle());
        if (request.getDescription() != null) task.setDescription(request.getDescription());
        if (request.getPriority() != null) task.setPriority(request.getPriority());
        if (request.getScheduledDate() != null) task.setScheduledDate(request.getScheduledDate());
        if (request.getAssignedUserId() != null) {
            User assignedUser = userRepository.findById(request.getAssignedUserId())
                    .orElseThrow(() -> new RuntimeException("Assigned user not found"));
            task.setAssignedUser(assignedUser);
        }

        return toResponse(taskRepository.save(task));
    }

    public TaskDto.Response approveOrRejectTask(Long taskId, TaskDto.ApprovalRequest request, User reviewer) {
        if (reviewer.getRole() != User.Role.MANAGER && reviewer.getRole() != User.Role.ADMIN) {
            throw new AccessDeniedException("Only Managers and Admins can approve or reject tasks");
        }

        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("Task not found with id: " + taskId));

        if (task.getStatus() != Task.Status.PENDING) {
            throw new IllegalStateException("Task is already " + task.getStatus() + " and cannot be reviewed again");
        }

        task.setReviewedBy(reviewer);
        task.setReviewDate(LocalDateTime.now());
        task.setReviewComment(request.getComment());

        if (request.getAction() == TaskDto.ApprovalRequest.ApprovalAction.APPROVE) {
            task.setStatus(Task.Status.APPROVED);
            logger.info("[WORKFLOW] Task '{}' APPROVED by {} at {}", task.getTitle(), reviewer.getName(), LocalDateTime.now());
            notificationService.notifyTaskApproved(task);
        } else {
            task.setStatus(Task.Status.REJECTED);
            task.setRejectionReason(request.getRejectionReason());
            logger.info("[WORKFLOW] Task '{}' REJECTED by {} - Reason: {}", task.getTitle(), reviewer.getName(), request.getRejectionReason());
            notificationService.notifyTaskRejected(task);
        }

        return toResponse(taskRepository.save(task));
    }

    @Transactional(readOnly = true)
    public List<TaskDto.Response> getAllTasks(Task.Status status, String sortBy, String sortDir, User currentUser) {
        Sort sort = buildSort(sortBy, sortDir);

        List<Task> tasks;
        if (currentUser.getRole() == User.Role.USER) {
            // Regular users only see their own tasks
            if (status != null) {
                tasks = taskRepository.findByStatusAndAssignedUser(status, currentUser);
            } else {
                tasks = taskRepository.findByAssignedUser(currentUser);
            }
        } else {
            // Managers and Admins see all tasks
            if (status != null) {
                tasks = taskRepository.findByStatus(status);
            } else {
                tasks = taskRepository.findAll(sort);
            }
        }

        return tasks.stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public TaskDto.Response getTaskById(Long taskId, User currentUser) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("Task not found with id: " + taskId));

        if (currentUser.getRole() == User.Role.USER &&
                !task.getAssignedUser().getId().equals(currentUser.getId()) &&
                !task.getCreatedBy().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You don't have permission to view this task");
        }
        return toResponse(task);
    }

    public void deleteTask(Long taskId, User currentUser) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("Task not found with id: " + taskId));

        if (!canModifyTask(task, currentUser)) {
            throw new AccessDeniedException("You don't have permission to delete this task");
        }

        taskRepository.delete(task);
        logger.info("Task '{}' deleted by {}", task.getTitle(), currentUser.getName());
    }

    @Transactional(readOnly = true)
    public String exportTasksAsCsv(User currentUser) {
        List<Task> tasks;
        if (currentUser.getRole() == User.Role.USER) {
            tasks = taskRepository.findByAssignedUser(currentUser);
        } else {
            tasks = taskRepository.findAll();
        }

        StringWriter sw = new StringWriter();
        try (CSVWriter writer = new CSVWriter(sw)) {
            String[] header = {"ID", "Title", "Description", "Status", "Priority",
                    "Assigned To", "Created By", "Scheduled Date", "Created Date", "Review Date", "Reviewed By"};
            writer.writeNext(header);

            DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
            for (Task task : tasks) {
                writer.writeNext(new String[]{
                        task.getId().toString(),
                        task.getTitle(),
                        task.getDescription() != null ? task.getDescription() : "",
                        task.getStatus().name(),
                        task.getPriority().name(),
                        task.getAssignedUser() != null ? task.getAssignedUser().getName() : "",
                        task.getCreatedBy() != null ? task.getCreatedBy().getName() : "",
                        task.getScheduledDate() != null ? task.getScheduledDate().format(fmt) : "",
                        task.getCreatedDate() != null ? task.getCreatedDate().format(fmt) : "",
                        task.getReviewDate() != null ? task.getReviewDate().format(fmt) : "",
                        task.getReviewedBy() != null ? task.getReviewedBy().getName() : ""
                });
            }
        } catch (Exception e) {
            throw new RuntimeException("Error generating CSV", e);
        }
        return sw.toString();
    }

    @Transactional(readOnly = true)
    public List<TaskDto.Response> getTasksByDateRange(LocalDateTime start, LocalDateTime end, User currentUser) {
        List<Task> tasks = taskRepository.findByScheduledDateBetween(start, end);
        if (currentUser.getRole() == User.Role.USER) {
            tasks = tasks.stream()
                    .filter(t -> t.getAssignedUser().getId().equals(currentUser.getId()))
                    .collect(Collectors.toList());
        }
        return tasks.stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public DashboardStats getDashboardStats(User currentUser) {
        long total, pending, approved, rejected;
        if (currentUser.getRole() == User.Role.USER) {
            List<Task> myTasks = taskRepository.findByAssignedUser(currentUser);
            total = myTasks.size();
            pending = myTasks.stream().filter(t -> t.getStatus() == Task.Status.PENDING).count();
            approved = myTasks.stream().filter(t -> t.getStatus() == Task.Status.APPROVED).count();
            rejected = myTasks.stream().filter(t -> t.getStatus() == Task.Status.REJECTED).count();
        } else {
            total = taskRepository.count();
            pending = taskRepository.countByStatus(Task.Status.PENDING);
            approved = taskRepository.countByStatus(Task.Status.APPROVED);
            rejected = taskRepository.countByStatus(Task.Status.REJECTED);
        }
        return new DashboardStats(total, pending, approved, rejected);
    }

    public record DashboardStats(long total, long pending, long approved, long rejected) {}

    private boolean canModifyTask(Task task, User user) {
        return user.getRole() == User.Role.ADMIN
                || (user.getRole() == User.Role.MANAGER)
                || (task.getCreatedBy() != null && task.getCreatedBy().getId().equals(user.getId()))
                || task.getAssignedUser().getId().equals(user.getId());
    }

    private Sort buildSort(String sortBy, String sortDir) {
        String field = "createdDate";
        if ("priority".equalsIgnoreCase(sortBy)) field = "priority";
        else if ("title".equalsIgnoreCase(sortBy)) field = "title";
        else if ("scheduledDate".equalsIgnoreCase(sortBy)) field = "scheduledDate";
        else if ("status".equalsIgnoreCase(sortBy)) field = "status";

        Sort.Direction dir = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return Sort.by(dir, field);
    }

    public TaskDto.Response toResponse(Task task) {
        return TaskDto.Response.builder()
                .id(task.getId())
                .title(task.getTitle())
                .description(task.getDescription())
                .status(task.getStatus())
                .priority(task.getPriority())
                .scheduledDate(task.getScheduledDate())
                .createdDate(task.getCreatedDate())
                .updatedDate(task.getUpdatedDate())
                .reviewDate(task.getReviewDate())
                .rejectionReason(task.getRejectionReason())
                .reviewComment(task.getReviewComment())
                .assignedUser(toUserSummary(task.getAssignedUser()))
                .createdBy(toUserSummary(task.getCreatedBy()))
                .reviewedBy(toUserSummary(task.getReviewedBy()))
                .build();
    }

    private TaskDto.UserSummary toUserSummary(User user) {
        if (user == null) return null;
        return TaskDto.UserSummary.builder()
                .id(user.getId())
                .name(user.getName())
                .username(user.getUsername())
                .role(user.getRole())
                .build();
    }
}
