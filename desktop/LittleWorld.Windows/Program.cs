namespace LittleWorld;

internal static class Program
{
    [STAThread]
    private static int Main(string[] args)
    {
        var diagnostics = args.Contains("--diagnostics");
        void Stage(string value) { if (diagnostics) File.WriteAllText(Path.Combine(AppContext.BaseDirectory, "startup-stage.txt"), value); }
        try
        {
            Stage("Program entered");
            Application.SetUnhandledExceptionMode(UnhandledExceptionMode.ThrowException);
            ApplicationConfiguration.Initialize();
            Stage("WinForms initialized");
            using var window = new MainWindow(diagnostics);
            Stage("Window created");
            Application.Run(window);
            Stage("Closed");
            return 0;
        }
        catch (Exception error)
        {
            File.WriteAllText(Path.Combine(AppContext.BaseDirectory, "startup-error.txt"), error.ToString());
            return 1;
        }
    }
}
