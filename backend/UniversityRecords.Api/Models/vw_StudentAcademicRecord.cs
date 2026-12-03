using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class vw_StudentAcademicRecord
{
    public int student_id { get; set; }

    public string student_code { get; set; } = null!;

    public int user_id { get; set; }

    public string username { get; set; } = null!;

    public string full_name { get; set; } = null!;

    public string email { get; set; } = null!;

    public int course_id { get; set; }

    public string course_code { get; set; } = null!;

    public string course_name { get; set; } = null!;

    public int enrollment_id { get; set; }

    public string enrollment_status { get; set; } = null!;

    public int? grade_id { get; set; }

    public decimal? grade_value { get; set; }
}
