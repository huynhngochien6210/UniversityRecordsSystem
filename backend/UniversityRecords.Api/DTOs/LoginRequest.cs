
using System.ComponentModel.DataAnnotations;

namespace UniversityRecords.Api.DTOs;

public class LoginRequest
{
    [Required(ErrorMessage = "Username is required.")]
    [StringLength(50, MinimumLength = 3)]
    public string Username { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    [StringLength(128, MinimumLength = 1)]
    public string Password { get; set; } = string.Empty;
}
