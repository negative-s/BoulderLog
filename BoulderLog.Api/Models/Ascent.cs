using System.ComponentModel.DataAnnotations;

namespace BoulderLog.Api.Models;

/// <summary>
/// flash = sent first try with prior beta, top = completed in any number of
/// attempts, zone = reached the midway control hold but did not finish.
/// </summary>
public enum AscentStyle
{
    Flash,
    Top,
    Zone
}

public class Ascent
{
    public int Id { get; set; }

    public int RouteId { get; set; }
    public ClimbingRoute? Route { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    public int Attempts { get; set; }

    public AscentStyle Style { get; set; }

    public DateOnly Date { get; set; }

    /// <summary>The climber's own V-scale opinion, 0-12. Null if they did not grade it.</summary>
    public int? PersonalGrade { get; set; }

    [MaxLength(1000)]
    public string? Comment { get; set; }
}
