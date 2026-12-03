
using System.ComponentModel.DataAnnotations;

namespace UniversityRecords.Api.DTOs;

public class RequestEmailChangeDto
{
    [Required]
    [EmailAddress]
    [MaxLength(150)]
    public string NewEmail { get; set; } = string.Empty;
}
