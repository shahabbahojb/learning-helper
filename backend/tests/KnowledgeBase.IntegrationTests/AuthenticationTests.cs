using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using FluentAssertions;

namespace KnowledgeBase.IntegrationTests;

public sealed class AuthenticationTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Owner_CanCompleteTheSecureTopicCaptureAndRecoveryJourney()
    {
        using var client = factory.CreateClient(new() { HandleCookies = true });
        var initial = await client.GetFromJsonAsync<JsonElement>("/api/auth/setup-status");
        initial.GetProperty("setupRequired").GetBoolean().Should().BeTrue();

        var csrf = await client.GetFromJsonAsync<JsonElement>("/api/auth/csrf");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", csrf.GetProperty("token").GetString());
        var setup = await client.PostAsJsonAsync("/api/auth/setup", new
        {
            setupToken = "integration-setup-token",
            displayName = "Test Owner",
            email = "owner@example.test",
            password = "private-password-1",
            locale = "en",
            timeZone = "Asia/Tehran"
        });
        setup.StatusCode.Should().Be(HttpStatusCode.Created);

        var me = await client.GetAsync("/api/auth/me");
        me.StatusCode.Should().Be(HttpStatusCode.OK);

        await RefreshCsrfAsync(client);
        var categoryResponse = await client.PostAsJsonAsync("/api/categories", new
        {
            name = "Databases", parentId = (Guid?)null, icon = "🐘", color = "indigo"
        });
        categoryResponse.StatusCode.Should().Be(HttpStatusCode.Created);
        var category = await categoryResponse.Content.ReadFromJsonAsync<JsonElement>();

        var tagResponse = await client.PostAsJsonAsync("/api/tags", new { name = "PostgreSQL", color = "cyan" });
        tagResponse.StatusCode.Should().Be(HttpStatusCode.Created);
        var tag = await tagResponse.Content.ReadFromJsonAsync<JsonElement>();

        var createResponse = await client.PostAsJsonAsync("/api/topics", new
        {
            title = "Bilingual indexing notes",
            categoryId = category.GetProperty("id").GetGuid(),
            tagIds = new[] { tag.GetProperty("id").GetGuid() }
        });
        createResponse.StatusCode.Should().Be(HttpStatusCode.Created);
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var topicId = created.GetProperty("id").GetGuid();
        var initialVersion = created.GetProperty("version").GetInt64();
        const string documentJson = """
            {"type":"doc","content":[{"type":"paragraph","attrs":{"blockId":"019faecc-cfe3-7742-a2c3-e63abc7d6425","direction":"rtl"},"content":[{"type":"text","text":"ایندکس PostgreSQL را امروز یاد گرفتم"}]}]}
            """;
        using var saveRequest = new HttpRequestMessage(HttpMethod.Put, $"/api/topics/{topicId}")
        {
            Content = JsonContent.Create(new
            {
                title = "Bilingual indexing notes", documentJson, summary = "Index selectivity", commonMistakes = "Too many indexes",
                categoryId = category.GetProperty("id").GetGuid(), tagIds = new[] { tag.GetProperty("id").GetGuid() },
                priority = "High", status = "Learning", type = "Database", confidence = 2, difficulty = 4, isPinned = true
            })
        };
        saveRequest.Headers.TryAddWithoutValidation("If-Match", $"\"{initialVersion}\"");
        var saveResponse = await client.SendAsync(saveRequest);
        saveResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var saved = await saveResponse.Content.ReadFromJsonAsync<JsonElement>();
        saved.GetProperty("language").GetString().Should().Be("Mixed");

        var reloaded = await client.GetFromJsonAsync<JsonElement>($"/api/topics/{topicId}");
        JsonNode.DeepEquals(JsonNode.Parse(reloaded.GetProperty("documentJson").GetString()!), JsonNode.Parse(documentJson))
            .Should().BeTrue("PostgreSQL jsonb preserves document semantics while canonicalizing whitespace and property order");

        var savedVersion = saved.GetProperty("version").GetInt64();
        using var archiveRequest = new HttpRequestMessage(HttpMethod.Delete, $"/api/topics/{topicId}");
        archiveRequest.Headers.TryAddWithoutValidation("If-Match", $"\"{savedVersion}\"");
        (await client.SendAsync(archiveRequest)).StatusCode.Should().Be(HttpStatusCode.NoContent);

        var archive = await client.GetFromJsonAsync<JsonElement>("/api/topics/archived?page=1&pageSize=10");
        var archivedTopic = archive.GetProperty("items")[0];
        archivedTopic.GetProperty("id").GetGuid().Should().Be(topicId);
        using var restoreRequest = new HttpRequestMessage(HttpMethod.Post, $"/api/topics/{topicId}/restore");
        restoreRequest.Headers.TryAddWithoutValidation("If-Match", $"\"{archivedTopic.GetProperty("version").GetInt64()}\"");
        (await client.SendAsync(restoreRequest)).StatusCode.Should().Be(HttpStatusCode.OK);

        var secondAttempt = await client.PostAsJsonAsync("/api/auth/setup", new
        {
            setupToken = "integration-setup-token", displayName = "Other", email = "other@example.test",
            password = "private-password-2", locale = "en", timeZone = "UTC"
        });
        secondAttempt.StatusCode.Should().Be(HttpStatusCode.NotFound);

        (await client.PostAsync("/api/auth/logout", null)).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await client.GetAsync("/api/auth/me")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    private static async Task RefreshCsrfAsync(HttpClient client)
    {
        client.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");
        var csrf = await client.GetFromJsonAsync<JsonElement>("/api/auth/csrf");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", csrf.GetProperty("token").GetString());
    }
}
