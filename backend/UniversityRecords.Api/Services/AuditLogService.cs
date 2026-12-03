
using UniversityRecords.Api.Data;
using UniversityRecords.Api.Models;

namespace UniversityRecords.Api.Services;

public class AuditLogService
{
    private readonly ApplicationDbContext _context;

    public AuditLogService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task LogAsync(
        int? userId,
        string eventType,
        string targetResource,
        string result,
        string? details,
        string? ipAddress)
    {
        var log = new AuditLog
        {
            timestamp = DateTime.UtcNow,
            acting_user_id = userId,
            event_type = eventType,
            target_resource = targetResource,
            result = result,
            details = details,
            ip_address = ipAddress
        };

        _context.AuditLogs.Add(log);

        await _context.SaveChangesAsync();
    }
}
