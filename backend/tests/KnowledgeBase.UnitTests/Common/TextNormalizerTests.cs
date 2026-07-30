using FluentAssertions;
using KnowledgeBase.Application.Common;
using KnowledgeBase.Domain.Topics;

namespace KnowledgeBase.UnitTests.Common;

public sealed class TextNormalizerTests
{
    [Fact]
    public void NormalizeForSearch_NormalizesPersianVariantsDigitsAndSpacing()
    {
        TextNormalizer.NormalizeForSearch("  كد\u200cنويسي ۱۲٣  ").Should().Be("کدنویسی 123");
    }

    [Fact]
    public void ExtractDocument_ReturnsTextAndDetectsMixedLanguage()
    {
        const string document = """{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"سلام ASP.NET"}]}]}""";
        var result = TextNormalizer.ExtractDocument(document);
        result.Text.Should().Be("سلام ASP.NET");
        result.Language.Should().Be(ContentLanguage.Mixed);
    }
}
