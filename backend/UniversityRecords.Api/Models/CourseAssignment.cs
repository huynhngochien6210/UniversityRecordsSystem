using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class CourseAssignment
{
    public int assignment_id { get; set; }

    public int course_id { get; set; }

    public int lecturer_user_id { get; set; }

    public DateTime assigned_at { get; set; }

    public int? assigned_by { get; set; }

    public bool is_active { get; set; }

    public virtual User? assigned_byNavigation { get; set; }

    public virtual Course course { get; set; } = null!;

    public virtual User lecturer_user { get; set; } = null!;
}
