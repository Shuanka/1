const voiceSelect = document.getElementById('voice');
const playBtn = document.getElementById('play');
const statusEl = document.getElementById('status');

// 与 background 一致的音色列表，用于弹窗打开时立即渲染下拉（避免 Service Worker 未就绪时无选项）
const FALLBACK_VOICES = {
  beijing_xiaoye: { name: '北京小爷' },
  beijing_kanye: { name: '京腔侃爷' },
  taiwan_xiaohe: { name: '湾湾小何' },
  guangdong_dage: { name: '广州德哥' },
  guangdong_dashu: { name: '湾区大叔' },
  sichuan_mei: { name: '呆萌川妹' },
  qingdao_haoyu: { name: '浩宇小哥' },
  guangxi_yuanzhou: { name: '广西远舟' },
  changsha_jier: { name: '妹坨洁儿' },
  henan_zixuan: { name: '豫州子轩' }
};

function setStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.className = 'status' + (isError ? ' error' : '');
}

function fillVoiceSelect(voices, selectedId) {
  voiceSelect.innerHTML = '';
  for (const [id, info] of Object.entries(voices)) {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = info.name;
    if (id === selectedId) opt.selected = true;
    voiceSelect.appendChild(opt);
  }
}

async function loadVoices() {
  const config = await chrome.storage.sync.get({ voiceId: 'beijing_xiaoye' });
  let voices = FALLBACK_VOICES;
  try {
    const res = await chrome.runtime.sendMessage({ type: 'GET_VOICES' });
    if (res && res.voices && Object.keys(res.voices).length > 0) {
      voices = res.voices;
    }
  } catch (_) {}
  fillVoiceSelect(voices, config.voiceId);
}

voiceSelect.addEventListener('change', () => {
  chrome.storage.sync.set({ voiceId: voiceSelect.value });
});

playBtn.addEventListener('click', async () => {
  playBtn.disabled = true;
  setStatus('正在获取选中文字…');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    setStatus('无法获取当前页面', true);
    playBtn.disabled = false;
    return;
  }
  let text = '';
  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'GET_SELECTION' });
    text = (res && res.text) ? res.text.trim() : '';
  } catch (e) {
    setStatus('请刷新页面后再使用本扩展', true);
    playBtn.disabled = false;
    return;
  }
  if (!text) {
    setStatus('请先在页面上选中要朗读的中文文字', true);
    playBtn.disabled = false;
    return;
  }
  setStatus('正在合成语音…');
  const voiceId = voiceSelect.value;
  chrome.runtime.sendMessage({ type: 'TTS_SYNTHESIZE', text, voiceId }, (response) => {
    if (chrome.runtime.lastError) {
      setStatus('扩展通信错误: ' + chrome.runtime.lastError.message, true);
      playBtn.disabled = false;
      return;
    }
    if (response && response.ok) {
      setStatus('正在播放…');
      chrome.tabs.sendMessage(tab.id, { type: 'PLAY_AUDIO', base64: response.data }, () => {
        setStatus('播放完成');
        playBtn.disabled = false;
      });
    } else {
      setStatus(response?.error || '合成失败', true);
      playBtn.disabled = false;
    }
  });
});

document.getElementById('openOptions').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

loadVoices();
