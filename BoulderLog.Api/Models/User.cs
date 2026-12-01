using System.ComponentModel.DataAnnotations;

namespace BoulderLog.Api.Models;

public enum UserRole
{
    Climber,
    Setter,
    Admin
}

public class User
{
    public int Id { get; set; }

    [MaxLength(50)]
    public string Username { get; set; } = string.Empty;

    [MaxLength(200)]
    public string Email { get; set; } = string.Empty;

    [MaxLength(100)]
    public string FullName { get; set; } = string.Empty;

    /// <summary>BCrypt hash (salt and work factor are embedded in it). The raw password is never stored.</summary>
    [MaxLength(100)]
    public string PasswordHash { get; set; } = string.Empty;

    public UserRole Role { get; set; } = UserRole.Climber;

    public DateTime CreatedAt { get; set; }

    public ICollection<ClimbingRoute> SetRoutes { get; set; } = new List<ClimbingRoute>();
    public ICollection<Ascent> Ascents { get; set; } = new List<Ascent>();
}
