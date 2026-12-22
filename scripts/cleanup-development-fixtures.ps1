param(
    [switch]$Apply,
    [ValidateRange(0, 100000)][int]$ExpectedAccounts = 0,
    [ValidateSet('127.0.0.1', 'localhost')][string]$HostName = '127.0.0.1',
    [ValidateRange(1, 65535)][int]$Port = 54329,
    [ValidatePattern('^[a-zA-Z0-9_]+$')][string]$Database = 'buzzup',
    [ValidatePattern('^[a-zA-Z0-9_]+$')][string]$Username = 'buzzup',
    [string]$PostgresBin
)
$ErrorActionPreference = 'Stop'
$buzzRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (-not $PostgresBin) { $PostgresBin = Join-Path $buzzRoot '.data/tools/pgsql/bin' }
$psql = Join-Path $PostgresBin 'psql.exe'
if (-not (Test-Path -LiteralPath $psql)) { throw 'Indica -PostgresBin con la carpeta bin de PostgreSQL.' }
$connectionArgs = @('-h', $HostName, '-p', "$Port", '-U', $Username, '-d', $Database, '-w')
$sqlPath = Join-Path $PSScriptRoot 'sql/cleanup-development-fixtures.sql'
$cleanupSql = [IO.File]::ReadAllText($sqlPath, [Text.Encoding]::UTF8).TrimEnd()
if (-not $cleanupSql.EndsWith('ROLLBACK;', [StringComparison]::Ordinal)) { throw 'El SQL debe terminar en ROLLBACK por seguridad.' }
$previousEncoding = $env:PGCLIENTENCODING
$previousTimeout = $env:PGCONNECT_TIMEOUT
try {
    $env:PGCLIENTENCODING = 'UTF8'
    $env:PGCONNECT_TIMEOUT = '5'
    if ($Apply) {
        if (-not $PSBoundParameters.ContainsKey('ExpectedAccounts')) { throw 'Revisa la simulación y especifica -ExpectedAccounts antes de aplicar.' }
        $backupFolder = [IO.Path]::GetFullPath((Join-Path $buzzRoot ('.data/maintenance/' + [Guid]::NewGuid().ToString('N'))))
        if (-not $backupFolder.StartsWith($buzzRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'La copia debe quedar dentro de BuzzUp.' }
        New-Item -ItemType Directory -Path $backupFolder | Out-Null
        $backupPath = Join-Path $backupFolder ($Database + '.dump')
        & (Join-Path $PostgresBin 'pg_dump.exe') @connectionArgs --format=custom --file=$backupPath
        if ($LASTEXITCODE -ne 0) { throw 'Falló el respaldo. No se ha ejecutado la limpieza.' }
        & (Join-Path $PostgresBin 'pg_restore.exe') --list $backupPath | Out-Null
        if ($LASTEXITCODE -ne 0 -or (Get-Item -LiteralPath $backupPath).Length -eq 0) { throw 'El respaldo no se puede leer. No se ha ejecutado la limpieza.' }
        $assertion = 'DO $expected$ BEGIN IF (SELECT count(*) FROM buzzup_fixture_accounts) <> ' + $ExpectedAccounts + ' THEN RAISE EXCEPTION ''Cambió la selección de cuentas; revisa de nuevo.''; END IF; END $expected$;'
        $cleanupSql = $cleanupSql.Replace('CREATE TEMP TABLE buzzup_fixture_posts', $assertion + "`nCREATE TEMP TABLE buzzup_fixture_posts")
        $cleanupSql = $cleanupSql.Substring(0, $cleanupSql.Length - 'ROLLBACK;'.Length) + 'COMMIT;'
        $sqlPath = Join-Path $backupFolder 'cleanup-applied.sql'
        [IO.File]::WriteAllText($sqlPath, $cleanupSql, [Text.UTF8Encoding]::new($false))
        Write-Output "Respaldo privado: $backupPath"
    } else {
        Write-Output 'SIMULACIÓN: la transacción terminará con ROLLBACK. No se guardarán cambios.'
    }
    & $psql @connectionArgs -X -v ON_ERROR_STOP=1 -P pager=off -f $sqlPath
    if ($LASTEXITCODE -ne 0) { throw 'La limpieza falló; la conexión se cerró sin confirmar cambios.' }
    if ($Apply) { Write-Output 'Limpieza confirmada. Las cuentas, perfiles, publicaciones y comentarios conservados se compararon completos antes del COMMIT.' }
} finally {
    $env:PGCLIENTENCODING = $previousEncoding
    $env:PGCONNECT_TIMEOUT = $previousTimeout
}
