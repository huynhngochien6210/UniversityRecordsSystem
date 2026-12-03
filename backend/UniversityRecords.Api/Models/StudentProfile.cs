using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class StudentProfile
{
    public int student_id { get; set; }

    public int user_id { get; set; }

    public string student_code { get; set; } = null!;

    public string? phone { get; set; }

    public string? address { get; set; }

    public DateTime created_at { get; set; }

    public DateTime updated_at { get; set; }

    public virtual ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();

    public virtual User user { get; set; } = null!;
}
