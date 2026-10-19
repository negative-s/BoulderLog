using System.ComponentModel.DataAnnotations;

namespace BoulderLog.Api.Models;

/// <summary>
/// A boulder problem on a gym wall. Named ClimbingRoute because the type name
/// "Route" clashes with the [Route] attribute used in every controller.
/// </summary>
public class ClimbingRoute
{
    public int Id { get; set; }

    public int GymId { get; set; }
    public Gym? Gym { get; set; }

    public int SetterId { get; set; }
    public User? Setter { get; set; }

    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    /// <summary>V-scale difficulty, 0-12 (V0-V12).</summary>
    public int Grade { get; set; }

    [MaxLength(60)]
    public string Sector { get; set; } = string.Empty;

    [MaxLength(30)]
    public string HoldColour { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Description { get; set; }

    public DateOnly SetDate { get; set; }

    /// <summary>Null while the route is still on the wall.</summary>
    public DateOnly? StrippedDate { get; set; }

    public bool IsActive { get; set; } = true;

    public ICollection<Ascent> Ascents { get; set; } = new List<Ascent>();
}
