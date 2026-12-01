using System.ComponentModel.DataAnnotations;
using BoulderLog.Api.Models;

namespace BoulderLog.Api.Dtos;

public class AscentQuery : PageQuery
{
    public AscentStyle? Style { get; set; }

    public int? UserId { get; set; }

    public DateOnly? From { get; set; }

    public DateOnly? To { get; set; }
}

/// <summary>No userId: the climber is taken from the access token.</summary>
public class AscentInputDto
{
    [Required]
    [Range(1, 500)]
    public int? Attempts { get; set; }

    [Required]
    public AscentStyle? Style { get; set; }

    [Required]
    public DateOnly? Date { get; set; }

    /// <summary>The climber's own V-scale opinion, 0-12. Optional.</summary>
    [Range(0, 12)]
    public int? PersonalGrade { get; set; }

    [StringLength(1000)]
    public string? Comment { get; set; }
}

public class AscentDto
{
    public int Id { get; set; }
    public int RouteId { get; set; }
    public string RouteName { get; set; } = string.Empty;
    public int RouteGrade { get; set; }
    public int GymId { get; set; }
    public string GymName { get; set; } = string.Empty;
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public int Attempts { get; set; }
    public AscentStyle Style { get; set; }
    public DateOnly Date { get; set; }
    public int? PersonalGrade { get; set; }
    public string? Comment { get; set; }
    public List<Link> Links { get; set; } = new();
}
