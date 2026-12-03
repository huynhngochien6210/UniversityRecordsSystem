using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class vw_CourseAssignment
{
    public int assignment_id { get; set; }

    public int course_id { get; set; }

    public string course_code { get; set; } = null!;

    public string course_name { get; set; } = null!;

    public int lecturer_user_id { get; set; }

    public string lecturer_username { get; set; } = null!;

    public string lecturer_name { get; set; } = null!;

    public DateTime assigned_at { get; set; }

    public bool is_active { get; set; }
}
