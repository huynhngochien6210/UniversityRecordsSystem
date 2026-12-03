
using System.ComponentModel.DataAnnotations;

namespace UniversityRecords.Api.DTOs;

public class VerifyEmailChangeDto
{
    [Required]
    [EmailAddress]
    [MaxLength(150)]
    public string NewEmail { get; set; } = string.Empty;

    [Required]
    [RegularExpression(@"^\d{6}$")]
    public string Otp { get; set; } = string.Empty;
}
