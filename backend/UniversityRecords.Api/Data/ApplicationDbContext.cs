using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using UniversityRecords.Api.Models;

namespace UniversityRecords.Api.Data;

public partial class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<AuditLog> AuditLogs { get; set; }

    public virtual DbSet<Course> Courses { get; set; }

    public virtual DbSet<CourseAssignment> CourseAssignments { get; set; }

    public virtual DbSet<Enrollment> Enrollments { get; set; }

    public virtual DbSet<Grade> Grades { get; set; }

    public virtual DbSet<Role> Roles { get; set; }

    public virtual DbSet<StudentProfile> StudentProfiles { get; set; }

    public virtual DbSet<User> Users { get; set; }

    public virtual DbSet<UserRole> UserRoles { get; set; }

    public virtual DbSet<UserSession> UserSessions { get; set; }

    public virtual DbSet<vw_CourseAssignment> vw_CourseAssignments { get; set; }

    public virtual DbSet<vw_StudentAcademicRecord> vw_StudentAcademicRecords { get; set; }

    public virtual DbSet<vw_UserRole> vw_UserRoles { get; set; }

    public virtual DbSet<EmailChangeOtp> EmailChangeOtps { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AuditLog>(entity =>
        {
            entity.HasKey(e => e.audit_id);

            entity.ToTable(tb => tb.HasTrigger("TR_AuditLogs_BlockUpdateDelete"));

            entity.HasIndex(e => new { e.acting_user_id, e.timestamp }, "IX_AuditLogs_ActingUser");

            entity.HasIndex(e => new { e.event_type, e.timestamp }, "IX_AuditLogs_EventType");

            entity.HasIndex(e => e.timestamp, "IX_AuditLogs_Timestamp");

            entity.Property(e => e.details).HasMaxLength(1000);
            entity.Property(e => e.event_type)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.ip_address)
                .HasMaxLength(45)
                .IsUnicode(false);
            entity.Property(e => e.result)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.target_resource)
                .HasMaxLength(255)
                .IsUnicode(false);
            entity.Property(e => e.timestamp)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())");

            entity.HasOne(d => d.acting_user).WithMany(p => p.AuditLogs)
                .HasForeignKey(d => d.acting_user_id)
                .HasConstraintName("FK_AuditLogs_ActingUser");
        });

        modelBuilder.Entity<Course>(entity =>
        {
            entity.HasKey(e => e.course_id);

            entity.HasIndex(e => e.course_code, "UQ_Courses_Code").IsUnique();

            entity.Property(e => e.course_code)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.course_name).HasMaxLength(150);
            entity.Property(e => e.created_at)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())");
            entity.Property(e => e.description).HasMaxLength(500);
            entity.Property(e => e.is_active).HasDefaultValue(true);
        });

        modelBuilder.Entity<CourseAssignment>(entity =>
        {
            entity.HasKey(e => e.assignment_id);

            entity.HasIndex(e => new { e.course_id, e.is_active }, "IX_CourseAssignments_Course");

            entity.HasIndex(e => new { e.lecturer_user_id, e.is_active }, "IX_CourseAssignments_Lecturer");

            entity.HasIndex(e => new { e.course_id, e.lecturer_user_id }, "UQ_CourseAssignments_CourseLecturer").IsUnique();

            entity.Property(e => e.assigned_at)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())");
            entity.Property(e => e.is_active).HasDefaultValue(true);

            entity.HasOne(d => d.assigned_byNavigation).WithMany(p => p.CourseAssignmentassigned_byNavigations)
                .HasForeignKey(d => d.assigned_by)
                .HasConstraintName("FK_CourseAssignments_AssignedBy");

            entity.HasOne(d => d.course).WithMany(p => p.CourseAssignments)
                .HasForeignKey(d => d.course_id)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_CourseAssignments_Course");

            entity.HasOne(d => d.lecturer_user).WithMany(p => p.CourseAssignmentlecturer_users)
                .HasForeignKey(d => d.lecturer_user_id)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_CourseAssignments_Lecturer");
        });

        modelBuilder.Entity<Enrollment>(entity =>
        {
            entity.HasKey(e => e.enrollment_id);

            entity.HasIndex(e => new { e.course_id, e.status }, "IX_Enrollments_Course");

            entity.HasIndex(e => new { e.student_id, e.status }, "IX_Enrollments_Student");

            entity.HasIndex(e => new { e.student_id, e.course_id }, "UQ_Enrollments_StudentCourse").IsUnique();

            entity.Property(e => e.enrolled_at)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())");
            entity.Property(e => e.status)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("Enrolled");

            entity.HasOne(d => d.course).WithMany(p => p.Enrollments)
                .HasForeignKey(d => d.course_id)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Enrollments_Course");

            entity.HasOne(d => d.created_byNavigation).WithMany(p => p.Enrollments)
                .HasForeignKey(d => d.created_by)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Enrollments_CreatedBy");

            entity.HasOne(d => d.student).WithMany(p => p.Enrollments)
                .HasForeignKey(d => d.student_id)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Enrollments_Student");
        });

        modelBuilder.Entity<Grade>(entity =>
        {
            entity.HasKey(e => e.grade_id);

            entity.HasIndex(e => e.created_by, "IX_Grades_CreatedBy");

            entity.HasIndex(e => e.enrollment_id, "UQ_Grades_Enrollment").IsUnique();

            entity.Property(e => e.created_at)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())");
            entity.Property(e => e.grade_value).HasColumnType("decimal(5, 2)");
            entity.Property(e => e.updated_at).HasPrecision(0);

            entity.HasOne(d => d.created_byNavigation).WithMany(p => p.Gradecreated_byNavigations)
                .HasForeignKey(d => d.created_by)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Grades_CreatedBy");

            entity.HasOne(d => d.enrollment).WithOne(p => p.Grade)
                .HasForeignKey<Grade>(d => d.enrollment_id)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Grades_Enrollment");

            entity.HasOne(d => d.updated_byNavigation).WithMany(p => p.Gradeupdated_byNavigations)
                .HasForeignKey(d => d.updated_by)
                .HasConstraintName("FK_Grades_UpdatedBy");
        });

        modelBuilder.Entity<Role>(entity =>
        {
            entity.HasKey(e => e.role_id);

            entity.HasIndex(e => e.role_name, "UQ_Roles_RoleName").IsUnique();

            entity.Property(e => e.description).HasMaxLength(255);
            entity.Property(e => e.role_name)
                .HasMaxLength(50)
                .IsUnicode(false);
        });

        modelBuilder.Entity<StudentProfile>(entity =>
        {
            entity.HasKey(e => e.student_id);

            entity.HasIndex(e => e.student_code, "UQ_StudentProfiles_Code").IsUnique();

            entity.HasIndex(e => e.user_id, "UQ_StudentProfiles_User").IsUnique();

            entity.Property(e => e.address).HasMaxLength(255);
            entity.Property(e => e.created_at)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())");
            entity.Property(e => e.phone)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.student_code)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.updated_at)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())");

            entity.HasOne(d => d.user).WithOne(p => p.StudentProfile)
                .HasForeignKey<StudentProfile>(d => d.user_id)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_StudentProfiles_User");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.user_id);

            entity.HasIndex(e => e.email, "UQ_Users_Email").IsUnique();

            entity.HasIndex(e => e.username, "UQ_Users_Username").IsUnique();

            entity.Property(e => e.created_at)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())");
            entity.Property(e => e.email)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.full_name).HasMaxLength(100);
            entity.Property(e => e.is_active).HasDefaultValue(true);
            entity.Property(e => e.last_login_at).HasPrecision(0);
            entity.Property(e => e.password_hash)
                .HasMaxLength(255)
                .IsUnicode(false);
            entity.Property(e => e.updated_at)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())");
            entity.Property(e => e.username)
                .HasMaxLength(50)
                .IsUnicode(false);
        });

        modelBuilder.Entity<UserRole>(entity =>
        {
            entity.HasKey(e => new { e.user_id, e.role_id });

            entity.HasIndex(e => e.role_id, "IX_UserRoles_RoleId");

            entity.Property(e => e.assigned_at)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())");
            entity.Property(e => e.removed_at).HasPrecision(0);

            entity.HasOne(d => d.assigned_byNavigation).WithMany(p => p.UserRoleassigned_byNavigations)
                .HasForeignKey(d => d.assigned_by)
                .HasConstraintName("FK_UserRoles_AssignedBy");

            entity.HasOne(d => d.role).WithMany(p => p.UserRoles)
                .HasForeignKey(d => d.role_id)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_UserRoles_Role");

            entity.HasOne(d => d.user).WithMany(p => p.UserRoleusers)
                .HasForeignKey(d => d.user_id)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_UserRoles_User");
        });

        modelBuilder.Entity<UserSession>(entity =>
        {
            entity.HasKey(e => e.session_id);

            entity.HasIndex(e => new { e.user_id, e.revoked_at, e.expires_at }, "IX_UserSessions_User");

            entity.HasIndex(e => e.session_token_hash, "UQ_UserSessions_TokenHash").IsUnique();

            entity.Property(e => e.session_id).HasDefaultValueSql("(newsequentialid())");
            entity.Property(e => e.created_at)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())");
            entity.Property(e => e.expires_at).HasPrecision(0);
            entity.Property(e => e.ip_address)
                .HasMaxLength(45)
                .IsUnicode(false);
            entity.Property(e => e.revoked_at).HasPrecision(0);
            entity.Property(e => e.session_token_hash)
                .HasMaxLength(255)
                .IsUnicode(false);
            entity.Property(e => e.user_agent).HasMaxLength(500);

            entity.HasOne(d => d.user).WithMany(p => p.UserSessions)
                .HasForeignKey(d => d.user_id)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_UserSessions_User");
        });

        modelBuilder.Entity<vw_CourseAssignment>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("vw_CourseAssignments");

            entity.Property(e => e.assigned_at).HasPrecision(0);
            entity.Property(e => e.course_code)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.course_name).HasMaxLength(150);
            entity.Property(e => e.lecturer_name).HasMaxLength(100);
            entity.Property(e => e.lecturer_username)
                .HasMaxLength(50)
                .IsUnicode(false);
        });

        modelBuilder.Entity<vw_StudentAcademicRecord>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("vw_StudentAcademicRecords");

            entity.Property(e => e.course_code)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.course_name).HasMaxLength(150);
            entity.Property(e => e.email)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.enrollment_status)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.full_name).HasMaxLength(100);
            entity.Property(e => e.grade_value).HasColumnType("decimal(5, 2)");
            entity.Property(e => e.student_code)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.username)
                .HasMaxLength(50)
                .IsUnicode(false);
        });

        modelBuilder.Entity<vw_UserRole>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("vw_UserRoles");

            entity.Property(e => e.assigned_at).HasPrecision(0);
            entity.Property(e => e.email)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.full_name).HasMaxLength(100);
            entity.Property(e => e.removed_at).HasPrecision(0);
            entity.Property(e => e.role_name)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.username)
                .HasMaxLength(50)
                .IsUnicode(false);
        });


        modelBuilder.Entity<EmailChangeOtp>(entity =>
        {
            entity.HasKey(e => e.otp_id);

            entity.ToTable("EmailChangeOtps");

            entity.Property(e => e.new_email)
                .HasMaxLength(256)
                .IsUnicode(false);

            entity.Property(e => e.otp_hash)
                .HasMaxLength(100)
                .IsUnicode(false);

            entity.Property(e => e.created_at)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())");

            entity.Property(e => e.expires_at)
                .HasPrecision(0);

            entity.Property(e => e.consumed_at)
                .HasPrecision(0);

            entity.Property(e => e.attempt_count)
                .HasDefaultValue((byte)0);

            entity.HasOne<User>()
                .WithMany()
                .HasForeignKey(e => e.user_id)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_EmailChangeOtps_Users");
        });


        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
