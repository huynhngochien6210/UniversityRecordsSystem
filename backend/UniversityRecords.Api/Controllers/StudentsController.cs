
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversityRecords.Api.Data;

namespace UniversityRecords.Api.Controllers;
using UniversityRecords.Api.Services;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class StudentsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly AuditLogService _auditLogService;

    public StudentsController(
        ApplicationDbContext context,
        AuditLogService auditLogService)
    {
        _context = context;
        _auditLogService = auditLogService;
    }

    // GET: api/Students/me
    // Student can only view their own profile.
    [HttpGet("me")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> GetMyProfile()
    {
        var userIdValue = User.FindFirst(
            ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(userIdValue, out var userId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Invalid user identity."
            });
        }

        var profile = await _context.StudentProfiles
            .AsNoTracking()
            .Where(s => s.user_id == userId)
            .Select(s => new
            {
                s.student_id,
                s.user_id,
                s.student_code,
                s.phone,
                s.address
            })
            .FirstOrDefaultAsync();

        if (profile == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Student profile not found."
            });
        }

        return Ok(new
        {
            success = true,
            data = profile
        });
    }

    // GET: api/Students
    // Registrar can view all student profiles.
    [HttpGet]
    [Authorize(Roles = "Registrar")]
    public async Task<IActionResult> GetAllStudents()
    {
        var students = await _context.StudentProfiles
            .AsNoTracking()
            .Select(s => new
            {
                s.student_id,
                s.user_id,
                s.student_code,
                s.phone,
                s.address
            })
            .ToListAsync();

        return Ok(new
        {
            success = true,
            count = students.Count,
            data = students
        });
    }

    // PUT: api/Students/me
    // Student can only update their own phone and address.
    [HttpPut("me")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> UpdateMyProfile(
        [FromBody] UpdateStudentProfileRequest request)
    {
        var userIdValue = User.FindFirst(
            ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(userIdValue, out var userId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Invalid user identity."
            });
        }

        // Validate input lengths.
        if (request.Phone?.Length > 20)
        {
            return BadRequest(new
            {
                success = false,
                message = "Phone number must not exceed 20 characters."
            });
        }

        if (request.Address?.Length > 255)
        {
            return BadRequest(new
            {
                success = false,
                message = "Address must not exceed 255 characters."
            });
        }

        var profile = await _context.StudentProfiles
            .FirstOrDefaultAsync(s => s.user_id == userId);

        if (profile == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Student profile not found."
            });
        }

        // Update only permitted fields.
        profile.phone = request.Phone?.Trim();
        profile.address = request.Address?.Trim();
        profile.updated_at = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        var ipAddress = HttpContext.Connection
            .RemoteIpAddress?.ToString();

        await _auditLogService.LogAsync(
            userId,
            "STUDENT_UPDATED",
            $"StudentProfile:{profile.student_id}",
            "SUCCESS",
            "Student updated their own profile.",
            ipAddress
        );

        return Ok(new
        {
            success = true,
            message = "Student profile updated successfully.",
            data = new
            {
                profile.student_id,
                profile.user_id,
                profile.student_code,
                profile.phone,
                profile.address,
                profile.updated_at
            }
        });
    }
}

public class UpdateStudentProfileRequest
{
    public string? Phone { get; set; }

    public string? Address { get; set; }
}
