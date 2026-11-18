using System.Text.Json;

namespace LittleWorld;

internal static class BridgeProtocol
{
    internal const string Origin = "https://littleworld.invalid";
    internal static readonly HashSet<string> Routes = ["/", "/index.html", "/play", "/play/garden", "/play/animals", "/play/shapes", "/parents"];
    internal static bool IsAppUri(string source) => Uri.TryCreate(source, UriKind.Absolute, out var uri) &&
        uri.GetLeftPart(UriPartial.Authority) == Origin && uri.UserInfo.Length == 0;
    internal static bool IsWorld(string source) => IsAppUri(source) &&
        new[] { "/play/garden", "/play/animals", "/play/shapes" }.Contains(new Uri(source).AbsolutePath);

    internal static bool TryRead(string source, string json, out JsonDocument? document)
    {
        document = null;
        if (!IsAppUri(source) || json.Length > 1024) return false;
        try
        {
            document = JsonDocument.Parse(json, new JsonDocumentOptions { MaxDepth = 4 });
            var root = document.RootElement;
            if (root.ValueKind == JsonValueKind.Object && root.TryGetProperty("version", out var version) && version.ValueKind == JsonValueKind.Number &&
                version.TryGetInt32(out var number) && number == 1 && root.TryGetProperty("type", out var type) &&
                type.ValueKind == JsonValueKind.String && type.GetString() is "hello" or "heartbeat" or "playState" or "setKidMode" or "close") return true;
            document.Dispose(); document = null;
        }
        catch (JsonException) { }
        return false;
    }
}
