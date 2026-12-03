using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class Course
{
    public int course_id { get; set; }

    public string course_code { get; set; } = null!;

    public string course_name { get; set; } = null!;

    public string? description { get; set; }

    public int credits { get; set; }

    public bool is_active { get; set; }

    public DateTime created_at { get; set; }

    public virtual ICollection<CourseAssignment> CourseAssignments { get; set; } = new List<CourseAssignment>();

    public virtual ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();
}
