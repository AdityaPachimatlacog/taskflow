package com.taskflow.controller;

import com.taskflow.entity.Notification;
import com.taskflow.entity.User;
import com.taskflow.service.AuthService;
import com.taskflow.service.NotificationService;
import lombok.Builder;
import lombok.Data;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    @Autowired private NotificationService notificationService;
    @Autowired private AuthService authService;

    @GetMapping
    public ResponseEntity<List<NotificationDto>> getNotifications(
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = authService.getCurrentUser(userDetails.getUsername());
        List<Notification> notifications = notificationService.getNotificationsForUser(user);
        return ResponseEntity.ok(notifications.stream().map(this::toDto).collect(Collectors.toList()));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<UnreadCount> getUnreadCount(@AuthenticationPrincipal UserDetails userDetails) {
        User user = authService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(new UnreadCount(notificationService.getUnreadCount(user)));
    }

    @PutMapping("/mark-read")
    public ResponseEntity<Void> markAllRead(@AuthenticationPrincipal UserDetails userDetails) {
        User user = authService.getCurrentUser(userDetails.getUsername());
        notificationService.markAllRead(user);
        return ResponseEntity.ok().build();
    }

    private NotificationDto toDto(Notification n) {
        return NotificationDto.builder()
                .id(n.getId()).message(n.getMessage()).read(n.isRead())
                .createdAt(n.getCreatedAt())
                .taskId(n.getTask() != null ? n.getTask().getId() : null)
                .build();
    }

    @Data @Builder
    public static class NotificationDto {
        private Long id;
        private String message;
        private boolean read;
        private LocalDateTime createdAt;
        private Long taskId;
    }

    public record UnreadCount(long count) {}
}
