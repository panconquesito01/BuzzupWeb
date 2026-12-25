Set-StrictMode -Version Latest
function Invoke-BuzzUpContentSync {
    param([Parameter(Mandatory=$true)][string]$Source,
          [Parameter(Mandatory=$true)][string]$Destination,
          [Parameter(Mandatory=$true)]$DestinationOptions,
          [switch]$Preview)
    $sync = New-Object Microsoft.Web.Deployment.DeploymentSyncOptions
    # Keep unknown destination content; private storage is outside this destination.
    $sync.DoNotDelete = $true
    $sync.UseChecksum = $true
    $sync.WhatIf = [bool]$Preview
    $offline = [Microsoft.Web.Deployment.DeploymentSyncOptions]::GetAvailableRules()['AppOffline']
    if ($null -eq $offline) { throw 'La instalación de Web Deploy no incluye la regla AppOffline.' }
    $sync.Rules.Add($offline)
    $sourceOptions = New-Object Microsoft.Web.Deployment.DeploymentBaseOptions
    $sourceOptions.IncludeAcls = $false
    foreach ($link in $sourceOptions.LinkExtensions) { $link.Enabled = $false }
    foreach ($link in $DestinationOptions.LinkExtensions) { $link.Enabled = $false }
    $content = [Microsoft.Web.Deployment.DeploymentManager]::CreateObject('contentPath', $Source, $sourceOptions)
    try { return $content.SyncTo('contentPath', $Destination, $DestinationOptions, $sync) }
    finally { $content.Dispose() }
}
Export-ModuleMember -Function Invoke-BuzzUpContentSync
