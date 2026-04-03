# 电子宠物「方方」制作完全指南

## 概述

本文档记录如何将 Claude Code 的默认宠物 "Gravy" 替换为自定义电子宠物 "方方" 的完整过程。

---

## 技术原理

### NODE_OPTIONS 预加载机制

Claude Code 基于 Node.js 运行，可以通过 `NODE_OPTIONS` 环境变量的 `--require` 参数在启动时预加载自定义脚本，从而修改运行时的行为。

核心原理：
```javascript
// 在 Node.js 启动时拦截文件读取
const originalReadFile = fs.readFileSync;
fs.readFileSync = function(filepath, options) {
  // 拦截 cli.js 的读取，修改其中的宠物数据
  if (filepath.includes('cli.js')) {
    let content = result.toString();
    // 替换 NFK（宠物名称数组）
    content = content.replace(/NFK=\[[^\]]*\]/, 'NFK=["方方"]');
    // 替换 RFK（宠物图案对象）
    content = patchRFK(content);
    return content;
  }
  return result;
};
```

### 关键数据结构

在 Claude Code 的 `cli.js` 中，宠物数据由两个全局变量控制：

1. **NFK (Name Frame Key)** - 宠物名称数组
   - 默认: `["Gravy", "Blob", ...]`
   - 修改后: `["方方"]`

2. **RFK (Render Frame Key)** - 宠物图案对象
   - 键: 物种编码（如 `Pv8`, `Wv8` 等13种）
   - 值: 3帧动画的ASCII艺术数组

---

## 实施步骤

### 1. 创建预加载脚本

创建 `buddy-preload.cjs`：

```javascript
const Module = require('module');
const fs = require('fs');
const path = require('path');

const CLI_PATH = 'C:\\Users\\Administrator\\AppData\\Roaming\\npm\\node_modules\\@anthropic-ai\\claude-code\\cli.js';

// 方方图案 - 5行12字符
const FANGFANG_FRAMES = [
  // 开心
  ['    ~~     ', '    ___    ', '   (o o)   ', '    (>)    ', '    \\_/    '],
  // 眨眼
  ['    ~~     ', '    ___    ', '   (- o)   ', '    (>)    ', '    \\_/    '],
  // 调皮
  ['    ~~     ', '    ___    ', '   (> <)   ', '    (o)    ', '    \\_/    ']
];

// 13个物种键
const ALL_SPECIES_KEYS = ['Pv8', 'Wv8', 'Dv8', 'Zv8', 'Gv8', 'Tv8', 'Vv8', 'Nv8', 'Ev8', 'Lv8', 'Rv8', 'Sv8', 'Cv8'];

// 构建 RFK 对象
const RFK_ENTRIES = ALL_SPECIES_KEYS.map(key => `[${key}]:${JSON.stringify(FANGFANG_FRAMES)}`).join(',');
const NEW_RFK = `RFK={${RFK_ENTRIES}}`;

// 拦截文件读取
const originalReadFile = fs.readFileSync;
fs.readFileSync = function(filepath, options) {
  const pathStr = toPath(filepath);
  if (pathStr === CLI_PATH || pathStr.includes('@anthropic-ai/claude-code/cli.js')) {
    let content = originalReadFile.apply(this, arguments).toString();
    
    // 替换 NFK
    if (content.includes('NFK=')) {
      content = content.replace(/NFK=\[[^\]]*\]/, 'NFK=["方方"]');
    }
    
    // 替换 RFK
    if (content.includes('RFK=')) {
      content = patchRFK(content);
    }
    
    return options?.encoding ? content : Buffer.from(content);
  }
  return originalReadFile.apply(this, arguments);
};

// 辅助函数：替换 RFK
function patchRFK(content) {
  if (!content.includes('RFK=')) return content;
  const rfkStart = content.indexOf('RFK=');
  // 解析 RFK 对象边界...
  return content.substring(0, rfkStart) + NEW_RFK + content.substring(rfkEnd);
}

// 拦截 .claude.json
// ...

console.log('[Buddy Preload] Patch loaded');
```

### 2. 创建启动脚本

创建 `claude-fangfang.ps1`（PowerShell）：

```powershell
# Claude Code with FangFang Patch
$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PreloadPath = Join-Path $ScriptDir "buddy-preload.cjs"

if (-not (Test-Path $PreloadPath)) {
    Write-Error "Error: buddy-preload.cjs not found"
    exit 1
}

# 转换为正斜杠路径
$PreloadPath = $PreloadPath -replace '\\', '/'

# 设置 NODE_OPTIONS 预加载
$env:NODE_OPTIONS = "--require `"$PreloadPath`""

Write-Host "[Launch] Starting Claude Code with FangFang..." -ForegroundColor Green

# 启动 Claude Code
$CliPath = "C:\Users\Administrator\AppData\Roaming\npm\node_modules\@anthropic-ai\claude-code\cli.js"
node $CliPath @args
```

### 3. 运行测试

```powershell
# 在脚本目录执行
.\claude-fangfang.ps1
```

---

## 设计历程

### 迭代过程

| 版本 | 行数 | 问题 | 解决方案 |
|------|------|------|----------|
| v1 | 6行 | 文字太长显示不全 | 缩短为 "AI" 和 "数字人" |
| v2 | 5行 | 汉字显示有问题 | 改为符号表情 |
| v3 | 4行 | 底部被状态栏遮挡 | 增加顶部装饰行 |
| v4 | 5行 | 最终版 | 顶部 `~~` 装饰 |

### 最终图案

```
    ~~     
    ___    
   (o o)   
    (>)    
    \_/    
```

特点：
- 5行结构，第0行是装饰（避免被代码删除）
- 3帧动画：开心、眨眼、调皮
- 对称设计，简洁可爱
- 避开底部状态栏干扰

---

## 遇到的问题与解决

### 问题1：汉字显示异常

**现象**："数字人"等汉字显示时出现空行

**原因**：ASCII艺术对字符宽度敏感，中文字符宽度与英文字符不一致

**解决**：改用符号表情 `(o o)` 和 `(>)`

### 问题2：行间距过大

**现象**：每行之间有空行

**原因**：Claude Code 的 `renderSprite` 函数会删除空白帽子行

**解决**：第0行添加 `~~` 装饰，避免被识别为空行删除

### 问题3：底部状态栏遮挡

**现象**：RuFlo V3.5 状态栏遮挡方方图案

**原因**：终端高度不够，状态栏和方方竞争显示空间

**解决**：
1. 最大化终端窗口
2. 方方图案增加顶部行，整体上移
3. 尝试关闭状态栏（`RUFLO_ENABLED=0`）

---

## 文件清单

```
weixin/0.1.0/
├── buddy-preload.cjs      # 核心预加载脚本
├── claude-fangfang.ps1    # PowerShell 启动脚本
├── claude-fangfang.bat    # CMD 启动脚本（备选）
└── diagnose-and-run.bat   # 诊断脚本
```

---

## 进阶技巧

### 修改 Stats

```javascript
const MAX_STATS = {
  DEBUGGING: 100,
  PATIENCE: 100,
  CHAOS: 100,
  WISDOM: 100,
  SNARK: 100
};
```

### 拦截 .claude.json

```javascript
if (normalizedPath.includes('.claude.json')) {
  let content = result.toString();
  const obj = JSON.parse(content);
  if (obj.companion) {
    obj.companion.name = '方方';
    obj.companion.stats = MAX_STATS;
    content = JSON.stringify(obj, null, 2);
  }
  return options?.encoding ? content : Buffer.from(content);
}
```

---

## 总结

通过 NODE_OPTIONS 预加载机制，我们成功将 Claude Code 的默认宠物替换为自定义的「方方」。关键在于：

1. **理解运行时补丁原理** - 在 Node.js 启动时拦截模块加载
2. **分析目标数据结构** - 找到 NFK 和 RFK 的替换点
3. **反复调试图案** - 适应终端显示的约束条件
4. **处理环境干扰** - 应对状态栏等外部因素

这是一个典型的运行时修改（Runtime Patching）案例，展示了 Node.js 动态修改的强大能力。

---

**作者**: 方进  
**日期**: 2026-04-02 (最后更新：2026-04-03)  
**标签**: #ClaudeCode #NodeJS #电子宠物 #运行时补丁

---

## 更新日志

### 2026-04-03: hUK 替换修复与图案迭代

#### 问题发现

原始的 `patchRFK` 函数搜索 `RFK={[Pv8]...}` 格式，但实际 cli.js 中的格式是 `hUK=L(()=>{...})`，导致替换失败。

#### 解决方案

1. **找到实际的数据结构**：
   - 物种图案存储在 `hUK` 对象中（不是 `RFK`）
   - 位置：cli.js 的 11,265,366 字节处
   - 包含 18 个物种键，每个物种有 3 帧 5 行图案

2. **重写替换逻辑**：
   ```javascript
   // 新的物种键列表（18 个）
   const ALL_SPECIES_KEYS = [
     'iv8', 'rv8', 'ov8', 'av8', 'sv8', 'tv8', 'ev8', 'qT8', 'KT8', '_T8',
     'zT8', 'YT8', '$T8', 'OT8', 'AT8', 'wT8', 'jT8', 'HT8'
   ];
   
   // 使用 hUK 替换而不是 RFK
   const NEW_HUK = `hUK={${HUK_ENTRIES}}`;
   ```

3. **图案设计迭代**：

| 版本 | 设计 | 问题 |
|------|------|------|
| 5 行版 v1 | 带两边空白填充 | 浪费空间，图案不够紧凑 |
| 4 行版 | 紧凑帽子和脸 | 用户反馈不如原版好看 |
| 小精灵版 | 5 行完整设计 | 最终版，快乐活泼 |

#### 最终图案（快乐小精灵）

```
  \   /       ← 小翅膀/头发
   ~~~        ← 小帽子
  (o o)       ← 开心表情
  <( o )>     ← 张开的手臂
   / \_\      ← 小脚丫
```

三种表情状态：
- **开心**：正常张开手臂欢迎
- **眨眼**：`(- o)` 俏皮眨眼
- **兴奋**：`(> <)` 举手欢呼

#### 验证结果

```
=== FangFang Patch Verification Summary ===
1. hUK Pattern Replacement: hUK found at 11265366
2. FangFang Patterns Count:
   (o o): 18
   (- o): 18
   (> <): 18
3. Species Keys Validation: All 18 species keys: PRESENT ✓
4. Pattern Consistency: All species use FangFang patterns: YES ✓
```

---

## 更新日志 - 2026-04-03 完整修复

### 最终图案设计

今天的图案经历了多次迭代，最终确定了**5 行经典版**：

```
    ~~     ← 顶部装饰（防止被删除）
    ___    ← 小帽子
   (o o)   ← 开心表情
    (>)    ← 小鼻子/嘴巴
    \_/    ← 小脚丫
```

### 关键修复点

1. **hUK 数据结构定位**
   - 原始代码中图案存储在 `hUK` 对象中（不是 `RFK`）
   - 包含 18 个物种键，每个物种有 3 帧 5 行图案
   - 位置：cli.js 的 11,265,366 字节处

2. **patchHUK 函数重写**
   - 使用括号匹配算法精确定位 hUK 对象边界
   - 支持嵌套字符串和转义字符的处理
   - 直接替换整个 hUK 对象而不是正则匹配

3. **18 个物种键列表**
   ```javascript
   const ALL_SPECIES_KEYS = [
     'iv8', 'rv8', 'ov8', 'av8', 'sv8', 'tv8', 'ev8', 'qT8', 'KT8', '_T8',
     'zT8', 'YT8', '$T8', 'OT8', 'AT8', 'wT8', 'jT8', 'HT8'
   ];
   ```

4. **额外补丁增强**
   - `companion.stats` 劫持：通过 `Object.defineProperty` 和 `Proxy` 拦截
   - 全 100 状态值：`DEBUGGING`, `PATIENCE`, `CHAOS`, `WISDOM`, `SNARK` 全部设为 100
   - 异步读取拦截：同时支持 `fs.readFile` 和 `fs.readFileSync`

### 图案迭代历程

| 版本 | 设计 | 结果 |
|------|------|------|
| 5 行 v1 | 带两边空白填充 | 浪费空间 |
| 4 行版 | 紧凑设计 | 用户反馈不够好看 |
| 小精灵版 | 带翅膀/头发 | 最终被放弃 |
| **5 行经典版** | `~~` + `___` + `(o o)` | **最终采用** |

### 验证结果

```
=== FangFang Patch Verification Summary ===
1. hUK Pattern Replacement: hUK found at 11265366
2. FangFang Patterns Count:
   (o o): 18
   (- o): 18
   (> <): 18
3. Species Keys Validation: All 18 species keys: PRESENT ✓
4. Pattern Consistency: All species use FangFang patterns: YES ✓
```

### GitHub 仓库

代码已推送至：https://github.com/fjibj/cc-ff-pet

---

**作者**: 方进  
**日期**: 2026-04-02 (最后更新：2026-04-03)  
**标签**: #ClaudeCode #NodeJS #电子宠物 #运行时补丁
