
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniversityRecords.Api.Data;
using UniversityRecords.Api.Models;
using UniversityRecords.Api.Services;

namespace UniversityRecords.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "System Administrator")]
public class UserRolesController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly AuditLogService _auditLogService;

    public UserRolesController(
        ApplicationDbContext context,
        AuditLogService auditLogService)
    {
        _context = context;
        _auditLogService = auditLogService;
    }

    // POST: api/UserRoles/assign
    [HttpPost("assign")]
    public async Task<IActionResult> AssignRole(
        [FromBody] AssignRoleRequest request)
    {
        var userIdValue = User.FindFirst(
            ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(userIdValue, out var adminId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Invalid user identity."
            });
        }

        var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString();

        // Validate target user.
        var targetUser = await _context.Users
            .FirstOrDefaultAsync(u => u.user_id == request.UserId);

        if (targetUser == null)
        {
            return NotFound(new
            {
                success = false,
                message = "User not found."
            });
        }

        if (!targetUser.is_active)
        {
            return BadRequest(new
            {
                success = false,
                message = "Cannot assign a role to an inactive user."
            });
        }

        // Validate role.
        var role = await _context.Roles
            .FirstOrDefaultAsync(r => r.role_id == request.RoleId);

        if (role == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Role not found."
            });
        }

        // Find an existing user-role record.
        var userRole = await _context.UserRoles
            .FirstOrDefaultAsync(ur =>
                ur.user_id == request.UserId &&
                ur.role_id == request.RoleId);

        if (userRole != null && userRole.removed_at == null)
        {
            return Conflict(new
            {
                success = false,
                message = "User already has this role."
            });
        }

        var now = DateTime.UtcNow;

        if (userRole == null)
        {
            // Create a new user-role assignment.
            userRole = new UserRole
            {
                user_id = request.UserId,
                role_id = request.RoleId,
                assigned_at = now,
                assigned_by = adminId,
                removed_at = null
            };

            _context.UserRoles.Add(userRole);
        }
        else
        {
            // Reactivate a previously removed role.
            userRole.assigned_at = now;
            userRole.assigned_by = adminId;
            userRole.removed_at = null;
        }

        await _context.SaveChangesAsync();

        await _auditLogService.LogAsync(
            adminId,
            "ROLE_ASSIGNED",
            $"User:{request.UserId}/Role:{role.role_name}",
            "SUCCESS",
            $"Administrator assigned role '{role.role_name}' to user '{targetUser.username}'.",
            ipAddress
        );

        return Ok(new
        {
            success = true,
            message = "Role assigned successfully.",
            data = new
            {
                user_id = targetUser.user_id,
                username = targetUser.username,
                role_id = role.role_id,
                role_name = role.role_name,
                assigned_by = adminId,
                assigned_at = now
            }
        });
    }

    // DELETE: api/UserRoles/{userId}/{roleId}
    [HttpDelete("{userId:int}/{roleId:int}")]
    public async Task<IActionResult> RemoveRole(
        int userId,
        int roleId)
    {
        var userIdValue = User.FindFirst(
            ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(userIdValue, out var adminId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Invalid user identity."
            });
        }

        var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString();

        var userRole = await _context.UserRoles
            .Include(ur => ur.user)
            .Include(ur => ur.role)
            .FirstOrDefaultAsync(ur =>
                ur.user_id == userId &&
                ur.role_id == roleId);

        if (userRole == null || userRole.removed_at != null)
        {
            return NotFound(new
            {
                success = false,
                message = "Active user role assignment not found."
            });
        }

        // Prevent an administrator from accidentally removing
        // their own System Administrator role.
        if (userId == adminId &&
            userRole.role.role_name == "System Administrator")
        {
            return BadRequest(new
            {
                success = false,
                message = "You cannot remove your own System Administrator role."
            });
        }

        userRole.removed_at = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        await _auditLogService.LogAsync(
            adminId,
            "ROLE_REMOVED",
            $"User:{userId}/Role:{userRole.role.role_name}",
            "SUCCESS",
            $"Administrator removed role '{userRole.role.role_name}' from user '{userRole.user.username}'.",
            ipAddress
        );

        return Ok(new
        {
            success = true,
            message = "Role removed successfully.",
            data = new
            {
                user_id = userId,
                username = userRole.user.username,
                role_id = roleId,
                role_name = userRole.role.role_name,
                removed_at = userRole.removed_at
            }
        });
    }
}

public class AssignRoleRequest
{
    public int UserId { get; set; }
    public int RoleId { get; set; }
}
