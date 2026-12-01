using System.ComponentModel.DataAnnotations;

namespace BoulderLog.Api.Models;

/// <summary>
/// One issued refresh token. Only its SHA-256 hash is stored, so a leaked
/// database does not hand out working tokens. Single-use: refreshing revokes it.
/// </summary>
public class RefreshToken
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    [MaxLength(64)]
    public string TokenHash { get; set; } = string.Empty;

    public DateTime ExpiresAt { get; set; }

    public DateTime CreatedAt { get; set; }

    /// <summary>Set on rotation or logout; a revoked token is rejected with 401.</summary>
    public DateTime? RevokedAt { get; set; }
}
