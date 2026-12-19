## <img src="./public/appicon.png" width="44" height="44" align="absmiddle" /> HsMod 配置管理器 v2（重制版）

![GitHub Downloads (all assets, all releases)](https://img.shields.io/github/downloads/Cliencer/HsMod-Configuration/total?style=for-the-badge&label=Github%20Download)

用于《炉石传说》[HsMod](https://github.com/Pik-4/HsMod) 插件的现代化、极致轻量单文件配置与安装管理工具。

---

### v2 重制版核心升级

相比 v1（.NET MAUI + Blazor + MudBlazor，压缩包 **41.8 MB** / 解压后 100+ MB 多文件目录），v2 全面重构为 **Tauri v2（Rust）+ Preact + 原生 CSS**：

- **极致轻量化单文件执行**：复用系统内置 WebView2 与 Windows SChannel TLS，静态链接 `WebView2Loader`，无需额外 DLL 与安装目录，直接双击单个 `HsModConfiguration.exe` 即可运行，体积大幅缩减（相比旧版减少 90% 以上）。
- **全面适配最新版 HsMod 13.1.0.0**：
  - 优先对接新版 `GET /api/config` 元数据接口（自动兼容旧版 `/hsmod.cfg`），完整覆盖 130+ 项配置并自动发现未来新增配置项，不再因新增或改名配置崩溃。
  - **酒馆战棋增强与战绩看板**：支持对手 MMR、自动静默表情、解锁酒馆藏品、5 个酒馆购物快捷键（刷新/冻结/升级/技能/队友棋盘），内置单/双排 MMR 走势曲线与英雄胜率统计。
  - **皮肤与卡牌美化**：所有外观支持实时搜索下拉框 + 一键触发 `/skins` 导出（无需重启）；内置 `HsSkins.cfg` 可视化英雄随机皮肤映射编辑器；新增 **卡牌插画 MOD（`ModData/`）** 管理器与反和谐 / 无中生友（模拟宠物）开关。
  - **对战与效率新项**：支持屏蔽主播模式、异画优先、美化旧异画、卡牌预览音效、套牌狂野防误选、主页暗月宝藏屏蔽、卡牌原画导出、自动刷新 0 进度任务等。
  - **在线智能安装器**：自动拉取最新 BepInEx 5 x64、匹配当前炉石 Unity 版本的 `UnstrippedCorlib` 运行库与最新 `HsMod.dll`（自动写入 `doorstop_config.ini`），支持仅更新 DLL、保留个人配置与战绩、以及自定义 GitHub 加速镜像。
  - **离线文件编辑**：游戏未启动时也可直接读取并安全修改本地 `BepInEx/config/HsMod.cfg` 与 `HsSkins.cfg`。
- **现代流畅 UI 与交互**：暖羊皮纸浅色 / 暖曜石深色双主题、侧边栏平滑滑块指示器、弹簧开关与悬浮未保存操作栏、`Ctrl+K` 全局配置检索、`Ctrl+S` 快捷保存、实时键盘组合键捕获弹窗、BepInEx 实时日志与内置 WebShell 终端。

---

### 使用方法

1. 下载单个可执行文件 `HsModConfiguration.exe`，直接双击运行（无需解压或安装）。
2. **首次安装插件**：确认《炉石传说》路径后点击「一键安装 HsMod」，可按需选择 GitHub 加速镜像；如仅更新插件，选择「仅更新 HsMod.dll」。
3. **实时修改配置**：启动《炉石传说》进入主界面后点击「连接插件」，修改设置后点击底部「保存并应用」或按 `Ctrl+S` 即刻生效。

---

### 本地开发与构建

环境要求：Node.js 22+、Rust stable（Windows 需 MSVC 工具链与 WebView2）。

```bash
# 安装前端依赖
npm install

# 启动桌面开发模式
npm run tauri dev

# 构建单文件发布版（Windows 产物位于 src-tauri/target/release/HsModConfiguration.exe）
npm run build
cargo build --release --manifest-path src-tauri/Cargo.toml
```

---

### 致谢与参考

1. [Pik-4/HsMod](https://github.com/Pik-4/HsMod) — HsMod 插件本体与 Web API
2. [BepInEx](https://github.com/BepInEx/BepInEx) — Unity 插件加载框架
3. [Tauri v2](https://v2.tauri.app/) & [Preact](https://preactjs.com/)
