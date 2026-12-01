using System.ComponentModel.DataAnnotations;

namespace BoulderLog.Api.Dtos;

public class RouteQuery : PageQuery
{
    [Range(0, 12)]
    public int? Grade { get; set; }

    [Range(0, 12)]
    public int? MinGrade { get; set; }

    [Range(0, 12)]
    public int? MaxGrade { get; set; }

    [StringLength(60)]
    public string? Sector { get; set; }

    [StringLength(30)]
    public string? HoldColour { get; set; }

    public bool? IsActive { get; set; }
}

/// <summary>No setterId: the setter is taken from the access token.</summary>
public class RouteInputDto
{
    [Required(AllowEmptyStrings = false)]
    [StringLength(100, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    /// <summary>V-scale difficulty, 0-12.</summary>
    [Required]
    [Range(0, 12)]
    public int? Grade { get; set; }

    [Required(AllowEmptyStrings = false)]
    [StringLength(60, MinimumLength = 2)]
    public string Sector { get; set; } = string.Empty;

    [Required(AllowEmptyStrings = false)]
    [StringLength(30, MinimumLength = 2)]
    public string HoldColour { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Description { get; set; }

    [Required]
    public DateOnly? SetDate { get; set; }

    public DateOnly? StrippedDate { get; set; }

    public bool IsActive { get; set; } = true;
}

public class RouteDto
{
    public int Id { get; set; }
    public int GymId { get; set; }
    public string GymName { get; set; } = string.Empty;
    public int SetterId { get; set; }
    public string SetterName { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int Grade { get; set; }
    public string Sector { get; set; } = string.Empty;
    public string HoldColour { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateOnly SetDate { get; set; }
    public DateOnly? StrippedDate { get; set; }
    public bool IsActive { get; set; }
    public int AscentCount { get; set; }
    public List<Link> Links { get; set; } = new();
}
