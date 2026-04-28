/**
 * 豆包语音 TTS API（火山引擎）- 大模型语音合成
 * 文档: https://www.volcengine.com/docs/6561/1257584?lang=zh
 * 支持两种鉴权：Access Token（V1）或 API Key/Secret Key（V3）
 * V1 一次性合成（本扩展主要使用）: https://openspeech.bytedance.com/api/v1/tts
 * V3 流式: https://openspeech.bytedance.com/api/v3/tts/unidirectional
 */

const TTS_API_V1 = 'https://openspeech.bytedance.com/api/v1/tts';
const TTS_API_V3 = 'https://openspeech.bytedance.com/api/v3/tts/unidirectional';
// 语音合成大模型-字符版（控制台应用「服务接口认证信息」）
const DEFAULT_APP_ID = '7996786117';
const DEFAULT_ACCESS_TOKEN = '5oBLmnJ75JAVv0Gci99J011th0nu-bOm';
const DEFAULT_API_KEY = '7I7GDsQz6F6y9koxGYECA12G-LSHkOuL'; // Secret Key
const FALLBACK_APP_ID = DEFAULT_APP_ID;
const FALLBACK_ACCESS_TOKEN = DEFAULT_ACCESS_TOKEN;
// 字符版（控制台「语音合成大模型 字符版」）；并发版为 seed-tts-1.0-concurr
const RESOURCE_ID = 'seed-tts-1.0';

const VOICE_TYPES = {
  'beijing_xiaoye': { name: '北京小爷', voice: 'zh_male_beijingxiaoye_moon_bigtts' },
  'beijing_kanye': { name: '京腔侃爷', voice: 'zh_male_jingqiangkanye_moon_bigtts' },
  'taiwan_xiaohe': { name: '湾湾小何', voice: 'zh_female_wanwanxiaohe_moon_bigtts' },
  'guangdong_dage': { name: '广州德哥', voice: 'zh_male_guozhoudege_moon_bigtts' },
  'guangdong_dashu': { name: '湾区大叔', voice: 'zh_female_wanqudashu_moon_bigtts' },
  'sichuan_mei': { name: '呆萌川妹', voice: 'zh_female_daimengchuanmei_moon_bigtts' },
  'qingdao_haoyu': { name: '浩宇小哥', voice: 'zh_male_haoyuxiaoge_moon_bigtts' },
  'guangxi_yuanzhou': { name: '广西远舟', voice: 'zh_male_guangxiyuanzhou_moon_bigtts' },
  'changsha_jier': { name: '妹坨洁儿', voice: 'zh_female_meituojieer_moon_bigtts' },
  'henan_zixuan': { name: '豫州子轩', voice: 'zh_male_yuzhouzixuan_moon_bigtts' }
};

/** 将 grant not found 类 API 报错统一为对用户可操作的提示 */
const GRANT_NOT_FOUND_USER_MSG = '鉴权失败（requested grant not found）：服务端未找到该应用的 TTS 授权。请打开扩展「选项」页，按页内红色框的步骤检查；若仍报错，建议在控制台新建应用并只开通「语音合成大模型 字符版」后使用新凭证。';
function toUserError(errMsg) {
  return (/grant not found|requested grant not found/i.test(String(errMsg)) ? GRANT_NOT_FOUND_USER_MSG : errMsg);
}

function generateReqId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function getStoredConfig() {
  const o = await chrome.storage.sync.get({
    appId: DEFAULT_APP_ID,
    apiKey: DEFAULT_API_KEY,
    accessToken: DEFAULT_ACCESS_TOKEN,
    voiceId: 'beijing_xiaoye'
  });
  return { appId: o.appId, apiKey: o.apiKey, accessToken: o.accessToken || '', voiceId: o.voiceId };
}

/** V1 接口（文档 1257584）：Header 鉴权 "Authorization": "Bearer;" + token（Bearer 与 token 用分号分隔），请求体带 appid、cluster: volcano_tts；body.app.token 可传任意非空字符串。若报 requested grant not found 需检查 appid&token 是否正确。 */
async function synthesizeV1(text, voiceInfo, appId, accessToken) {
  const body = {
    app: { appid: appId, token: accessToken, cluster: 'volcano_tts' },
    user: { uid: 'browser-extension' },
    audio: { voice_type: voiceInfo.voice, encoding: 'mp3', speed_ratio: 1.0 },
    request: { reqid: generateReqId(), text: text.slice(0, 1024), operation: 'query', model: 'seed-tts-1.1' }
  };
  const res = await fetch(TTS_API_V1, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer;' + accessToken
    },
    body: JSON.stringify(body)
  });
  const errText = await res.text();
  let data = {};
  try {
    data = JSON.parse(errText);
  } catch (_) {}
  if (!res.ok) {
    const msg = data.message || errText;
    if (/grant not found/i.test(msg)) throw new Error('GRANT_NOT_FOUND');
    throw new Error('TTS 请求失败: ' + res.status + ' ' + msg);
  }
  if (data.code !== 3000) {
    const msg = data.message || ('TTS 错误: ' + data.code);
    if (/grant not found/i.test(msg)) throw new Error('GRANT_NOT_FOUND');
    throw new Error(msg);
  }
  if (!data.data) throw new Error('未返回音频数据');
  return data.data;
}

/** V3 流式接口：X-Api-App-Id + X-Api-Access-Key */
async function synthesizeV3(text, voiceInfo, appId, apiKey) {
  const res = await fetch(TTS_API_V3, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-App-Id': appId,
      'X-Api-Access-Key': apiKey,
      'X-Api-Resource-Id': RESOURCE_ID
    },
    body: JSON.stringify({
      user: { uid: 'browser-extension' },
      req_params: {
        text: text.slice(0, 1024),
        speaker: voiceInfo.voice,
        audio_params: { format: 'mp3', sample_rate: 24000 }
      }
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    let msg = errText;
    try {
      const errJson = JSON.parse(errText);
      msg = errJson.message || errJson.msg || errText;
    } catch (_) {}
    if (/grant not found/i.test(msg) || /grant not found/i.test(errText)) throw new Error('GRANT_NOT_FOUND');
    throw new Error('TTS 请求失败: ' + res.status + ' ' + msg);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let audioBase64 = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const obj = JSON.parse(trimmed);
        if (obj.code === 20000000) return audioBase64 || null;
        if (obj.code !== undefined && obj.code !== 0) {
          throw new Error(obj.message || obj.msg || ('错误码: ' + obj.code));
        }
        if (obj.data) audioBase64 += obj.data;
      } catch (e) {
        if (!(e instanceof SyntaxError)) throw e;
      }
    }
  }
  if (buffer.trim()) {
    try {
      const obj = JSON.parse(buffer.trim());
      if (obj.data) audioBase64 += obj.data;
    } catch (_) {}
  }
  if (!audioBase64) throw new Error('未返回音频数据');
  return audioBase64;
}

async function synthesizeSpeech(text, voiceId) {
  const config = await getStoredConfig();
  const voiceInfo = VOICE_TYPES[voiceId] || VOICE_TYPES.beijing_xiaoye;
  const appId = (config.appId || '').trim();
  const accessToken = (config.accessToken || '').trim();
  const apiKey = (config.apiKey || '').trim();

  if (!appId) throw new Error('请在扩展设置中填写 App ID');

  const grantNotFoundMsg = GRANT_NOT_FOUND_USER_MSG;
  const isGrantNotFound = (e) => e.message === 'GRANT_NOT_FOUND' || /grant not found/i.test(e.message);

  // 大模型字符版：优先 V3。X-Api-Access-Key 可用 Access Token 或 Secret Key，先试 Secret Key 再试 Access Token，最后回退 V1
  const tryV3 = (key) => synthesizeV3(text, voiceInfo, appId, key);
  if (apiKey) {
    try {
      return await tryV3(apiKey);
    } catch (e) {
      if (!isGrantNotFound(e)) throw e;
    }
  }
  if (accessToken) {
    try {
      return await tryV3(accessToken);
    } catch (e) {
      if (!isGrantNotFound(e)) throw e;
    }
  }
  // V1 必须使用 Access Token（Bearer），不使用 Secret Key；此处固定使用 5oBL... 的 Access Token
  const v1Token = DEFAULT_ACCESS_TOKEN;
  if (v1Token) {
    try {
      return await synthesizeV1(text, voiceInfo, appId, v1Token);
    } catch (e) {
      if (isGrantNotFound(e)) throw new Error(grantNotFoundMsg);
      throw e;
    }
  }
  if (apiKey) {
    try {
      return await tryV3(apiKey);
    } catch (e) {
      if (isGrantNotFound(e)) throw new Error(grantNotFoundMsg);
      throw e;
    }
  }
  throw new Error('请至少填写 Access Token 或 Secret Key。');
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'TTS_SYNTHESIZE') {
    synthesizeSpeech(msg.text, msg.voiceId || 'beijing_xiaoye')
      .then(base64 => sendResponse({ ok: true, data: base64 }))
      .catch(e => sendResponse({ ok: false, error: toUserError(e.message) }));
    return true;
  }
  if (msg.type === 'GET_VOICES') {
    sendResponse({ voices: VOICE_TYPES });
    return false;
  }
});

chrome.contextMenus.create({
  id: 'tts-dialect',
  title: '朗读选中文字为方言',
  contexts: ['selection']
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'tts-dialect' && info.selectionText && tab?.id) {
    const text = info.selectionText.trim();
    if (!text) return;
    getStoredConfig().then(config => {
      synthesizeSpeech(text, config.voiceId)
        .then(base64 => {
          chrome.tabs.sendMessage(tab.id, { type: 'PLAY_AUDIO', base64 });
        })
        .catch(e => {
          chrome.tabs.sendMessage(tab.id, { type: 'TTS_ERROR', error: toUserError(e.message) });
        });
    });
  }
});
