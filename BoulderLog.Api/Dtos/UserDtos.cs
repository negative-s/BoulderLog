using BoulderLog.Api.Models;

namespace BoulderLog.Api.Dtos;

/// <summary>
/// Composite resource: one climber plus statistics assembled from their
/// ascents, the routes those ascents belong to and the gyms of those routes.
/// </summary>
public class UserProfileDto
{
    public int UserId { get; set; }
    public string Username { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public UserRole Role { get; set; }
    public DateTime MemberSince { get; set; }
    public ProfileStatsDto Stats { get; set; } = new();
    public List<RecentAscentDto> RecentAscents { get; set; } = new();
    public List<Link> Links { get; set; } = new();
}

public class ProfileStatsDto
{
    public int TotalAscents { get; set; }
    public int Flashes { get; set; }
    public int Tops { get; set; }
    public int Zones { get; set; }
    public int RoutesLogged { get; set; }
    public int GymsVisited { get; set; }
    public int RoutesSet { get; set; }

    /// <summary>Hardest completed route (flash or top); zones do not count as a send.</summary>
    public int? HardestGrade { get; set; }

    public DateOnly? LastAscentDate { get; set; }

    /// <summary>V-grade to number of completed ascents, hardest first. Zones do not count.</summary>
    public Dictionary<int, int> GradeDistribution { get; set; } = new();
}

public class RecentAscentDto
{
    public int AscentId { get; set; }
    public DateOnly Date { get; set; }
    public AscentStyle Style { get; set; }
    public int Attempts { get; set; }
    public int RouteId { get; set; }
    public string RouteName { get; set; } = string.Empty;
    public int Grade { get; set; }
    public int GymId { get; set; }
    public string GymName { get; set; } = string.Empty;
    public List<Link> Links { get; set; } = new();
}
