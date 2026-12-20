using System.Security.Claims;
using FinalProjectRina.Server.BL;
using FinalProjectRina.Server.DAL;
using Microsoft.AspNetCore.Authentication.Cookies;
using MongoDB.Bson;
using MongoDB.Driver;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddHttpClient();
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(options =>
{
    options.Cookie.Name = "ruppin.session";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    options.ExpireTimeSpan = TimeSpan.FromHours(8);
    options.Events.OnRedirectToLogin = context => { context.Response.StatusCode = 401; return Task.CompletedTask; };
    options.Events.OnRedirectToAccessDenied = context => { context.Response.StatusCode = 403; return Task.CompletedTask; };
    options.Events.OnValidatePrincipal = context =>
    {
        var id = context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
        if (id is null) { context.RejectPrincipal(); return Task.CompletedTask; }
        var user = context.HttpContext.RequestServices.GetRequiredService<IUserService>().FindById(id);
        if (user is null || !user.IsActive) context.RejectPrincipal();
        else context.ReplacePrincipal(UserControllerIdentity.For(user));
        return Task.CompletedTask;
    };
});
builder.Services.AddAuthorization();
builder.Services.AddSingleton<IMongoClient>(_ => new MongoClient(
    builder.Configuration.GetConnectionString("MongoDB") ?? throw new InvalidOperationException("MongoDB connection string is required.")));
builder.Services.AddSingleton(sp => sp.GetRequiredService<IMongoClient>().GetDatabase(
    builder.Configuration["MongoDB:DatabaseName"] ?? "FinalProjectRina"));
builder.Services.AddScoped<IAiProvider, PythonAiProvider>();
builder.Services.AddScoped<ISpeechProvider, OpenAiSpeechProvider>();
builder.Services.AddSingleton<KnowledgeCache>();
builder.Services.AddScoped<IChatService, ChatService>();
builder.Services.AddScoped<ILearningService, LearningService>();
builder.Services.AddScoped<ISpeechService, SpeechService>();
builder.Services.AddSingleton<IUserService, UserService>();

var app = builder.Build();
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<IMongoDatabase>();
    await KnowledgeSeeder.SeedAsync(db, app.Configuration["PythonService:Url"] ?? "http://localhost:5001");
    var adminEmail = app.Configuration["BootstrapAdmin:Email"];
    var adminPassword = app.Configuration["BootstrapAdmin:Password"];
    if (!string.IsNullOrEmpty(adminEmail) || !string.IsNullOrEmpty(adminPassword))
        ((UserService)scope.ServiceProvider.GetRequiredService<IUserService>()).EnsureBootstrapAdmin(adminEmail, adminPassword);
}
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRouting();
// Credentialed API requests and the UI share an origin. Cross-origin form writes are rejected too.
app.Use(async (context, next) =>
{
    var request = context.Request;
    if (request.Path.StartsWithSegments("/api"))
    {
        context.Response.Headers.CacheControl = "no-store";
        if (!HttpMethods.IsGet(request.Method) && !HttpMethods.IsHead(request.Method) &&
            (request.Headers["Sec-Fetch-Site"] == "cross-site" ||
             (request.Headers.TryGetValue("Origin", out var origin) &&
              (!Uri.TryCreate(origin.ToString(), UriKind.Absolute, out var uri) ||
               !string.Equals(uri.Authority, request.Host.Value, StringComparison.OrdinalIgnoreCase)))))
        { context.Response.StatusCode = 403; return; }
    }
    await next();
});
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapGet("/health", async (IMongoDatabase db, CancellationToken ct) =>
{
    await db.RunCommandAsync<BsonDocument>(new BsonDocument("ping", 1), cancellationToken: ct);
    return Results.Ok(new { status = "healthy", database = "connected" });
});
app.Map("/api/{**missing}", () => Results.NotFound());
app.MapFallbackToFile("index.html");
app.Run();

internal static class UserControllerIdentity
{
    public static ClaimsPrincipal For(User user)
    {
        var claims = new List<Claim> { new(ClaimTypes.NameIdentifier, user.UserId) };
        if (user.IsAdmin) claims.Add(new Claim(ClaimTypes.Role, "Admin"));
        return new ClaimsPrincipal(new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme));
    }
}
