using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class Role
{
    public int role_id { get; set; }

    public string role_name { get; set; } = null!;

    public string? description { get; set; }

    public virtual ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
}
