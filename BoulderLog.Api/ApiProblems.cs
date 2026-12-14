using Microsoft.AspNetCore.Mvc;

namespace BoulderLog.Api;

/// <summary>The error shapes the controllers return, in one place.</summary>
public static class ApiProblems
{
    public static ActionResult NotFoundProblem(this ControllerBase controller, string detail) =>
        controller.Problem(statusCode: StatusCodes.Status404NotFound, title: "Not found", detail: detail);

    public static ActionResult ConflictProblem(this ControllerBase controller, string detail) =>
        controller.Problem(statusCode: StatusCodes.Status409Conflict, title: "Conflict", detail: detail);

    public static ActionResult UnprocessableProblem(this ControllerBase controller, string detail) =>
        controller.Problem(statusCode: StatusCodes.Status422UnprocessableEntity, title: "Unprocessable entity", detail: detail);

    /// <summary>401: we do not know who you are (bad credentials or an unusable refresh token).</summary>
    public static ActionResult UnauthorizedProblem(this ControllerBase controller, string detail) =>
        controller.Problem(statusCode: StatusCodes.Status401Unauthorized, title: "Unauthorized", detail: detail);

    /// <summary>403: we know who you are, but this resource is not yours to change.</summary>
    public static ActionResult ForbiddenProblem(this ControllerBase controller, string detail) =>
        controller.Problem(statusCode: StatusCodes.Status403Forbidden, title: "Forbidden", detail: detail);
}
