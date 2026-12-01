using BoulderLog.Api.Data;
using BoulderLog.Api.Dtos;
using BoulderLog.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BoulderLog.Api.Controllers;

[ApiController]
[Route("api/users")]
[Produces("application/json")]
public class UsersController : ControllerBase
{
    private readonly BoulderLogContext _db;

    public UsersController(BoulderLogContext db)
    {
        _db = db;
    }

    /// <summary>A climber's profile: the user, their ascent statistics and their latest sends.</summary>
    [Authorize]
    [HttpGet("{id:int}/profile")]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(UserProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<UserProfileDto>> GetProfile(int id)
    {
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id);
        if (user is null)
        {
            return this.NotFoundProblem($"User {id} does not exist.");
        }

        // shortcut: statistics are aggregated in memory, which is fine for one
        // climber's ascents; move to a GROUP BY query if a profile ever holds thousands.
        var ascents = await _db.Ascents.AsNoTracking()
            .Where(a => a.UserId == id)
            .OrderByDescending(a => a.Date).ThenByDescending(a => a.Id)
            .Select(a => new RecentAscentDto
            {
                AscentId = a.Id,
                Date = a.Date,
                Style = a.Style,
                Attempts = a.Attempts,
                RouteId = a.RouteId,
                RouteName = a.Route!.Name,
                Grade = a.Route.Grade,
                GymId = a.Route.GymId,
                GymName = a.Route.Gym!.Name
            })
            .ToListAsync();

        foreach (var ascent in ascents)
        {
            ascent.Links = Hateoas.ForAscent(ascent.GymId, ascent.RouteId, ascent.AscentId, id);
        }

        var sends = ascents.Where(a => a.Style != AscentStyle.Zone).ToList();

        return Ok(new UserProfileDto
        {
            UserId = user.Id,
            Username = user.Username,
            FullName = user.FullName,
            Role = user.Role,
            MemberSince = user.CreatedAt,
            Stats = new ProfileStatsDto
            {
                TotalAscents = ascents.Count,
                Flashes = ascents.Count(a => a.Style == AscentStyle.Flash),
                Tops = ascents.Count(a => a.Style == AscentStyle.Top),
                Zones = ascents.Count(a => a.Style == AscentStyle.Zone),
                RoutesLogged = ascents.Select(a => a.RouteId).Distinct().Count(),
                GymsVisited = ascents.Select(a => a.GymId).Distinct().Count(),
                RoutesSet = await _db.Routes.CountAsync(r => r.SetterId == id),
                HardestGrade = sends.Count == 0 ? null : sends.Max(a => a.Grade),
                LastAscentDate = ascents.Count == 0 ? null : ascents[0].Date,
                GradeDistribution = sends
                    .GroupBy(a => a.Grade)
                    .OrderByDescending(g => g.Key)
                    .ToDictionary(g => g.Key, g => g.Count())
            },
            RecentAscents = ascents.Take(5).ToList(),
            Links = Hateoas.ForUserProfile(user.Id)
        });
    }
}
