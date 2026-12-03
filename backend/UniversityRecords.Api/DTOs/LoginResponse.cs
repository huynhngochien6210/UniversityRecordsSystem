
namespace UniversityRecords.Api.DTOs;

public class LoginResponse
{
    public bool Success { get; set; }
    public string Message { get; set; } = null!;
    public int UserId { get; set; }
    public string Username { get; set; } = null!;
    public string FullName { get; set; } = null!;
    public List<string> Roles { get; set; } = new();
    public string Email { get; set; } = null!;
}