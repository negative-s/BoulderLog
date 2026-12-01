using BoulderLog.Api.Data;
using BoulderLog.Api.Dtos;
using BoulderLog.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BoulderLog.Api.Controllers;

[ApiController]
[Route("api/gyms")]
[Produces("application/json")]
public class GymsController : ControllerBase
{
    private readonly BoulderLogContext _db;

    public GymsController(BoulderLogContext db)
    {
        _db = db;
    }

    /// <summary>Lists gyms, filtered by city and/or name.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<GymDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PagedResult<GymDto>>> List([FromQuery] GymQuery query)
    {
        var gyms = _db.Gyms.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(query.City))
        {
            var city = query.City.Trim().ToLower();
            gyms = gyms.Where(g => g.City.ToLower() == city);
        }

        if (!string.IsNullOrWhiteSpace(query.Name))
        {
            var name = query.Name.Trim().ToLower();
            gyms = gyms.Where(g => g.Name.ToLower().Contains(name));
        }

        return Ok(await gyms
            .OrderBy(g => g.Name)
            .Select(g => new { Gym = g, RouteCount = g.Routes.Count })
            .ToPagedResultAsync(query, Request, row => ToDto(row.Gym, row.RouteCount)));
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(GymDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<GymDto>> GetById(int id)
    {
        var row = await _db.Gyms.AsNoTracking()
            .Where(g => g.Id == id)
            .Select(g => new { Gym = g, RouteCount = g.Routes.Count })
            .FirstOrDefaultAsync();

        if (row is null)
        {
            return GymNotFound(id);
        }

        return Ok(ToDto(row.Gym, row.RouteCount));
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(GymDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<GymDto>> Create([FromBody] GymInputDto input)
    {
        var gym = new Gym
        {
            Name = input.Name.Trim(),
            City = input.City.Trim(),
            Address = input.Address.Trim(),
            Description = input.Description,
            OpeningHours = input.OpeningHours,
            ImageUrl = input.ImageUrl,
            CreatedAt = DateTime.UtcNow
        };

        _db.Gyms.Add(gym);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = gym.Id }, ToDto(gym, routeCount: 0));
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(GymDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<GymDto>> Update(int id, [FromBody] GymInputDto input)
    {
        var gym = await _db.Gyms.FirstOrDefaultAsync(g => g.Id == id);
        if (gym is null)
        {
            return GymNotFound(id);
        }

        gym.Name = input.Name.Trim();
        gym.City = input.City.Trim();
        gym.Address = input.Address.Trim();
        gym.Description = input.Description;
        gym.OpeningHours = input.OpeningHours;
        gym.ImageUrl = input.ImageUrl;

        await _db.SaveChangesAsync();

        var routeCount = await _db.Routes.CountAsync(r => r.GymId == gym.Id);
        return Ok(ToDto(gym, routeCount));
    }

    /// <summary>Deletes a gym together with its routes and their ascents.</summary>
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int id)
    {
        var gym = await _db.Gyms.FirstOrDefaultAsync(g => g.Id == id);
        if (gym is null)
        {
            return GymNotFound(id);
        }

        _db.Gyms.Remove(gym);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    private ActionResult GymNotFound(int id) => this.NotFoundProblem($"Gym {id} does not exist.");

    private static GymDto ToDto(Gym gym, int routeCount) => new()
    {
        Id = gym.Id,
        Name = gym.Name,
        City = gym.City,
        Address = gym.Address,
        Description = gym.Description,
        OpeningHours = gym.OpeningHours,
        ImageUrl = gym.ImageUrl,
        CreatedAt = gym.CreatedAt,
        RouteCount = routeCount,
        Links = Hateoas.ForGym(gym.Id)
    };
}
