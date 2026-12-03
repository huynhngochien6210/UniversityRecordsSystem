using System;
using System.Collections.Generic;

namespace UniversityRecords.Api.Models;

public partial class UserSession
{
    public Guid session_id { get; set; }

    public int user_id { get; set; }

    public string session_token_hash { get; set; } = null!;

    public DateTime created_at { get; set; }

    public DateTime expires_at { get; set; }

    public DateTime? revoked_at { get; set; }

    public string? ip_address { get; set; }

    public string? user_agent { get; set; }

    public virtual User user { get; set; } = null!;
}
