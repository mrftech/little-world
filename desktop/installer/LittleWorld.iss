#define AppVersion GetEnv("LITTLEWORLD_APP_VERSION")
#define ReleaseTag GetEnv("LITTLEWORLD_RELEASE_TAG")

[Setup]
AppId={{C0FBBEAA-7A5A-4C6C-8E2B-B986C677B83D}
AppName=LittleWorld
AppVersion={#AppVersion}
AppVerName=LittleWorld {#AppVersion}
UninstallDisplayName=LittleWorld (Windows preview)
DefaultDirName={localappdata}\Programs\LittleWorld
DefaultGroupName=LittleWorld
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64
ArchitecturesInstallIn64BitMode=x64
UninstallDisplayIcon={app}\LittleWorld.exe
SetupIconFile=..\LittleWorld.Windows\app.ico
WizardStyle=modern
CloseApplications=yes
RestartApplications=no
OutputDir=..\..\artifacts\release
OutputBaseFilename=LittleWorld-Setup-{#ReleaseTag}-win-x64
Compression=lzma2/ultra64
SolidCompression=yes
SetupLogging=yes

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional shortcuts:"; Flags: unchecked

[Files]
Source: "..\..\artifacts\release\staging\LittleWorld\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\LittleWorld"; Filename: "{app}\LittleWorld.exe"
Name: "{autodesktop}\LittleWorld"; Filename: "{app}\LittleWorld.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\LittleWorld.exe"; Description: "Launch LittleWorld"; Flags: postinstall nowait skipifsilent
