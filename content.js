/**
 * 内容脚本：获取选中文字，接收后台下发的音频并播放
 */

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === 'PLAY_AUDIO') {
    playBase64Audio(msg.base64).then(() => sendResponse({ ok: true })).catch(e => sendResponse({ ok: false, error: e.message }));
    return true;
  }
  if (msg.type === 'TTS_ERROR') {
    showToast(msg.error || '合成失败', true);
    return false;
  }
  if (msg.type === 'GET_SELECTION') {
    const sel = window.getSelection();
    const text = sel ? sel.toString().trim() : '';
    sendResponse({ text });
    return false;
  }
});

function playBase64Audio(base64) {
  return new Promise((resolve, reject) => {
    try {
      const binary = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      const blob = new Blob([binary], { type: 'audio/mpeg' });
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => {
        URL.revokeObjectURL(url);
        resolve();
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('播放失败'));
      };
      audio.play().catch(reject);
    } catch (e) {
      reject(e);
    }
  });
}

function showToast(message, isError = false) {
  const id = 'fy-tts-toast';
  const old = document.getElementById(id);
  if (old) old.remove();
  const el = document.createElement('div');
  el.id = id;
  el.textContent = message;
  el.style.cssText = [
    'position:fixed;z-index:2147483647;left:50%;top:20px;transform:translateX(-50%);',
    'padding:10px 20px;border-radius:8px;font-size:14px;font-family:sans-serif;',
    'box-shadow:0 4px 12px rgba(0,0,0,.15);max-width:90%;',
    isError ? 'background:#e74c3c;color:#fff;' : 'background:#27ae60;color:#fff;'
  ].join('');
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}
