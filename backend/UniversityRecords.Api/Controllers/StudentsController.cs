
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversityRecords.Api.Data;
using UniversityRecords.Api.Services;
using UniversityRecords.Api.Models;
using System.Security.Cryptography;

namespace UniversityRecords.Api.Controllers;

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

    
    // GET: api/Students/me/grades
    // Student can only view their own grades.
    [HttpGet("me/grades")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> GetMyGrades()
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

        // Find the logged-in student's profile.
        var student = await _context.StudentProfiles
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.user_id == userId);

        if (student == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Student profile not found."
            });
        }

        // Get courses and grades belonging to this student.
        var grades = await (
            from enrollment in _context.Enrollments.AsNoTracking()

            join course in _context.Courses.AsNoTracking()
                on enrollment.course_id equals course.course_id

            join grade in _context.Grades.AsNoTracking()
                on enrollment.enrollment_id equals grade.enrollment_id
                into gradeGroup

            from grade in gradeGroup.DefaultIfEmpty()

            where enrollment.student_id == student.student_id

            select new
            {
                courseCode = course.course_code,
                courseName = course.course_name,
                enrollmentStatus = enrollment.status,
                grade = grade == null
                    ? (decimal?)null
                    : grade.grade_value
            }
        ).ToListAsync();

        return Ok(new
        {
            success = true,
            count = grades.Count,
            data = grades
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
                full_name = s.user.full_name,
                email = s.user.email,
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

    [HttpPost]
    [Authorize(Roles = "Registrar")]
    public async Task<IActionResult> CreateStudent(
        [FromBody] CreateStudentRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.StudentCode) ||
            string.IsNullOrWhiteSpace(request.FullName) ||
            string.IsNullOrWhiteSpace(request.Email))
        {
            return BadRequest(new
            {
                success = false,
                message = "Student Code, Full Name and Email are required."
            });
        }

        var studentCode = request.StudentCode.Trim();
        var fullName = request.FullName.Trim();
        var email = request.Email.Trim();

        // Kiểm tra mã sinh viên đã tồn tại
        bool codeExists = await _context.StudentProfiles
            .AnyAsync(s => s.student_code == studentCode);

        if (codeExists)
        {
            return Conflict(new
            {
                success = false,
                message = "Student Code already exists."
            });
        }

        // Kiểm tra username hoặc email đã tồn tại
        bool accountExists = await _context.Users
            .AnyAsync(u => u.username == studentCode || u.email == email);

        if (accountExists)
        {
            return Conflict(new
            {
                success = false,
                message = "Username or Email already exists."
            });
        }

        // Tìm role Student
        var studentRole = await _context.Roles
            .FirstOrDefaultAsync(r => r.role_name == "Student");

        if (studentRole == null)
        {
            return BadRequest(new
            {
                success = false,
                message = "Student role does not exist."
            });
        }

        // Tạo mật khẩu tạm thời
        string temporaryPassword =
            Convert.ToHexString(RandomNumberGenerator.GetBytes(8));

        var now = DateTime.UtcNow;

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            // 1. Tạo User
            var user = new User
            {
                username = studentCode,
                password_hash = BCrypt.Net.BCrypt.HashPassword(temporaryPassword),
                full_name = fullName,
                email = email,
                is_active = true,
                created_at = now,
                updated_at = now
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            // 2. Gán role Student
            var userRole = new UserRole
            {
                user_id = user.user_id,
                role_id = studentRole.role_id,
                assigned_at = now,
                assigned_by = null,
                removed_at = null
            };

            _context.UserRoles.Add(userRole);

            // 3. Tạo StudentProfile
            var student = new StudentProfile
            {
                user_id = user.user_id,
                student_code = studentCode,
                phone = request.Phone,
                address = request.Address,
                created_at = now,
                updated_at = now
            };

            _context.StudentProfiles.Add(student);

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return Ok(new
            {
                success = true,
                message = "Student created successfully.",
                data = new
                {
                    student.student_id,
                    student.user_id,
                    student.student_code,
                    user.full_name,
                    user.email,
                    student.phone,
                    student.address,
                    temporaryPassword
                }
            });
        }
        catch (Exception ex)
        {
            await transaction.RollbackAsync();

            return StatusCode(500, new
            {
                success = false,
                message = "Could not create student.",
                error = ex.Message
            });
        }
    }
}

public class UpdateStudentProfileRequest
{
    public string? Phone { get; set; }

    public string? Address { get; set; }
}

public class CreateStudentRequest
{
    public string StudentCode { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public string? Address { get; set; }
}
