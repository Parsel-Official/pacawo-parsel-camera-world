$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

$package = Get-Content "package.json" -Raw | ConvertFrom-Json
$releaseDir = Join-Path $projectRoot "release"
$installer = Join-Path $releaseDir "$($package.build.productName)-$($package.version)-x64.exe"
$portable = Join-Path $releaseDir "$($package.build.productName)-$($package.version)-Portable-x64.exe"

foreach ($path in @($installer, $portable)) {
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
    throw "Expected Windows package was not produced: $path"
  }

  $item = Get-Item -LiteralPath $path
  if ($item.Length -lt 50MB) {
    throw "Package is unexpectedly small ($($item.Length) bytes): $path"
  }

  $stream = [System.IO.File]::OpenRead($path)
  try {
    $header = New-Object byte[] 64
    $read = $stream.Read($header, 0, $header.Length)
    if ($read -lt 64 -or $header[0] -ne 0x4D -or $header[1] -ne 0x5A) {
      throw "Missing Windows MZ executable header: $path"
    }

    $peOffset = [BitConverter]::ToInt32($header, 0x3C)
    if ($peOffset -lt 64 -or $peOffset -gt ($item.Length - 6)) {
      throw "Invalid PE header offset: $path"
    }

    $stream.Position = $peOffset
    $peSignature = New-Object byte[] 6
    if ($stream.Read($peSignature, 0, 6) -ne 6 -or
        $peSignature[0] -ne 0x50 -or $peSignature[1] -ne 0x45 -or
        $peSignature[2] -ne 0 -or $peSignature[3] -ne 0) {
      throw "Missing PE signature: $path"
    }

    $machine = [BitConverter]::ToUInt16($peSignature, 4)
    if ($machine -notin @(0x014C, 0x8664, 0xAA64)) {
      throw ("Unsupported PE machine type 0x{0:X4}: {1}" -f $machine, $path)
    }

    Write-Host ("Verified {0} | {1:N1} MB | PE machine 0x{2:X4}" -f $item.Name, ($item.Length / 1MB), $machine)
  }
  finally {
    $stream.Dispose()
  }
}

# The installer/portable launchers may be 32-bit stubs, but the packaged app itself must be x64.
$appExecutable = Join-Path $releaseDir "win-unpacked\Pacawo.exe"
if (-not (Test-Path -LiteralPath $appExecutable -PathType Leaf)) {
  throw "Packaged application executable is missing: $appExecutable"
}
$appStream = [System.IO.File]::OpenRead($appExecutable)
try {
  $appHeader = New-Object byte[] 64
  if ($appStream.Read($appHeader, 0, $appHeader.Length) -ne $appHeader.Length -or
      $appHeader[0] -ne 0x4D -or $appHeader[1] -ne 0x5A) {
    throw "Packaged application has an invalid Windows executable header."
  }
  $appPeOffset = [BitConverter]::ToInt32($appHeader, 0x3C)
  if ($appPeOffset -lt 64 -or $appPeOffset -gt ($appStream.Length - 6)) {
    throw "Packaged application has an invalid PE header offset."
  }
  $appStream.Position = $appPeOffset + 4
  $machineBytes = New-Object byte[] 2
  if ($appStream.Read($machineBytes, 0, 2) -ne 2) {
    throw "Packaged application PE machine field is truncated."
  }
  $appMachine = [BitConverter]::ToUInt16($machineBytes, 0)
  if ($appMachine -ne 0x8664) {
    throw ("Packaged application must be x64; found PE machine 0x{0:X4}" -f $appMachine)
  }
}
finally {
  $appStream.Dispose()
}
Write-Host "Verified packaged Pacawo.exe is x64 (PE machine 0x8664)."

node tests/asar-assets.test.js (Join-Path $releaseDir "win-unpacked\resources\app.asar")

Write-Host "Pacawo Windows installer, portable package, and ASAR asset checks passed."
