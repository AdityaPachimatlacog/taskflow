package com.taskflow.dto;

import lombok.Builder;
import lombok.Data;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardDto {
    private long totalTasks;
    private long pendingTasks;
    private long approvedTasks;
    private long rejectedTasks;
    private List<TaskDto.Response> recentTasks;
    private List<TaskDto.Response> myPendingTasks;
    private long unreadNotifications;
}
