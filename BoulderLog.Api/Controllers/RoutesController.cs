using BoulderLog.Api.Auth;
using BoulderLog.Api.Data;
using BoulderLog.Api.Dtos;
using BoulderLog.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BoulderLog.Api.Controllers;

[ApiController]
[Route("api/gyms/{gymId:int}/routes")]
[Produces("application/json")]
public class RoutesController : ControllerBase
{
    private readonly BoulderLogContext _db;

    public RoutesController(BoulderLogContext db)
    {
        _db = db;
    }

    /// <summary>Lists the routes of one gym, filtered by grade, sector, hold colour or status.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<RouteDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PagedResult<RouteDto>>> List(int gymId, [FromQuery] RouteQuery query)
    {
        if (!await _db.Gyms.AnyAsync(g => g.Id == gymId))
        {
            return GymNotFound(gymId);
        }

        var routes = _db.Routes.AsNoTracking().Where(r => r.GymId == gymId);

        if (query.Grade.HasValue)
        {
            routes = routes.Where(r => r.Grade == query.Grade.Value);
        }

        if (query.MinGrade.HasValue)
        {
            routes = routes.Where(r => r.Grade >= query.MinGrade.Value);
        }

        if (query.MaxGrade.HasValue)
        {
            routes = routes.Where(r => r.Grade <= query.MaxGrade.Value);
        }

        if (!string.IsNullOrWhiteSpace(query.Sector))
        {
            var sector = query.Sector.Trim().ToLower();
            routes = routes.Where(r => r.Sector.ToLower() == sector);
        }

        if (!string.IsNullOrWhiteSpace(query.HoldColour))
        {
            var colour = query.HoldColour.Trim().ToLower();
            routes = routes.Where(r => r.HoldColour.ToLower() == colour);
        }

        if (query.IsActive.HasValue)
        {
            routes = routes.Where(r => r.IsActive == query.IsActive.Value);
        }

        return Ok(await routes
            .OrderBy(r => r.Grade).ThenBy(r => r.Name)
            .Select(r => new RouteRow(r, r.Gym!.Name, r.Setter!.FullName, r.Ascents.Count))
            .ToPagedResultAsync(query, Request, ToDto));
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(RouteDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<RouteDto>> GetById(int gymId, int id)
    {
        if (!await _db.Gyms.AnyAsync(g => g.Id == gymId))
        {
            return GymNotFound(gymId);
        }

        var row = await LoadRowAsync(gymId, id);
        return row is null ? RouteNotFound(gymId, id) : Ok(ToDto(row));
    }

    [Authorize(Roles = "Setter,Admin")]
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(RouteDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<RouteDto>> Create(int gymId, [FromBody] RouteInputDto input)
    {
        if (!await _db.Gyms.AnyAsync(g => g.Id == gymId))
        {
            return GymNotFound(gymId);
        }

        var invalid = await ValidateAsync(input);
        if (invalid is not null)
        {
            return invalid;
        }

        var route = new ClimbingRoute
        {
            GymId = gymId,
            // The setter is whoever is signed in - never a value from the request body.
            SetterId = TokenService.GetUserId(User),
            Name = input.Name.Trim(),
            Grade = input.Grade!.Value,
            Sector = input.Sector.Trim(),
            HoldColour = input.HoldColour.Trim().ToLower(),
            Description = input.Description,
            SetDate = input.SetDate!.Value,
            StrippedDate = input.StrippedDate,
            IsActive = input.IsActive
        };

        _db.Routes.Add(route);
        await _db.SaveChangesAsync();

        var created = await LoadRowAsync(gymId, route.Id);
        return CreatedAtAction(nameof(GetById), new { gymId, id = route.Id }, ToDto(created!));
    }

    [Authorize(Roles = "Setter,Admin")]
    [HttpPut("{id:int}")]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(RouteDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<RouteDto>> Update(int gymId, int id, [FromBody] RouteInputDto input)
    {
        if (!await _db.Gyms.AnyAsync(g => g.Id == gymId))
        {
            return GymNotFound(gymId);
        }

        var route = await _db.Routes.FirstOrDefaultAsync(r => r.Id == id && r.GymId == gymId);
        if (route is null)
        {
            return RouteNotFound(gymId, id);
        }

        if (!CanModify(route.SetterId))
        {
            return this.ForbiddenProblem("Only the route's setter or an admin can change it.");
        }

        var invalid = await ValidateAsync(input, id);
        if (invalid is not null)
        {
            return invalid;
        }

        route.Name = input.Name.Trim();
        route.Grade = input.Grade!.Value;
        route.Sector = input.Sector.Trim();
        route.HoldColour = input.HoldColour.Trim().ToLower();
        route.Description = input.Description;
        route.SetDate = input.SetDate!.Value;
        route.StrippedDate = input.StrippedDate;
        route.IsActive = input.IsActive;

        await _db.SaveChangesAsync();

        var updated = await LoadRowAsync(gymId, route.Id);
        return Ok(ToDto(updated!));
    }

    /// <summary>Deletes a route together with the ascents logged on it.</summary>
    [Authorize(Roles = "Setter,Admin")]
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int gymId, int id)
    {
        if (!await _db.Gyms.AnyAsync(g => g.Id == gymId))
        {
            return GymNotFound(gymId);
        }

        var route = await _db.Routes.FirstOrDefaultAsync(r => r.Id == id && r.GymId == gymId);
        if (route is null)
        {
            return RouteNotFound(gymId, id);
        }

        if (!CanModify(route.SetterId))
        {
            return this.ForbiddenProblem("Only the route's setter or an admin can delete it.");
        }

        // Deleting a route cascades to its ascents, so a setter must not wipe other climbers' logbooks.
        if (!User.IsInRole("Admin") && await _db.Ascents.AnyAsync(a => a.RouteId == id && a.UserId != route.SetterId))
        {
            return this.ConflictProblem("Other climbers have logged ascents on this route. Strip it instead (isActive: false).");
        }

        _db.Routes.Remove(route);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    /// <summary>Rules the request can only break once the payload itself is valid.</summary>
    private async Task<ActionResult?> ValidateAsync(RouteInputDto input, int? routeId = null)
    {
        if (input.StrippedDate.HasValue && input.StrippedDate < input.SetDate)
        {
            return this.UnprocessableProblem("strippedDate cannot be earlier than setDate.");
        }

        // Moving setDate forward must not strand ascents logged before it; the
        // ascent side refuses exactly the same combination.
        if (routeId is int id && await _db.Ascents.AnyAsync(a => a.RouteId == id && a.Date < input.SetDate))
        {
            return this.UnprocessableProblem("setDate cannot be later than an ascent already logged on this route.");
        }

        // Same for strippedDate: no ascent may come after the day the route came down.
        if (routeId is int rid && input.StrippedDate.HasValue
            && await _db.Ascents.AnyAsync(a => a.RouteId == rid && a.Date > input.StrippedDate))
        {
            return this.UnprocessableProblem("strippedDate cannot be earlier than an ascent already logged on this route.");
        }

        return null;
    }

    /// <summary>Ownership check: the role alone is not enough to edit another setter's route.</summary>
    private bool CanModify(int setterId) => User.IsInRole("Admin") || TokenService.GetUserId(User) == setterId;

    private Task<RouteRow?> LoadRowAsync(int gymId, int routeId) => _db.Routes.AsNoTracking()
        .Where(r => r.Id == routeId && r.GymId == gymId)
        .Select(r => new RouteRow(r, r.Gym!.Name, r.Setter!.FullName, r.Ascents.Count))
        .FirstOrDefaultAsync();

    private ActionResult GymNotFound(int gymId) => this.NotFoundProblem($"Gym {gymId} does not exist.");

    private ActionResult RouteNotFound(int gymId, int routeId) =>
        this.NotFoundProblem($"Route {routeId} does not exist in gym {gymId}.");

    private static RouteDto ToDto(RouteRow row) => new()
    {
        Id = row.Route.Id,
        GymId = row.Route.GymId,
        GymName = row.GymName,
        SetterId = row.Route.SetterId,
        SetterName = row.SetterName,
        Name = row.Route.Name,
        Grade = row.Route.Grade,
        Sector = row.Route.Sector,
        HoldColour = row.Route.HoldColour,
        Description = row.Route.Description,
        SetDate = row.Route.SetDate,
        StrippedDate = row.Route.StrippedDate,
        IsActive = row.Route.IsActive,
        AscentCount = row.AscentCount,
        Links = Hateoas.ForRoute(row.Route.GymId, row.Route.Id)
    };

    /// <summary>A route plus the two names and the count the DTO shows.</summary>
    private record RouteRow(ClimbingRoute Route, string GymName, string SetterName, int AscentCount);
}
