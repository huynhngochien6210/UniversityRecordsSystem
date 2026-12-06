
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversityRecords.Api.Data;
using UniversityRecords.Api.Services;

namespace UniversityRecords.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class EnrollmentsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly AuditLogService _auditLogService;

    public EnrollmentsController(
        ApplicationDbContext context,
        AuditLogService auditLogService)
    {
        _context = context;
        _auditLogService = auditLogService;
    }

    // GET: api/Enrollments/me
    [HttpGet("me")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> GetMyEnrollments()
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

        var enrollments = await _context.Enrollments
            .AsNoTracking()
            .Where(e => e.student.user_id == userId)
            .OrderBy(e => e.enrollment_id)
            .Select(e => new
            {
                e.enrollment_id,
                e.student_id,
                e.course_id,
                e.enrolled_at,
                e.status,
                e.course.course_code,
                e.course.course_name,
                e.course.credits
            })
            .ToListAsync();

        return Ok(new
        {
            success = true,
            count = enrollments.Count,
            data = enrollments
        });
    }

    // GET: api/Enrollments
    [HttpGet]
    public async Task<IActionResult> GetEnrollments()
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

        var query = _context.Enrollments
            .AsNoTracking()
            .AsQueryable();

        if (User.IsInRole("Lecturer"))
        {
            query = query.Where(e =>
                _context.CourseAssignments.Any(a =>
                    a.course_id == e.course_id &&
                    a.lecturer_user_id == userId &&
                    a.is_active));
        }
        else if (!User.IsInRole("Registrar"))
        {
            return Forbid();
        }

        var enrollments = await query
            .OrderBy(e => e.enrollment_id)
            .Select(e => new
            {
                e.enrollment_id,
                e.student_id,
                e.student.student_code,
                full_name = e.student.user.full_name,
                e.course_id,
                e.course.course_code,
                e.course.course_name,
                e.enrolled_at,
                e.status,
                e.created_by
            })
            .ToListAsync();

        return Ok(new
        {
            success = true,
            count = enrollments.Count,
            data = enrollments
        });
    }


    // POST: api/Enrollments
    [HttpPost]
    [Authorize(Roles = "Registrar")]
    public async Task<IActionResult> CreateEnrollment(
        [FromBody] CreateEnrollmentRequest request)
    {
        var userIdValue = User.FindFirst(
            ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(userIdValue, out var registrarId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Invalid user identity."
            });
        }

        var ipAddress = HttpContext.Connection
            .RemoteIpAddress?.ToString();

        // Validate student.
        var student = await _context.StudentProfiles
            .FirstOrDefaultAsync(s =>
                s.student_id == request.StudentId);

        if (student == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Student not found."
            });
        }

        // Validate course.
        var course = await _context.Courses
            .FirstOrDefaultAsync(c =>
                c.course_id == request.CourseId);

        if (course == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Course not found."
            });
        }

        if (!course.is_active)
        {
            return BadRequest(new
            {
                success = false,
                message = "Cannot enroll in an inactive course."
            });
        }

        // Prevent duplicate enrollment.
        var alreadyEnrolled = await _context.Enrollments
            .AnyAsync(e =>
                e.student_id == request.StudentId &&
                e.course_id == request.CourseId);

        if (alreadyEnrolled)
        {
            return Conflict(new
            {
                success = false,
                message = "Student is already enrolled in this course."
            });
        }

        // Create enrollment using the authenticated Registrar identity.
        var enrollment = new UniversityRecords.Api.Models.Enrollment
        {
            student_id = request.StudentId,
            course_id = request.CourseId,
            enrolled_at = DateTime.UtcNow,
            status = "Enrolled",
            created_by = registrarId
        };

        _context.Enrollments.Add(enrollment);
        await _context.SaveChangesAsync();

        // Record successful enrollment creation.
        await _auditLogService.LogAsync(
            registrarId,
            "ENROLLMENT_CREATED",
            $"Enrollment:{enrollment.enrollment_id}",
            "SUCCESS",
            $"Registrar created enrollment for Student:{request.StudentId}, Course:{request.CourseId}.",
            ipAddress
        );

        return Ok(new
        {
            success = true,
            message = "Enrollment created successfully.",
            data = new
            {
                enrollment.enrollment_id,
                enrollment.student_id,
                enrollment.course_id,
                enrollment.enrolled_at,
                enrollment.status,
                enrollment.created_by
            }
        });
    }


    // PUT: api/Enrollments/{enrollmentId}
    [HttpPut("{enrollmentId:int}")]
    public async Task<IActionResult> UpdateEnrollmentStatus(
        int enrollmentId,
        [FromBody] UpdateEnrollmentStatusRequest request)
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

        var ipAddress = HttpContext.Connection
            .RemoteIpAddress?.ToString();

        // Only Registrar can update enrollment status.
        if (!User.IsInRole("Registrar"))
        {
            await _auditLogService.LogAsync(
                userId,
                "UNAUTHORIZED_RECORD_ACCESS",
                $"Enrollment:{enrollmentId}",
                "DENIED",
                "User attempted to update enrollment without Registrar role.",
                ipAddress
            );

            return Forbid();
        }

        // Validate the requested status.
        var validStatuses = new[]
        {
            "Enrolled",
            "Completed",
            "Dropped"
        };

        if (string.IsNullOrWhiteSpace(request.Status) ||
            !validStatuses.Contains(
                request.Status,
                StringComparer.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                success = false,
                message = "Status must be Enrolled, Completed, or Dropped."
            });
        }

        var enrollment = await _context.Enrollments
            .FirstOrDefaultAsync(e =>
                e.enrollment_id == enrollmentId);

        if (enrollment == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Enrollment not found."
            });
        }

        var oldStatus = enrollment.status;

        // Normalize the status to the allowed database values.
        enrollment.status = validStatuses.First(
            s => s.Equals(
                request.Status,
                StringComparison.OrdinalIgnoreCase));

        await _context.SaveChangesAsync();

        // Record the successful update.
        await _auditLogService.LogAsync(
            userId,
            "ENROLLMENT_STATUS_UPDATED",
            $"Enrollment:{enrollmentId}",
            "SUCCESS",
            $"Enrollment status changed from {oldStatus} to {enrollment.status}.",
            ipAddress
        );

        return Ok(new
        {
            success = true,
            message = "Enrollment status updated successfully.",
            data = new
            {
                enrollment.enrollment_id,
                enrollment.student_id,
                enrollment.course_id,
                enrollment.status
            }
        });
    }
}

public class UpdateEnrollmentStatusRequest
{
    public string Status { get; set; } = string.Empty;
}


public class CreateEnrollmentRequest
{
    public int StudentId { get; set; }
    public int CourseId { get; set; }
}