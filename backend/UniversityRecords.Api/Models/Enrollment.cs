using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class Enrollment
{
    public int enrollment_id { get; set; }

    public int student_id { get; set; }

    public int course_id { get; set; }

    public DateTime enrolled_at { get; set; }

    public string status { get; set; } = null!;

    public int created_by { get; set; }

    public virtual Grade? Grade { get; set; }

    public virtual Course course { get; set; } = null!;

    public virtual User created_byNavigation { get; set; } = null!;

    public virtual StudentProfile student { get; set; } = null!;
}
