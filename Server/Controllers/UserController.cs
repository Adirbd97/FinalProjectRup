using FinalProjectRina.Server.BL;
using Microsoft.AspNetCore.Mvc;
using System.Text.Json.Serialization;

namespace FinalProjectRina.Server.Controllers;

[ApiController]
[Route("api/user")]
public class UserController : ControllerBase
{
    private readonly IUserService _userService;

    public UserController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpPost("register")]
    public IActionResult Register([FromBody] RegisterUserRequest? request)
    {
        try
        {
            var user = _userService.Register(
                request?.Name,
                request?.Email,
                request?.Organization,
                request?.Password);
            return Ok(user);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { error = ex.Message });
        }
    }

    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginRequest? request)
    {
        if (request is null)
        {
            return BadRequest(new { error = "Request body is required" });
        }

        var user = _userService.Authenticate(request.Email, request.Password);
        if (user is null)
        {
            return Unauthorized(new { error = "Invalid email or password" });
        }

        return Ok(user);
    }

    // This controller intentionally exposes registration and login only.
    //
    // Reading users, promoting/demoting, deactivating and deleting are administrative
    // actions and live in AdminController, where every action verifies IsAdmin before it
    // runs. The unauthenticated duplicates that used to sit here were removed - nothing
    // called them, and each was reachable without any credential:
    //   GET    /api/user            listed every user record, including e-mail addresses
    //   GET    /api/user/{id}       read any single user record
    //   PUT    /api/user/{id}       overwrote any user's name/organization/password
    //   PUT    /api/user/{id}/admin granted any caller admin rights
    //   PUT    /api/user/{id}/status
    //   DELETE /api/user/{id}
}

// Request/Response Classes
public class RegisterUserRequest
{
    [JsonPropertyName("name")]
    public string? Name { get; set; }

    [JsonPropertyName("email")]
    public string? Email { get; set; }

    [JsonPropertyName("org")]
    public string? Organization { get; set; }

    [JsonPropertyName("password")]
    public string? Password { get; set; }
}

public class LoginRequest
{
    [JsonPropertyName("email")]
    public string? Email { get; set; }

    [JsonPropertyName("password")]
    public string? Password { get; set; }
}

