package com.taskflow.config;

import com.taskflow.entity.Task;
import com.taskflow.entity.User;
import com.taskflow.repository.TaskRepository;
import com.taskflow.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);

    @Autowired private UserRepository userRepository;
    @Autowired private TaskRepository taskRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) return;

        // Create users
        User admin = userRepository.save(User.builder()
                .username("admin").password(passwordEncoder.encode("admin123"))
                .name("System Admin").email("admin@taskflow.com").role(User.Role.ADMIN).build());

        User manager1 = userRepository.save(User.builder()
                .username("manager1").password(passwordEncoder.encode("manager123"))
                .name("Sarah Mitchell").email("sarah@taskflow.com").role(User.Role.MANAGER).build());

        User manager2 = userRepository.save(User.builder()
                .username("manager2").password(passwordEncoder.encode("manager123"))
                .name("James Harlow").email("james@taskflow.com").role(User.Role.MANAGER).build());

        User user1 = userRepository.save(User.builder()
                .username("alice").password(passwordEncoder.encode("user123"))
                .name("Alice Johnson").email("alice@taskflow.com").role(User.Role.USER).build());

        User user2 = userRepository.save(User.builder()
                .username("bob").password(passwordEncoder.encode("user123"))
                .name("Bob Williams").email("bob@taskflow.com").role(User.Role.USER).build());

        User user3 = userRepository.save(User.builder()
                .username("carol").password(passwordEncoder.encode("user123"))
                .name("Carol Smith").email("carol@taskflow.com").role(User.Role.USER).build());

        // Create sample tasks
        taskRepository.save(Task.builder()
                .title("Q1 Budget Review").description("Review and finalize the Q1 budget allocations for all departments.")
                .priority(Task.Priority.HIGH).status(Task.Status.PENDING)
                .scheduledDate(LocalDateTime.now().plusDays(3))
                .assignedUser(user1).createdBy(user1).build());

        taskRepository.save(Task.builder()
                .title("Website Redesign Kickoff").description("Initial kickoff meeting for the company website redesign project.")
                .priority(Task.Priority.CRITICAL).status(Task.Status.APPROVED)
                .scheduledDate(LocalDateTime.now().plusDays(1))
                .assignedUser(user2).createdBy(user2).reviewedBy(manager1)
                .reviewDate(LocalDateTime.now().minusHours(2))
                .reviewComment("Looks good! Proceed with kickoff.").build());

        taskRepository.save(Task.builder()
                .title("Team Training Session").description("Conduct training on the new project management tools.")
                .priority(Task.Priority.MEDIUM).status(Task.Status.REJECTED)
                .scheduledDate(LocalDateTime.now().plusDays(5))
                .assignedUser(user3).createdBy(user3).reviewedBy(manager2)
                .reviewDate(LocalDateTime.now().minusHours(5))
                .rejectionReason("Scheduling conflict with product launch. Please reschedule to next week.")
                .build());

        taskRepository.save(Task.builder()
                .title("Client Onboarding - Acme Corp").description("Complete onboarding documentation and setup for new client Acme Corp.")
                .priority(Task.Priority.HIGH).status(Task.Status.PENDING)
                .scheduledDate(LocalDateTime.now().plusDays(2))
                .assignedUser(user1).createdBy(manager1).build());

        taskRepository.save(Task.builder()
                .title("Server Maintenance Window").description("Perform scheduled maintenance on production servers.")
                .priority(Task.Priority.CRITICAL).status(Task.Status.PENDING)
                .scheduledDate(LocalDateTime.now().plusDays(7))
                .assignedUser(user2).createdBy(admin).build());

        taskRepository.save(Task.builder()
                .title("Monthly Report Submission").description("Compile and submit the monthly performance report to leadership.")
                .priority(Task.Priority.LOW).status(Task.Status.APPROVED)
                .scheduledDate(LocalDateTime.now().minusDays(1))
                .assignedUser(user3).createdBy(user3).reviewedBy(manager1)
                .reviewDate(LocalDateTime.now().minusDays(1))
                .reviewComment("Approved. Good work on the metrics breakdown.").build());

        logger.info("==============================================");
        logger.info("  TaskFlow Demo Data Initialized Successfully");
        logger.info("==============================================");
        logger.info("  Login Credentials:");
        logger.info("  Admin:    admin / admin123");
        logger.info("  Manager:  manager1 / manager123");
        logger.info("  Manager:  manager2 / manager123");
        logger.info("  User:     alice / user123");
        logger.info("  User:     bob / user123");
        logger.info("  User:     carol / user123");
        logger.info("==============================================");
    }
}
