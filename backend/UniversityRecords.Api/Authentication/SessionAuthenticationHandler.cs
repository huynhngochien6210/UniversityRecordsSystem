
using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using UniversityRecords.Api.Data;
using UniversityRecords.Api.Services;

namespace UniversityRecords.Api.Authentication;

public class SessionAuthenticationHandler
    : AuthenticationHandler<AuthenticationSchemeOptions>
{
    private readonly ApplicationDbContext _context;
    private readonly SessionTokenService _tokenService;

    public SessionAuthenticationHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder,
        ApplicationDbContext context,
        SessionTokenService tokenService)
        : base(options, logger, encoder)
    {
        _context = context;
        _tokenService = tokenService;
    }

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        // Read session token from the browser cookie
        if (!Request.Cookies.TryGetValue("urs_session", out var sessionToken)
            || string.IsNullOrWhiteSpace(sessionToken))
        {
            return AuthenticateResult.NoResult();
        }

        // Hash the token before searching the database
        string tokenHash = _tokenService.HashToken(sessionToken);

        // Find a valid session
        var session = await _context.UserSessions
            .Include(s => s.user)
            .FirstOrDefaultAsync(s =>
                s.session_token_hash == tokenHash &&
                s.revoked_at == null &&
                s.expires_at > DateTime.UtcNow &&
                s.user.is_active);

        if (session == null)
        {
            return AuthenticateResult.Fail("Invalid or expired session.");
        }

        // Get active roles from the database
        var roles = await _context.UserRoles
            .Where(ur =>
                ur.user_id == session.user_id &&
                ur.removed_at == null)
            .Select(ur => ur.role.role_name)
            .ToListAsync();

        // Create authenticated user claims
        var claims = new List<Claim>
        {
            new Claim(
                ClaimTypes.NameIdentifier,
                session.user_id.ToString()
            ),
            new Claim(
                ClaimTypes.Name,
                session.user.username
            ),
            new Claim(
                "session_id",
                session.session_id.ToString()
            )
        };

        foreach (var role in roles)
        {
            claims.Add(new Claim(ClaimTypes.Role, role));
        }

        var identity = new ClaimsIdentity(
            claims,
            Scheme.Name
        );

        var principal = new ClaimsPrincipal(identity);

        var ticket = new AuthenticationTicket(
            principal,
            Scheme.Name
        );

        return AuthenticateResult.Success(ticket);
    }
}
