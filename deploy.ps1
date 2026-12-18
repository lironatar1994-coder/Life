param([string]$Message='Release Life')
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
function Assert-Success($step) { if ($LASTEXITCODE -ne 0) {throw "$step failed ($LASTEXITCODE)"} }
$server='root@vee-app.co.il'
if (!(Test-Path .git) -or (git branch --show-current) -ne 'main') {throw 'Run from Life main'}
if ((git remote get-url --push origin) -ne 'https://github.com/lironatar1994-coder/Life.git') {throw 'Wrong remote'}
npm.cmd test
Assert-Success 'Server tests'
npm.cmd run build
Assert-Success 'Build'
npm.cmd run test:ui
Assert-Success 'Browser tests'
git add -- AGENTS.md .gitattributes .gitignore deploy.ps1 deploy README.md Open-Ketzev.cmd dev.mjs index.html model.ts package*.json public server src tests tsconfig.json
Assert-Success 'Stage release'
git diff --cached --quiet
if ($LASTEXITCODE -eq 1) {git commit -m $Message; Assert-Success 'Commit'}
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
ssh -o BatchMode=yes $server "cd $remote && tar xf source.tar && tar xzf web.tgz && bash deploy/install.sh"
Assert-Success 'Install'
$live=Invoke-RestMethod "https://lawebs.co.il/life/revision.txt?v=$id"
if ($live.Trim() -ne $sha) {throw 'Live revision mismatch'}
Write-Host "Published $sha https://lawebs.co.il/life/"
