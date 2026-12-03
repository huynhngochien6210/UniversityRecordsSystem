
using System.Security.Cryptography;
using System.Text;

namespace UniversityRecords.Api.Services;

public class SessionTokenService
{
    // Generate a cryptographically secure random token
    public string GenerateToken()
    {
        byte[] randomBytes = RandomNumberGenerator.GetBytes(32);

        return Convert.ToBase64String(randomBytes);
    }

    // Hash the token using SHA-256
    public string HashToken(string token)
    {
        byte[] tokenBytes = Encoding.UTF8.GetBytes(token);

        byte[] hashBytes = SHA256.HashData(tokenBytes);

        return Convert.ToHexString(hashBytes);
    }
}
