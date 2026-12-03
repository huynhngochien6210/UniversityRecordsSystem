
using UniversityRecords.Api.Services;
using UniversityRecords.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniversityRecords.Api.Data;
using UniversityRecords.Api.DTOs;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace UniversityRecords.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly SessionTokenService _tokenService;
    private readonly AuditLogService _auditLogService;

    public AuthController(
        ApplicationDbContext context,
        SessionTokenService tokenService,
        AuditLogService auditLogService)
    {
        _context = context;
        _tokenService = tokenService;
        _auditLogService = auditLogService;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequest request)
    {
        string? ipAddress =
            HttpContext.Connection.RemoteIpAddress?.ToString();

        // Find user by username
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.username == request.Username);

        // Reject invalid or inactive accounts
        if (user == null || !user.is_active)
        {
            await _auditLogService.LogAsync(
                user?.user_id,
                "LOGIN_FAILED",
                "/login",
                "FAILED",
                "Invalid username or inactive account.",
                ipAddress
            );

            return Unauthorized(new
            {
                success = false,
                message = "Invalid username or password."
            });
        }

        // Verify password using BCrypt
        bool passwordValid =
            !string.IsNullOrEmpty(user.password_hash) &&
            BCrypt.Net.BCrypt.Verify(
                request.Password,
                user.password_hash
            );

        if (!passwordValid)
        {
            await _auditLogService.LogAsync(
                user.user_id,
                "LOGIN_FAILED",
                "/login",
                "FAILED",
                "Invalid username or password.",
                ipAddress
            );

            return Unauthorized(new
            {
                success = false,
                message = "Invalid username or password."
            });
        }

        // Get active roles from database
        var roles = await _context.UserRoles
            .Where(ur =>
                ur.user_id == user.user_id &&
                ur.removed_at == null)
            .Select(ur => ur.role.role_name)
            .ToListAsync();

        // Generate a secure session token
        string sessionToken = _tokenService.GenerateToken();

        // Store only the SHA-256 hash in the database
        string tokenHash = _tokenService.HashToken(sessionToken);

        // Set session expiration time to 8 hours
        DateTime expiresAt = DateTime.UtcNow.AddHours(8);

        string userAgent = Request.Headers["User-Agent"].ToString();

        if (userAgent.Length > 500)
        {
            userAgent = userAgent[..500];
        }

        // Create a new user session
        var session = new UserSession
        {
            session_id = Guid.NewGuid(),
            user_id = user.user_id,
            session_token_hash = tokenHash,
            created_at = DateTime.UtcNow,
            expires_at = expiresAt,
            revoked_at = null,
            ip_address = ipAddress,
            user_agent = userAgent
        };

        // Save session to SQL Server
        _context.UserSessions.Add(session);
        await _context.SaveChangesAsync();

        // Record successful login
        await _auditLogService.LogAsync(
            user.user_id,
            "LOGIN_SUCCESS",
            "/login",
            "SUCCESS",
            "User logged in successfully.",
            ipAddress
        );

        // Send the original token through a secure cookie
        Response.Cookies.Append("urs_session", sessionToken, new CookieOptions
        {
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Lax,
            Expires = expiresAt,
            Path = "/"
        });

        // Return login information
        var response = new LoginResponse
        {
            Success = true,
            Message = "Login successful.",
            UserId = user.user_id,
            Username = user.username,
            FullName = user.full_name,
            Email = user.email,
            Roles = roles
        };

        return Ok(response);
    }

    [Authorize]
    [HttpGet("me")]
    public IActionResult Me()
    {
        var roles = User.FindAll(ClaimTypes.Role)
            .Select(claim => claim.Value)
            .ToList();

        return Ok(new
        {
            success = true,
            userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value,
            username = User.Identity?.Name,
            roles = roles
        });
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        var sessionIdValue = User.FindFirst("session_id")?.Value;

        if (!Guid.TryParse(sessionIdValue, out var sessionId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Invalid session."
            });
        }

        var session = await _context.UserSessions
            .FirstOrDefaultAsync(s =>
                s.session_id == sessionId &&
                s.revoked_at == null);

        if (session == null)
        {
            return Unauthorized(new
            {
                success = false,
                message = "Session not found."
            });
        }

        var userId = session.user_id;
        var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString();

        // Revoke session
        session.revoked_at = DateTime.UtcNow;

        // Record logout event
        await _auditLogService.LogAsync(
            userId,
            "LOGOUT",
            "/logout",
            "SUCCESS",
            "User logged out successfully.",
            ipAddress
        );

        Response.Cookies.Delete("urs_session", new CookieOptions
        {
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Lax,
            Path = "/"
        });

        return Ok(new
        {
            success = true,
            message = "Logout successful."
        });
    }

}
