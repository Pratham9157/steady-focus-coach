# Gets the parts of Steady that are too large for GitHub, once: the window (Electron), the camera and voice libraries, and
# their AI models. Every file is checked against the fingerprint written here or in package-lock.json. What is already
# there is skipped, so this can run again at any time, and with everything in place it does nothing.
$ErrorActionPreference = 'Stop'
$here = [IO.Path]::GetDirectoryName($PSScriptRoot)
Set-Location -LiteralPath $here   # curl and tar get short, relative paths. The rest uses .NET, which takes a folder of any name
function Full($p) { [IO.Path]::Combine($here, $p) }
function Has($p) { [IO.File]::Exists((Full $p)) -or [IO.Directory]::Exists((Full $p)) }
function Make-Folder($p) { [void][IO.Directory]::CreateDirectory((Full $p)) }
function Sum($list) { $n = 0; foreach ($x in $list) { if ($x.Count -gt 3) { $n += $x[3] } }; $n }
function Drop-Folder($p) { if (Has $p) { [IO.Directory]::Delete((Full $p), $true) } }

$electron = '45.8.2'
$zips = @{   # from SHASUMS256.txt of that release
  x64   = '995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'
  arm64 = '5d12016a128e277d8f765daccd6102ceae349f526b6f77879fb7b75fe8a55e94'
}
$rcedit = 'https://github.com/electron/rcedit/releases/download/v2.0.0/rcedit-x86.exe', '38fb5e935d7cb58d7a98b4ed8f876c83f5db032bcd0329b0a4de4e4a1de876b6'   # writes a name and an icon into a program
$whisper = 'https://huggingface.co/Xenova/whisper-base.en/resolve/95bf40a508535962c6483ead40270b2e32267508/'
$kokoro = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/1939ad2a8e416c0acfeecc08a694d14ef25f2231/'   # the coach's voice
$mp = 'https://storage.googleapis.com/mediapipe-models/'
$models = @(   # file, address, fingerprint, and the size in MB of the larger ones
  @('mediapipe/face_landmarker.task', "${mp}face_landmarker/face_landmarker/float16/1/face_landmarker.task", '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff', 4),
  @('mediapipe/efficientdet_lite0.tflite', "${mp}object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite", '0720bf247bd76e6594ea28fa9c6f7c5242be774818997dbbeffc4da460c723bb', 5),
  @('Xenova/whisper-base.en/config.json', "${whisper}config.json", '5c390f2c6ba84ddeb7e362cd8b2123832911407850174e64d7081ccc36df2d64'),
  @('Xenova/whisper-base.en/generation_config.json', "${whisper}generation_config.json", '1e57ed56ad1bd7f08a49ece7fe7daada674573805a35f8bdbbe68380aab5b1ee'),
  @('Xenova/whisper-base.en/preprocessor_config.json', "${whisper}preprocessor_config.json", 'a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d'),
  @('Xenova/whisper-base.en/tokenizer.json', "${whisper}tokenizer.json", 'c6ee8f089220a5b1188f6426456772572671c6141ae007eecb83c6a8349f5deb', 2),
  @('Xenova/whisper-base.en/tokenizer_config.json', "${whisper}tokenizer_config.json", 'e082c1ad251541bf277967a703252cddd4bb37a71a43737e03d050c22ec08238'),
  @('Xenova/whisper-base.en/onnx/encoder_model_quantized.onnx', "${whisper}onnx/encoder_model_quantized.onnx", 'd0d4e59e2842617b39787cece73d7e8f76f99b1697d3386c0e682eca2269f4a1', 23),
  @('Xenova/whisper-base.en/onnx/decoder_model_merged_quantized.onnx', "${whisper}onnx/decoder_model_merged_quantized.onnx", 'a25afc5858a20aabb7652cb2d555996ebe10691a69bbdb423d5073d52f060325', 54),
  @('onnx-community/Kokoro-82M-v1.0-ONNX/onnx/model.onnx', "${kokoro}onnx/model.onnx", '8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb', 326),
  @('onnx-community/Kokoro-82M-v1.0-ONNX/tokenizer.json', "${kokoro}tokenizer.json", '77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34'),
  @('onnx-community/Kokoro-82M-v1.0-ONNX/voices/af_heart.bin', "${kokoro}voices/af_heart.bin", 'd583ccff3cdca2f7fae535cb998ac07e9fcb90f09737b9a41fa2734ec44a8f0b', 2),
  @('onnx-community/Kokoro-82M-v1.0-ONNX/voices/af_bella.bin', "${kokoro}voices/af_bella.bin", 'f69d836209b78eb8c66e75e3cda491e26ea838a3674257e9d4e5703cbaf55c8b'),
  @('onnx-community/Kokoro-82M-v1.0-ONNX/voices/bf_emma.bin', "${kokoro}voices/bf_emma.bin", '669fe0647f9dd04fcab92f1439a40eeb4c8b4ab1f82e4996fe3d918ce4a63b73'),
  @('onnx-community/Kokoro-82M-v1.0-ONNX/voices/am_michael.bin', "${kokoro}voices/am_michael.bin", '1d1f21dd8da39c30705cd4c75d039d265e9bc4a2a93ed09bc9e1b1225eb95ba1')
)
$cpu = $env:PROCESSOR_ARCHITEW6432; if (-not $cpu) { $cpu = $env:PROCESSOR_ARCHITECTURE }
$arch = if ($cpu -eq 'ARM64') { 'arm64' } else { 'x64' }
$libs = @(   # package, a file that shows it is there, what Steady needs of it, and the size of the download in MB
  @('@mediapipe/tasks-vision', 'vision_bundle.mjs', @('package/vision_bundle.mjs', 'package/wasm', 'package/package.json', 'package/LICENSE', 'package/NOTICE'), 19),
  @('@huggingface/transformers', 'dist/transformers.min.js', @('package/dist/transformers.min.js', 'package/package.json', 'package/LICENSE'), 2),
  @('onnxruntime-web', 'dist/ort-wasm-simd-threaded.asyncify.wasm', @('package/dist/ort-wasm-*', 'package/package.json', 'package/README.md'), 33),
  @('onnxruntime-node', "bin/napi-v6/win32/$arch/onnxruntime_binding.node", @('package/dist', 'package/package.json', 'package/README.md', "package/bin/napi-v6/win32/$arch/onnxruntime.dll", "package/bin/napi-v6/win32/$arch/onnxruntime_binding.node"), 114),
  @('onnxruntime-common', 'dist/cjs/index.js', @('package/dist', 'package/package.json', 'package/README.md')),
  @('phonemizer', 'dist/phonemizer.js', @('package/dist', 'package/package.json', 'package/LICENSE', 'package/README.md'), 1)
)

$sys = "$env:SystemRoot\System32"
if (Test-Path "$env:SystemRoot\Sysnative") { $sys = "$env:SystemRoot\Sysnative" }
$curl = "$sys\curl.exe"; $tar = "$sys\tar.exe"

function Test-Print($file, $print) {   # is this the file it should be? A fingerprint is either sha512-(base64) or SHA-256 in hex
  $long = $print.StartsWith('sha512-'); $sha = if ($long) { [Security.Cryptography.SHA512]::Create() } else { [Security.Cryptography.SHA256]::Create() }
  $in = [IO.File]::OpenRead((Full $file)); try { $have = $sha.ComputeHash($in) } finally { $in.Dispose() }
  if ($long) { [Convert]::ToBase64String($have) -ceq $print.Substring(7) } else { [BitConverter]::ToString($have).Replace('-', '') -eq $print }
}
function Get-File($url, $file, $print) {   # download, check, and only then give it its name. A stopped download goes on where it was
  Make-Folder ([IO.Path]::GetDirectoryName($file)); $part = "$file.part"
  foreach ($try in 1, 2) {
    & $curl -fL --retry 3 --retry-delay 2 --connect-timeout 20 -C - --progress-bar -o $part $url
    $code = $LASTEXITCODE   # 22 and 33 also come when nothing was left to download
    if ($code -notin 0, 22, 33 -or -not (Has $part)) { throw "The download stopped (curl $code). Check your internet connection and open Steady.bat again. It goes on where it stopped." }
    if (Test-Print $part $print) { [IO.File]::Move((Full $part), (Full $file)); return }
    [IO.File]::Delete((Full $part))   # not the right file: start over, once
  }
  throw "This download is not the file it should be, so it was thrown away: $url"
}

function Is-Named($exe) { [Diagnostics.FileVersionInfo]::GetVersionInfo((Full $exe)).ProductName -eq 'Steady' }
function Set-Name($exe) {   # Electron's program carries its own name and icon. Windows shows them in the Start menu, the taskbar and the Task Manager
  try {
    if (-not (Has 'download/rcedit.exe')) { Get-File $rcedit[0] 'download/rcedit.exe' $rcedit[1] }
    & (Full 'download/rcedit.exe') $exe --set-icon 'app\icon.ico' --set-version-string ProductName Steady --set-version-string FileDescription Steady --set-version-string InternalName Steady --set-version-string OriginalFilename Steady.exe --set-version-string CompanyName Steady
  } catch { Write-Host '  Steady works, but Windows may call it Electron in some places.' }
}

try {
  $needWindow = -not ((Has 'runtime\Steady.exe') -and (Has 'runtime\version') -and ([IO.File]::ReadAllText((Full 'runtime\version')).Trim().TrimStart('v') -eq $electron))
  $needName = -not $needWindow -and -not (Is-Named 'runtime\Steady.exe')
  $needLibs = @($libs | Where-Object { -not (Has "node_modules/$($_[0])/$($_[1])") })
  $needModels = @($models | Where-Object { -not (Has "models/$($_[0])") })
  if (-not $needWindow -and -not $needName -and -not $needLibs.Count -and -not $needModels.Count) { exit 0 }
  if ($cpu -eq 'x86') { throw 'Steady needs a 64-bit Windows.' }
  if (-not (Test-Path $curl) -or -not (Test-Path $tar)) { throw 'Steady needs Windows 10 (version 1803) or later.' }

  Write-Host ''
  Write-Host '  Steady is getting ready. This happens only once.' -ForegroundColor Cyan
  Write-Host '  It downloads its larger parts now. After that Steady runs on this laptop alone, also without internet.'
  Write-Host ''
  Make-Folder 'download'

  if ($needWindow) {
    Write-Host '  The window (about 160 MB)'
    $zip = "download/electron-$electron-$arch.zip"
    if (-not (Has $zip)) { Get-File "https://github.com/electron/electron/releases/download/v$electron/electron-v$electron-win32-$arch.zip" $zip $zips[$arch] }
    Drop-Folder 'runtime.new'; Make-Folder 'runtime.new'
    & $tar -xf $zip -C 'runtime.new'; if ($LASTEXITCODE) { throw 'The window could not be unpacked. Is the disk full?' }
    [IO.File]::Move((Full 'runtime.new\electron.exe'), (Full 'runtime.new\Steady.exe'))
    Set-Name 'runtime.new\Steady.exe'
    [IO.File]::Delete((Full 'runtime.new\resources\default_app.asar'))
    Make-Folder 'runtime.new\resources\app'   # tells the window which program to run
    [IO.File]::WriteAllText((Full 'runtime.new\resources\app\package.json'), '{ "name": "steady", "version": "1.0.0", "type": "module", "main": "main.mjs" }')
    [IO.File]::WriteAllText((Full 'runtime.new\resources\app\main.mjs'), "import '../../../main.mjs';")
    Drop-Folder 'runtime.old'
    if (Has 'runtime') { try { [IO.Directory]::Move((Full 'runtime'), (Full 'runtime.old')) } catch { throw 'Steady is still open. Close it, then open Steady.bat again.' } }
    [IO.Directory]::Move((Full 'runtime.new'), (Full 'runtime')); Drop-Folder 'runtime.old'
  }
  if ($needName) {   # a program that is running can't be changed, but it can make room for a new one
    foreach ($f in 'runtime\Steady.new.exe', 'runtime\Steady.old.exe') { if (Has $f) { [IO.File]::Delete((Full $f)) } }
    [IO.File]::Copy((Full 'runtime\Steady.exe'), (Full 'runtime\Steady.new.exe')); Set-Name 'runtime\Steady.new.exe'
    if (Is-Named 'runtime\Steady.new.exe') {
      [IO.File]::Move((Full 'runtime\Steady.exe'), (Full 'runtime\Steady.old.exe')); [IO.File]::Move((Full 'runtime\Steady.new.exe'), (Full 'runtime\Steady.exe'))
      try { [IO.File]::Delete((Full 'runtime\Steady.old.exe')) } catch { }   # still running: the next setup removes it
    } else { [IO.File]::Delete((Full 'runtime\Steady.new.exe')) }
  }
  if ($needLibs.Count) {
    Write-Host "  The libraries for camera and voice (about $(Sum $needLibs) MB)"
    $lock = [IO.File]::ReadAllText((Full 'package-lock.json')).Replace('"": {', '"root": {') | ConvertFrom-Json
    foreach ($l in $needLibs) {
      $at = $lock.packages."node_modules/$($l[0])"; $tgz = 'download/' + ($at.resolved -split '/')[-1]
      if (-not (Has $tgz)) { Get-File $at.resolved $tgz $at.integrity }
      $to = "node_modules/$($l[0])"; Make-Folder $to
      & $tar -xzf $tgz -C $to --strip-components 1 $l[2]; if ($LASTEXITCODE) { throw "$($l[0]) could not be unpacked. Is the disk full?" }
    }
  }
  if ($needModels.Count) {
    Write-Host "  The AI models for camera and voice (about $(Sum $needModels) MB)"
    foreach ($m in $needModels) { Get-File $m[1] "models/$($m[0])" $m[2] }
  }
  Drop-Folder 'download'
  if (-not $env:STEADY_NO_OPEN) {
    if ($needWindow) { [Diagnostics.Process]::Start((Full 'runtime\Steady.exe'), '--shortcuts').WaitForExit() }
    Write-Host ''
    Write-Host '  Ready. From now on, open Steady from your desktop or the Start menu.' -ForegroundColor Green
    Start-Sleep 2
  }
  exit 0
} catch {
  Write-Host ''
  Write-Host "  $($_.Exception.Message)" -ForegroundColor Yellow
  Write-Host ''
  exit 1
}
