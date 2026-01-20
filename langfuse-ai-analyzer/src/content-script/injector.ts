// ========================================
// КОНФИГУРАЦИЯ (ИЗМЕНИТЕ ЗДЕСЬ)
// ========================================

// 🔧 Показывать консоль с логами?
// true  = консоль показывается (для отладки)
// false = консоль НЕ показывается (для продакшена)
const SHOW_DEBUG_CONSOLE = false; // ← МЕНЯЙТЕ ЭТУ СТРОКУ

console.log(`🔧 AI-Analyzer: Debug console ${SHOW_DEBUG_CONSOLE ? 'ENABLED' : 'DISABLED'}`);

// ========================================
// САМЫЙ ПЕРВЫЙ ЛОГ
// ========================================

console.log("🔴 AI-Analyzer: INJECTOR.TS EXECUTING!");
console.log("🔴 Time:", new Date().toISOString());
console.log("🔴 URL:", window.location.href);

// ========================================
// ЗАЩИТА ОТ ДВОЙНОГО ЗАПУСКА
// ========================================

if ((window as any).__AI_ANALYZER_LOADED__) {
  console.log('🟡 AI-Analyzer: Already loaded, skipping initialization');
  throw new Error('AI-Analyzer already loaded');
}

(window as any).__AI_ANALYZER_LOADED__ = true;

console.log("🟢 AI-Analyzer: SCRIPT LOADED");

// ========================================
// ЛОГГЕР
// ========================================

const logBuffer: Array<{msg: string, type: string, time: string}> = [];

const log = (msg: string, type: string = 'info') => {
  const time = new Date().toLocaleTimeString();
  const entry = { msg, type, time };
  
  logBuffer.push(entry);
  
  const consoleMethod = type === 'error' ? 'error' : type === 'warn' ? 'warn' : 'log';
  console[consoleMethod](`AI-Analyzer: ${msg}`);
  
  // Обновляем визуальную консоль только если она включена
  if (SHOW_DEBUG_CONSOLE) {
    const content = document.getElementById('log-content');
    if (content) {
      const colors: Record<string, string> = {
        info: '#0f0',
        success: '#0ff',
        error: '#f00',
        warn: '#ff0'
      };
      const line = document.createElement('div');
      line.style.cssText = `color: ${colors[type]}; margin-bottom: 4px;`;
      line.textContent = `[${time}] ${msg}`;
      content.appendChild(line);
      content.scrollTop = content.scrollHeight;
    }
  }
};

log('Script loaded!', 'success');
log(`Debug console: ${SHOW_DEBUG_CONSOLE ? 'ENABLED' : 'DISABLED'}`, 'info');

// ========================================
// СОЗДАНИЕ DOM ЛОГГЕРА (ТОЛЬКО ЕСЛИ ВКЛЮЧЕНО)
// ========================================

const createLoggerDOM = () => {
  // Если консоль выключена - не создаем
  if (!SHOW_DEBUG_CONSOLE) {
    console.log('🔇 AI-Analyzer: Debug console disabled, skipping UI creation');
    return;
  }
  
  log('Creating logger DOM element...', 'info');
  
  if (!document.body) {
    setTimeout(createLoggerDOM, 50);
    return;
  }
  
  const existing = document.getElementById('ai-analyzer-log');
  if (existing) {
    existing.remove();
  }
  
  const container = document.createElement('div');
  container.id = 'ai-analyzer-log';
  container.style.cssText = `
    position: fixed;
    bottom: 20px;
    left: 20px;
    z-index: 99999;
    width: 450px;
    max-height: 400px;
    background: #1a1a1a;
    color: #0f0;
    border: 2px solid #0f0;
    border-radius: 8px;
    padding: 12px;
    font-family: monospace;
    font-size: 11px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.5);
  `;
  
  container.innerHTML = `
    <div style="display: flex; justify-content: space-between; margin-bottom: 8px; padding-bottom: 8px; border-bottom: 1px solid #0f0;">
      <span style="font-weight: bold;">🤖 AI-Analyzer Debug Log</span>
      <div style="display: flex; gap: 4px;">
        <button id="log-copy" style="background: #ff0; color: #000; border: none; padding: 2px 8px; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 10px;">COPY</button>
        <button id="log-clear" style="background: #f00; color: #fff; border: none; padding: 2px 8px; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 10px;">CLEAR</button>
      </div>
    </div>
    <div id="log-content" style="max-height: 320px; overflow-y: auto;"></div>
  `;
  
  document.body.appendChild(container);
  log('Logger DOM created!', 'success');
  
  const content = document.getElementById('log-content')!;
  logBuffer.forEach(entry => {
    const colors: Record<string, string> = {
      info: '#0f0',
      success: '#0ff',
      error: '#f00',
      warn: '#ff0'
    };
    const line = document.createElement('div');
    line.style.cssText = `color: ${colors[entry.type]}; margin-bottom: 4px;`;
    line.textContent = `[${entry.time}] ${entry.msg}`;
    content.appendChild(line);
  });
  content.scrollTop = content.scrollHeight;
  
  document.getElementById('log-clear')!.onclick = () => {
    content.innerHTML = '';
    logBuffer.length = 0;
    log('Logs cleared', 'warn');
  };
  
  document.getElementById('log-copy')!.onclick = () => {
    const allLogs = logBuffer.map(e => `[${e.time}] ${e.msg}`).join('\n');
    navigator.clipboard.writeText(allLogs).then(() => {
      log('✅ Logs copied to clipboard!', 'success');
    }).catch(err => {
      log(`❌ Copy failed: ${err}`, 'error');
      prompt('Copy these logs:', allLogs);
    });
  };
};

// Создаем консоль только если включена
if (SHOW_DEBUG_CONSOLE) {
  createLoggerDOM();
  setTimeout(createLoggerDOM, 50);
  setTimeout(createLoggerDOM, 100);
  setTimeout(createLoggerDOM, 500);
  setTimeout(createLoggerDOM, 1000);
}

// ========================================
// ОСНОВНАЯ ЛОГИКА
// ========================================

const APP_ROOT_ID = 'ai-analyzer-button';
let lastUrl = '';
let lastTraceId = '';
let checkCount = 0;

const extractTraceId = (): string | null => {
  const url = window.location.href;
  
  try {
    const peekParam = new URL(url).searchParams.get('peek');
    if (peekParam) {
      return peekParam;
    }
  } catch (e) {}
  
  const match = url.match(/\/traces\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return match[1];
  }
  
  return null;
};

const showProgress = () => {
  const existing = document.getElementById('ai-progress');
  if (existing) existing.remove();
  
  const div = document.createElement('div');
  div.id = 'ai-progress';
  div.style.cssText = `
    position: fixed;
    top: 160px;
    right: 20px;
    z-index: 9999;
    width: 250px;
    background: white;
    border: 2px solid #6d28d9;
    border-radius: 8px;
    padding: 16px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  `;
  div.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px;">
      <div style="width: 20px; height: 20px; border: 3px solid #e5e7eb; border-top-color: #6d28d9; border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
      <div style="font-weight: 600; color: #1f2937;">Анализ...</div>
    </div>
    <div id="progress-text" style="margin-top: 8px; font-size: 12px; color: #6b7280;"></div>
    <style>@keyframes spin { to { transform: rotate(360deg); }}</style>
  `;
  document.body.appendChild(div);
  
  return {
    update: (text: string) => {
      const el = document.getElementById('progress-text');
      if (el) el.textContent = text;
    },
    remove: () => div.remove()
  };
};

const showResults = (response: any, traceId: string) => {
  log('📊 Showing results', 'success');
  
  const existing = document.getElementById('ai-modal');
  if (existing) existing.remove();
  
  const modal = document.createElement('div');
  modal.id = 'ai-modal';
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.5);
    z-index: 10000;
    display: flex;
    align-items: center;
    justify-content: center;
  `;
  
  const data = response.data || response;
  const summary = data.analysisSummary || {};
  const detail = data.detailedAnalysis || {};
  
  const statusColor = summary.overallStatus === 'HEALTHY' ? '#10b981' : 
                      summary.overallStatus === 'WARNING' ? '#f59e0b' : '#ef4444';
  
  modal.innerHTML = `
    <div style="background: white; border-radius: 12px; padding: 24px; max-width: 600px; max-height: 80vh; overflow: auto;">
      <div style="display: flex; justify-content: space-between; margin-bottom: 16px;">
        <h2 style="margin: 0; font-size: 24px; color: #1f2937;">🤖 AI Анализ</h2>
        <button id="close-modal" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #6b7280;">×</button>
      </div>
      
      <div style="background: #f3f4f6; padding: 12px; border-radius: 8px; margin-bottom: 16px;">
        <div style="font-size: 12px; color: #6b7280;">Trace ID</div>
        <div style="font-family: monospace; font-size: 14px; word-break: break-all;">${traceId}</div>
      </div>
      
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
        <div style="width: 12px; height: 12px; border-radius: 50%; background: ${statusColor};"></div>
        <h3 style="margin: 0; font-size: 18px;">Статус: ${summary.overallStatus || 'N/A'}</h3>
      </div>
      <p style="margin: 0 0 16px 0; color: #4b5563;">${summary.keyFinding || 'Анализ завершён'}</p>
      
      ${detail.anomalyType && detail.anomalyType !== 'NONE' ? `
        <div style="border-top: 1px solid #e5e7eb; padding-top: 16px;">
          <h3 style="margin: 0 0 8px 0; color: #ef4444;">⚠️ ${detail.anomalyType}</h3>
          <p style="margin: 0 0 8px 0; color: #4b5563;">${detail.description || ''}</p>
          <p style="margin: 0 0 8px 0; color: #4b5563;"><strong>Причина:</strong> ${detail.rootCause || 'Не определена'}</p>
          <div style="background: #ecfdf5; padding: 12px; border-radius: 8px; border-left: 4px solid #10b981;">
            <strong style="color: #065f46;">💡 Рекомендация:</strong>
            <p style="margin: 4px 0 0 0; color: #047857;">${detail.recommendation || 'Нет'}</p>
          </div>
        </div>
      ` : ''}
      
      <div style="margin-top: 16px; text-align: right;">
        <button id="ok-btn" style="background: #6d28d9; color: white; border: none; padding: 10px 24px; border-radius: 6px; cursor: pointer;">OK</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  const close = () => modal.remove();
  document.getElementById('close-modal')!.onclick = close;
  document.getElementById('ok-btn')!.onclick = close;
  modal.onclick = (e) => { if (e.target === modal) close(); };
};

const sendRequest = async (traceId: string) => {
  log(`📤 Sending request for: ${traceId}`, 'info');
  
  const progress = showProgress();
  progress.update('🔄 Отправка...');
  
  try {
    setTimeout(() => progress.update('📡 Получение данных...'), 500);
    setTimeout(() => progress.update('🤖 AI анализ...'), 2000);
    
    chrome.runtime.sendMessage({
      type: "ANALYZE_TRACE",
      traceId,
      timestamp: new Date().toISOString()
    }, (response) => {
      progress.remove();
      
      if (chrome.runtime.lastError) {
        log(`❌ Chrome error: ${chrome.runtime.lastError.message}`, 'error');
        alert(`❌ Ошибка: ${chrome.runtime.lastError.message}`);
        return;
      }
      
      if (response?.data) {
        log('✅ Success!', 'success');
        showResults(response, traceId);
      } else if (response?.error) {
        log(`❌ Error: ${response.error}`, 'error');
        alert(`❌ ${response.error}`);
      } else {
        log('⚠️ No response', 'warn');
        alert('⚠️ Нет ответа');
      }
    });
  } catch (e) {
    progress.remove();
    log(`💥 Exception: ${e}`, 'error');
    alert(`❌ Ошибка: ${e}`);
  }
};

const handleClick = async () => {
  log('🖱️ Button clicked!', 'success');
  
  const btn = document.querySelector(`#${APP_ROOT_ID} button`) as HTMLButtonElement;
  if (!btn) {
    log('❌ Button element not found!', 'error');
    return;
  }
  
  const original = btn.textContent;
  btn.textContent = '⏳ Анализ...';
  btn.disabled = true;
  
  try {
    const traceId = extractTraceId();
    if (!traceId) {
      log('❌ No trace ID!', 'error');
      alert('❌ Не удалось определить Trace ID');
      return;
    }
    await sendRequest(traceId);
  } finally {
    btn.textContent = original;
    btn.disabled = false;
  }
};

const removeButton = () => {
  const existing = document.getElementById(APP_ROOT_ID);
  if (existing) {
    log('🗑️ Removing button', 'warn');
    existing.remove();
  }
};

const createButton = () => {
  log('🏗️ Creating button...', 'info');
  
  const root = document.createElement('div');
  root.id = APP_ROOT_ID;
  root.style.cssText = `
    position: fixed;
    top: 100px;
    right: 20px;
    z-index: 9999;
    min-width: 250px;
    background: #f9f9f9;
    border: 2px solid #6d28d9;
    border-radius: 8px;
    padding: 12px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  `;
  
  const btn = document.createElement('button');
  btn.textContent = '🤖 AI-Анализ';
  btn.style.cssText = `
    background: #6d28d9;
    color: white;
    border: none;
    padding: 8px 16px;
    border-radius: 6px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    width: 100%;
  `;
  btn.onmouseenter = () => { if (!btn.disabled) btn.style.background = '#5b21b6'; };
  btn.onmouseleave = () => { if (!btn.disabled) btn.style.background = '#6d28d9'; };
  btn.onclick = handleClick;
  
  root.appendChild(btn);
  document.body.appendChild(root);
  
  log('✅ BUTTON CREATED!', 'success');
};

const injectButton = () => {
  const url = window.location.href;
  const isTracePage = url.includes('/traces');
  const traceId = extractTraceId();
  const existing = document.getElementById(APP_ROOT_ID);
  
  log(`💉 Inject: tracePage=${isTracePage}, traceId=${traceId ? traceId.substring(0,8)+'...' : 'null'}, exists=${!!existing}`, 'info');
  
  if (!isTracePage || !traceId) {
    if (existing) {
      removeButton();
    }
    return;
  }
  
  if (traceId !== lastTraceId) {
    log(`🔄 Trace ID changed: ${lastTraceId ? lastTraceId.substring(0,8)+'...' : 'none'} → ${traceId.substring(0,8)}...`, 'success');
    lastTraceId = traceId;
    
    if (existing) {
      removeButton();
    }
    
    createButton();
    return;
  }
  
  if (existing) {
    return;
  }
  
  createButton();
};

const checkUrl = () => {
  checkCount++;
  const currentUrl = window.location.href;
  
  if (currentUrl !== lastUrl) {
    log(`🔄 URL CHANGED! (check #${checkCount})`, 'success');
    log(`New URL: ${currentUrl}`, 'info');
    lastUrl = currentUrl;
    
    setTimeout(injectButton, 100);
    setTimeout(injectButton, 300);
    setTimeout(injectButton, 500);
  }
};

// ========================================
// ГЛАВНЫЙ ЗАПУСК
// ========================================

const init = () => {
  if (!document.body) {
    log('Body not ready, retrying...', 'warn');
    setTimeout(init, 50);
    return;
  }
  
  log('========================================', 'success');
  log('🚀 AI-Analyzer INITIALIZATION', 'success');
  log('========================================', 'success');
  log(`URL: ${window.location.href}`, 'info');
  log(`Debug console: ${SHOW_DEBUG_CONSOLE ? 'ENABLED' : 'DISABLED'}`, 'info');
  
  lastUrl = window.location.href;
  const initialTraceId = extractTraceId();
  lastTraceId = initialTraceId || '';
  
  if (initialTraceId) {
    log(`Initial trace ID: ${initialTraceId}`, 'success');
  } else {
    log('No initial trace ID found', 'warn');
  }
  
  setInterval(checkUrl, 100);
  log('✅ URL polling started (100ms interval)', 'success');
  
  setTimeout(() => {
    log('Injection attempt #1', 'info');
    injectButton();
  }, 100);
  
  setTimeout(() => {
    log('Injection attempt #2', 'info');
    injectButton();
  }, 500);
  
  setTimeout(() => {
    log('Injection attempt #3', 'info');
    injectButton();
  }, 1000);
  
  log('✅ Initialization complete!', 'success');
};

log('Starting initialization...', 'info');
if (document.readyState === 'loading') {
  log('Document loading, waiting for DOMContentLoaded...', 'info');
  document.addEventListener('DOMContentLoaded', init);
} else {
  log('Document already loaded, initializing immediately...', 'info');
  init();
}