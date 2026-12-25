$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
if ($PSVersionTable.PSEdition -ne 'Desktop') { throw 'Usa Windows PowerShell para verificar WebDeploy.' }
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$dll = @("$env:ProgramFiles/IIS/Microsoft Web Deploy V3/Microsoft.Web.Deployment.dll", "${env:ProgramFiles(x86)}/IIS/Microsoft Web Deploy V3/Microsoft.Web.Deployment.dll") | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $dll) { throw 'Instala Web Deploy antes de ejecutar sus pruebas.' }
Add-Type -Path $dll
Add-Type 'using System; public sealed class BuzzUpDeploymentFixtureException : Exception { public string ErrorCode { get; private set; } public BuzzUpDeploymentFixtureException(string code) : base("Synthetic deployment error") { ErrorCode = code; } }'
Import-Module (Join-Path $PSScriptRoot 'monster-webdeploy.psm1') -Force
function Assert-Deployment($Condition, [string]$Message) { if (-not $Condition) { throw $Message } }
$work = Join-Path $root ('.data/deploy/monster/smoke/lock-regression-' + [Guid]::NewGuid().ToString('N'))
$source = Join-Path $work 'source'; $destination = Join-Path $work 'target'; $maintenance = Join-Path $work 'maintenance'
foreach ($path in @($source,$destination,$maintenance,(Join-Path $work 'private'))) { [IO.Directory]::CreateDirectory($path) | Out-Null }
[IO.File]::WriteAllText((Join-Path $source 'fixture.dll'),'new synthetic build')
[IO.File]::WriteAllText((Join-Path $destination 'fixture.dll'),'old build')
[IO.File]::WriteAllText((Join-Path $destination 'keep.txt'),'preserve unknown destination file')
[IO.File]::WriteAllText((Join-Path $work 'private/settings.json'),'preserve private data')
[IO.File]::WriteAllText((Join-Path $maintenance 'app_offline.htm'),'synthetic maintenance')
$options = New-Object Microsoft.Web.Deployment.DeploymentBaseOptions
$options.IncludeAcls = $false
$preview = Invoke-BuzzUpOfflineDeployment -Preview `
    -PublishMaintenance { throw 'Preview must not upload maintenance.' } `
    -PublishContent { Invoke-BuzzUpContentSync -Source $source -Destination $destination -DestinationOptions $options -Preview } `
    -RemoveMaintenance { throw 'Preview must not remove maintenance.' } `
    -Wait { throw 'Preview must not wait.' }
Assert-Deployment ([IO.File]::ReadAllText((Join-Path $destination 'fixture.dll')) -eq 'old build') 'Preview modified content.'
Write-Host 'PASS: preview has no write, maintenance or wait side effects.'
$state = @{ Attempts=0; Waits=0; Lock=$null; Cleanup=0 }
$state.Lock = [IO.File]::Open((Join-Path $destination 'fixture.dll'), [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::Read)
try {
    $result = Invoke-BuzzUpOfflineDeployment `
        -PublishMaintenance { Invoke-BuzzUpContentSync -Source $maintenance -Destination $destination -DestinationOptions $options } `
        -PublishContent {
            $state.Attempts++
            Assert-Deployment (Test-Path -LiteralPath (Join-Path $destination 'app_offline.htm')) 'Maintenance disappeared before content synchronization.'
            Invoke-BuzzUpContentSync -Source $source -Destination $destination -DestinationOptions $options
        } `
        -Wait { param($Seconds) $state.Waits++; if ($state.Waits -eq 2) { $state.Lock.Dispose(); $state.Lock=$null } } `
        -RemoveMaintenance { $state.Cleanup++; Remove-BuzzUpMaintenance -Destination $destination -DestinationOptions $options }
} finally { if ($null -ne $state.Lock) { $state.Lock.Dispose() } }
Assert-Deployment ($state.Attempts -eq 2 -and $state.Waits -eq 2 -and $state.Cleanup -eq 1) 'A transient file lock did not retry correctly.'
Assert-Deployment ([IO.File]::ReadAllText((Join-Path $destination 'fixture.dll')) -eq 'new synthetic build') 'New build not synchronized.'
Assert-Deployment ([IO.File]::ReadAllText((Join-Path $destination 'keep.txt')) -eq 'preserve unknown destination file') 'Unrelated destination content changed.'
Assert-Deployment ([IO.File]::ReadAllText((Join-Path $work 'private/settings.json')) -eq 'preserve private data') 'Private data changed.'
Assert-Deployment (-not(Test-Path -LiteralPath (Join-Path $destination 'app_offline.htm'))) 'Maintenance marker left behind.'
Remove-BuzzUpMaintenance -Destination $destination -DestinationOptions $options
Write-Host 'PASS: a real Windows file lock retries, preserves maintenance until success, and keeps unrelated/private files.'
Write-Host 'PASS: cleanup removes only app_offline.htm and tolerates an already absent marker.'
$state = @{ Attempts=0; Cleanup=0 }
$failure = New-Object BuzzUpDeploymentFixtureException 'ERROR_USER_UNAUTHORIZED'
$caught = $false
try {
    Invoke-BuzzUpOfflineDeployment -PublishMaintenance {} -PublishContent { $state.Attempts++; throw $failure } -Wait {} -RemoveMaintenance { $state.Cleanup++ } | Out-Null
} catch { $caught = (Get-BuzzUpDeploymentErrorCode $_.Exception) -eq 'ERROR_USER_UNAUTHORIZED' }
Assert-Deployment ($caught -and $state.Attempts -eq 1 -and $state.Cleanup -eq 1) 'Authentication failure was retried or maintenance cleanup was skipped.'
Write-Host 'PASS: unrelated errors fail immediately and still run cleanup.'
$state = @{ Attempts=0; Cleanup=0 }
$failure = New-Object BuzzUpDeploymentFixtureException 'ERROR_FILE_IN_USE'
$caught = $false
try {
    Invoke-BuzzUpOfflineDeployment -PublishMaintenance {} -PublishContent { $state.Attempts++; throw $failure } -Wait {} -RemoveMaintenance { $state.Cleanup++ } -MaxAttempts 2 | Out-Null
} catch { $caught = (Get-BuzzUpDeploymentErrorCode $_.Exception) -eq 'ERROR_FILE_IN_USE' }
Assert-Deployment ($caught -and $state.Attempts -eq 2 -and $state.Cleanup -eq 1) 'Permanent lock exceeded retry limit or skipped cleanup.'
Write-Host 'PASS: persistent file locks stop at the configured limit and run cleanup.'
$state = @{ Content=0; Cleanup=0 }
$caught = $false
try {
    Invoke-BuzzUpOfflineDeployment -PublishMaintenance { throw 'Synthetic maintenance upload failure' } -PublishContent { $state.Content++ } -Wait {} -RemoveMaintenance { $state.Cleanup++ } | Out-Null
} catch { $caught=$true }
Assert-Deployment ($caught -and $state.Content -eq 0 -and $state.Cleanup -eq 1) 'Failed maintenance upload continued with publishing or skipped recovery.'
Write-Host 'PASS: failed maintenance upload blocks content synchronization and attempts cleanup.'
$state = @{ Cleanup=0 }
$caught = $false
try {
    Invoke-BuzzUpOfflineDeployment -PublishMaintenance {} -PublishContent { 'synthetic success' } -Wait {} -RemoveMaintenance { $state.Cleanup++; throw 'Synthetic cleanup failure' } | Out-Null
} catch { $caught=$true }
Assert-Deployment ($caught -and $state.Cleanup -eq 1) 'Cleanup failure was reported as deployment success.'
Write-Host 'PASS: maintenance cleanup failures remain visible as failed deployments.'

$state = @{ Cleanup=0 }
$caught = $false
try {
    Invoke-BuzzUpOfflineDeployment -PublishMaintenance {} -PublishContent { throw (New-Object System.OperationCanceledException 'Synthetic cancellation') } -Wait {} -RemoveMaintenance { $state.Cleanup++ } | Out-Null
} catch { $caught=$true }
Assert-Deployment ($caught -and $state.Cleanup -eq 1) 'Cancellation skipped maintenance cleanup.'
Write-Host 'PASS: a cancellation exception still attempts maintenance cleanup.'
