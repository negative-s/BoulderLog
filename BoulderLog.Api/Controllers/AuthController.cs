using BoulderLog.Api.Auth;
using BoulderLog.Api.Data;
using BoulderLog.Api.Dtos;
using BoulderLog.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BoulderLog.Api.Controllers;

/// <summary>Register, log in, swap a refresh token for a new pair, log out.</summary>
[ApiController]
[Route("api/auth")]
[Produces("application/json")]
public class AuthController : ControllerBase
{
    private const string InvalidCredentials = "Invalid username or password.";

    // Verified against when the username is unknown, so both failure paths cost
    // the same BCrypt work and response time does not reveal which usernames exist.
    private static readonly string DummyHash = BCrypt.Net.BCrypt.HashPassword("no-such-user");

    private readonly BoulderLogContext _db;
    private readonly TokenService _tokens;

    public AuthController(BoulderLogContext db, TokenService tokens)
    {
        _db = db;
        _tokens = tokens;
    }

    /// <summary>Creates a climber account. The role is never taken from the request.</summary>
    [HttpPost("register")]
    [ProducesResponseType(typeof(RegisteredUserDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<RegisteredUserDto>> Register([FromBody] RegisterDto input)
    {
        if (System.Text.Encoding.UTF8.GetByteCount(input.Password) > 72)
        {
            ModelState.AddModelError(nameof(input.Password), "password must be at most 72 bytes (letters like 'ą' count as 2).");
            return ValidationProblem(ModelState);
        }

        var user = new User
        {
            // Lower-cased so "Dovydas.K" cannot sit next to "dovydas.k" as a look-alike account.
            Username = input.Username.Trim().ToLowerInvariant(),
            Email = input.Email.Trim(),
            FullName = input.FullName.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(input.Password),
            Role = UserRole.Climber,
            CreatedAt = DateTime.UtcNow
        };

        _db.Users.Add(user);
        // A taken username hits the unique index; GlobalExceptionHandler turns that into 409.
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(UsersController.GetProfile), "Users", new { id = user.Id }, new RegisteredUserDto
        {
            Id = user.Id,
            Username = user.Username,
            Email = user.Email,
            FullName = user.FullName,
            Role = user.Role,
            Links = Hateoas.ForUserProfile(user.Id)
        });
    }

    [HttpPost("login")]
    [ProducesResponseType(typeof(TokenResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<TokenResponseDto>> Login([FromBody] LoginDto input)
    {
        var username = input.Username.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Username == username);

        var passwordOk = BCrypt.Net.BCrypt.Verify(input.Password, user?.PasswordHash ?? DummyHash);
        if (user is null || !passwordOk)
        {
            return this.UnauthorizedProblem(InvalidCredentials);
        }

        return Ok(await IssueTokensAsync(user));
    }

    /// <summary>Exchanges a valid refresh token for a new access token and a new refresh token.</summary>
    [HttpPost("refresh")]
    [ProducesResponseType(typeof(TokenResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<TokenResponseDto>> Refresh([FromBody] RefreshDto input)
    {
        var hash = TokenService.HashRefreshToken(input.RefreshToken);
        var now = DateTime.UtcNow;

        // Rotation: check and revoke in one UPDATE, so two parallel requests with
        // the same token cannot both succeed - the database lets only one win.
        var revoked = await _db.RefreshTokens
            .Where(t => t.TokenHash == hash && t.RevokedAt == null && t.ExpiresAt > now)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, now));

        if (revoked == 0)
        {
            return this.UnauthorizedProblem("The refresh token is invalid, expired or revoked.");
        }

        var user = await _db.RefreshTokens.Where(t => t.TokenHash == hash).Select(t => t.User!).FirstAsync();
        return Ok(await IssueTokensAsync(user));
    }

    /// <summary>Revokes every active refresh token of the signed-in user.</summary>
    [Authorize]
    [HttpPost("logout")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Logout()
    {
        var userId = TokenService.GetUserId(User);
        var now = DateTime.UtcNow;

        await _db.RefreshTokens
            .Where(t => t.UserId == userId && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, now));

        return NoContent();
    }

    /// <summary>Signs an access token and stores the hash of a fresh refresh token.</summary>
    private async Task<TokenResponseDto> IssueTokensAsync(User user)
    {
        var (accessToken, accessExpiresAt) = _tokens.CreateAccessToken(user);
        var (refreshToken, refreshHash) = TokenService.CreateRefreshToken();
        var now = DateTime.UtcNow;

        var stored = new RefreshToken
        {
            UserId = user.Id,
            TokenHash = refreshHash,
            CreatedAt = now,
            ExpiresAt = now.Add(TokenService.RefreshTokenLifetime)
        };
        _db.RefreshTokens.Add(stored);
        await _db.SaveChangesAsync();

        return new TokenResponseDto
        {
            AccessToken = accessToken,
            AccessTokenExpiresAt = accessExpiresAt,
            RefreshToken = refreshToken,
            RefreshTokenExpiresAt = stored.ExpiresAt
        };
    }
}
