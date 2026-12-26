# VASCULAB Windows Desktop Installation Guide

This guide explains how to install, use, update, and troubleshoot the VASCULAB Windows desktop application (`VASCULAB-Setup-x64.exe`).

## 1. System Requirements

- **OS:** Windows 10 (64-bit) or Windows 11 (64-bit)
- **RAM:** 8 GB minimum (16 GB recommended for large NIfTI CT volumes)
- **Disk space:** ~1.5 GB free after installation
- **Graphics:** WebGL 2.0-capable GPU driver (standard integrated or dedicated GPU)
- **Dependencies:** **None.** End users do **not** need Node.js, npm, Python, or a terminal.

## 2. Where to Download

The Windows installer is built automatically by the repository's GitHub Actions workflow (`Build Windows Desktop Installer`, `.github/workflows/windows-release.yml`):

1. Open the repository's **Releases** page (for tagged builds) or **Actions → Build Windows Desktop Installer → Artifacts**.
2. Download `VASCULAB-Setup-x64.exe` and `SHA256SUMS.txt`.

> **Build honesty note:** No pre-built `.exe` binary is committed directly inside this source repository. Run the `windows-release.yml` workflow on GitHub Actions (`windows-latest`) or execute `npm run dist:win` on a Windows 64-bit machine to produce `release\VASCULAB-Setup-x64.exe`.

## 3. Verifying the Download (SHA-256)

In PowerShell inside your Downloads folder:

```powershell
Get-FileHash .\VASCULAB-Setup-x64.exe -Algorithm SHA256
```

Compare the output hash against `SHA256SUMS.txt`.

## 4. Installation Steps

1. Double-click `VASCULAB-Setup-x64.exe`.
2. Choose your installation directory (default: per-user AppData Programs folder — no administrator rights required).
3. Click **Install** to copy the application and create Desktop & Start Menu shortcuts.
4. Click **Finish** to launch VASCULAB.

## 5. Unsigned Installer / Windows SmartScreen Notice

Community release builds are **not EV code-signed** unless a maintainer adds a signing certificate to CI secrets. On first launch, Windows SmartScreen may display *"Windows protected your PC"*.

1. Confirm the SHA-256 checksum matches the official release artifact.
2. Click **More info** → **Run anyway**.

## 6. First Launch & Offline Operation

VASCULAB starts a private, local loopback server (`http://127.0.0.1:<random-port>`) using Electron's embedded runtime and opens the desktop window automatically.

Works completely offline out of the box:
- All **19 CC BY 4.0 3D anatomy models** (23.73 MB bundled)
- **Pharmacology Lab** catalog (41 PubChem reference entries), PK/PD simulators, 10 experiments, and quiz
- **Molecular Biology Lab** sequence tools, FASTA I/O, 6-frame translation, mutations, PCR, gel, expression comparator, 10 experiments, and quiz
- **Vascular Imaging** (CT/NIfTI loading, segmentation, 3D reconstruction, flow lab, report export)

Requires internet only when you choose to:
- Fetch 3D molecular conformers on demand from PubChem (`MoleculeViewer`)
- Call the optional **NVIDIA NIM** AI Tutor with your own BYOK API key

## 7. Optional NVIDIA NIM Configuration

1. Open **AI Settings** from the top bar.
2. Paste your own API key from [build.nvidia.com](https://build.nvidia.com/).
3. Click **Test connection** and **Save**.
4. Keys are encrypted locally using Web Crypto inside your app profile. VASCULAB never bundles developer API keys.

## 8. Where Local Data Is Stored

All saved experiments, BioLab runs, imported GLB models, and encrypted AI settings live locally inside Electron's Chromium profile folder:

```
%APPDATA%\VASCULAB\
```

Nothing is uploaded to any cloud server automatically.

## 9. Backing Up & Restoring Local Data

- Use **Export JSON** / **Export CSV** buttons inside BioLab, Experiment Lab, and Reports Library for portable backups.
- To preserve the entire profile before switching PCs, close VASCULAB and back up `%APPDATA%\VASCULAB\`.

## 10. Updating & Uninstalling

- **Update:** Run the newer `VASCULAB-Setup-x64.exe` over the existing installation. Your `%APPDATA%\VASCULAB\` data is preserved.
- **Uninstall:** Open **Windows Settings → Apps → Installed apps → VASCULAB → Uninstall**. User data in `%APPDATA%\VASCULAB\` is kept by default (`deleteAppDataOnUninstall: false`).

## 11. Troubleshooting

- **App fails to start / "server did not become ready":** Check if Windows Defender or third-party antivirus blocked local loopback connections (`127.0.0.1`). Allow `VASCULAB.exe` and restart.
- **3D viewer is blank:** Update your GPU drivers and confirm hardware acceleration/WebGL 2.0 is enabled.
- **PubChem 3D conformer fails to load:** Check internet connectivity or firewall access to `pubchem.ncbi.nlm.nih.gov`.
- **AI Tutor timeout or auth error:** Re-check your NVIDIA NIM key and select the verified free-tier model `thinkingmachines/inkling-2-mini` in AI Settings.

## 12. Building the Installer Locally on Windows

Developers with Node.js 22+ on Windows 10/11 can build the installer directly:

```powershell
npm ci
npm run lint
npm run typecheck
npm test
npm run dist:win
```

Output: `release\VASCULAB-Setup-x64.exe`.
