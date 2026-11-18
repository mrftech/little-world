namespace LittleWorld;

// One immediate registration and one bounded focus-settling registration per
// play entry. No per-key refresh, permanent priority loop, or utility settings.
internal sealed class GuardActivation
{
    private readonly object gate = new();
    private bool requested, installed;
    private long leaseUntil, generation, settleAt;
    private int active;
    internal long Generation => Interlocked.Read(ref generation);
    internal bool IsActive(long now) => Volatile.Read(ref active) != 0 && now <= Interlocked.Read(ref leaseUntil);

    internal void Request(bool value, long now)
    {
        lock (gate)
        {
            if (!value)
            {
                if (requested) Interlocked.Increment(ref generation);
                requested = installed = false;
                Volatile.Write(ref active, 0);
                Interlocked.Exchange(ref leaseUntil, 0);
                settleAt = 0;
                return;
            }
            if (!requested || now > leaseUntil)
            {
                requested = true;
                installed = false;
                Volatile.Write(ref active, 0);
                Interlocked.Increment(ref generation);
                settleAt = now + 300;
            }
            Interlocked.Exchange(ref leaseUntil, now + 1200);
        }
    }

    // Called only on the hook's message thread. Serialize with cancellation so
    // a pending installation can never re-arm after pause/focus loss.
    internal void Service(long now, bool foreground, Func<bool> refresh)
    {
        lock (gate)
        {
            if (!requested) return;
            if (now > leaseUntil || !foreground) { Request(false, now); return; }
            if (installed && (settleAt == 0 || now < settleAt)) return;
            if (!refresh()) { Request(false, now); return; }
            if (installed) settleAt = 0;
            installed = true;
            Volatile.Write(ref active, 1);
        }
    }
}
