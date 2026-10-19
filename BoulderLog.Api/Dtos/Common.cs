using System.ComponentModel.DataAnnotations;

namespace BoulderLog.Api.Dtos;

/// <summary>A hypermedia link: where to go, what it means, how to call it.</summary>
public record Link(string Href, string Rel, string Method);

/// <summary>Query parameters every list endpoint accepts.</summary>
public class PageQuery
{
    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 20;
}

public class PagedResult<T>
{
    public IReadOnlyList<T> Items { get; init; } = Array.Empty<T>();
    public int Page { get; init; }
    public int PageSize { get; init; }
    public int TotalItems { get; init; }
    public int TotalPages => PageSize == 0 ? 0 : (int)Math.Ceiling(TotalItems / (double)PageSize);
    public List<Link> Links { get; init; } = new();
}
