using System.ComponentModel.DataAnnotations;

namespace BoulderLog.Api.Dtos;

public class GymQuery : PageQuery
{
    [StringLength(60)]
    public string? City { get; set; }

    [StringLength(100)]
    public string? Name { get; set; }
}

/// <summary>Request body for POST and PUT — both carry the same fields.</summary>
public class GymInputDto
{
    [Required(AllowEmptyStrings = false)]
    [StringLength(100, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [Required(AllowEmptyStrings = false)]
    [StringLength(60, MinimumLength = 2)]
    public string City { get; set; } = string.Empty;

    [Required(AllowEmptyStrings = false)]
    [StringLength(200, MinimumLength = 5)]
    public string Address { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Description { get; set; }

    [StringLength(200)]
    public string? OpeningHours { get; set; }

    [StringLength(500)]
    [Url]
    public string? ImageUrl { get; set; }
}

public class GymDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? OpeningHours { get; set; }
    public string? ImageUrl { get; set; }
    public DateTime CreatedAt { get; set; }
    public int RouteCount { get; set; }
    public List<Link> Links { get; set; } = new();
}
