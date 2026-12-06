
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniversityRecords.Api.Data;

namespace UniversityRecords.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Security Auditor")]
public class AuditLogsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AuditLogsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/AuditLogs
    // Only Security Auditor can view audit logs.
    [HttpGet]
    public async Task<IActionResult> GetAuditLogs()
    {
        var logs = await _context.AuditLogs
            .AsNoTracking()
            .OrderByDescending(log => log.timestamp)
            .Take(100)
            .Select(log => new
            {
                log.audit_id,
                log.timestamp,
                log.acting_user_id,
                acting_user_name = log.acting_user != null
                    ? log.acting_user.full_name
                    : "System",
                log.event_type,
                log.target_resource,
                log.result,
                log.details,
                log.ip_address
            })
            .ToListAsync();

        return Ok(new
        {
            success = true,
            count = logs.Count,
            data = logs
        });
    }

    // GET: api/AuditLogs/access-control
    [HttpGet("access-control")]
    public async Task<IActionResult> GetAccessControl()
    {
        var roles = await _context.Roles
            .AsNoTracking()
            .OrderBy(r => r.role_id)
            .Select(r => new
            {
                r.role_id,
                r.role_name,
                r.description
            })
            .ToListAsync();

        var assignments = await _context.UserRoles
            .AsNoTracking()
            .OrderBy(ur => ur.user.username)
            .Select(ur => new
            {
                ur.user_id,
                ur.user.username,
                full_name = ur.user.full_name,
                email = ur.user.email,

                ur.role_id,
                role_name = ur.role.role_name,

                ur.assigned_at,
                assigned_by = ur.assigned_byNavigation != null
                    ? ur.assigned_byNavigation.username
                    : null,

                ur.removed_at,

                user_is_active = ur.user.is_active,

                status = ur.removed_at == null
                    ? "Active"
                    : "Removed"
            })
            .ToListAsync();

        return Ok(new
        {
            success = true,
            roles,
            assignments
        });
    }
}
