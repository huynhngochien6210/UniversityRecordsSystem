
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
public class GradesController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly AuditLogService _auditLogService;

    public GradesController(
        ApplicationDbContext context,
        AuditLogService auditLogService)
    {
        _context = context;
        _auditLogService = auditLogService;
    }

    // GET: api/Grades
    [HttpGet]
    public async Task<IActionResult> GetGrades()
    {
        var userIdValue = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(userIdValue, out var userId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Invalid user identity."
            });
        }

        var query = _context.Grades
            .AsNoTracking()
            .AsQueryable();

        if (User.IsInRole("Student"))
        {
            // Students can only view their own grades.
            query = query.Where(g =>
                g.enrollment.student.user_id == userId);
        }
        else if (User.IsInRole("Lecturer"))
        {
            // Lecturers can only view grades of actively assigned courses.
            query = query.Where(g =>
                _context.CourseAssignments.Any(a =>
                    a.course_id == g.enrollment.course_id &&
                    a.lecturer_user_id == userId &&
                    a.is_active));
        }
        else if (!User.IsInRole("Registrar"))
        {
            // Security Auditor and System Administrator
            // do not receive automatic academic data access.
            return Forbid();
        }

        var grades = await query
            .OrderBy(g => g.grade_id)
            .Select(g => new
            {
                g.grade_id,
                g.grade_value,
                g.created_at,
                g.updated_at,
                g.created_by,
                g.updated_by,

                g.enrollment.enrollment_id,

                student_id = g.enrollment.student.student_id,
                student_code = g.enrollment.student.student_code,
                full_name = g.enrollment.student.user.full_name,

                course_id = g.enrollment.course.course_id,
                course_code = g.enrollment.course.course_code,
                course_name = g.enrollment.course.course_name
            })
            .ToListAsync();

        return Ok(new
        {
            success = true,
            count = grades.Count,
            data = grades
        });
    }

    // PUT: api/Grades/1
    [HttpPut("{gradeId:int}")]
    public async Task<IActionResult> UpdateGrade(
        int gradeId,
        [FromBody] UpdateGradeRequest request)
    {
        var userIdValue = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(userIdValue, out var userId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Invalid user identity."
            });
        }

        var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString();

        // Only lecturers are allowed to update grades.
        if (!User.IsInRole("Lecturer"))
        {
            await _auditLogService.LogAsync(
                userId,
                "GRADE_UPDATE_REJECTED",
                $"Grade:{gradeId}",
                "DENIED",
                "User attempted to update a grade without Lecturer role.",
                ipAddress
            );

            return Forbid();
        }

        // Validate grade range.
        if (request.GradeValue < 0 || request.GradeValue > 10)
        {
            return BadRequest(new
            {
                success = false,
                message = "Grade value must be between 0 and 10."
            });
        }

        var grade = await _context.Grades
            .Include(g => g.enrollment)
            .FirstOrDefaultAsync(g => g.grade_id == gradeId);

        if (grade == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Grade not found."
            });
        }

        // Verify that this lecturer is actively assigned to the course.
        var hasAssignment = await _context.CourseAssignments
            .AnyAsync(a =>
                a.course_id == grade.enrollment.course_id &&
                a.lecturer_user_id == userId &&
                a.is_active);

        if (!hasAssignment)
        {
            await _auditLogService.LogAsync(
                userId,
                "GRADE_UPDATE_REJECTED",
                $"Grade:{gradeId}",
                "DENIED",
                "Lecturer attempted to update a grade for a course not assigned to them.",
                ipAddress
            );

            return Forbid();
        }

        // Update grade and record the authenticated lecturer.
        var updateTime = DateTime.UtcNow;

        if (updateTime < grade.created_at)
        {
            updateTime = grade.created_at;
        }

        grade.grade_value = request.GradeValue;
        grade.updated_by = userId;
        grade.updated_at = updateTime;

        await _context.SaveChangesAsync();

        // Record successful grade update.
        await _auditLogService.LogAsync(
            userId,
            "GRADE_UPDATED",
            $"Grade:{gradeId}",
            "SUCCESS",
            $"Grade updated to {request.GradeValue}.",
            ipAddress
        );

        return Ok(new
        {
            success = true,
            message = "Grade updated successfully.",
            data = new
            {
                grade.grade_id,
                grade.grade_value,
                grade.updated_by,
                grade.updated_at
            }
        });
    }
}

public class UpdateGradeRequest
{
    public decimal GradeValue { get; set; }
}
