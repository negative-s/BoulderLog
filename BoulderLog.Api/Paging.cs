using BoulderLog.Api.Dtos;
using Microsoft.EntityFrameworkCore;

namespace BoulderLog.Api;

public static class Paging
{
    /// <summary>Turns an already filtered and ordered query into one page of DTOs.</summary>
    public static async Task<PagedResult<TDto>> ToPagedResultAsync<TRow, TDto>(
        this IQueryable<TRow> source,
        PageQuery query,
        HttpRequest request,
        Func<TRow, TDto> toDto)
    {
        var totalItems = await source.CountAsync();
        var totalPages = (int)Math.Ceiling(totalItems / (double)query.PageSize);

        // Past the last page there is nothing to fetch. The guard also keeps Skip()
        // away from an offset large enough to overflow int and fail the query.
        var rows = query.Page > totalPages
            ? new List<TRow>()
            : await source
                .Skip((query.Page - 1) * query.PageSize)
                .Take(query.PageSize)
                .ToListAsync();

        return new PagedResult<TDto>
        {
            Items = rows.Select(toDto).ToList(),
            Page = query.Page,
            PageSize = query.PageSize,
            TotalItems = totalItems,
            Links = Hateoas.ForPage(request, query.Page, query.PageSize, totalPages)
        };
    }
}
