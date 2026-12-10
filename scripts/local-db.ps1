param([ValidateSet('start','stop','status')][string]$Action='status')
$ErrorActionPreference='Stop'
$buzzRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$cluster = [System.IO.Path]::GetFullPath((Join-Path $buzzRoot '.data/postgres'))
if (-not $cluster.StartsWith($buzzRoot + [System.IO.Path]::DirectorySeparatorChar,[System.StringComparison]::OrdinalIgnoreCase)) { throw 'Cluster must stay inside BuzzUp.' }
$pgCtl=Join-Path $buzzRoot '.data/tools/pgsql/bin/pg_ctl.exe'
if (-not (Test-Path -LiteralPath $pgCtl)) { throw 'Portable binaries are not present. Use Docker Compose or configure an existing PostgreSQL instance.' }
if ($Action -eq 'start') { & $pgCtl -D $cluster -l (Join-Path $buzzRoot '.data/postgres.log') -o '-p 54329 -h 127.0.0.1' -w start }
elseif ($Action -eq 'stop') { & $pgCtl -D $cluster -m fast -w stop }
else { & $pgCtl -D $cluster status }
exit $LASTEXITCODE
