using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class vw_UserRole
{
    public int user_id { get; set; }

    public string username { get; set; } = null!;

    public string full_name { get; set; } = null!;

    public string email { get; set; } = null!;

    public bool is_active { get; set; }

    public int role_id { get; set; }

    public string role_name { get; set; } = null!;

    public DateTime assigned_at { get; set; }

    public int? assigned_by { get; set; }

    public DateTime? removed_at { get; set; }
}
