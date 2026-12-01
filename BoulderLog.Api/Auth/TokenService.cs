using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using BoulderLog.Api.Models;
using Microsoft.IdentityModel.Tokens;

namespace BoulderLog.Api.Auth;

/// <summary>
/// Everything about tokens in one place: what goes into the access token,
/// how it is signed, how refresh tokens are made, and how the user id is read back.
/// </summary>
public class TokenService
{
    public static readonly TimeSpan AccessTokenLifetime = TimeSpan.FromMinutes(15);
    public static readonly TimeSpan RefreshTokenLifetime = TimeSpan.FromDays(7);

    private readonly SymmetricSecurityKey _signingKey;

    public TokenService(IConfiguration configuration)
    {
        _signingKey = CreateSigningKey(configuration);
    }

    /// <summary>The same key signs tokens here and validates them in Program.cs.</summary>
    public static SymmetricSecurityKey CreateSigningKey(IConfiguration configuration)
    {
        var key = configuration["Jwt:Key"]
            ?? throw new InvalidOperationException("Jwt:Key is not configured. Set it in appsettings.Development.json, user-secrets or the Jwt__Key environment variable.");

        // HMAC-SHA256 needs at least a 256-bit key; a shorter one would fail later, on every login.
        if (Encoding.UTF8.GetByteCount(key) < 32)
        {
            throw new InvalidOperationException("Jwt:Key must be at least 32 bytes long.");
        }

        return new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key));
    }

    /// <summary>Builds and signs the JWT access token (HMAC-SHA256, 15 minutes).</summary>
    public (string Token, DateTime ExpiresAt) CreateAccessToken(User user)
    {
        var expiresAt = DateTime.UtcNow.Add(AccessTokenLifetime);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.UniqueName, user.Username),
            new Claim("role", user.Role.ToString())
        };

        var token = new JwtSecurityToken(
            claims: claims,
            expires: expiresAt,
            signingCredentials: new SigningCredentials(_signingKey, SecurityAlgorithms.HmacSha256));

        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }

    /// <summary>A random opaque refresh token; the caller gets the raw value, the database only the hash.</summary>
    public static (string Raw, string Hash) CreateRefreshToken()
    {
        var raw = Base64UrlEncoder.Encode(RandomNumberGenerator.GetBytes(32));
        return (raw, HashRefreshToken(raw));
    }

    /// <summary>
    /// SHA-256 rather than BCrypt: the token is already 256 random bits, and it
    /// must be looked up by its hash, which needs a deterministic function.
    /// </summary>
    public static string HashRefreshToken(string raw) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(raw)));

    /// <summary>The id of the signed-in user, taken from the validated token's "sub" claim.</summary>
    public static int GetUserId(ClaimsPrincipal user) =>
        int.Parse(user.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
}
