using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class UserRole
{
    public int user_id { get; set; }

    public int role_id { get; set; }

    public DateTime assigned_at { get; set; }

    public int? assigned_by { get; set; }

    public DateTime? removed_at { get; set; }

    public virtual User? assigned_byNavigation { get; set; }

    public virtual Role role { get; set; } = null!;

    public virtual User user { get; set; } = null!;
}
