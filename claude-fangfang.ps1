# Claude Code with FangFang Patch - PowerShell Version
# 用法: .\claude-fangfang.ps1

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PreloadPath = Join-Path $ScriptDir "buddy-preload.cjs"

if (-not (Test-Path $PreloadPath)) {
    Write-Error "Error: buddy-preload.cjs not found in $ScriptDir"
    exit 1
}

# 转换为正斜杠路径
$PreloadPath = $PreloadPath -replace '\\', '/'

# 关闭 RuFlo 状态栏
$env:RUFLO_ENABLED = "0"
Write-Host "[Launch] RuFlo status bar disabled" -ForegroundColor Yellow

# 设置环境变量
$env:NODE_OPTIONS = "--require `"$PreloadPath`""

Write-Host "[Launch] NODE_OPTIONS=$env:NODE_OPTIONS" -ForegroundColor Cyan
Write-Host "[Launch] Starting Claude Code with FangFang patch..." -ForegroundColor Green

# 启动 Claude Code
$CliPath = "C:\Users\Administrator\AppData\Roaming\npm\node_modules\@anthropic-ai\claude-code\cli.js"
node $CliPath @args
