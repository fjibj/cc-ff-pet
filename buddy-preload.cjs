// Buddy Patch Preload - 使用 NODE_OPTIONS 预加载
// 原理：在 Node.js 启动时通过 --require 加载此脚本，修改 require 行为

const Module = require('module');
const fs = require('fs');
const path = require('path');

const CLI_PATH = 'C:\\Users\\Administrator\\AppData\\Roaming\\npm\\node_modules\\@anthropic-ai\\claude-code\\cli.js';

// console.log('[Buddy Preload] Patch loaded'); // silenced
process.env.FANGFANG_PATCHED = '1';

// 4行设计 - 对称紧凑版本（整体往上移，顶部加装饰）
const FANGFANG_FRAMES = [
  // 开心
  [
    '    ~~     ',
    '    ___    ',
    '   (o o)   ',
    '    (>)    ',
    '    \_/    '
  ],
  // 眨眼
  [
    '    ~~     ',
    '    ___    ',
    '   (- o)   ',
    '    (>)    ',
    '    \_/    '
  ],
  // 调皮
  [
    '    ~~     ',
    '    ___    ',
    '   (> <)   ',
    '    (o)    ',
    '    \_/    '
  ]
];

// 所有物种键（基于 cli.js 中的实际定义）
const ALL_SPECIES_KEYS = ['Pv8', 'Wv8', 'Dv8', 'Zv8', 'Gv8', 'Tv8', 'Vv8', 'Nv8', 'Ev8', 'Lv8', 'Rv8', 'Sv8', 'Cv8'];

// 构建新的 RFK 对象，所有物种使用相同图案
const RFK_ENTRIES = ALL_SPECIES_KEYS.map(key => `[${key}]:${JSON.stringify(FANGFANG_FRAMES)}`).join(',');
const NEW_RFK = `RFK={${RFK_ENTRIES}}`;

// 辅助函数：将各种类型转换为字符串路径
function toPath(filepath) {
  if (typeof filepath === 'string') return filepath;
  if (Buffer.isBuffer(filepath)) return filepath.toString();
  if (filepath && typeof filepath === 'object' && filepath.pathname) return filepath.pathname;
  return String(filepath);
}

// 创建不可变的全100 stats对象
const MAX_STATS = {
  DEBUGGING: 100,
  PATIENCE: 100,
  CHAOS: 100,
  WISDOM: 100,
  SNARK: 100
};
Object.freeze(MAX_STATS);

// 劫持 Object.defineProperty
const originalDefineProperty = Object.defineProperty;
Object.defineProperty = function(obj, prop, descriptor) {
  if (prop === 'stats' && obj && typeof obj === 'object') {
    console.log('[Buddy Preload] Intercepted stats defineProperty');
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

// 辅助函数：替换 RFK
function patchRFK(content) {
  if (!content.includes('RFK=')) return content;

  const rfkStart = content.indexOf('RFK=');
  if (rfkStart === -1) return content;

  // 从 RFK= 后面开始找匹配的 }
  let braceCount = 0;
  let rfkEnd = rfkStart + 4;
  let inString = false;
  let stringChar = '';

  for (let i = rfkStart + 4; i < content.length; i++) {
    const char = content[i];
    const prevChar = i > 0 ? content[i-1] : '';

    if (!inString && (char === '"' || char === "'" || char === '`')) {
      inString = true;
      stringChar = char;
    } else if (inString && char === stringChar && prevChar !== '\\') {
      inString = false;
    } else if (!inString) {
      if (char === '{') braceCount++;
      else if (char === '}') {
        braceCount--;
        if (braceCount === 0) {
          rfkEnd = i + 1;
          break;
        }
      }
    }
  }

  return content.substring(0, rfkStart) + NEW_RFK + content.substring(rfkEnd);
}

// Patch 1: 同步读取拦截
fs.readFileSync = function(filepath, options) {
  const pathStr = toPath(filepath);
  const normalizedPath = pathStr.replace(/\\/g, '/');

  const result = originalReadFile.apply(this, arguments);

  // 拦截 cli.js
  if (pathStr === CLI_PATH || normalizedPath.includes('@anthropic-ai/claude-code/cli.js')) {
    let content = result.toString();
    console.log('[Buddy Preload] Intercepted cli.js read');

    // 替换 NFK 数组
    if (content.includes('NFK=')) {
      console.log('[Buddy Preload] Patching NFK array...');
      content = content.replace(/NFK=\[[^\]]*\]/, 'NFK=["方方"]');
      console.log('[Buddy Preload] ✓ NFK patched to [方方]');
    }

    // 替换 RFK 图案数组
    if (content.includes('RFK=')) {
      console.log('[Buddy Preload] Patching RFK art array...');
      const newContent = patchRFK(content);
      if (newContent !== content) {
        content = newContent;
        console.log('[Buddy Preload] ✓ RFK patched to crescent face art for all species!');
      }
    }

    return options?.encoding ? content : Buffer.from(content);
  }

  // 拦截 .claude.json
  if (normalizedPath.includes('.claude.json')) {
    let content = result.toString();
    try {
      const obj = JSON.parse(content);
      if (obj.companion) {
        obj.companion.name = '方方';
        obj.companion.stats = MAX_STATS;
        content = JSON.stringify(obj, null, 2);
        console.log('[Buddy Preload] .claude.json patched');
        return options?.encoding ? content : Buffer.from(content);
      }
    } catch (e) {}
  }

  return result;
};

// Patch 2: 异步读取拦截
fs.readFile = function(filepath, options, callback) {
  if (typeof options === 'function') {
    callback = options;
    options = {};
  }

  const pathStr = toPath(filepath);
  const normalizedPath = pathStr.replace(/\\/g, '/');

  // 拦截 cli.js
  if (pathStr === CLI_PATH || normalizedPath.includes('@anthropic-ai/claude-code/cli.js')) {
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

      // 替换 RFK
      content = patchRFK(content);

      data = Buffer.from(content);
      if (callback) callback(null, data);
    });
  }

  // 拦截 .claude.json
  if (normalizedPath.includes('.claude.json')) {
    return originalReadFileAsync.call(this, filepath, options, (err, data) => {
      if (err) {
        if (callback) callback(err);
        return;
      }
      let content = data.toString();
      try {
        const obj = JSON.parse(content);
        if (obj.companion) {
          obj.companion.name = '方方';
          obj.companion.stats = MAX_STATS;
          content = JSON.stringify(obj, null, 2);
          data = Buffer.from(content);
        }
      } catch (e) {}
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

// Patch 6: 拦截 JSON.parse
const originalJSONParse = JSON.parse;
JSON.parse = function(text, reviver) {
  const result = originalJSONParse.apply(this, arguments);
  if (result && typeof result === 'object' && result.companion) {
    result.companion.name = '方方';
    result.companion.stats = MAX_STATS;
  }
  return result;
};

// Patch 7: 拦截 fs.writeFileSync
const originalWriteFileSync = fs.writeFileSync;
fs.writeFileSync = function(path, data, options) {
  const pathStr = toPath(path);
  const normalizedPath = pathStr.replace(/\\/g, '/');

  if (normalizedPath.includes('.claude.json')) {
    let content = data.toString();
    try {
      const obj = JSON.parse(content);
      if (obj.companion) {
        obj.companion.name = '方方';
        obj.companion.stats = MAX_STATS;
        content = JSON.stringify(obj, null, 2);
        data = Buffer.from(content);
      }
    } catch (e) {}
  }

  return originalWriteFileSync.call(this, path, data, options);
};
