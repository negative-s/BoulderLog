using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace BoulderLog.Api;

/// <summary>
/// Last line of defence: anything that escapes a controller leaves as a
/// ProblemDetails body instead of an empty 500 / HTML error page.
/// </summary>
public class GlobalExceptionHandler : IExceptionHandler
{
    private readonly ILogger<GlobalExceptionHandler> _logger;
    private readonly IProblemDetailsService _problemDetailsService;

    public GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger, IProblemDetailsService problemDetailsService)
    {
        _logger = logger;
        _problemDetailsService = problemDetailsService;
    }

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        _logger.LogError(exception, "Unhandled exception for {Method} {Path}", httpContext.Request.Method, httpContext.Request.Path);

        var (status, title, detail) = Describe(exception);
        httpContext.Response.StatusCode = status;

        return await _problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = status,
                Title = title,
                Detail = detail
            }
        });
    }

    private static (int Status, string Title, string Detail) Describe(Exception exception) => exception switch
    {
        // 23505 = unique_violation, e.g. two routes with the same name in one gym.
        DbUpdateException { InnerException: PostgresException { SqlState: "23505" } } =>
            (StatusCodes.Status409Conflict, "Conflict", "A resource with the same unique values already exists."),
        // 23503 = foreign_key_violation, e.g. a setter_id that no longer exists.
        DbUpdateException { InnerException: PostgresException { SqlState: "23503" } } =>
            (StatusCodes.Status422UnprocessableEntity, "Unprocessable entity", "A referenced resource does not exist."),
        _ => (StatusCodes.Status500InternalServerError, "Unexpected error", "The request could not be processed.")
    };
}
