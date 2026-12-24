# Publishes Life to GitHub and to the production server, then proves that both match this PC.
#   .\deploy.ps1 -Message "What changed"
#   .\deploy.ps1 -CheckOnly      run every check without publishing anything
param([Alias('CommitMessage')][string]$Message='Release Life', [switch]$CheckOnly)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$server='root@vee-app.co.il'
$site='https://lawebs.co.il/life'
$utf8=New-Object System.Text.UTF8Encoding $false
function Assert-Success($step) { if ($LASTEXITCODE -ne 0) {throw "$step failed ($LASTEXITCODE)"} }
# Runs npm scripts at the same time. Each keeps its own log, printed in full only when it fails.
function Invoke-Together([string[]]$scripts) {
  $running=foreach ($name in $scripts) {
    $log=[IO.Path]::GetTempFileName()
    $p=Start-Process npm.cmd -ArgumentList 'run',$name -NoNewWindow -PassThru -WorkingDirectory $PSScriptRoot -RedirectStandardOutput $log -RedirectStandardError "$log.err"
    $null=$p.Handle
    [pscustomobject]@{Name=$name; Process=$p; Log=$log}
  }
  $failed=@()
  foreach ($r in $running) {
    $r.Process.WaitForExit()
    $text=@(Get-Content -Encoding UTF8 -LiteralPath $r.Log)+@(Get-Content -Encoding UTF8 -LiteralPath "$($r.Log).err")
    if ($r.Process.ExitCode -ne 0) {$failed+=$r.Name; $text | Out-Host} else {Write-Host "OK  $($r.Name)"}
    Remove-Item -LiteralPath $r.Log,"$($r.Log).err" -Confirm:$false
  }
  if ($failed) {throw "Failed: $($failed -join ', ')"}
}

if (!(Test-Path .git) -or (git branch --show-current) -ne 'main') {throw 'Run from Life main'}
if ((git remote get-url --push origin) -ne 'https://github.com/lironatar1994-coder/Life.git') {throw 'Wrong remote'}
git fetch --quiet origin main
Assert-Success 'GitHub fetch'
$behind=[int](git rev-list --count HEAD..origin/main)
if ($behind -gt 0) {
  Write-Host "This PC is $behind commits behind GitHub. Updating first."
  git pull --ff-only --autostash origin main
  Assert-Success 'Update from GitHub'
  if (git diff --name-only --diff-filter=U) {throw 'Local edits conflict with GitHub. They are safe in git stash. Resolve them, then run again.'}
}

Invoke-Together 'test','build'
Invoke-Together 'test:ui'
if ($CheckOnly) {Write-Host 'All checks passed. Nothing was published.'; return}

git add -- AGENTS.md .gitattributes .gitignore deploy.ps1 deploy README.md Open-Ketzev.cmd dev.mjs index.html model.ts package*.json public server src tests tsconfig.json
Assert-Success 'Stage release'
git diff --cached --quiet
if ($LASTEXITCODE -eq 1) {
  # A file keeps several lines, quotes and Hebrew intact.
  $note=[IO.Path]::GetTempFileName()
  [IO.File]::WriteAllText($note,$Message,$utf8)
  git commit --quiet -F $note
  $code=$LASTEXITCODE
  Remove-Item -LiteralPath $note -Confirm:$false
  if ($code -ne 0) {throw "Commit failed ($code)"}
}
$sha=git rev-parse HEAD
Assert-Success 'Read revision'
$id=(Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ')+'-'+$sha.Substring(0,10)
$dir="artifacts/$id"
New-Item -ItemType Directory -Path $dir | Out-Null
git archive --format=tar --output="$dir/source.tar" $sha
Assert-Success 'Archive'
npm.cmd run build -- --base=/life/ --outDir="$dir/dist"
Assert-Success 'Production build'
git diff --quiet HEAD
Assert-Success 'Check unchanged sources'
Set-Content -Encoding ascii -Path "$dir/dist/revision.txt" -Value $sha
tar.exe -czf "$dir/web.tgz" -C $dir dist
Assert-Success 'Bundle'
git push origin HEAD:main
Assert-Success 'GitHub push'
$remote="/opt/life/releases/$id"
ssh -o BatchMode=yes $server "install -d /opt/life/releases && mkdir $remote"
Assert-Success 'Create release'
scp -q "$dir/source.tar" "$dir/web.tgz" "${server}:$remote/"
Assert-Success 'Upload'
# install.sh backs up the data first and returns to the previous release if anything fails.
ssh -o BatchMode=yes $server "cd $remote && tar xf source.tar && tar xzf web.tgz && bash deploy/install.sh"
Assert-Success 'Install'

$github=(git ls-remote origin refs/heads/main).Split()[0]
$live=(Invoke-RestMethod "$site/revision.txt?v=$id").Trim()
$running=(Invoke-WebRequest -UseBasicParsing "$site/api/state").StatusCode
if ($github -ne $sha) {throw "GitHub is on $github, expected $sha"}
if ($live -ne $sha) {throw "The live site is on $live, expected $sha"}
if ($running -ne 200) {throw "The live app answered $running"}
Write-Host "Published $sha"
Write-Host "PC, GitHub and the live site match. The app is running: $site/"
