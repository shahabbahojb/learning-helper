using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using KnowledgeBase.Domain.Topics;

namespace KnowledgeBase.Application.Common;

public static partial class TextNormalizer
{
    public static string NormalizeForSearch(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return string.Empty;

        var builder = new StringBuilder(value.Normalize(NormalizationForm.FormKC).Length);
        foreach (var character in value.Normalize(NormalizationForm.FormKC))
        {
            if (character is '\u200c' or '\u200d') continue;
            var mapped = character switch
            {
                'ي' or 'ى' => 'ی',
                'ك' => 'ک',
                '٠' or '۰' => '0',
                '١' or '۱' => '1',
                '٢' or '۲' => '2',
                '٣' or '۳' => '3',
                '٤' or '۴' => '4',
                '٥' or '۵' => '5',
                '٦' or '۶' => '6',
                '٧' or '۷' => '7',
                '٨' or '۸' => '8',
                '٩' or '۹' => '9',
                _ => character
            };

            var category = CharUnicodeInfo.GetUnicodeCategory(mapped);
            if (mapped == '\u0640' || category is UnicodeCategory.NonSpacingMark or UnicodeCategory.EnclosingMark)
                continue;

            builder.Append(char.ToLowerInvariant(mapped));
        }

        return WhitespaceRegex().Replace(builder.ToString(), " ").Trim();
    }

    public static string Slugify(string value)
    {
        var normalized = NormalizeForSearch(value);
        var builder = new StringBuilder();
        foreach (var character in normalized)
        {
            if (char.IsLetterOrDigit(character)) builder.Append(character);
            else if (builder.Length > 0 && builder[^1] != '-') builder.Append('-');
        }

        return builder.ToString().Trim('-') is { Length: > 0 } slug ? slug : "topic";
    }

    public static (string Text, ContentLanguage Language) ExtractDocument(string json)
    {
        using var document = JsonDocument.Parse(json, new JsonDocumentOptions { MaxDepth = 64 });
        if (!document.RootElement.TryGetProperty("type", out var type) || type.GetString() != "doc")
            throw new JsonException("The document root must be a Tiptap doc node.");

        var text = new StringBuilder();
        Visit(document.RootElement, text);
        var plainText = WhitespaceRegex().Replace(text.ToString(), " ").Trim();
        return (plainText, DetectLanguage(plainText));
    }

    private static void Visit(JsonElement element, StringBuilder text)
    {
        if (element.ValueKind == JsonValueKind.Object)
        {
            if (element.TryGetProperty("text", out var value) && value.ValueKind == JsonValueKind.String)
                text.Append(value.GetString()).Append(' ');

            if (element.TryGetProperty("content", out var children) && children.ValueKind == JsonValueKind.Array)
                foreach (var child in children.EnumerateArray()) Visit(child, text);
        }
    }

    private static ContentLanguage DetectLanguage(string value)
    {
        var hasPersian = value.Any(c => c is >= '\u0600' and <= '\u06ff');
        var hasEnglish = value.Any(c => c is >= 'A' and <= 'Z' or >= 'a' and <= 'z');
        return (hasEnglish, hasPersian) switch
        {
            (true, true) => ContentLanguage.Mixed,
            (true, false) => ContentLanguage.English,
            (false, true) => ContentLanguage.Persian,
            _ => ContentLanguage.Unknown
        };
    }

    [GeneratedRegex(@"\s+")]
    private static partial Regex WhitespaceRegex();
}
