$ErrorActionPreference = 'Stop'
$projectDir = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectDir
$runtime = Join-Path $projectDir 'work/local-ai/runtime/ollama.exe'
if (-not (Test-Path -LiteralPath $runtime)) { throw 'Local AI runtime is missing. Complete the Ollama download first.' }
$env:OLLAMA_HOST = '127.0.0.1:11434'
$env:OLLAMA_MODELS = Join-Path $projectDir 'work/local-ai/models'
$env:OLLAMA_NO_CLOUD = '1'
$env:OLLAMA_NUM_PARALLEL = '1'
$env:AI_PROVIDER = 'ollama'
$env:OLLAMA_MODEL = 'gemma3:4b'
try { Invoke-RestMethod 'http://127.0.0.1:11434/api/version' | Out-Null }
catch { Start-Process -FilePath $runtime -ArgumentList 'serve' -WindowStyle Hidden }
Write-Host 'Starting BioUniverse in free local AI mode at http://localhost:3000'
npm run dev:next -- --hostname 127.0.0.1
