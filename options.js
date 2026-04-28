// 语音合成大模型-字符版（控制台「服务接口认证信息」）
const DEFAULT_APP_ID = '7996786117';
const DEFAULT_ACCESS_TOKEN = '5oBLmnJ75JAVv0Gci99J011th0nu-bOm';
const DEFAULT_API_KEY = '7I7GDsQz6F6y9koxGYECA12G-LSHkOuL'; // Secret Key

chrome.storage.sync.get({
  appId: DEFAULT_APP_ID,
  apiKey: DEFAULT_API_KEY,
  accessToken: DEFAULT_ACCESS_TOKEN
}, (o) => {
  document.getElementById('appId').value = o.appId || '';
  document.getElementById('accessToken').value = o.accessToken || '';
  document.getElementById('apiKey').value = o.apiKey || '';
});

document.getElementById('save').addEventListener('click', () => {
  const appId = document.getElementById('appId').value.trim();
  const accessToken = document.getElementById('accessToken').value.trim();
  const apiKey = document.getElementById('apiKey').value.trim();
  chrome.storage.sync.set({
    appId: appId || DEFAULT_APP_ID,
    accessToken: accessToken,
    apiKey: apiKey || DEFAULT_API_KEY
  }, () => {
    const el = document.getElementById('saved');
    el.style.display = 'block';
    setTimeout(() => { el.style.display = 'none'; }, 2000);
  });
});
