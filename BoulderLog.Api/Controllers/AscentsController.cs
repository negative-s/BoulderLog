using BoulderLog.Api.Auth;
using BoulderLog.Api.Data;
using BoulderLog.Api.Dtos;
using BoulderLog.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BoulderLog.Api.Controllers;

/// <summary>
/// The three-level hierarchical resource: ascents are always reached through
/// their gym and route, and the whole path is validated on every request.
/// </summary>
[ApiController]
[Route("api/gyms/{gymId:int}/routes/{routeId:int}/ascents")]
[Produces("application/json")]
public class AscentsController : ControllerBase
{
    // Climbers log the session they just finished, so today is the gym's date,
    // not the server's UTC date - the two differ for the hours after midnight.
    private static readonly TimeZoneInfo GymTimeZone = TimeZoneInfo.FindSystemTimeZoneById("Europe/Vilnius");

    private readonly BoulderLogContext _db;

    public AscentsController(BoulderLogContext db)
    {
        _db = db;
    }

    /// <summary>Lists the ascents logged on one route, filtered by style, climber or date.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<AscentDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PagedResult<AscentDto>>> List(int gymId, int routeId, [FromQuery] AscentQuery query)
    {
        var missing = await ValidatePathAsync(gymId, routeId);
        if (missing is not null)
        {
            return missing;
        }

        var ascents = _db.Ascents.AsNoTracking().Where(a => a.RouteId == routeId);

        if (query.Style.HasValue)
        {
            ascents = ascents.Where(a => a.Style == query.Style.Value);
        }

        if (query.UserId.HasValue)
        {
            ascents = ascents.Where(a => a.UserId == query.UserId.Value);
        }

        if (query.From.HasValue)
        {
            ascents = ascents.Where(a => a.Date >= query.From.Value);
        }

        if (query.To.HasValue)
        {
            ascents = ascents.Where(a => a.Date <= query.To.Value);
        }

        return Ok(await ascents
            .OrderByDescending(a => a.Date).ThenBy(a => a.Id)
            .Select(a => new AscentRow(a, a.Route!.Name, a.Route.Grade, a.Route.GymId, a.Route.Gym!.Name, a.User!.FullName))
            .ToPagedResultAsync(query, Request, ToDto));
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(AscentDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AscentDto>> GetById(int gymId, int routeId, int id)
    {
        var missing = await ValidatePathAsync(gymId, routeId);
        if (missing is not null)
        {
            return missing;
        }

        var row = await LoadRowAsync(routeId, id);
        return row is null ? AscentNotFound(routeId, id) : Ok(ToDto(row));
    }

    [Authorize]
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(AscentDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AscentDto>> Create(int gymId, int routeId, [FromBody] AscentInputDto input)
    {
        var missing = await ValidatePathAsync(gymId, routeId);
        if (missing is not null)
        {
            return missing;
        }

        var invalid = await ValidateAsync(routeId, input);
        if (invalid is not null)
        {
            return invalid;
        }

        var ascent = new Ascent
        {
            RouteId = routeId,
            // The climber is whoever is signed in - never a value from the request body.
            UserId = TokenService.GetUserId(User),
            Attempts = input.Attempts!.Value,
            Style = input.Style!.Value,
            Date = input.Date!.Value,
            PersonalGrade = input.PersonalGrade,
            Comment = input.Comment
        };

        _db.Ascents.Add(ascent);
        await _db.SaveChangesAsync();

        var created = await LoadRowAsync(routeId, ascent.Id);
        return CreatedAtAction(nameof(GetById), new { gymId, routeId, id = ascent.Id }, ToDto(created!));
    }

    [Authorize]
    [HttpPut("{id:int}")]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(AscentDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AscentDto>> Update(int gymId, int routeId, int id, [FromBody] AscentInputDto input)
    {
        var missing = await ValidatePathAsync(gymId, routeId);
        if (missing is not null)
        {
            return missing;
        }

        var ascent = await _db.Ascents.FirstOrDefaultAsync(a => a.Id == id && a.RouteId == routeId);
        if (ascent is null)
        {
            return AscentNotFound(routeId, id);
        }

        if (!CanModify(ascent.UserId))
        {
            return this.ForbiddenProblem("Only the climber who logged this ascent or an admin can change it.");
        }

        var invalid = await ValidateAsync(routeId, input);
        if (invalid is not null)
        {
            return invalid;
        }

        ascent.Attempts = input.Attempts!.Value;
        ascent.Style = input.Style!.Value;
        ascent.Date = input.Date!.Value;
        ascent.PersonalGrade = input.PersonalGrade;
        ascent.Comment = input.Comment;

        await _db.SaveChangesAsync();

        var updated = await LoadRowAsync(routeId, ascent.Id);
        return Ok(ToDto(updated!));
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int gymId, int routeId, int id)
    {
        var missing = await ValidatePathAsync(gymId, routeId);
        if (missing is not null)
        {
            return missing;
        }

        var ascent = await _db.Ascents.FirstOrDefaultAsync(a => a.Id == id && a.RouteId == routeId);
        if (ascent is null)
        {
            return AscentNotFound(routeId, id);
        }

        if (!CanModify(ascent.UserId))
        {
            return this.ForbiddenProblem("Only the climber who logged this ascent or an admin can delete it.");
        }

        _db.Ascents.Remove(ascent);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    /// <summary>A route reached through the wrong gym is a 404, not somebody else's data.</summary>
    private async Task<ActionResult?> ValidatePathAsync(int gymId, int routeId)
    {
        if (!await _db.Gyms.AnyAsync(g => g.Id == gymId))
        {
            return this.NotFoundProblem($"Gym {gymId} does not exist.");
        }

        if (!await _db.Routes.AnyAsync(r => r.Id == routeId && r.GymId == gymId))
        {
            return this.NotFoundProblem($"Route {routeId} does not exist in gym {gymId}.");
        }

        return null;
    }

    private async Task<ActionResult?> ValidateAsync(int routeId, AscentInputDto input)
    {
        var route = await _db.Routes.Where(r => r.Id == routeId).Select(r => new { r.SetDate, r.StrippedDate }).FirstAsync();
        if (input.Date < route.SetDate)
        {
            return this.UnprocessableProblem($"An ascent cannot predate the route's set date ({route.SetDate:yyyy-MM-dd}).");
        }

        if (input.Date > route.StrippedDate)
        {
            return this.UnprocessableProblem($"An ascent cannot be later than the route's stripped date ({route.StrippedDate:yyyy-MM-dd}).");
        }

        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, GymTimeZone));
        if (input.Date > today)
        {
            return this.UnprocessableProblem("An ascent cannot be logged in the future.");
        }

        // A flash is by definition a first-try send.
        if (input.Style == AscentStyle.Flash && input.Attempts != 1)
        {
            return this.UnprocessableProblem("A flash ascent must have exactly 1 attempt.");
        }

        return null;
    }

    /// <summary>Ownership check: being signed in does not let you touch someone else's ascent.</summary>
    private bool CanModify(int ownerId) => User.IsInRole("Admin") || TokenService.GetUserId(User) == ownerId;

    private Task<AscentRow?> LoadRowAsync(int routeId, int ascentId) => _db.Ascents.AsNoTracking()
        .Where(a => a.Id == ascentId && a.RouteId == routeId)
        .Select(a => new AscentRow(a, a.Route!.Name, a.Route.Grade, a.Route.GymId, a.Route.Gym!.Name, a.User!.FullName))
        .FirstOrDefaultAsync();

    private ActionResult AscentNotFound(int routeId, int ascentId) =>
        this.NotFoundProblem($"Ascent {ascentId} does not exist on route {routeId}.");

    private static AscentDto ToDto(AscentRow row) => new()
    {
        Id = row.Ascent.Id,
        RouteId = row.Ascent.RouteId,
        RouteName = row.RouteName,
        RouteGrade = row.RouteGrade,
        GymId = row.GymId,
        GymName = row.GymName,
        UserId = row.Ascent.UserId,
        UserName = row.UserName,
        Attempts = row.Ascent.Attempts,
        Style = row.Ascent.Style,
        Date = row.Ascent.Date,
        PersonalGrade = row.Ascent.PersonalGrade,
        Comment = row.Ascent.Comment,
        Links = Hateoas.ForAscent(row.GymId, row.Ascent.RouteId, row.Ascent.Id, row.Ascent.UserId)
    };

    private record AscentRow(Ascent Ascent, string RouteName, int RouteGrade, int GymId, string GymName, string UserName);
}
