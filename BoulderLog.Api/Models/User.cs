using System.ComponentModel.DataAnnotations;

namespace BoulderLog.Api.Models;

/// <summary>
/// Roles exist already so lab 2 can enforce them without a schema change.
/// </summary>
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

    public UserRole Role { get; set; } = UserRole.Climber;

    public DateTime CreatedAt { get; set; }

    public ICollection<ClimbingRoute> SetRoutes { get; set; } = new List<ClimbingRoute>();
    public ICollection<Ascent> Ascents { get; set; } = new List<Ascent>();
}
