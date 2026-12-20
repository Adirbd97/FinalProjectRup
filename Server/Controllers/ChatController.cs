using FinalProjectRina.Server.BL;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace FinalProjectRina.Server.Controllers;

[ApiController]
[Route("api/chat")]
[Microsoft.AspNetCore.Authorization.Authorize]
public class ChatController : ControllerBase
{
    private readonly IChatService _chatService;
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    private readonly ILearningService _learningService;

    public ChatController(IChatService chatService, ILearningService learningService)
    {
        _chatService = chatService;
        _learningService = learningService;
    }

    [HttpGet("current")]
    public async Task<IActionResult> Current() => Ok(await _chatService.CurrentAsync(UserId));

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] ChatRequest? request)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Message))
        {
            return BadRequest(new { error = "Message is required" });
        }


        if (request.Message.Length > 3000 || request.Language?.Length > 300 || request.Persona?.Length > 400)
            return BadRequest(new { error = "Message is too long" });

        try
        {
            var history = (await _chatService.CurrentAsync(UserId)).TakeLast(12).ToList();
            var reply = await _chatService.GenerateReplyAsync(
                request.Message, UserId, history, request.Language, request.Persona);
            return Ok(new { reply });
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            return StatusCode(503, new { error = "Model service unavailable" });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }
    [HttpPost("end")]
    public async Task<IActionResult> EndSession()
    {
        await _chatService.EndSessionAsync(UserId);
        return Ok(new { message = "Session ended" });
    }

    [HttpPost("feedback")]
    public async Task<IActionResult> Feedback([FromBody] FeedbackRequest? request)
    {
        if (request is null
            || string.IsNullOrWhiteSpace(request.Question)
            || string.IsNullOrWhiteSpace(request.Answer)
            || request.Question.Length > 3000 || request.Answer.Length > 16000
            || request.Rating is not ("up" or "down"))
        {
            return BadRequest(new { error = "Question, answer and valid rating are required" });
        }


        await _learningService.HandleFeedbackAsync(
            UserId, request.Question!.Trim(), request.Answer!.Trim(), request.Rating!);
        return Ok(new { message = "Thanks for the feedback" });
    }
}

/// <summary>One prior conversation turn sent by the client. Role is "user" or "assistant".</summary>
public record ChatTurnDto(string? Role, string? Content);

public record ChatRequest(
    string? Message,
    string? UserId,
    List<ChatTurnDto>? History = null,
    string? Language = null,
    string? Persona = null);

public record FeedbackRequest(string? UserId, string? Question, string? Answer, string? Rating);
