package com.taskflow.repository;

import com.taskflow.entity.Task;
import com.taskflow.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long>, JpaSpecificationExecutor<Task> {

    List<Task> findByStatus(Task.Status status);
    List<Task> findByAssignedUser(User user);
    List<Task> findByCreatedBy(User user);
    List<Task> findByStatusAndAssignedUser(Task.Status status, User user);

    @Query("SELECT t FROM Task t WHERE t.scheduledDate BETWEEN :start AND :end")
    List<Task> findByScheduledDateBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.status = :status")
    long countByStatus(@Param("status") Task.Status status);

    @Query("SELECT t FROM Task t ORDER BY t.createdDate DESC")
    List<Task> findAllOrderByCreatedDateDesc();

    @Query("SELECT t FROM Task t WHERE t.assignedUser.id = :userId ORDER BY t.createdDate DESC")
    List<Task> findByAssignedUserIdOrderByCreatedDateDesc(@Param("userId") Long userId);
}
