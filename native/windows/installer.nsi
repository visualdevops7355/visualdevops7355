Unicode true
Name "Velora Preview"
OutFile "out\Velora-0.24.0-Setup-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\VeloraPreview\0.24.0"
RequestExecutionLevel user
SetCompressor /FINAL zlib
BrandingText "Velora 0.24 | Test build"
Icon "build\windows\package\resources\app\velora.ico"
UninstallIcon "build\windows\package\resources\app\velora.ico"
!include "MUI2.nsh"
!define MUI_WELCOMEPAGE_TITLE "Velora Preview"
!define MUI_WELCOMEPAGE_TEXT "A local browser workspace for Windows.$\r$\n$\r$\nThis build uses a temporary test certificate. For testing only. Use sample data and avoid sensitive accounts."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Velora.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Section "Velora"
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "build\windows\package\*"
  WriteUninstaller "$INSTDIR\RemoveVelora.exe"
  CreateShortcut "$SMPROGRAMS\Velora Preview.lnk" "$INSTDIR\Velora.exe" "" "$INSTDIR\resources\app\velora.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VeloraPreview024" "DisplayName" "Velora Preview"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VeloraPreview024" "DisplayVersion" "0.24.0"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VeloraPreview024" "UninstallString" '"$INSTDIR\RemoveVelora.exe"'
SectionEnd
Section "Uninstall"
  SetShellVarContext current
  Delete "$SMPROGRAMS\Velora Preview.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\VeloraPreview024"
  !include "build\windows\cleanup.nsh"
  Delete "$INSTDIR\RemoveVelora.exe"
  RMDir "$INSTDIR"
SectionEnd
