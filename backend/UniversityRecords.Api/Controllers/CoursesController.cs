using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversityRecords.Api.Data;

namespace UniversityRecords.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class CoursesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public CoursesController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Courses/me
        [HttpGet("me")]
        public async Task<IActionResult> GetMyCourses()
        {
            var userIdValue = User.FindFirstValue(
                ClaimTypes.NameIdentifier
            );

            if (!int.TryParse(userIdValue, out int userId))
                return Unauthorized();

            var courses = await _context.CourseAssignments
                .Where(a =>
                    a.lecturer_user_id == userId &&
                    a.is_active
                )
                .Include(a => a.course)
                .Select(a => new
                {
                    course_id = a.course.course_id,
                    course_code = a.course.course_code,
                    course_name = a.course.course_name,
                    description = a.course.description,
                    credits = a.course.credits,
                    assigned_at = a.assigned_at,
                    is_active = a.is_active
                })
                .ToListAsync();

            return Ok(new
            {
                success = true,
                data = courses
            });
        }

        // GET: api/Courses
        [Authorize(Roles = "Registrar")]
        [HttpGet]
        public async Task<IActionResult> GetCourses()
        {
            var courses = await _context.Courses
                .Where(c => c.is_active)
                .Select(c => new
                {
                    course_id = c.course_id,
                    course_code = c.course_code,
                    course_name = c.course_name,
                    credits = c.credits,
                    description = c.description
                })
                .ToListAsync();

            return Ok(new
            {
                success = true,
                data = courses
            });
        }
    }

    
}