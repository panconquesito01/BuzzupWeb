param([Parameter(Mandatory=$true)][ValidateSet('api','web')][string]$Target, [switch]$Preview)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
if ($PSVersionTable.PSEdition -ne 'Desktop') { throw 'Ejecuta este archivo con Windows PowerShell (powershell.exe), no pwsh.' }
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$source = [IO.Path]::GetFullPath((Join-Path $root ".data/deploy/monster/automation/$Target"))
$site = if ($Target -eq 'api') { 'site120414' } else { 'site120415' }
foreach ($name in @('MONSTER_SERVER','MONSTER_SITE','MONSTER_USERNAME','MONSTER_PASSWORD')) {
    if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name))) { throw "Falta el secreto de publicación $name." }
}
if ($env:MONSTER_SITE -ne $site) { throw 'El identificador del sitio no coincide con el destino seleccionado.' }
$endpoint = [Uri]$env:MONSTER_SERVER
if (-not $endpoint.IsAbsoluteUri -or $endpoint.Scheme -ne 'https' -or $endpoint.UserInfo -or $endpoint.Host -ne "$site.siteasp.net") {
    throw 'Copia el Server HTTPS del panel WebDeploy del sitio seleccionado.'
}
$builder = New-Object UriBuilder $endpoint
$builder.Path = '/msdeploy.axd'; $builder.Query = "site=$site"
if (-not (Test-Path -LiteralPath $source -PathType Container)) { throw 'Primero compila el componente con build-monster-ci.mjs.' }
$required = if ($Target -eq 'api') { 'BuzzUp.Api.exe' } else { 'start.cjs' }
if (-not (Test-Path -LiteralPath (Join-Path $source $required))) { throw 'La salida compilada está incompleta.' }
$privateNames = @('buzzup.settings.json','buzzup.services.json','buzzup-web.settings.json','secrets.json','appsettings.Development.json','app_offline.htm')
foreach ($file in Get-ChildItem -LiteralPath $source -Recurse -Force) {
    if ($privateNames -contains $file.Name -or $file.Name.StartsWith('.env') -or $file.Name -in @('.git','.data','private')) {
        throw 'Hay archivos privados en la salida. Se bloqueó la publicación.'
    }
}
$dll = @("$env:ProgramFiles/IIS/Microsoft Web Deploy V3/Microsoft.Web.Deployment.dll", "${env:ProgramFiles(x86)}/IIS/Microsoft Web Deploy V3/Microsoft.Web.Deployment.dll") | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $dll) { throw 'Instala Microsoft Web Deploy en el ejecutor Windows.' }
Add-Type -Path $dll
Import-Module (Join-Path $PSScriptRoot 'monster-webdeploy.psm1') -Force
$options = New-Object Microsoft.Web.Deployment.DeploymentBaseOptions
$options.ComputerName = $builder.Uri.AbsoluteUri
$options.UserName = $env:MONSTER_USERNAME
$options.Password = $env:MONSTER_PASSWORD
$options.AuthenticationType = 'Basic'; $options.IncludeAcls = $false
$options.RetryAttempts = 2; $options.RetryInterval = 1500
try {
    $result = Invoke-BuzzUpContentSync -Source $source -Destination $site -DestinationOptions $options -Preview:$Preview
    Write-Host ("Sincronización {0}: {1} cambios, {2} bytes. Vista previa: {3}." -f $Target,$result.TotalChanges,$result.BytesCopied,[bool]$Preview)
} catch {
    # Never print connection details or the original error message with credentials.
    $failure = $_.Exception
    while ($failure.InnerException) { $failure = $failure.InnerException }
    $code = if ($failure.PSObject.Properties['ErrorCode']) { [string]$failure.ErrorCode } else { $failure.GetType().Name }
    throw "WebDeploy falló ($code). Revisa los secretos y Deploy del sitio en Monster. Si quedó app_offline.htm en wwwroot tras una interrupción, retíralo desde Files."
} finally { $options.Password = '' }
if ($Preview) { exit 0 }
$origin = if ($Target -eq 'api') { 'https://buzzup-api.runasp.net' } else { 'https://buzzup-web.runasp.net' }
$url = if ($Target -eq 'api') { "$origin/health/ready" } else { $origin }
$healthy = $false
for ($attempt = 0; $attempt -lt 12; $attempt++) {
    try {
        $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 15 -MaximumRedirection 3
        if ($response.StatusCode -eq 200) {
            $healthy = if ($Target -eq 'api') { ($response.Content | ConvertFrom-Json).status -eq 'ready' } else { $response.Content -match 'BuzzUp' }
            if ($healthy) { break }
        }
    } catch { }
    Start-Sleep -Seconds 5
}
if (-not $healthy) { throw "La subida terminó, pero falló la verificación de $Target. Consulta los Logs de Monster. No se aplicó rollback automático." }
Write-Host "Verificación HTTPS correcta: $Target."
