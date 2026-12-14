using System.Text.Json;
using System.Text.Json.Serialization;
using BoulderLog.Api;
using BoulderLog.Api.Auth;
using BoulderLog.Api.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<BoulderLogContext>(options => options
    .UseNpgsql(builder.Configuration.GetConnectionString("BoulderLog"))
    .UseSnakeCaseNamingConvention());

builder.Services.AddControllers()
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase)));

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

builder.Services.AddSingleton<TokenService>();

// Every request with "Authorization: Bearer <token>" is validated here: signature
// (same key TokenService signs with) and expiry. 401 if either fails.
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // Keep claim names exactly as written in the token ("sub", "role").
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            IssuerSigningKey = TokenService.CreateSigningKey(builder.Configuration),
            ValidateIssuerSigningKey = true,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero,
            // One API issues and consumes its own tokens, so issuer/audience add nothing here.
            ValidateIssuer = false,
            ValidateAudience = false,
            NameClaimType = "unique_name",
            RoleClaimType = "role"
        };
        // Controllers read the user id from "sub"; a token without a numeric one is a 401, not a crash.
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = context =>
            {
                if (!int.TryParse(context.Principal?.FindFirst("sub")?.Value, out _))
                {
                    context.Fail("The token has no valid sub claim.");
                }
                return Task.CompletedTask;
            }
        };
    });
builder.Services.AddAuthorization();

// The React app runs on another origin; only that origin may call the API from a browser.
builder.Services.AddCors(options => options.AddPolicy("Frontend", policy => policy
    .WithOrigins(builder.Configuration["Frontend:Origin"] ?? "http://localhost:5173")
    .AllowAnyHeader()
    .AllowAnyMethod()
    .WithExposedHeaders("Location")));

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    var bearer = new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Description = "Paste the accessToken from POST /api/auth/login.",
        Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
    };
    options.AddSecurityDefinition("Bearer", bearer);
    options.AddSecurityRequirement(new OpenApiSecurityRequirement { [bearer] = Array.Empty<string>() });
});

var app = builder.Build();

// Fail at startup, not on the first request, if Jwt:Key is missing or too short.
// (dotnet ef stops inside Build(), so migrations never reach this line.)
app.Services.GetRequiredService<TokenService>();

app.UseExceptionHandler();
// Also turns the empty 401/403 from the auth middleware into problem details.
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
