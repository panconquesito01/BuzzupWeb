param([Parameter(Mandatory=$true)][string]$Source, [Parameter(Mandatory=$true)][string]$Destination)
$ErrorActionPreference = 'Stop'
$buzzRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../.data/deploy/monster'))
$sourcePath = [IO.Path]::GetFullPath($Source)
$destinationPath = [IO.Path]::GetFullPath($Destination)
foreach ($targetPath in @($sourcePath, $destinationPath)) {
    if (-not $targetPath.StartsWith($buzzRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'El paquete debe permanecer dentro de .data/deploy/monster.' }
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory($sourcePath, $destinationPath, [IO.Compression.CompressionLevel]::Optimal, $false)
