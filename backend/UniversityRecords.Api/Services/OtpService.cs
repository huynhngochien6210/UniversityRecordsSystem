
using System.Security.Cryptography;
using System.Text;

namespace UniversityRecords.Api.Services;

public class OtpService
{
    private readonly IConfiguration _configuration;

    public OtpService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    // Generate a cryptographically secure 6-digit OTP
    public string GenerateOtp()
    {
        int number = RandomNumberGenerator.GetInt32(0, 1_000_000);

        return number.ToString("D6");
    }

    // Hash OTP using HMAC-SHA256
    public string HashOtp(string otp)
    {
        string secret = _configuration["OtpSettings:Secret"]
            ?? throw new InvalidOperationException(
                "OTP secret is not configured."
            );

        byte[] key = Encoding.UTF8.GetBytes(secret);
        byte[] data = Encoding.UTF8.GetBytes(otp);

        byte[] hash = HMACSHA256.HashData(key, data);

        return Convert.ToHexString(hash);
    }

    // Verify OTP without timing-sensitive string comparison
    public bool VerifyOtp(string otp, string storedHash)
    {
        byte[] submittedHash = Convert.FromHexString(HashOtp(otp));

        byte[] expectedHash;

        try
        {
            expectedHash = Convert.FromHexString(storedHash);
        }
        catch (FormatException)
        {
            return false;
        }

        return CryptographicOperations.FixedTimeEquals(
            submittedHash,
            expectedHash
        );
    }
}
