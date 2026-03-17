package com.taskflow.controller;

import com.taskflow.dto.TaskDto;
import com.taskflow.entity.User;
import com.taskflow.service.AuthService;
import com.taskflow.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired private UserService userService;
    @Autowired private AuthService authService;

    @GetMapping
    public ResponseEntity<List<TaskDto.UserSummary>> getAllUsers() {
        return ResponseEntity.ok(
            userService.getAllUsers().stream().map(this::toSummary).collect(Collectors.toList())
        );
    }

    @GetMapping("/me")
    public ResponseEntity<TaskDto.UserSummary> getMe(@AuthenticationPrincipal UserDetails userDetails) {
        User user = authService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(toSummary(user));
    }

    private TaskDto.UserSummary toSummary(User user) {
        return TaskDto.UserSummary.builder()
                .id(user.getId()).name(user.getName())
                .username(user.getUsername()).role(user.getRole())
                .build();
    }
}
