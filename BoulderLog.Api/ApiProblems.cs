using Microsoft.AspNetCore.Mvc;

namespace BoulderLog.Api;

/// <summary>The two error shapes the controllers return, in one place.</summary>
public static class ApiProblems
{
    public static ActionResult NotFoundProblem(this ControllerBase controller, string detail) =>
        controller.Problem(statusCode: StatusCodes.Status404NotFound, title: "Not found", detail: detail);

    public static ActionResult UnprocessableProblem(this ControllerBase controller, string detail) =>
        controller.Problem(statusCode: StatusCodes.Status422UnprocessableEntity, title: "Unprocessable entity", detail: detail);
}
