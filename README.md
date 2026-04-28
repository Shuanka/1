# 中文方言朗读 - Edge 浏览器扩展

在网页上选中中文文本，通过**豆包语音（火山引擎）**大模型合成方言语音并播放。

## 功能

- **选中即读**：在任意网页选中中文文字，右键选择「朗读选中文字为方言」或点击扩展图标后点击「朗读选中的文字」。
- **多种方言音色**：北京小爷、京腔侃爷、湾湾小何、广州德哥、湾区大叔、呆萌川妹、浩宇小哥、广西远舟、妹坨洁儿、豫州子轩等。
- **API 可配置**：可在「设置 API」中修改 App ID、Access Token、Secret Key（默认已填入控制台「服务接口认证信息」的凭证）。

## 安装方法（Edge）

1. 打开 Microsoft Edge，在地址栏输入 `edge://extensions/` 回车。
2. 打开右上角 **「开发人员模式」**。
3. 点击 **「加载解压的扩展」**，选择本文件夹（`方言` 所在目录）。
4. 安装完成后，扩展栏会出现「中文方言朗读」图标。

## 使用说明

1. **方式一**：在网页上选中要读的中文文字 → 右键 → 选择 **「朗读选中文字为方言」**。
2. **方式二**：先选中文字 → 点击浏览器工具栏中的扩展图标 → 在弹窗里选择方言音色 → 点击 **「朗读选中的文字」**。

首次使用前，可在弹窗底部点击 **「设置 API」** 核对或修改豆包语音的 App ID、Access Token、Secret Key。

## 技术说明

- 使用火山引擎 **大模型语音合成 API**（HTTP 一次性合成）：  
  [大模型语音合成 API 文档](https://www.volcengine.com/docs/6561/1257584?lang=zh) · [控制台使用FAQ](https://www.volcengine.com/docs/6561/196768#q1)
- 接口地址：`https://openspeech.bytedance.com/api/v1/tts`；认证：Header `Authorization: Bearer;${token}`，请求体含 `appid`、`cluster: volcano_tts`；凭证从控制台「服务接口认证信息」获取（APP ID、Access Token、Secret Key）。
- 音色为文档中的「趣味口音」系列，支持多种中文方言/口音。

## 安全提示

- App ID、Access Token、Secret Key 保存在浏览器本地（`chrome.storage.sync`），仅用于向火山引擎发起请求。
- 请勿将包含真实凭证的代码或配置上传到公开仓库；若需分享项目，建议在选项页中改为由用户自行填写。

## 文件结构

```
方言/
├── manifest.json       # 扩展清单
├── background.js       # 后台：调用 TTS API、右键菜单
├── content.js          # 页面脚本：获取选中文字、播放音频
├── popup.html / popup.js   # 扩展弹窗
├── options.html / options.js  # API 设置页
├── icons/              # 扩展图标
├── create_icons.py      # 图标生成脚本（可选）
└── README.md
```

## 依赖

- 需在 [火山引擎](https://www.volcengine.com/product/doubao-voice) 开通「语音合成大模型 字符版」，在控制台应用详情中获取「服务接口认证信息」（APP ID、Access Token、Secret Key）。
