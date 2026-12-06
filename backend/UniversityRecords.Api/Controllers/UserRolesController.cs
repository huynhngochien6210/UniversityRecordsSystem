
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

    // GET: api/UserRoles/users
    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _context.Users
            .AsNoTracking()
            .OrderBy(u => u.user_id)
            .Select(u => new
            {
                u.user_id,
                u.username,
                u.full_name,
                u.email,
                u.is_active,

                roles = _context.UserRoles
                    .Where(ur =>
                        ur.user_id == u.user_id &&
                        ur.removed_at == null)
                    .Select(ur => ur.role.role_name)
                    .ToList()
            })
            .ToListAsync();

        return Ok(new
        {
            success = true,
            count = users.Count,
            data = users
        });
    }

    // GET: api/UserRoles/roles
    [HttpGet("roles")]
    public async Task<IActionResult> GetRoles()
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

        return Ok(new
        {
            success = true,
            count = roles.Count,
            data = roles
        });
    }


    // POST: api/UserRoles/users
    [HttpPost("users")]
    public async Task<IActionResult> CreateUser(
        [FromBody] CreateAdminUserRequest request)
    {
        var adminIdValue = User.FindFirst(
            ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(adminIdValue, out var adminId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Invalid administrator identity."
            });
        }

        var username = request.Username.Trim();
        var fullName = request.FullName.Trim();
        var email = request.Email.Trim();

        if (string.IsNullOrWhiteSpace(username) ||
            string.IsNullOrWhiteSpace(fullName) ||
            string.IsNullOrWhiteSpace(email))
        {
            return BadRequest(new
            {
                success = false,
                message = "Username, full name and email are required."
            });
        }

        if (string.IsNullOrWhiteSpace(request.Password) ||
            request.Password.Length < 8)
        {
            return BadRequest(new
            {
                success = false,
                message = "Password must contain at least 8 characters."
            });
        }

        var duplicate = await _context.Users.AnyAsync(u =>
            u.username == username || u.email == email);

        if (duplicate)
        {
            return Conflict(new
            {
                success = false,
                message = "Username or email already exists."
            });
        }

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

        // Student must be created through Registrar.
        if (role.role_name == "Student")
        {
            return BadRequest(new
            {
                success = false,
                message = "Please create Student accounts through Registrar."
            });
        }

        var now = DateTime.UtcNow;

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            var user = new User
            {
                username = username,
                password_hash = BCrypt.Net.BCrypt.HashPassword(
                    request.Password
                ),
                full_name = fullName,
                email = email,
                is_active = request.IsActive,
                created_at = now,
                updated_at = now
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            var userRole = new UserRole
            {
                user_id = user.user_id,
                role_id = role.role_id,
                assigned_at = now,
                assigned_by = adminId,
                removed_at = null
            };

            _context.UserRoles.Add(userRole);
            await _context.SaveChangesAsync();

            await _auditLogService.LogAsync(
                adminId,
                "USER_CREATED",
                $"User:{user.user_id}/Role:{role.role_name}",
                "SUCCESS",
                $"Administrator created user '{username}' with role '{role.role_name}'.",
                HttpContext.Connection.RemoteIpAddress?.ToString()
            );

            await transaction.CommitAsync();

            return Ok(new
            {
                success = true,
                message = "User created successfully.",
                data = new
                {
                    user_id = user.user_id,
                    username = user.username,
                    full_name = user.full_name,
                    email = user.email,
                    is_active = user.is_active,
                    role_id = role.role_id,
                    role_name = role.role_name
                }
            });
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

}

public class AssignRoleRequest
{
    public int UserId { get; set; }
    public int RoleId { get; set; }
}

public class CreateAdminUserRequest
{
    public string Username { get; set; } = string.Empty;

    public string Password { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public int RoleId { get; set; }

    public bool IsActive { get; set; } = true;
}
