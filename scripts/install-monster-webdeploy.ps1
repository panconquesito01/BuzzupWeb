$ErrorActionPreference = 'Stop'
$locations = @("$env:ProgramFiles/IIS/Microsoft Web Deploy V3/Microsoft.Web.Deployment.dll", "${env:ProgramFiles(x86)}/IIS/Microsoft Web Deploy V3/Microsoft.Web.Deployment.dll")
if ($locations | Where-Object { Test-Path -LiteralPath $_ }) { Write-Host 'Web Deploy ya está instalado.'; exit 0 }
# Official Microsoft installer; reviewed against the pinned Chocolatey webdeploy 4.0.20260713 manifest.
$installer = Join-Path $env:RUNNER_TEMP 'buzzup-webdeploy-amd64.msi'
Invoke-WebRequest -Uri 'https://download.microsoft.com/download/webdeploy_amd64_en-US.msi' -OutFile $installer -UseBasicParsing
$expected = 'cd6228e4c947ccbdaea0331a7f2a66b8c523664e55471478c2c0664f6bcefe92'
if ((Get-FileHash -LiteralPath $installer -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) { throw 'El instalador cambió. Revisa su versión antes de actualizar el SHA256.' }
$signature = Get-AuthenticodeSignature -LiteralPath $installer
if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'Microsoft Corporation') { throw 'No se pudo validar la firma Microsoft del instalador.' }
$result = Start-Process -FilePath 'msiexec.exe' -ArgumentList @('/i',('"' + $installer + '"'),'/qn','/norestart','ADDLOCAL=ALL') -Wait -PassThru -WindowStyle Hidden
if ($result.ExitCode -notin @(0,3010)) { throw "Falló la instalación de Web Deploy. Código: $($result.ExitCode)" }
if (-not ($locations | Where-Object { Test-Path -LiteralPath $_ })) { throw 'No se encontró la biblioteca de Web Deploy después de instalar.' }
