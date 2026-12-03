
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniversityRecords.Api.Data;
using UniversityRecords.Api.DTOs;
using UniversityRecords.Api.Models;
using UniversityRecords.Api.Services;

namespace UniversityRecords.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Student")]
public class EmailChangeController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly EmailService _emailService;
    private readonly OtpService _otpService;
    private readonly AuditLogService _auditLogService;
    private readonly ILogger<EmailChangeController> _logger;

    public EmailChangeController(
        ApplicationDbContext context,
        EmailService emailService,
        OtpService otpService,
        AuditLogService auditLogService,
        ILogger<EmailChangeController> logger)
    {
        _context = context;
        _emailService = emailService;
        _otpService = otpService;
        _auditLogService = auditLogService;
        _logger = logger;
    }

    // Helper method for audit logging
    private async Task LogEmailChangeAsync(
        int userId,
        string eventType,
        string result,
        string details)
    {
        await _auditLogService.LogAsync(
            userId,
            eventType,
            $"User:{userId}/Email",
            result,
            details,
            HttpContext.Connection.RemoteIpAddress?.ToString()
        );
    }

    // Request OTP for changing email
    [HttpPost("request")]
    public async Task<IActionResult> RequestEmailChange(
        [FromBody] RequestEmailChangeDto request)
    {
        var userIdValue = User.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        if (!int.TryParse(userIdValue, out int userId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Invalid user session."
            });
        }

        string newEmail = request.NewEmail.Trim();

        if (newEmail.Length > 150)
        {
            return BadRequest(new
            {
                success = false,
                message = "Email must not exceed 150 characters."
            });
        }

        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.user_id == userId);

        if (user == null || !user.is_active)
        {
            return Unauthorized(new
            {
                success = false,
                message = "User account is unavailable."
            });
        }

        // Prevent requesting the same email
        if (string.Equals(
            user.email,
            newEmail,
            StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                success = false,
                message = "New email must be different from current email."
            });
        }

        // Check email uniqueness
        bool emailExists = await _context.Users
            .AnyAsync(u =>
                u.email == newEmail &&
                u.user_id != userId);

        if (emailExists)
        {
            return Conflict(new
            {
                success = false,
                message = "This email is already in use."
            });
        }

        DateTime now = DateTime.UtcNow;

        // Maximum 3 requests within 15 minutes
        int recentRequests = await _context.EmailChangeOtps
            .CountAsync(o =>
                o.user_id == userId &&
                o.created_at >= now.AddMinutes(-15));

        if (recentRequests >= 3)
        {
            await LogEmailChangeAsync(
                userId,
                "EMAIL_CHANGE_FAILED",
                "DENIED",
                "Email change request rejected due to rate limiting."
            );

            return StatusCode(429, new
            {
                success = false,
                message = "Too many OTP requests. Please try again later."
            });
        }

        // Invalidate previous unused OTPs
        var previousOtps = await _context.EmailChangeOtps
            .Where(o =>
                o.user_id == userId &&
                o.consumed_at == null)
            .ToListAsync();

        foreach (var oldOtp in previousOtps)
        {
            oldOtp.consumed_at = now;
        }

        // Generate OTP
        string otp = _otpService.GenerateOtp();

        var otpRecord = new EmailChangeOtp
        {
            user_id = userId,
            new_email = newEmail,
            otp_hash = _otpService.HashOtp(otp),
            created_at = now,
            expires_at = now.AddMinutes(5),
            attempt_count = 0,
            consumed_at = null
        };

        _context.EmailChangeOtps.Add(otpRecord);

        await _context.SaveChangesAsync();

        // Prepare verification email
        string subject =
            "University Records System - Email Verification";

        string body =
            $"Your email verification code is: {otp}\n\n" +
            "This code expires in 5 minutes.\n" +
            "Do not share this code with anyone.";

        try
        {
            await _emailService.SendEmailAsync(
                newEmail,
                subject,
                body
            );

            await LogEmailChangeAsync(
                userId,
                "EMAIL_CHANGE_REQUESTED",
                "SUCCESS",
                "User requested an email change and verification OTP was sent."
            );

            return Ok(new
            {
                success = true,
                message = "A verification code has been sent to your new email."
            });
        }
        catch (Exception ex)
        {
            // Invalidate OTP if email delivery fails
            otpRecord.consumed_at = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            _logger.LogError(
                ex,
                "Failed to send email change OTP for user {UserId}",
                userId
            );

            await LogEmailChangeAsync(
                userId,
                "EMAIL_CHANGE_FAILED",
                "FAILED",
                "Failed to send email verification OTP."
            );

            return StatusCode(500, new
            {
                success = false,
                message = "Unable to send verification email. Please try again."
            });
        }
    }

    // Verify OTP and update email
    [HttpPost("verify")]
    public async Task<IActionResult> VerifyEmailChange(
        [FromBody] VerifyEmailChangeDto request)
    {
        var userIdClaim = User.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        if (!int.TryParse(userIdClaim, out int userId))
        {
            return Unauthorized();
        }

        string newEmail = request.NewEmail.Trim();
        DateTime now = DateTime.UtcNow;

        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.user_id == userId);

        if (user == null || !user.is_active)
        {
            return Unauthorized();
        }

        // Find the latest unused OTP for this user and email
        var otpRecord = await _context.EmailChangeOtps
            .Where(o =>
                o.user_id == userId &&
                o.new_email == newEmail &&
                o.consumed_at == null)
            .OrderByDescending(o => o.created_at)
            .FirstOrDefaultAsync();

        if (otpRecord == null)
        {
            await LogEmailChangeAsync(
                userId,
                "EMAIL_CHANGE_FAILED",
                "DENIED",
                "Email verification rejected because no active OTP was found."
            );

            return BadRequest(new
            {
                message = "Invalid or expired verification code."
            });
        }

        // Check OTP expiration
        if (otpRecord.expires_at <= now)
        {
            otpRecord.consumed_at = now;
            await _context.SaveChangesAsync();

            await LogEmailChangeAsync(
                userId,
                "EMAIL_CHANGE_FAILED",
                "FAILED",
                "Email verification failed because OTP expired."
            );

            return BadRequest(new
            {
                message = "Invalid or expired verification code."
            });
        }

        // Check maximum attempts
        if (otpRecord.attempt_count >= 5)
        {
            otpRecord.consumed_at = now;
            await _context.SaveChangesAsync();

            await LogEmailChangeAsync(
                userId,
                "EMAIL_CHANGE_FAILED",
                "DENIED",
                "Email verification rejected after maximum OTP attempts."
            );

            return BadRequest(new
            {
                message = "Maximum verification attempts exceeded."
            });
        }

        // Verify submitted OTP
        bool validOtp = _otpService.VerifyOtp(
            request.Otp,
            otpRecord.otp_hash
        );

        if (!validOtp)
        {
            otpRecord.attempt_count++;

            bool maximumAttemptsReached =
                otpRecord.attempt_count >= 5;

            if (maximumAttemptsReached)
            {
                otpRecord.consumed_at = now;
            }

            await _context.SaveChangesAsync();

            await LogEmailChangeAsync(
                userId,
                "EMAIL_CHANGE_FAILED",
                maximumAttemptsReached ? "DENIED" : "FAILED",
                maximumAttemptsReached
                    ? "Email verification blocked after five invalid OTP attempts."
                    : "Email verification failed due to an invalid OTP."
            );

            return BadRequest(new
            {
                message = "Invalid or expired verification code."
            });
        }

        // Check email uniqueness again before updating
        bool emailExists = await _context.Users.AnyAsync(
            u => u.email == newEmail && u.user_id != userId
        );

        if (emailExists)
        {
            otpRecord.consumed_at = now;
            await _context.SaveChangesAsync();

            await LogEmailChangeAsync(
                userId,
                "EMAIL_CHANGE_FAILED",
                "DENIED",
                "Email change rejected because the new email is already in use."
            );

            return Conflict(new
            {
                message = "This email address cannot be used."
            });
        }

        // Update email
        user.email = newEmail;
        user.updated_at = now;

        // OTP can only be used once
        otpRecord.consumed_at = now;

        await _context.SaveChangesAsync();

        // Record successful email change
        await LogEmailChangeAsync(
            userId,
            "EMAIL_CHANGED",
            "SUCCESS",
            "User successfully changed email after OTP verification."
        );

        return Ok(new
        {
            success = true,
            message = "Email address updated successfully.",
            email = user.email
        });
    }
}
