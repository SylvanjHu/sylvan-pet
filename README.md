# Sylvan Pet · 小松鼠 & 金太阳（全平台极简工作伴侣）

零外部依赖、单文件核心引擎 + 本地状态中枢，一套宠物同时联动 **Claude Code / Codex / Google Antigravity / 豆包**。

## 1. 一键启动桌面迷你宠物

直接双击 [start-pet.bat](start-pet.bat)，会自动后台启动本地状态中枢（`http://127.0.0.1:47921`）并用 Edge 无边框应用模式打开一个 410×248 精致小窗口。

> 极简纯宠物模式（隐藏顶部切换按钮）：访问 `http://127.0.0.1:47921/?sync=1&minimal=1`

## 2. 四个平台怎么接

### Claude Code
将 `integrations/claude-code-hooks.json` 里的 `hooks` 合并到 `~/.claude/settings.json`：
- 提交指令 / 调用工具 → 自动切 `执行中`
- 工具报错 → 自动切 `报错`（炸毛 + 晕眼）
- 任务完成 → 自动切 `完成`（庆祝）

### Codex CLI
将 `integrations/codex-config.toml` 里的一行配置加入到 `~/.codex/config.toml`：
```toml
notify = ["node", "<PATH_TO_SYLVAN_PET>/notify.mjs", "--codex-hook"]
```

### Google Antigravity（反重力）
- **对话内嵌**：直接打开或嵌入 `pet.html`（零 CDN、离线秒开）。
- **实时联动**：启动 `start-pet.bat` 后，任意终端或脚本执行：
  ```bash
  node notify.mjs working "Antigravity · 思考中"
  node notify.mjs done "Antigravity · 已完成"
  ```

### 豆包（Doubao 网页版 / 其他 AI 网页）
1. 在浏览器安装 Tampermonkey / Violentmonkey。
2. 导入 `integrations/doubao-and-web.user.js`。
3. 打开 `doubao.com` 后，输入框打字自动触发 `typing`，回答生成中自动触发 `working`，生成结束自动触发 `done`；点击右下角 `🐿️` 小圆钮还可以在豆包页面内直接展开/收起宠物。

## 3. 互动与隐藏彩蛋
- **拖动**：按住松鼠或小金太阳可自由拖动摆位（小金太阳会记住你放的位置并在附近慢悬浮）。
- **撸毛 / 逗鸟 / 投喂**：点击松鼠撸毛、点击金太阳唱歌、点击松鼠脚边近地面区扔一颗橡果（最多 1 颗，不误触）。
- **彩蛋 1（看流星）**：连点松鼠 5 下，或点画布后盲打 `wish`。
- **彩蛋 2（头顶贴贴）**：连点小金太阳 3 下，或盲打 `sun`。
- **彩蛋 3（Slow Days 兜风）**：双击空白处，或盲打 `slow`。
