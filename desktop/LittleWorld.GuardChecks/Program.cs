using System.Runtime.InteropServices;
using LittleWorld;

var checks = 0;
void Check(bool condition, string name) { if (!condition) throw new Exception(name); checks++; }
Check(GuardPolicy.CanArm(true, true, true, true, 100), "Active foreground session can arm");
foreach (var input in new[] { (false,true,true,true,0L), (true,false,true,true,0L), (true,true,false,true,0L), (true,true,true,false,0L), (true,true,true,true,1601L) })
    Check(!GuardPolicy.CanArm(input.Item1,input.Item2,input.Item3,input.Item4,input.Item5), "Inactive/stale sessions cannot arm");
Check(GuardPolicy.Decide(0x90,true,false,true,false) == new KeyDecision(true,true,true), "Num Lock down corrects state and plays once");
Check(GuardPolicy.Decide(0x90,true,true,true,false) == new KeyDecision(true,true,false), "Repeat never creates another play pulse");
Check(GuardPolicy.Decide(0x90,false,true,true,false) == new KeyDecision(true,false,false), "Matching key up is consumed without another pulse");
Check(GuardPolicy.Decide(0x90,true,false,false,false) == default, "Inactive guard passes through");
Check(GuardPolicy.Decide(0x1B,true,false,true,false) == default, "Escape always passes through");
Check(GuardPolicy.Decide(0x41,true,false,true,false) == default, "Ordinary typing remains in React");
var guarded = new uint[] { 0x03, 0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x1C, 0x1F, 0x2C, 0x5B, 0x5C, 0x5D, 0x5F, 0x90, 0x91, 0xA0, 0xA1, 0xA2, 0xA3, 0xA4, 0xA5, 0xA6, 0xAC, 0xAD, 0xAE, 0xAF, 0xB0, 0xB3, 0xB4, 0xB7 }.Concat(Enumerable.Range(0x70, 24).Select(key => (uint)key));
foreach (var key in guarded)
{
    Check(GuardPolicy.Decide(key,true,false,true,false) == new KeyDecision(true,key == 0x90,true), $"Single key {key:X} is suppressed and plays");
    Check(GuardPolicy.Decide(key,true,true,true,false) == new KeyDecision(true,key == 0x90,false), $"Held key {key:X} does not repeat play");
    Check(GuardPolicy.Decide(key,false,true,true,false) == new KeyDecision(true,false,false), $"Owned release {key:X} cannot leak to Windows");
    Check(GuardPolicy.Decide(key,true,false,false,false) == default, $"Inactive key {key:X} passes through");
    Check(GuardPolicy.Decide(key,false,false,true,false) == default, $"Inherited release {key:X} passes through");
    Check(GuardPolicy.Decide(key,false,true,false,false).Suppress, $"Owned release {key:X} is balanced even after pause");
}
foreach (var key in new uint[] { 0x1B, 0x09, 0x0D, 0x20, 0x21, 0x25, 0x27, 0x30, 0x41, 0x60, 0xBA, 0xFF })
    Check(!GuardPolicy.Captures(key), $"Escape, scene navigation and ordinary DOM controls retained: {key:X}");
Check(GuardPolicy.Decide(0x90,true,false,false,true) == new KeyDecision(true,false,false), "Own corrections cannot recurse or reach React");
Check(Marshal.SizeOf<NativeMethods.Input>() == 40, "x64 INPUT layout");
foreach (var uri in new[] { "https://evil.invalid/", "https://littleworld.invalid.evil.invalid/", "http://littleworld.invalid/", "https://littleworld.invalid:444/" })
    Check(!BridgeProtocol.TryRead(uri,"{\"version\":1,\"type\":\"hello\"}", out _), "Foreign origins cannot command host");
Check(BridgeProtocol.TryRead(BridgeProtocol.Origin + "/parents", "{\"version\":1,\"type\":\"setKidMode\",\"enabled\":true}", out var command), "Typed command allowed from app");
command?.Dispose();
foreach (var json in new[] { "{", "[]", "{\"version\":\"1\",\"type\":\"hello\"}", "{\"version\":2,\"type\":\"hello\"}", "{\"version\":1,\"type\":\"eval\"}" })
    Check(!BridgeProtocol.TryRead(BridgeProtocol.Origin,json,out _), "Malformed/unknown commands rejected");
foreach (var path in new[] { "/play/garden", "/play/animals", "/play/shapes", "/play/rhythm", "/play/a-future-world-2" })
    Check(BridgeProtocol.IsWorld(BridgeProtocol.Origin+path) && BridgeProtocol.IsRoute(path), "World recognized: "+path);
foreach (var path in new[] { "/play", "/play/", "/play/garden/extra", "/play/Garden", "/playground" })
    Check(!BridgeProtocol.IsWorld(BridgeProtocol.Origin+path), "Not a world: "+path);
Check(!BridgeProtocol.IsWorld(BridgeProtocol.Origin+"/parents"), "Parent panel cannot arm");
// Model Windows' newest-first hook chain, including a utility which renews
// its hook shortly after a foreground change. No real input is generated.
var activation = new GuardActivation();
var chain = new List<string> { "utility", "littleworld" };
var registrations = 0;
bool Refresh()
{
    chain.Remove("littleworld"); chain.Insert(0, "littleworld");
    registrations++; return true;
}
bool ReachesUtility(uint key) => chain[0] == "utility" || !GuardPolicy.Decide(key, true, false, activation.IsActive(100), false).Suppress;
Check(ReachesUtility(0x7B), "Old registration reproduces the F12 shortcut leak");
activation.Request(true, 0);
Check(!activation.IsActive(0), "Pending installation does not claim active");
activation.Service(25, true, Refresh);
Check(activation.IsActive(25) && registrations == 1, "Play entry refreshes before acknowledging active");
foreach (var key in Enumerable.Range(0x70, 24)) Check(!ReachesUtility((uint)key), $"Refreshed chain intercepts F{key - 0x6F} before utility");
chain.Remove("utility"); chain.Insert(0, "utility");
activation.Service(299, true, Refresh);
Check(registrations == 1, "Settling refresh waits for its bounded deadline");
activation.Service(300, true, Refresh);
Check(registrations == 2 && !ReachesUtility(0x7B), "Settling refresh recovers delayed utility registration");
for (var now = 400; now <= 5000; now += 100) { activation.Request(true, now); activation.Service(now, true, Refresh); }
Check(registrations == 2, "Heartbeat does not continuously compete for hook priority");
var epoch = activation.Generation;
activation.Request(false, 5001);
Check(!activation.IsActive(5001) && activation.Generation != epoch, "Pause immediately disarms and invalidates old pulses");
activation.Request(true, 5100);
activation.Request(false, 5101);
activation.Service(5500, true, Refresh);
Check(registrations == 2 && !activation.IsActive(5500), "Canceled pending entry cannot install or arm later");
activation.Request(true, 5600);
activation.Service(5625, true, Refresh);
activation.Request(false, 5650);
activation.Service(6000, true, Refresh);
Check(registrations == 3 && !activation.IsActive(6000), "Pause cancels the delayed settling refresh");
activation.Request(true, 6100);
activation.Service(6125, false, Refresh);
activation.Service(6500, true, Refresh);
Check(registrations == 3 && !activation.IsActive(6500), "Foreground loss cancels pending entry until explicitly requested again");
activation.Request(true, 6600);
activation.Service(7901, true, Refresh);
Check(registrations == 3 && !activation.IsActive(7901), "Expired request cannot install or arm");
activation.Request(true, 8000);
activation.Service(8025, true, () => false);
Check(!activation.IsActive(8025), "Registration failure never acknowledges active");
activation.Request(true, 8100);
activation.Service(8125, true, Refresh);
Check(activation.IsActive(8125), "Explicit fresh request can recover failed activation");
Check(!activation.IsActive(9301), "Callback lease expires independently of the host tick");
activation.Request(true, 9400);
Check(!activation.IsActive(9400), "Expired active session must install again before rearming");
activation.Service(9425, true, Refresh);
Check(activation.IsActive(9425) && registrations == 5, "Lease recovery renews hook");
activation.Service(9700, true, () => false);
Check(!activation.IsActive(9700), "Settling registration failure disarms an already active session");
Console.WriteLine($"{checks} native policy/protocol/layout/activation checks passed. No keyboard hook was installed by these checks.");
