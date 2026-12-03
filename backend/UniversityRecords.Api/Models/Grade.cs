using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class Grade
{
    public int grade_id { get; set; }

    public int enrollment_id { get; set; }

    public decimal grade_value { get; set; }

    public int created_by { get; set; }

    public DateTime created_at { get; set; }

    public int? updated_by { get; set; }

    public DateTime? updated_at { get; set; }

    public virtual User created_byNavigation { get; set; } = null!;

    public virtual Enrollment enrollment { get; set; } = null!;

    public virtual User? updated_byNavigation { get; set; }
}
