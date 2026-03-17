package com.taskflow.service;

import com.taskflow.entity.Notification;
import com.taskflow.entity.Task;
import com.taskflow.entity.User;
import com.taskflow.repository.NotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class NotificationService {

    private static final Logger logger = LoggerFactory.getLogger(NotificationService.class);

    @Autowired
    private NotificationRepository notificationRepository;

    public void notifyTaskCreated(Task task) {
        String message = String.format("New task '%s' has been created and is pending approval.", task.getTitle());
        logger.info("[NOTIFICATION] Task Created - To: {} | Message: {}", task.getAssignedUser().getName(), message);
        saveNotification(task.getAssignedUser(), message, task);

        if (task.getCreatedBy() != null && !task.getCreatedBy().getId().equals(task.getAssignedUser().getId())) {
            String creatorMsg = String.format("Your task '%s' has been submitted for approval.", task.getTitle());
            saveNotification(task.getCreatedBy(), creatorMsg, task);
        }
    }

    public void notifyTaskApproved(Task task) {
        String message = String.format("Your task '%s' has been APPROVED by %s.",
                task.getTitle(), task.getReviewedBy().getName());
        logger.info("[NOTIFICATION] Task Approved - To: {} | Message: {}", task.getAssignedUser().getName(), message);
        saveNotification(task.getAssignedUser(), message, task);

        if (task.getCreatedBy() != null && !task.getCreatedBy().getId().equals(task.getAssignedUser().getId())) {
            saveNotification(task.getCreatedBy(), message, task);
        }
    }

    public void notifyTaskRejected(Task task) {
        String message = String.format("Your task '%s' has been REJECTED by %s. Reason: %s",
                task.getTitle(), task.getReviewedBy().getName(),
                task.getRejectionReason() != null ? task.getRejectionReason() : "No reason provided");
        logger.info("[NOTIFICATION] Task Rejected - To: {} | Message: {}", task.getAssignedUser().getName(), message);
        saveNotification(task.getAssignedUser(), message, task);

        if (task.getCreatedBy() != null && !task.getCreatedBy().getId().equals(task.getAssignedUser().getId())) {
            saveNotification(task.getCreatedBy(), message, task);
        }
    }

    public void notifyManagersPendingTask(Task task, List<User> managers) {
        String message = String.format("Task '%s' (Priority: %s) requires your approval.",
                task.getTitle(), task.getPriority());
        for (User manager : managers) {
            logger.info("[NOTIFICATION] Pending Approval - To Manager: {} | Message: {}", manager.getName(), message);
            saveNotification(manager, message, task);
        }
    }

    private void saveNotification(User user, String message, Task task) {
        Notification notification = Notification.builder()
                .user(user)
                .message(message)
                .task(task)
                .build();
        notificationRepository.save(notification);
    }

    public List<Notification> getNotificationsForUser(User user) {
        return notificationRepository.findByUserOrderByCreatedAtDesc(user);
    }

    public long getUnreadCount(User user) {
        return notificationRepository.countByUserAndReadFalse(user);
    }

    public void markAllRead(User user) {
        List<Notification> unread = notificationRepository.findByUserAndReadFalse(user);
        unread.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unread);
    }
}
