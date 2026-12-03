
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniversityRecords.Api.Services;

namespace UniversityRecords.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "System Administrator")]
public class EmailTestController : ControllerBase
{
    private readonly EmailService _emailService;

    public EmailTestController(EmailService emailService)
    {
        _emailService = emailService;
    }

    [HttpPost("send")]
    public async Task<IActionResult> SendTestEmail(
        [FromQuery] string recipient)
    {
        try
        {
            await _emailService.SendEmailAsync(
                recipient,
                "University Records System - SMTP Test",
                "Your Gmail SMTP configuration is working successfully."
            );

            return Ok(new
            {
                success = true,
                message = "Test email sent successfully."
            });
        }
        catch (Exception)
        {
            return StatusCode(500, new
            {
                success = false,
                message = "Failed to send test email. Check server configuration."
            });
        }
    }
}
