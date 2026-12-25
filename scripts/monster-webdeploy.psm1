Set-StrictMode -Version Latest
function Get-BuzzUpDeploymentErrorCode {
    param([Parameter(Mandatory=$true)][Exception]$Exception)
    $failure = $Exception
    $fallback = $failure.GetType().Name
    while ($null -ne $failure) {
        if ($failure.PSObject.Properties['ErrorCode'] -and $failure.ErrorCode) {
            $code = [string]$failure.ErrorCode
            if ($code -in @('FileInUse','ERROR_FILE_IN_USE')) { return 'ERROR_FILE_IN_USE' }
            if ($code -in @('FileOrFolderNotFound','ERROR_FILE_NOT_FOUND','ERROR_PATH_NOT_FOUND')) { return 'ERROR_FILE_NOT_FOUND' }
            if ($code -match '^[A-Za-z0-9_]+$') { return $code }
        }
        $fallback = $failure.GetType().Name
        $failure = $failure.InnerException
    }
    return $fallback
}
function Invoke-BuzzUpContentSync {
    param([Parameter(Mandatory=$true)][string]$Source,
          [Parameter(Mandatory=$true)][string]$Destination,
          [Parameter(Mandatory=$true)]$DestinationOptions,
          [switch]$Preview)
    $sync = New-Object Microsoft.Web.Deployment.DeploymentSyncOptions
    $sync.DoNotDelete = $true
    $sync.UseChecksum = $true
    $sync.WhatIf = [bool]$Preview
    # The caller owns maintenance across ALL retries; an automatic rule must not remove it early.
    $sourceOptions = New-Object Microsoft.Web.Deployment.DeploymentBaseOptions
    $sourceOptions.IncludeAcls = $false
    foreach ($link in $sourceOptions.LinkExtensions) { $link.Enabled = $false }
    foreach ($link in $DestinationOptions.LinkExtensions) { $link.Enabled = $false }
    $content = [Microsoft.Web.Deployment.DeploymentManager]::CreateObject('contentPath', $Source, $sourceOptions)
    try { return $content.SyncTo('contentPath', $Destination, $DestinationOptions, $sync) }
    finally { $content.Dispose() }
}
function Remove-BuzzUpMaintenance {
    param([Parameter(Mandatory=$true)][string]$Destination,
          [Parameter(Mandatory=$true)]$DestinationOptions)
    # DeleteDestination is restricted to this ONE fixed file, never to the site root.
    $marker = $Destination.TrimEnd([char[]]@('/','\')) + '/app_offline.htm'
    $sync = New-Object Microsoft.Web.Deployment.DeploymentSyncOptions
    $sync.DeleteDestination = $true
    $content = $null
    try {
        $content = [Microsoft.Web.Deployment.DeploymentManager]::CreateObject('contentPath', $marker, $DestinationOptions)
        $content.SyncTo($DestinationOptions, $sync) | Out-Null
    } catch {
        if ((Get-BuzzUpDeploymentErrorCode $_.Exception) -ne 'ERROR_FILE_NOT_FOUND') { throw }
    } finally { if ($null -ne $content) { $content.Dispose() } }
}
function Invoke-BuzzUpOfflineDeployment {
    param([Parameter(Mandatory=$true)][scriptblock]$PublishMaintenance,
          [Parameter(Mandatory=$true)][scriptblock]$PublishContent,
          [Parameter(Mandatory=$true)][scriptblock]$RemoveMaintenance,
          [scriptblock]$Wait = { param($Seconds) Start-Sleep -Seconds $Seconds },
          [ValidateRange(1,12)][int]$MaxAttempts = 8,
          [ValidateRange(1,30)][int]$WaitSeconds = 10,
          [switch]$Preview)
    if ($Preview) { return (& $PublishContent) }
    try {
        # Cleanup also runs if maintenance upload succeeds remotely but its reply is lost.
        & $PublishMaintenance | Out-Null
        Write-Host 'Mantenimiento subido. Esperando a que IIS libere los archivos.'
        & $Wait $WaitSeconds
        for ($attempt = 1; $attempt -le $MaxAttempts; $attempt++) {
            try { return (& $PublishContent) }
            catch {
                if ((Get-BuzzUpDeploymentErrorCode $_.Exception) -ne 'ERROR_FILE_IN_USE' -or $attempt -eq $MaxAttempts) { throw }
                Write-Host ("IIS mantiene un archivo abierto. Reintento {0}/{1} en {2} segundos." -f ($attempt + 1),$MaxAttempts,$WaitSeconds)
                & $Wait $WaitSeconds
            }
        }
    } finally { & $RemoveMaintenance | Out-Null }
}
Export-ModuleMember -Function Invoke-BuzzUpContentSync,Get-BuzzUpDeploymentErrorCode,Remove-BuzzUpMaintenance,Invoke-BuzzUpOfflineDeployment
