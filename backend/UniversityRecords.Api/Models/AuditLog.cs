using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class AuditLog
{
    public long audit_id { get; set; }

    public DateTime timestamp { get; set; }

    public int? acting_user_id { get; set; }

    public string event_type { get; set; } = null!;

    public string target_resource { get; set; } = null!;

    public string result { get; set; } = null!;

    public string? details { get; set; }

    public string? ip_address { get; set; }

    public virtual User? acting_user { get; set; }
}
