using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class User
{
    public int user_id { get; set; }

    public string username { get; set; } = null!;

    public string password_hash { get; set; } = null!;

    public string full_name { get; set; } = null!;

    public string email { get; set; } = null!;

    public bool is_active { get; set; }

    public DateTime created_at { get; set; }

    public DateTime updated_at { get; set; }

    public DateTime? last_login_at { get; set; }

    public virtual ICollection<AuditLog> AuditLogs { get; set; } = new List<AuditLog>();

    public virtual ICollection<CourseAssignment> CourseAssignmentassigned_byNavigations { get; set; } = new List<CourseAssignment>();

    public virtual ICollection<CourseAssignment> CourseAssignmentlecturer_users { get; set; } = new List<CourseAssignment>();

    public virtual ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();

    public virtual ICollection<Grade> Gradecreated_byNavigations { get; set; } = new List<Grade>();

    public virtual ICollection<Grade> Gradeupdated_byNavigations { get; set; } = new List<Grade>();

    public virtual StudentProfile? StudentProfile { get; set; }

    public virtual ICollection<UserRole> UserRoleassigned_byNavigations { get; set; } = new List<UserRole>();

    public virtual ICollection<UserRole> UserRoleusers { get; set; } = new List<UserRole>();

    public virtual ICollection<UserSession> UserSessions { get; set; } = new List<UserSession>();
}
