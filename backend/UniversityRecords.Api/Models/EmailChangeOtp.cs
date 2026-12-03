
namespace UniversityRecords.Api.Models;

public partial class EmailChangeOtp
{
    public long otp_id { get; set; }

    public int user_id { get; set; }

    public string new_email { get; set; } = null!;

    public string otp_hash { get; set; } = null!;

    public DateTime created_at { get; set; }

    public DateTime expires_at { get; set; }

    public byte attempt_count { get; set; }

    public DateTime? consumed_at { get; set; }
}
