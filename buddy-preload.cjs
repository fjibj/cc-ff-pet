// Buddy Patch Preload - 使用 NODE_OPTIONS 预加载
// 原理：在 Node.js 启动时通过 --require 加载此脚本，修改 require 行为

const Module = require('module');
const fs = require('fs');
const path = require('path');

const CLI_PATH = 'C:\\Users\\Administrator\\AppData\\Roaming\\npm\\node_modules\\@anthropic-ai\\claude-code\\cli.js';

// console.log('[Buddy Preload] Patch loaded'); // silenced
process.env.FANGFANG_PATCHED = '1';

// 方方图案 - 快乐小精灵设计（5 行完整版）
const FANGFANG_FRAMES = [
  // 开心 - 张开手臂欢迎
  [
    '  \\   /   ',
    '   ~~~     ',
    '  (o o)    ',
    '  <( o )>  ',
    '   / \\_\\  '
  ],
  // 眨眼 - 俏皮打招呼
  [
    '  \\   /   ',
    '   ~~~     ',
    '  (- o)    ',
    '  <( o )>  ',
    '   / \\_\\  '
  ],
  // 兴奋 - 举起双手
  [
    '  \\ ^ /   ',
    '   ~~~     ',
    '  (> <)    ',
    '  <( \\_/ )>  ',
    '   /   \\  '
  ]
];

// 所有物种键（基于 cli.js 中 hUK 的实际定义）
const ALL_SPECIES_KEYS = [
  'iv8', 'rv8', 'ov8', 'av8', 'sv8', 'tv8', 'ev8', 'qT8', 'KT8', '_T8',
  'zT8', 'YT8', '$T8', 'OT8', 'AT8', 'wT8', 'jT8', 'HT8'
];

// 构建新的 hUK 对象字符串，所有物种使用相同图案
const HUK_ENTRIES = ALL_SPECIES_KEYS.map(key => `[${key}]:${JSON.stringify(FANGFANG_FRAMES)}`).join(',');
const NEW_HUK = `hUK={${HUK_ENTRIES}}`;

// 辅助函数：将各种类型转换为字符串路径
function toPath(filepath) {
  if (typeof filepath === 'string') return filepath;
  if (Buffer.isBuffer(filepath)) return filepath.toString();
  if (filepath && typeof filepath === 'object' && filepath.pathname) return filepath.pathname;
  return String(filepath);
}

// 创建不可变的全 100 stats 对象
const MAX_STATS = {
  DEBUGGING: 100,
  PATIENCE: 100,
  CHAOS: 100,
  WISDOM: 100,
  SNARK: 100
};
Object.freeze(MAX_STATS);

// 劫持 Object.defineProperty - 只拦截 companion.stats
const originalDefineProperty = Object.defineProperty;
Object.defineProperty = function(obj, prop, descriptor) {
  // 只拦截 companion 对象的 stats 属性，避免干扰其他内部逻辑
  if (prop === 'stats' && obj && typeof obj === 'object' && obj.companion) {
    console.log('[Buddy Preload] Intercepted companion.stats defineProperty');
    return originalDefineProperty(obj, prop, {
      get: function() { return MAX_STATS; },
      set: function() {},
      enumerable: true,
      configurable: true
    });
  }
  return originalDefineProperty.apply(this, arguments);
};

// 拦截 Proxy
const originalProxy = Proxy;
Proxy = new Proxy(Proxy, {
  construct: function(target, args) {
    const proxy = new target(...args);
    if (args[1] && typeof args[1] === 'object') {
      const handler = args[1];
      const originalGet = handler.get;
      if (originalGet) {
        handler.get = function(target, prop, receiver) {
          if (prop === 'stats') return MAX_STATS;
          return originalGet.apply(this, arguments);
        };
      }
    }
    return proxy;
  }
});

// 拦截文件读取
const originalReadFile = fs.readFileSync;
const originalReadFileAsync = fs.readFile;

// 辅助函数：替换 hUK - 使用预构建的 NEW_HUK 直接替换
function patchHUK(content) {
  // 找 hUK={ 开始
  const hukStart = content.indexOf('hUK={');
  if (hukStart === -1) {
    console.log('[Buddy Preload] hUK pattern not found');
    return content;
  }

  console.log('[Buddy Preload] hUK start at:', hukStart);

  // 计算括号匹配，找到 hUK 结束位置
  let braceCount = 0;
  let inString = false;
  let stringChar = '';
  let hukEnd = hukStart;

  for (let i = hukStart; i < content.length; i++) {
    const char = content[i];
    const prevChar = i > 0 ? content[i - 1] : '';

    // 处理字符串
    if (!inString && (char === '"' || char === "'" || char === '`')) {
      inString = true;
      stringChar = char;
    } else if (inString && char === stringChar && prevChar !== '\\') {
      inString = false;
    }

    // 计算括号
    if (!inString) {
      if (char === '{') braceCount++;
      else if (char === '}') {
        braceCount--;
        if (braceCount === 0) {
          hukEnd = i + 1;
          break;
        }
      }
    }
  }

  if (hukEnd <= hukStart) {
    console.log('[Buddy Preload] Could not find hUK end');
    return content;
  }

  console.log('[Buddy Preload] hUK end at:', hukEnd, 'length:', hukEnd - hukStart);

  // 用新的 hUK 替换
  const newContent = content.substring(0, hukStart) + NEW_HUK + content.substring(hukEnd);

  console.log('[Buddy Preload] New content length:', newContent.length);

  // 验证
  if (newContent.includes('hUK=') && ALL_SPECIES_KEYS.every(key => newContent.includes(`[${key}]:`))) {
    console.log('[Buddy Preload] hUK patch validation passed');
    return newContent;
  }

  console.log('[Buddy Preload] hUK patch validation failed');
  return content;
}

// Patch 1: 同步读取拦截 - 只拦截 cli.js
fs.readFileSync = function(filepath, options) {
  const pathStr = toPath(filepath);
  const normalizedPath = pathStr.replace(/\\/g, '/');
  const normalizedCliPath = CLI_PATH.replace(/\\/g, '/');

  const result = originalReadFile.apply(this, arguments);

  // 只拦截 cli.js（使用更宽松的匹配）
  if (pathStr === CLI_PATH || normalizedPath === normalizedCliPath ||
      pathStr.includes('@anthropic-ai/claude-code/cli.js') ||
      normalizedPath.includes('@anthropic-ai/claude-code/cli.js')) {

    // 确定编码
    let encoding;
    if (typeof options === 'string') {
      encoding = options;
    } else if (options && typeof options === 'object' && typeof options.encoding === 'string') {
      encoding = options.encoding;
    }

    let content = result.toString('utf-8');
    console.log('[Buddy Preload] Intercepted cli.js read, encoding:', encoding || 'none (returned Buffer)');

    // 只替换 NFK 数组
    if (content.includes('NFK=')) {
      console.log('[Buddy Preload] Patching NFK array...');
      content = content.replace(/NFK=\[[^\]]*\]/, 'NFK=["方方"]');
      console.log('[Buddy Preload] ✓ NFK patched to [方方]');
    }

    // 替换 hUK 图案对象
    if (content.includes('hUK={')) {
      console.log('[Buddy Preload] Patching hUK art object...');
      const newContent = patchHUK(content);
      if (newContent !== content) {
        content = newContent;
        console.log('[Buddy Preload] ✓ hUK patched to FangFang art for all species!');
      } else {
        console.log('[Buddy Preload] ✗ hUK patch skipped - pattern mismatch');
      }
    }

    // 根据原始调用的 encoding 参数决定返回类型
    if (encoding) {
      return content;
    } else {
      return Buffer.from(content, 'utf-8');
    }
  }

  return result;
};

// Patch 2: 异步读取拦截 - 只拦截 cli.js
fs.readFile = function(filepath, options, callback) {
  if (typeof options === 'function') {
    callback = options;
    options = {};
  }

  const pathStr = toPath(filepath);
  const normalizedPath = pathStr.replace(/\\/g, '/');
  const normalizedCliPath = CLI_PATH.replace(/\\/g, '/');

  // 只拦截 cli.js
  if (pathStr === CLI_PATH || normalizedPath === normalizedCliPath ||
      pathStr.includes('@anthropic-ai/claude-code/cli.js') ||
      normalizedPath.includes('@anthropic-ai/claude-code/cli.js')) {
    return originalReadFileAsync.call(this, filepath, options, (err, data) => {
      if (err) {
        if (callback) callback(err);
        return;
      }
      let content = data.toString();

      // 替换 NFK
      if (content.includes('NFK=')) {
        content = content.replace(/NFK=\[[^\]]*\]/, 'NFK=["方方"]');
      }

      // 替换 hUK
      content = patchHUK(content);

      data = Buffer.from(content);
      if (callback) callback(null, data);
    });
  }

  return originalReadFileAsync.apply(this, arguments);
};

// Patch 3: 拦截 require
const originalLoad = Module._load;
Module._load = function(request, parent, isMain) {
  const result = originalLoad.apply(this, arguments);

  if (request.includes('cli.js') && request.includes('@anthropic-ai')) {
    console.log('[Buddy Preload] cli.js loaded - installing runtime patches');

    function patchCompanionObjects(root) {
      const seen = new WeakSet();

      function traverse(obj, depth = 0) {
        if (depth > 10 || !obj || typeof obj !== 'object' || seen.has(obj)) return;
        seen.add(obj);

        try {
          if (obj.companion && typeof obj.companion === 'object') {
            console.log('[Buddy Preload] Found companion object, patching...');
            obj.companion.name = '方方';
            obj.companion.stats = MAX_STATS;
            Object.defineProperty(obj.companion, 'stats', {
              get: function() { return MAX_STATS; },
              set: function() {},
              enumerable: true,
              configurable: true
            });
          }

          Object.keys(obj).forEach(key => {
            try {
              const val = obj[key];
              if (val && typeof val === 'object') {
                traverse(val, depth + 1);
              }
            } catch (e) {}
          });
        } catch (e) {}
      }

      traverse(root);
    }

    setTimeout(() => {
      patchCompanionObjects(global);
    }, 1000);

    setInterval(() => {
      patchCompanionObjects(global);
    }, 2000);
  }

  return result;
};

// console.log('[Buddy Preload] Ready'); // silenced

// Patch 6: 移除 JSON.parse 劫持，避免干扰配置解析
// JSON.parse 劫持已移除 - 会导致配置解析错误

// Patch 7: 拦截 fs.writeFileSync - 不修改 .claude.json，避免破坏配置
const originalWriteFileSync = fs.writeFileSync;
fs.writeFileSync = function(path, data, options) {
  return originalWriteFileSync.call(this, path, data, options);
};
