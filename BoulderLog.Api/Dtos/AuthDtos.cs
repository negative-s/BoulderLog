using System.ComponentModel.DataAnnotations;
using BoulderLog.Api.Models;

namespace BoulderLog.Api.Dtos;

/// <summary>No role field: everyone who registers is a climber.</summary>
public class RegisterDto
{
    [Required(AllowEmptyStrings = false)]
    [StringLength(50, MinimumLength = 3)]
    [RegularExpression(@"^[a-zA-Z0-9._-]+$", ErrorMessage = "username may contain letters, digits, '.', '_' and '-' only.")]
    public string Username { get; set; } = string.Empty;

    [Required(AllowEmptyStrings = false)]
    [EmailAddress]
    [StringLength(200)]
    public string Email { get; set; } = string.Empty;

    [Required(AllowEmptyStrings = false)]
    [StringLength(100, MinimumLength = 2)]
    public string FullName { get; set; } = string.Empty;

    // BCrypt only uses the first 72 bytes; the controller checks the byte count,
    // because letters like "ą" take 2 bytes and this attribute counts characters.
    [Required(AllowEmptyStrings = false)]
    [StringLength(72, MinimumLength = 8)]
    public string Password { get; set; } = string.Empty;
}

public class LoginDto
{
    [Required(AllowEmptyStrings = false)]
    [StringLength(50)]
    public string Username { get; set; } = string.Empty;

    [Required(AllowEmptyStrings = false)]
    [StringLength(72)]
    public string Password { get; set; } = string.Empty;
}

public class RefreshDto
{
    [Required(AllowEmptyStrings = false)]
    [StringLength(100)]
    public string RefreshToken { get; set; } = string.Empty;
}

public class TokenResponseDto
{
    public string AccessToken { get; set; } = string.Empty;
    public DateTime AccessTokenExpiresAt { get; set; }
    public string RefreshToken { get; set; } = string.Empty;
    public DateTime RefreshTokenExpiresAt { get; set; }
}

public class RegisteredUserDto
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public UserRole Role { get; set; }
    public List<Link> Links { get; set; } = new();
}
