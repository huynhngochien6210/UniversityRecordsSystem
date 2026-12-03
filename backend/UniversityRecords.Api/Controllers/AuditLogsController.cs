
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
}
