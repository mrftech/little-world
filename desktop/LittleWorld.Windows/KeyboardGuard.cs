using System.Runtime.InteropServices;

namespace LittleWorld;

internal sealed class KeyboardGuard : IDisposable
{
    private readonly NativeMethods.HookProc callback;
    private readonly Thread thread;
    private readonly ManualResetEventSlim ready = new(false);
    private readonly nint window;
    private readonly NativeMethods.Input[] correction;
    private readonly nuint tag = unchecked((nuint)(0x4C574E5500000000UL | (uint)Environment.ProcessId));
    private nint hook;
    private ApplicationContext? pump;
    private Control? dispatcher;
    private readonly GuardActivation activation = new();
    private long pulseEpoch;
    private int pendingPulse, disposed;
    private readonly bool[] held = new bool[256];
    private string? error;
    private long downCount, pulseCount, registrationCount, functionDownCount, functionSuppressedCount;

    internal bool Installed => Volatile.Read(ref hook) != 0 && Volatile.Read(ref error) is null;
    internal string? Error => Volatile.Read(ref error);
    internal long DownCount => Interlocked.Read(ref downCount);
    internal long PulseCount => Interlocked.Read(ref pulseCount);
    internal bool Active => activation.IsActive(Environment.TickCount64);
    internal long RegistrationCount => Interlocked.Read(ref registrationCount);
    internal long FunctionDownCount => Interlocked.Read(ref functionDownCount);
    internal long FunctionSuppressedCount => Interlocked.Read(ref functionSuppressedCount);

    internal KeyboardGuard(nint owner)
    {
        window = owner;
        callback = Handle;
        correction = [MakeInput(3), MakeInput(1)]; // extended key-up, then extended key-down
        thread = new Thread(Run) { IsBackground = true, Name = "LittleWorld keyboard guard" };
        thread.SetApartmentState(ApartmentState.STA);
        thread.Start();
        if (!ready.Wait(5000)) error = "The keyboard guard did not initialize.";
    }

    private NativeMethods.Input MakeInput(uint flags) => new()
    {
        Type = 1,
        Keyboard = new NativeMethods.KeyboardInput { Key = 0x90, ScanCode = 0x45, Flags = flags, ExtraInfo = tag }
    };

    internal void SetActive(bool value)
    {
        activation.Request(value && Installed && Volatile.Read(ref disposed) == 0, Environment.TickCount64);
        if (!value) Interlocked.Exchange(ref pendingPulse, 0);
    }

    internal bool TakePulse() => Interlocked.Exchange(ref pendingPulse, 0) != 0 &&
        Interlocked.Read(ref pulseEpoch) == activation.Generation && Active;

    private bool RefreshHook()
    {
        var replacement = NativeMethods.SetWindowsHookExW(13, callback, NativeMethods.GetModuleHandleW(null), 0);
        if (replacement == 0)
        {
            error = $"Keyboard guard registration failed ({Marshal.GetLastWin32Error()}). Kid Mode is off.";
            return false;
        }
        var previous = Interlocked.Exchange(ref hook, replacement);
        if (previous != 0) NativeMethods.UnhookWindowsHookEx(previous);
        Interlocked.Increment(ref registrationCount);
        return true;
    }

    private void Run()
    {
        try
        {
            dispatcher = new Control();
            dispatcher.CreateControl();
            pump = new ApplicationContext();
            RefreshHook();
            using var activationClock = new System.Windows.Forms.Timer { Interval = 25 };
            activationClock.Tick += (_, _) => activation.Service(Environment.TickCount64,
                NativeMethods.GetForegroundWindow() == window, RefreshHook);
            activationClock.Start();
            ready.Set();
            if (hook != 0 && Volatile.Read(ref disposed) == 0) Application.Run(pump);
        }
        catch (Exception) { error = "The keyboard guard stopped unexpectedly."; ready.Set(); }
        finally
        {
            SetActive(false);
            var previous = Interlocked.Exchange(ref hook, 0);
            if (previous != 0) NativeMethods.UnhookWindowsHookEx(previous);
            dispatcher?.Dispose();
            pump?.Dispose();
        }
    }

    private nint Handle(int code, nint message, nint data)
    {
        if (code < 0) return NativeMethods.CallNextHookEx(hook, code, message, data);
        try
        {
            var key = Marshal.PtrToStructure<NativeMethods.KeyboardHookData>(data);
            var down = message == 0x100 || message == 0x104;
            var up = message == 0x101 || message == 0x105;
            if (!down && !up) return NativeMethods.CallNextHookEx(hook, code, message, data);
            var currentEpoch = activation.Generation;
            if (key.Key >= held.Length) return NativeMethods.CallNextHookEx(hook, code, message, data);
            var eligible = Active &&
                NativeMethods.GetForegroundWindow() == window;
            var decision = GuardPolicy.Decide(key.Key, down, held[key.Key], eligible, key.ExtraInfo == tag);
            if (down && key.Key is >= 0x70 and <= 0x87 && key.ExtraInfo != tag && NativeMethods.GetForegroundWindow() == window)
            {
                Interlocked.Increment(ref functionDownCount);
                if (decision.Suppress) Interlocked.Increment(ref functionSuppressedCount);
            }
            if (!decision.Suppress) { held[key.Key] = false; return NativeMethods.CallNextHookEx(hook, code, message, data); }
            if (key.ExtraInfo == tag) return 1;
            if (decision.CorrectNumLock)
            {
                // Num Lock is toggled before this hook. Correct its state using
                // tagged OS-only events; never forward these to React or other apps.
                if (NativeMethods.SendInput(2, correction, Marshal.SizeOf<NativeMethods.Input>()) != 2)
                {
                    error = "Num Lock state correction failed. Kid Mode is off.";
                    SetActive(false);
                    return NativeMethods.CallNextHookEx(hook, code, message, data);
                }
            }
            // Pause is a non-repeating impulse on keyboards which omit its up.
            held[key.Key] = down && key.Key != 0x13;
            if (decision.Play)
            {
                Interlocked.Increment(ref downCount);
                Interlocked.Exchange(ref pulseEpoch, currentEpoch);
                // A single pending pulse bounds work if the renderer is slow.
                if (Interlocked.Exchange(ref pendingPulse, 1) == 0) Interlocked.Increment(ref pulseCount);
            }
            return 1;
        }
        catch (Exception)
        {
            error = "The keyboard guard failed. Kid Mode is off.";
            SetActive(false);
            return NativeMethods.CallNextHookEx(hook, code, message, data);
        }
    }

    public void Dispose()
    {
        if (Interlocked.Exchange(ref disposed, 1) != 0) return;
        SetActive(false);
        var previous = Interlocked.Exchange(ref hook, 0);
        if (previous != 0) NativeMethods.UnhookWindowsHookEx(previous);
        if (dispatcher is { IsHandleCreated: true, IsDisposed: false })
            try { dispatcher.BeginInvoke(() => pump?.ExitThread()); } catch (InvalidOperationException) { }
        if (Thread.CurrentThread != thread) thread.Join(2000);
    }
}
