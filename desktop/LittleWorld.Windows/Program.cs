namespace LittleWorld;

internal static class Program
{
    [STAThread]
    private static int Main(string[] args)
    {
        var diagnostics = args.Contains("--diagnostics");
        void Stage(string value)
        {
            if (!diagnostics) return;
            Directory.CreateDirectory(AppDataPaths.Root);
            File.WriteAllText(Path.Combine(AppDataPaths.Root, "startup-stage.txt"), value);
        }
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
            var reportSaved = AppDataPaths.WriteStartupError(error);
            MessageBox.Show(
                reportSaved
                    ? $"LittleWorld could not start. A local error report was saved to:\n{AppDataPaths.Root}"
                    : "LittleWorld could not start. Restart the app. If the problem continues, visit the LittleWorld releases page for support information.",
                "LittleWorld",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error);
            return 1;
        }
    }
}
