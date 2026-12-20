using System.Net.Http.Json;
using System.Text.Json.Serialization;
using FinalProjectRina.Server.DAL;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Driver;

namespace FinalProjectRina.Server.BL;

[BsonIgnoreExtraElements] // tolerate fields written by other branches (e.g. "messages")
public class ChatSession
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = ObjectId.GenerateNewId().ToString();

    [BsonElement("userId")]
    public string UserId { get; set; } = string.Empty;

    [BsonElement("initialQuestion")]
    public string? InitialQuestion { get; set; }

    [BsonElement("finalResult")]
    public string? FinalResult { get; set; }

    [BsonElement("startedAt")]
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("turns")]
    public List<ChatTurn> Turns { get; set; } = new();

    [BsonElement("endedAt")]
    public DateTime? EndedAt { get; set; }
}

[BsonIgnoreExtraElements]
public class KnowledgeFact
{
    [BsonId]
    public ObjectId Id { get; set; }

    [BsonElement("category")]
    public string Category { get; set; } = string.Empty;

    [BsonElement("factText")]
    public string FactText { get; set; } = string.Empty;

    [BsonElement("embedding")]
    public float[]? Embedding { get; set; }

    /// <summary>"seed" for statically seeded facts, "learned" for facts distilled from rated chats.</summary>
    [BsonElement("source")]
    [BsonIgnoreIfNull]
    public string? Source { get; set; }

    /// <summary>For learned facts: the id of the LearningCandidate it came from.</summary>
    [BsonElement("provenance")]
    [BsonIgnoreIfNull]
    public string? Provenance { get; set; }

    [BsonElement("createdAt")]
    [BsonIgnoreIfDefault]
    public DateTime CreatedAt { get; set; }
}

public interface IChatService
{
    Task<string> GenerateReplyAsync(string? message, string? userId, List<ChatTurn>? history = null, string? language = null, string? persona = null);
    Task EndSessionAsync(string userId);
    Task<List<ChatTurn>> CurrentAsync(string userId);
}

public class ChatService : IChatService
{
    private readonly IAiProvider _aiProvider;
    private readonly IMongoCollection<ChatSession> _sessions;
    private readonly KnowledgeCache _knowledgeCache;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly string _pythonServiceUrl;

    public ChatService(IAiProvider aiProvider, IMongoDatabase database, KnowledgeCache knowledgeCache, IHttpClientFactory httpClientFactory, IConfiguration configuration)
    {
        _aiProvider = aiProvider;
        _sessions = database.GetCollection<ChatSession>("chatSessions");
        _knowledgeCache = knowledgeCache;
        _httpClientFactory = httpClientFactory;
        _pythonServiceUrl = configuration["PythonService:Url"] ?? "http://localhost:5001";
    }

    public async Task<string> GenerateReplyAsync(string? message, string? userId, List<ChatTurn>? history = null, string? language = null, string? persona = null)
    {
        if (string.IsNullOrWhiteSpace(message)) throw new ArgumentException("Message is required", nameof(message));
        if (string.IsNullOrWhiteSpace(userId)) throw new ArgumentException("User ID is required", nameof(userId));

        var question = message.Trim();
        var facts = await _knowledgeCache.GetFactsAsync();
        var reply = AdvisorLookup.Answer(question, language, history, facts);
        if (reply == null)
        {
            var context = Environment.GetEnvironmentVariable("AI_MODEL") == "ruppin"
                ? AdvisorLookup.Candidates(question, language, facts)
                : await RetrieveContextAsync(question);
            reply = await _aiProvider.GenerateChatReplyAsync(question, context, history, language, persona);
        }
        await LogChatInteraction(userId, message.Trim(), reply);
        return reply;
    }

    private async Task<List<string>> RetrieveContextAsync(string query)
    {
        try
        {
            var keywords = query.Split(' ', StringSplitOptions.RemoveEmptyEntries)
                               .Where(w => w.Length > 2)
                               .Select(w => w.ToLower())
                               .ToList();

            // Embed the query for semantic retrieval. We deliberately do NOT pull in
            // other users' past FinalResult answers anymore: that crude keyword reuse
            // injected un-vetted advice and hurt accuracy. Knowledge now grows only
            // through the vetted learning loop (LearningService), and those learned
            // facts live in the same `ruppinKnowledge` cache retrieved below.


            // Facts come from in-memory cache — no DB round-trip
            var allFacts = await _knowledgeCache.GetFactsAsync();
            var factsWithEmbeddings = allFacts.Where(f => f.Embedding != null).ToList();

            List<string> bestFactMatches;
            var queryEmbedding = factsWithEmbeddings.Count == 0 ? Array.Empty<float>() : await GetEmbeddingAsync(query);
            if (queryEmbedding.Length > 0 && factsWithEmbeddings.Any(f => f.Embedding!.Length == queryEmbedding.Length))
            {
                bestFactMatches = factsWithEmbeddings.Where(f => f.Embedding!.Length == queryEmbedding.Length)
                    .Select(f => new { f.FactText, Score = CosineSimilarity(queryEmbedding, f.Embedding!) })
                    .Where(x => x.Score > 0.3f)
                    .OrderByDescending(x => x.Score)
                    .Take(3)
                    .Select(x => "Ruppin Fact: " + x.FactText)
                    .ToList();
            }
            else
            {
                bestFactMatches = allFacts
                    .Select(f => new { f.FactText, Score = keywords.Count(k => f.Category.ToLower().Contains(k) || f.FactText.ToLower().Contains(k)) })
                    .Where(x => x.Score > 0)
                    .OrderByDescending(x => x.Score)
                    .Take(3)
                    .Select(x => "Ruppin Fact: " + x.FactText)
                    .ToList();
            }

            return bestFactMatches;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"RAG Retrieval Failed: {ex.Message}");
            return new List<string>();
        }
    }

    private async Task<float[]> GetEmbeddingAsync(string text)
    {
        var http = _httpClientFactory.CreateClient();
        var response = await http.PostAsJsonAsync(
            $"{_pythonServiceUrl}/embed",
            new { texts = new[] { text } });

        if (!response.IsSuccessStatusCode) return Array.Empty<float>();

        var result = await response.Content.ReadFromJsonAsync<EmbedResponse>();
        return result!.Embeddings[0];
    }

    private static float CosineSimilarity(float[] a, float[] b)
    {
        float dot = 0, magA = 0, magB = 0;
        for (int i = 0; i < a.Length; i++)
        {
            dot += a[i] * b[i];
            magA += a[i] * a[i];
            magB += b[i] * b[i];
        }
        return dot / (MathF.Sqrt(magA) * MathF.Sqrt(magB));
    }

    private record EmbedResponse(
        [property: JsonPropertyName("embeddings")] float[][] Embeddings);

    private async Task LogChatInteraction(string userId, string userMessage, string botReply)
    {
        var filter = Builders<ChatSession>.Filter.Where(s => s.UserId == userId && s.EndedAt == null);
        var update = Builders<ChatSession>.Update
            .SetOnInsert(s => s.UserId, userId)
            .SetOnInsert(s => s.StartedAt, DateTime.UtcNow)
            .SetOnInsert(s => s.InitialQuestion, userMessage)
            .Set(s => s.FinalResult, botReply)
            .PushEach(s => s.Turns, new[] { new ChatTurn("user", userMessage), new ChatTurn("assistant", botReply) }, slice: -100);
        await _sessions.UpdateOneAsync(filter, update, new UpdateOptions { IsUpsert = true });
    }

    public async Task<List<ChatTurn>> CurrentAsync(string userId)
    {
        var session = await _sessions.Find(s => s.UserId == userId && s.EndedAt == null)
            .SortByDescending(s => s.StartedAt).FirstOrDefaultAsync();
        return session?.Turns ?? new List<ChatTurn>();
    }

    public async Task EndSessionAsync(string userId)
    {
        var now = DateTime.UtcNow;
        await _sessions.UpdateManyAsync(
            s => s.UserId == userId && s.EndedAt == null,
            Builders<ChatSession>.Update.Set(s => s.EndedAt, now));
    }
}
