using System.ComponentModel.DataAnnotations;

namespace BoulderLog.Api.Models;

public class Gym
{
    public int Id { get; set; }

    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(60)]
    public string City { get; set; } = string.Empty;

    [MaxLength(200)]
    public string Address { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Description { get; set; }

    [MaxLength(200)]
    public string? OpeningHours { get; set; }

    [MaxLength(500)]
    public string? ImageUrl { get; set; }

    public DateTime CreatedAt { get; set; }

    public ICollection<ClimbingRoute> Routes { get; set; } = new List<ClimbingRoute>();
}
