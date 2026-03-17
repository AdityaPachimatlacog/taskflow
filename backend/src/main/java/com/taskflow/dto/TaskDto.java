package com.taskflow.dto;

import com.taskflow.entity.Task;
import com.taskflow.entity.User;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.Builder;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class TaskDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateRequest {
        @NotBlank(message = "Title is required")
        private String title;

        private String description;

        @NotNull(message = "Priority is required")
        private Task.Priority priority;

        private LocalDateTime scheduledDate;

        private Long assignedUserId;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateRequest {
        private String title;
        private String description;
        private Task.Priority priority;
        private LocalDateTime scheduledDate;
        private Long assignedUserId;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ApprovalRequest {
        @NotNull(message = "Action is required")
        private ApprovalAction action;
        private String comment;
        private String rejectionReason;

        public enum ApprovalAction {
            APPROVE, REJECT
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Response {
        private Long id;
        private String title;
        private String description;
        private Task.Status status;
        private Task.Priority priority;
        private LocalDateTime scheduledDate;
        private LocalDateTime createdDate;
        private LocalDateTime updatedDate;
        private LocalDateTime reviewDate;
        private String rejectionReason;
        private String reviewComment;
        private UserSummary assignedUser;
        private UserSummary createdBy;
        private UserSummary reviewedBy;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserSummary {
        private Long id;
        private String name;
        private String username;
        private User.Role role;
    }
}
