using System.Diagnostics;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace LittleWorld;

internal sealed class MainWindow : Form
{
    private readonly WebView2 view = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(248, 247, 239) };
    private readonly System.Windows.Forms.Timer clock = new() { Interval = 100 };
    private readonly bool diagnostics;
    private KeyboardGuard? guard;
    private bool enabled, playing, connected, armed, ready, closing;
    private long heartbeat, sequence;
    private string? lastState;
    private string? fault;
    private readonly HashSet<string> help = ["https://support.apple.com/en-us/111795", "https://support.google.com/android/answer/9455138", "https://learn.microsoft.com/en-us/windows/configuration/assigned-access/quickstart-kiosk"];

    internal MainWindow(bool recordDiagnostics)
    {
        diagnostics = recordDiagnostics;
        Text = "LittleWorld — Windows preview";
        // The taskbar and Alt+Tab use the window's icon, not the exe's, so take it from the exe.
        if (Environment.ProcessPath is { } exe) Icon = Icon.ExtractAssociatedIcon(exe);
        FormBorderStyle = FormBorderStyle.None;
        StartPosition = FormStartPosition.Manual;
        Bounds = Screen.PrimaryScreen?.Bounds ?? new Rectangle(0, 0, 1280, 800);
        BackColor = Color.FromArgb(248, 247, 239);
        Controls.Add(view);
        Shown += async (_, _) => await Initialize();
        Deactivate += (_, _) => Suspend("focus-lost");
        clock.Tick += (_, _) => Tick();
        FormClosing += (_, _) => { closing = true; clock.Stop(); guard?.SetActive(false); guard?.Dispose(); };
        FormClosed += (_, _) => { clock.Dispose(); guard?.Dispose(); view.Dispose(); };
    }

    private async Task Initialize()
    {
        try
        {
            var assets = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "wwwroot"));
            var bundled = new Dictionary<string, string>(StringComparer.Ordinal);
            var inventory = JsonDocument.Parse(File.ReadAllText(Path.Combine(assets, "offline-assets.json")));
            using (inventory)
                foreach (var asset in inventory.RootElement.GetProperty("files").EnumerateArray())
                {
                    var path = Path.GetFullPath(Path.Combine(assets, asset.GetProperty("url").GetString() ?? ""));
                    if (!path.StartsWith(assets + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase) || !File.Exists(path)) throw new IOException("Bundled play assets are incomplete.");
                    bundled.Add("/" + asset.GetProperty("url").GetString(), path);
                }
            var profile = Path.Combine(AppDataPaths.Root, "WindowsPrototype");
            var environment = await CoreWebView2Environment.CreateAsync(null, profile, SmokeTestOptions());
            await view.EnsureCoreWebView2Async(environment);
            var core = view.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.AreBrowserAcceleratorKeysEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreDefaultScriptDialogsEnabled = false;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsWebMessageEnabled = true;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsZoomControlEnabled = false;
            await core.AddScriptToExecuteOnDocumentCreatedAsync("Object.defineProperty(window,'__LITTLEWORLD_DESKTOP__',{value:1,writable:false,configurable:false});");
            core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (_, args) =>
            {
                if (!BridgeProtocol.IsAppUri(args.Request.Uri))
                { args.Response = core.Environment.CreateWebResourceResponse(null, 403, "Blocked", ""); return; }
                var path = new Uri(args.Request.Uri).AbsolutePath;
                if (args.ResourceContext == CoreWebView2WebResourceContext.Document && BridgeProtocol.Routes.Contains(path))
                    args.Response = core.Environment.CreateWebResourceResponse(File.OpenRead(Path.Combine(assets, "index.html")), 200, "OK",
                        "Content-Type: text/html; charset=utf-8\r\nContent-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; media-src 'self'; font-src 'self'; connect-src 'self'; worker-src 'none'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'\r\n");
                else if (bundled.TryGetValue(path, out var file))
                    args.Response = core.Environment.CreateWebResourceResponse(File.OpenRead(file), 200, "OK", $"Content-Type: {ContentType(file)}\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n");
                else args.Response = core.Environment.CreateWebResourceResponse(null, 404, "Not found", "");
            };
            core.NavigationStarting += (_, args) =>
            {
                Suspend("navigation"); connected = false; enabled = false;
                if (!BridgeProtocol.IsAppUri(args.Uri) || !BridgeProtocol.Routes.Contains(new Uri(args.Uri).AbsolutePath)) args.Cancel = true;
            };
            core.FrameNavigationStarting += (_, args) => args.Cancel = true;
            core.NewWindowRequested += (_, args) =>
            {
                args.Handled = true;
                Suspend("external-help");
                if (args.IsUserInitiated && help.Contains(args.Uri))
                    try { Process.Start(new ProcessStartInfo(args.Uri) { UseShellExecute = true }); } catch (Exception) { fault = "The help page could not open."; }
            };
            core.PermissionRequested += (_, args) => args.State = CoreWebView2PermissionState.Deny;
            core.ProcessFailed += (_, _) => { Suspend("renderer-stopped"); enabled = false; connected = false; };
            core.WebMessageReceived += Message;
            guard = new KeyboardGuard(Handle);
            ready = true;
            clock.Start();
            core.Navigate(BridgeProtocol.Origin + "/");
        }
        catch (Exception error)
        {
            guard?.SetActive(false);
            AppDataPaths.WriteStartupError(error);
            Controls.Clear();
            var message = new Label
            {
                Text = "LittleWorld could not start. Check that the app folder is complete and the Microsoft Edge WebView2 Runtime is installed.\n\nPress Alt+F4 to close.",
                Dock = DockStyle.Fill,
                TextAlign = ContentAlignment.MiddleCenter,
                ForeColor = Color.FromArgb(48, 73, 56),
                Font = new Font("Segoe UI", 18),
                Padding = new Padding(48),
            };
            Controls.Add(message);
        }
    }

    // The native smoke test drives the page over a loopback debugging port. Elevated hosts
    // (GitHub's Windows runners) ignore WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS, so pass it
    // through the API, and only when launched with --diagnostics and an explicit port.
    private CoreWebView2EnvironmentOptions? SmokeTestOptions() =>
        diagnostics && ushort.TryParse(Environment.GetEnvironmentVariable("LITTLEWORLD_SMOKE_DEBUG_PORT"), out var port)
            ? new CoreWebView2EnvironmentOptions($"--remote-debugging-port={port} --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding")
            : null;

    private static string ContentType(string path) => Path.GetExtension(path) switch
    {
        ".js" => "application/javascript", ".css" => "text/css", ".svg" => "image/svg+xml",
        ".png" => "image/png", ".mp3" => "audio/mpeg", ".woff2" => "font/woff2",
        ".json" => "application/json", ".webmanifest" => "application/manifest+json",
        ".txt" => "text/plain; charset=utf-8", _ => "application/octet-stream"
    };

    private void Message(object? sender, CoreWebView2WebMessageReceivedEventArgs args)
    {
        if (!BridgeProtocol.TryRead(args.Source, args.WebMessageAsJson, out var message) || message is null) return;
        using (message)
        {
            var root = message.RootElement;
            var type = root.GetProperty("type").GetString();
            var id = root.TryGetProperty("id", out var idValue) && idValue.ValueKind == JsonValueKind.Number && idValue.TryGetInt32(out var requestId) ? requestId : 0;
            switch (type)
            {
                case "hello": connected = true; heartbeat = Environment.TickCount64; lastState = null; break;
                case "heartbeat": if (connected) heartbeat = Environment.TickCount64; break;
                case "playState":
                    playing = connected && root.TryGetProperty("playing", out var playValue) && playValue.ValueKind == JsonValueKind.True && BridgeProtocol.IsWorld(args.Source);
                    if (!playing) guard?.SetActive(false);
                    break;
                case "setKidMode":
                    // A fresh explicit toggle can recover a heartbeat timeout;
                    // play remains paused and must be resumed separately.
                    connected = true; heartbeat = Environment.TickCount64;
                    enabled = guard?.Installed == true && root.TryGetProperty("enabled", out var value) && value.ValueKind == JsonValueKind.True;
                    fault = guard?.Error;
                    break;
                case "close": Suspend("close"); Close(); return;
            }
            UpdateGuard();
            Publish(id);
        }
    }

    private void UpdateGuard()
    {
        if (guard?.Error is not null) { fault = guard.Error; enabled = false; }
        var age = Environment.TickCount64 - heartbeat;
        if (connected && age > 1600)
        { enabled = false; playing = false; connected = false; fault = "The play window stopped responding. Kid Mode is off."; }
        var eligible = ready && !closing && guard?.Installed == true &&
            GuardPolicy.CanArm(enabled, playing, NativeMethods.GetForegroundWindow() == Handle, connected, age);
        guard?.SetActive(eligible);
        armed = eligible && guard?.Active == true;
    }

    private void Tick()
    {
        UpdateGuard();
        Publish();
        if (armed && guard?.TakePulse() == true)
            Send(new { version = 1, type = "play", key = "GuardedKey", sequence = ++sequence });
    }

    private void Suspend(string reason)
    {
        playing = false; armed = false;
        guard?.SetActive(false);
        if (ready && !closing) { Send(new { version = 1, type = "suspend", reason }); Publish(); }
    }

    private void Publish(int requestId = 0)
    {
        if (!ready || closing) return;
        var state = new { version = 1, type = "state", id = requestId, enabled,
            status = fault is not null ? "error" : armed ? "active" : enabled ? "ready" : "off", error = fault,
            numLockOn = Control.IsKeyLocked(Keys.NumLock), capsLockOn = Control.IsKeyLocked(Keys.CapsLock), scrollLockOn = Control.IsKeyLocked(Keys.Scroll) };
        var json = JsonSerializer.Serialize(state);
        if (requestId != 0 || json != lastState) { view.CoreWebView2.PostWebMessageAsJson(json); lastState = json; }
        if (diagnostics)
            File.WriteAllText(Path.Combine(AppDataPaths.Root, "diagnostics.json"), JsonSerializer.Serialize(new {
                processId = Environment.ProcessId, recordedAtUtc = DateTimeOffset.UtcNow,
                state, playing, foreground = NativeMethods.GetForegroundWindow() == Handle,
                nativeDownCount = guard?.DownCount ?? 0, nativePulseCount = guard?.PulseCount ?? 0,
                forwardedPlayCount = sequence, hookInstalled = guard?.Installed ?? false,
                hookRegistrationCount = guard?.RegistrationCount ?? 0,
                functionDownCount = guard?.FunctionDownCount ?? 0,
                functionSuppressedCount = guard?.FunctionSuppressedCount ?? 0
            }, new JsonSerializerOptions { WriteIndented = true }));
    }

    private void Send(object value)
    {
        if (!ready || closing) return;
        try { view.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(value)); }
        catch (InvalidOperationException) { guard?.SetActive(false); connected = false; }
    }
}
