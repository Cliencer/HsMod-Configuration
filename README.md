## <img src="./public/appicon.png" width="44" height="44" align="absmiddle" /> HsMod 配置管理器

![GitHub Downloads (all assets, all releases)](https://img.shields.io/github/downloads/Cliencer/HsMod-Configuration/total?style=for-the-badge&label=Github%20Download)

用于《炉石传说》[HsMod](https://github.com/Pik-4/HsMod) 插件的轻量级单文件桌面配置与安装管理工具，双击单个 `.exe` 即可运行，无需安装或解压。

---

### 界面预览

![常规设置（浅色主题）](./img/home.png)
![皮肤与美化（深色主题）](./img/skins.png)
![酒馆战绩统计（深色主题）](./img/bgstats.png)

---

### 功能与特色

#### 轻量便携与现代交互
- **单文件绿色运行**：体积约 3 MB，无多余运行库与文件夹，开箱即用。
- **双主题与流畅动效**：内置暖羊皮纸（浅色）与暖曜石金（深色）两套视觉主题，搭配侧边栏滑块指示器、弹簧开关、底部悬浮待保存栏与即时通知提示。
- **全局高效检索**：支持 `Ctrl+K` 快速搜索全部配置项并就地修改，支持 `Ctrl+S` 一键保存并应用。

#### 一键安装与环境维护
- **自动环境识别**：自动探测《炉石传说》安装路径与本地 HsMod 版本，并自动检查 GitHub 最新版本。
- **在线完整部署**：自动拉取匹配的 BepInEx 5 (x64)、UnstrippedCorlib 运行库与最新 `HsMod.dll`，并自动完成 `doorstop_config.ini` 配置。
- **安全维护选项**：支持仅更新 `HsMod.dll`、重装时保留现有配置与战绩、一键卸载以及自定义 GitHub 加速镜像。

#### 全量配置与实时热修改
- **在线实时 + 离线读写**：游戏运行时通过内置 HTTP 接口实时同步生效；游戏未启动时也可离线编辑本地 `HsMod.cfg` 与 `HsSkins.cfg`。
- **常规与对战增强**：覆盖变速齿轮（带快捷倍速预设）、帧率控制、快速开包与自动分解、弹窗过滤、卡牌追踪/揭示、屏蔽主播模式、金卡/钻石/异画优先级、佣兵专项与全部酒馆战棋增强功能。
- **酒馆战绩看板**：自动读取对局统计数据，提供单人/双人与时间段筛选、平均名次与吃分率 KPI、交互式 MMR 走势曲线以及按英雄分类战绩。
- **皮肤、英雄映射与卡牌插画**：
  - 全外观支持实时搜索下拉选择，支持一键从游戏拉取皮肤库。
  - 内置 `HsSkins.cfg` 可视化与源码双模式编辑器，支持多皮肤随机映射。
  - 内置 `ModData` 卡牌插画 MOD 管理，支持一键导入与清理自定义原画。
- **快捷按键录制**：涵盖变速、对局操作、酒馆购物热键（刷新/冻结/升级/英雄技能/队友棋盘）与六大快捷表情，支持弹窗实时捕获组合键。
- **模拟开包与高级工具**：支持模拟开包与设备伪装、HsMod 内置网页快捷入口、BepInEx 实时日志查看以及 WebShell 控制台。

---

### 使用方法

1. 在 [Releases](https://github.com/Cliencer/HsMod-Configuration/releases/latest) 下载 `HsModConfiguration.exe` 并直接双击运行。
2. 确认《炉石传说》安装路径，点击「一键安装 HsMod」自动完成插件部署（国内网络可在弹窗中选择加速镜像）。
3. 启动《炉石传说》进入游戏后点击「连接插件」，修改配置并点击「保存并应用」即可生效。

---

### 参考项目

1. [Pik-4/HsMod](https://github.com/Pik-4/HsMod)
2. [BepInEx](https://github.com/BepInEx/BepInEx)
3. [Tauri](https://v2.tauri.app/)
