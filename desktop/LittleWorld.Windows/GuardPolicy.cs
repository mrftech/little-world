namespace LittleWorld;

internal readonly record struct KeyDecision(bool Suppress, bool CorrectNumLock, bool Play);

internal static class GuardPolicy
{
    internal const uint NumLock = 0x90;
    // Ordinary typing/navigation remains in React so shape movement and
    // accessible Tab/Enter/Space controls retain their existing behavior.
    internal static bool Captures(uint key) => key is
        0x03 or >= 0x10 and <= 0x1A or >= 0x1C and <= 0x1F or
        0x2C or >= 0x5B and <= 0x5D or 0x5F or
        >= 0x70 and <= 0x87 or 0x90 or 0x91 or
        >= 0xA0 and <= 0xB7;
    internal static bool CanArm(bool enabled, bool playing, bool foreground, bool connected, long heartbeatAge) =>
        enabled && playing && foreground && connected && heartbeatAge is >= 0 and <= 1600;

    internal static KeyDecision Decide(uint key, bool down, bool wasHeld, bool active, bool ownInjection)
    {
        if (ownInjection) return new(true, false, false);
        if (!Captures(key)) return default;
        // Release only keys whose down we owned; an inherited modifier's up
        // must reach Windows, even when the guard was armed in the meantime.
        if (!down) return new(wasHeld, false, false);
        if (!active) return default;
        return new(true, key == NumLock, !wasHeld);
    }
}
