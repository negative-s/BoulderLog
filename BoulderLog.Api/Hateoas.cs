using BoulderLog.Api.Dtos;
using Microsoft.AspNetCore.WebUtilities;

namespace BoulderLog.Api;

/// <summary>
/// Builds the links attached to every returned resource. Hrefs are relative to
/// the API root, so they stay correct behind a proxy or a different host.
/// </summary>
public static class Hateoas
{
    public static List<Link> ForGym(int gymId) => new()
    {
        new Link($"/api/gyms/{gymId}", "self", "GET"),
        new Link($"/api/gyms/{gymId}", "update", "PUT"),
        new Link($"/api/gyms/{gymId}", "delete", "DELETE"),
        new Link($"/api/gyms/{gymId}/routes", "routes", "GET"),
        new Link("/api/gyms", "collection", "GET")
    };

    public static List<Link> ForRoute(int gymId, int routeId) => new()
    {
        new Link($"/api/gyms/{gymId}/routes/{routeId}", "self", "GET"),
        new Link($"/api/gyms/{gymId}/routes/{routeId}", "update", "PUT"),
        new Link($"/api/gyms/{gymId}/routes/{routeId}", "delete", "DELETE"),
        new Link($"/api/gyms/{gymId}/routes/{routeId}/ascents", "ascents", "GET"),
        new Link($"/api/gyms/{gymId}", "gym", "GET"),
        new Link($"/api/gyms/{gymId}/routes", "collection", "GET")
    };

    public static List<Link> ForAscent(int gymId, int routeId, int ascentId, int userId) => new()
    {
        new Link($"/api/gyms/{gymId}/routes/{routeId}/ascents/{ascentId}", "self", "GET"),
        new Link($"/api/gyms/{gymId}/routes/{routeId}/ascents/{ascentId}", "update", "PUT"),
        new Link($"/api/gyms/{gymId}/routes/{routeId}/ascents/{ascentId}", "delete", "DELETE"),
        new Link($"/api/gyms/{gymId}/routes/{routeId}", "route", "GET"),
        new Link($"/api/users/{userId}/profile", "climber", "GET"),
        new Link($"/api/gyms/{gymId}/routes/{routeId}/ascents", "collection", "GET")
    };

    public static List<Link> ForUserProfile(int userId) => new()
    {
        new Link($"/api/users/{userId}/profile", "self", "GET"),
        new Link("/api/gyms", "gyms", "GET")
    };

    /// <summary>self / first / prev / next / last for a page, keeping the active filters.</summary>
    public static List<Link> ForPage(HttpRequest request, int page, int pageSize, int totalPages)
    {
        var links = new List<Link>
        {
            new(PageHref(request, page, pageSize), "self", "GET"),
            new(PageHref(request, 1, pageSize), "first", "GET"),
            new(PageHref(request, Math.Max(totalPages, 1), pageSize), "last", "GET")
        };

        if (page > 1)
        {
            links.Add(new Link(PageHref(request, page - 1, pageSize), "prev", "GET"));
        }

        if (page < totalPages)
        {
            links.Add(new Link(PageHref(request, page + 1, pageSize), "next", "GET"));
        }

        return links;
    }

    private static string PageHref(HttpRequest request, int page, int pageSize)
    {
        var parameters = request.Query
            .Where(q => q.Key != "page" && q.Key != "pageSize")
            .ToDictionary(q => q.Key, q => q.Value.ToString());

        parameters["page"] = page.ToString();
        parameters["pageSize"] = pageSize.ToString();

        return QueryHelpers.AddQueryString(request.Path, parameters!);
    }
}
