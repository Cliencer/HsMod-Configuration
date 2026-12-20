import type {
  BgStatRecord,
  ConfigItem,
  GameInfo,
  ModTextureItem,
  ReleaseInfo,
  SkinsDatabase,
} from "../api/bridge";

/**
 * Realistic HsMod 13.1.0.0 data used ONLY when previewing the frontend in a regular browser
 * (outside the Tauri desktop runtime). In the real Tauri app, all data comes live from Rust IPC.
 */
const cardStates = ["Default", "OnlyMy", "All", "Disabled"];
const premiums = ["NORMAL", "GOLDEN", "DIAMOND", "SIGNATURE"];

function mk(
  key: string,
  name: string,
  label: string,
  valueType: string,
  value: string,
  description: string,
  extra: Partial<ConfigItem> = {}
): ConfigItem {
  return {
    key,
    name,
    label,
    description,
    valueType,
    value,
    isAdvanced: false,
    apiKey: `${key}.name`,
    ...extra,
  };
}

export const MOCK_CONFIG_ITEMS: ConfigItem[] = [
  // 全局
  mk("isPluginEnable", "HsMod状态", "全局", "bool", "true", "是否启用插件（修改该选项后建议重启炉石）"),
  mk("isModSettingsButtonShow", "插件设置按钮", "全局", "bool", "true", "在游戏菜单（Esc/齿轮）中显示\"插件设置\"按钮，点击后打开HsMod设置菜单"),
  mk("isShortcutsEnable", "快捷键状态", "全局", "bool", "true", "是否启用快捷键"),
  mk("isTimeGearEnable", "变速齿轮状态", "全局", "bool", "true", "是否启用变速齿轮"),
  mk("timeGear", "变速倍率", "全局", "float", "2", "变速齿轮倍速，1和0倍率相同，负数表示变慢", { min: -32, max: 32 }),
  mk("isShowFPSEnable", "显示FPS", "全局", "bool", "true", "是否显示FPS信息（快捷键：左Ctrl+P）"),
  mk("targetFrameRate", "游戏帧率", "全局", "int", "144", "游戏帧率设置，-1表示不做修改或恢复默认值（默认值可能为30）", { min: -1, max: 2333 }),
  mk("configTemplate", "设置模板", "全局", "enum", "DoNothing", "配置运行模板，当选项为DoNothing时不修改任何配置", { enumValues: ["DoNothing", "AwayFromKeyboard", "AntiAwayFromKeyboard"] }),
  mk("pluginLanague", "HsMod语言", "全局", "enum", "zhCN", "插件首选语言（修改后需重启炉石）", { enumValues: ["zhCN", "zhTW", "enUS", "jaJP", "koKR"] }),
  // 开包 & 优化
  mk("isQuickPackOpeningEnable", "开包加速", "开包", "bool", "true", "开包加速，使用空格开包时直接展示结果"),
  mk("isAutoPackOpeningEnable", "自动开包", "开包", "bool", "false", "开完全部卡包，不区分卡包品类（基于开包加速）"),
  mk("isAutoRefundCardDisenchantEnable", "自动分解", "开包", "bool", "false", "是否在开包时自动分解全额返尘的卡（启动时自动禁用）"),
  mk("isAutoOpenBoxesRewardEnable", "自动开盒", "优化", "bool", "false", "是否自动打开竞技场、佣兵等结算宝箱"),
  mk("isAutoRecvMercenaryRewardEnable", "自动领奖", "佣兵", "bool", "true", "是否自动领取佣兵奖励（屏蔽宝箱）"),
  mk("isAutoReportEnable", "自动举报", "好友", "bool", "false", "对局结束后自动举报对手昵称违规、作弊和脚本"),
  mk("isIdleKickEnable", "允许掉线", "优化", "bool", "false", "是否允许长时间无操作掉线"),
  mk("isIGMMessageShow", "游戏内消息", "优化", "bool", "true", "是否显示游戏内消息（广告推销、削弱补丁、天梯结算信息等）"),
  mk("isRewardToastShow", "结算展示", "优化", "bool", "true", "是否展示结算任务、成就奖励、升级提示等"),
  mk("isAlertPopupShow", "弹出消息", "优化", "bool", "true", "是否显示弹窗"),
  mk("responseAlertPopup", "弹出响应", "优化", "enum", "DONOTHING", "在屏蔽弹出消息时，如何回应弹窗", { enumValues: ["OK", "CONFIRM", "CANCEL", "YES", "DONOTHING"] }),
  mk("isAutoExit", "报错退出", "优化", "bool", "false", "遇到错误是否自动退出"),
  mk("isOnApplicationFocus", "应用焦点", "优化", "bool", "false", "是否检测窗口焦点（关闭可后台保持满帧运行）"),
  mk("isShowCardLargeCount", "收藏卡牌数量", "优化", "bool", "true", "显示收藏卡牌数量大于等于10时的真实数量"),
  mk("isShowCollectionCardIdEnable", "显示卡牌ID", "优化", "bool", "true", "在右键选择卡牌/皮肤时显示并复制所选内容的 CardID"),
  mk("isAutoRedundantNDE", "自动置换卡牌", "优化", "bool", "false", "屏蔽卡牌置换窗口并且自动置换"),
  mk("isShowRetireForever", "显示放弃", "优化", "bool", "false", "允许在 0-0 时放弃套牌"),
  mk("checkCollDeckValidForMode", "套牌模式检测", "优化", "bool", "true", "避免不小心在狂野模式中使用标准卡组并给出禁用提示"),
  mk("isBypassDeckShareCodeCheckEnable", "卡组分享代码检测", "优化", "bool", "false", "是否移除卡组分享代码检测"),
  // 炉石对战
  mk("isQuickModeEnable", "快速战斗", "炉石", "bool", "true", "是否启用酒馆或佣兵AI快速战斗模式"),
  mk("isCardTrackerEnable", "卡牌追踪", "炉石", "bool", "true", "推测对手卡牌并给出提示（例如抉择等）"),
  mk("isCardRevealedEnable", "卡牌揭示", "炉石", "bool", "false", "以明牌方式展示已知的卡牌"),
  mk("isMoveEnemyCardsEnable", "观战展示卡牌", "好友", "bool", "true", "在观战中展示（旋转）对手手中的牌"),
  mk("isSkipHeroIntro", "跳过英雄介绍", "炉石", "bool", "true", "是否跳过英雄介绍开场动画"),
  mk("isFullnameShow", "显示全名", "炉石", "bool", "true", "显示对手战网全名并允许添加当前对手"),
  mk("isBlockStreamerMode", "屏蔽主播模式", "炉石", "bool", "true", "强制关闭主播模式并屏蔽 Ctrl+Shift+S 误触切换"),
  mk("isOpponentRankInGameShow", "显示天梯等级", "炉石", "bool", "true", "是否在传说前显示对手天梯等级"),
  mk("shieldMainBoxLuckyDraw", "屏蔽主页暗月宝藏", "炉石", "bool", "false", "屏蔽主页暗月宝藏入口"),
  mk("isExtendedBMEnable", "表情无冷却", "炉石", "bool", "false", "是否允许无限制表情（最低间隔 1.5s）"),
  mk("isThinkEmotesEnable", "思考表情", "炉石", "bool", "false", "是否允许显示思考表情"),
  mk("receiveEnemyEmoteLimit", "表情数量", "炉石", "int", "3", "接收对手表情上限，0 为开局屏蔽，-1 为不限制", { min: -1, max: 100 }),
  mk("isOpponentGoldenCardShow", "对手卡牌特效", "炉石", "bool", "true", "是否显示对手卡牌特效（覆盖 ALL 配置）"),
  mk("isSignatureCardStateEnable", "异画特效", "炉石", "bool", "true", "是否在卡牌最高特效中显示异画"),
  mk("signatureFirst", "异画优先", "炉石", "bool", "true", "异画优先级大于钻石"),
  mk("oldSignatureSave", "美化旧异画", "炉石", "bool", "true", "开启后将旧版灰暗异画替换为新版异画样式"),
  mk("previewCardPlaySounds", "卡牌预览播放音效", "炉石", "bool", "true", "收藏右键卡牌预览时播放入场音效"),
  mk("goldenCardState", "金卡特效", "炉石", "enum", "OnlyMy", "强制金卡特效", { enumValues: cardStates }),
  mk("maxCardState", "卡牌最高特效", "炉石", "enum", "OnlyMy", "强制卡牌最高特效（优先级：钻石/异画、金卡、普通）", { enumValues: cardStates }),
  mk("SaveCardTextures", "卡牌原画导出", "炉石", "bool", "false", "导出卡牌原画到 Hearthstone\\CardTexturesDownload（对战中慎开）"),
  // 酒馆
  mk("isBgRankEnable", "对手MMR", "酒馆", "bool", "true", "在酒馆排行榜对手名字下方显示其 MMR"),
  mk("isBgSessionStatsEnable", "对局统计", "酒馆", "bool", "true", "记录酒馆战棋排名对局结果与 MMR 变化至 CSV"),
  mk("isBgAutoSquelchEnable", "自动静默表情", "酒馆", "bool", "true", "酒馆对局开始时自动静默全部对手的表情"),
  mk("isShutUpBobEnable", "沉默鲍勃", "酒馆", "bool", "false", "是否让鲍勃闭嘴"),
  mk("isBgsGoldenEnable", "酒馆镀金", "酒馆", "bool", "true", "镀金酒馆（需配合金卡特效，不影响随从和任务线）"),
  mk("isBgsSeasonTicketUnlock", "酒馆礼遇解锁", "酒馆", "bool", "false", "是否解锁酒馆礼遇（仅本地测试）"),
  mk("isBgsUnlockCollectionEnable", "解锁酒馆藏品", "酒馆", "bool", "true", "本地解锁全部酒馆战棋外观（仅本地显示）"),
  // 佣兵
  mk("isMercenaryBattleZoom", "允许缩放", "佣兵", "bool", "false", "是否允许佣兵战斗时缩放画面"),
  mk("mercenaryDiamondCardState", "钻石皮肤替换", "佣兵", "enum", "Default", "是否替换为钻石皮肤", { enumValues: cardStates }),
  mk("randomMercenarySkinEnable", "随机皮肤", "佣兵", "enum", "Default", "启用佣兵随机皮肤", { enumValues: cardStates }),
  // 皮肤 & 美化
  mk("isPatchAssetLoader", "反和谐", "皮肤", "bool", "true", "加载英文插图而不是中文和谐插图"),
  mk("isFakePet", "无中生友", "皮肤", "bool", "true", "我有个朋友...（本地启用模拟宠物交互）"),
  mk("isSkinDefalutHeroEnable", "默认英雄", "皮肤", "bool", "false", "将对战英雄皮肤统一替换为默认皮肤"),
  mk("ModTextures", "卡牌MOD", "卡牌美化", "bool", "true", "启用 Hearthstone\\ModData 目录下的自定义卡牌插画替换"),
  mk("skinCoin", "硬币", "皮肤", "int", "1746", "幸运币的偏好 ID，-1 表示不做修改"),
  mk("skinCardBack", "卡背", "皮肤", "int", "1", "卡背的偏好 ID，-1 表示不做修改（实时生效）"),
  mk("skinBoard", "对战面板", "皮肤", "int", "-1", "对战面板替换，-1 表示不做修改"),
  mk("skinBgsBoard", "酒馆战斗面板", "皮肤", "int", "25", "酒馆战斗面板的偏好 ID，-1 表示不做修改"),
  mk("skinBgsFinisher", "酒馆击杀特效", "皮肤", "int", "12", "酒馆击杀特效的偏好 ID，-1 表示不做修改"),
  mk("skinBob", "鲍勃", "皮肤", "int", "-1", "鲍勃的偏好 ID，-1 表示不做修改"),
  mk("skinPet", "宠物", "皮肤", "int", "101", "宠物的偏好 ID，-1 表示不做修改，0 表示隐藏"),
  mk("skinOpposingPet", "对手宠物", "皮肤", "int", "-1", "对手宠物的偏好 ID，-1 表示不做修改，0 表示隐藏"),
  mk("skinHero", "英雄", "皮肤", "int", "-1", "全局英雄偏好 ID，-1 表示不做修改"),
  mk("skinOpposingHero", "对手英雄", "皮肤", "int", "-1", "对手英雄偏好 ID，-1 表示不做修改"),
  // 快捷键
  mk("keyTimeGearUp", "齿轮倍率+1", "快捷键", "keyboard", "UpArrow", "齿轮倍率增加 1，默认方向上"),
  mk("keyTimeGearDown", "齿轮倍率-1", "快捷键", "keyboard", "DownArrow", "齿轮倍率减少 1，默认方向下"),
  mk("keyTimeGearDefault", "齿轮倍率归零", "快捷键", "keyboard", "LeftArrow", "恢复默认齿轮倍率，默认方向左"),
  mk("keyTimeGearMax", "齿轮倍率最大", "快捷键", "keyboard", "RightArrow", "倍率小于4变4，大于4变8，默认方向右"),
  mk("keySimulateDisconnect", "模拟拔线", "快捷键", "keyboard", "D + LeftControl", "模拟掉线重连（需关闭报错退出并允许弹窗）"),
  mk("keyBgsRefresh", "酒馆：刷新", "快捷键", "keyboard", "R", "刷新酒馆战棋商店（仅购物阶段有效）"),
  mk("keyBgsFreeze", "酒馆：冻结", "快捷键", "keyboard", "F", "冻结/解冻酒馆战棋商店（仅购物阶段有效）"),
  mk("keyBgsUpgrade", "酒馆：升级", "快捷键", "keyboard", "U", "升级酒馆等级（仅购物阶段有效）"),
  mk("keyBgsHeroPower", "酒馆：英雄技能", "快捷键", "keyboard", "H", "使用英雄技能（仅购物阶段有效）"),
  mk("keyBgsTeammateBoard", "酒馆：队友棋盘", "快捷键", "keyboard", "T", "双人模式下显示/隐藏队友棋盘（仅购物阶段有效）"),
  mk("keyCopyBattleTag", "复制对手战网标签", "快捷键", "keyboard", "C + LeftControl", "复制游戏内对手战网 ID"),
  mk("keyCopySelectBattleTag", "复制所选对手战网标签", "快捷键", "keyboard", "Mouse0", "复制酒馆内所选对手战网 ID"),
  mk("keyConcede", "投降", "快捷键", "keyboard", "Space + LeftControl", "快捷投降"),
  mk("keyContinueMulligan", "结束回合", "快捷键", "keyboard", "Space", "结束回合或替换卡牌确认"),
  mk("keySquelch", "沉默对手", "快捷键", "keyboard", "Q + LeftControl", "屏蔽你对手的表情"),
  mk("keySoundMute", "静音/恢复音量", "快捷键", "keyboard", "S + LeftControl", "静音或恢复游戏音量"),
  mk("keyShutUpBob", "闭了，鲍勃", "快捷键", "keyboard", "B + LeftControl", "禁用或恢复鲍勃语音"),
  mk("keyRefund", "一键全额分解", "快捷键", "keyboard", "Z + LeftControl", "一键分解全额返尘的卡牌（需开启自动分解）"),
  mk("keyReadNewCards", "朕，已阅！", "快捷键", "keyboard", "R + LeftControl", "消除收藏内所有新卡牌标记"),
  mk("keyShowFPS", "显示/隐藏帧率", "快捷键", "keyboard", "P + LeftControl", "展示或隐藏游戏帧率信息"),
  mk("keyZeroDollarShopping", "零元购", "快捷键", "keyboard", "Alpha0", "商店零元购（暴雪已修复，注意风险）"),
  mk("keyEmoteGreetings", "问候", "快捷键", "keyboard", "Alpha1", "快捷表情：问候"),
  mk("keyEmoteWellPlayed", "称赞", "快捷键", "keyboard", "Alpha2", "快捷表情：称赞"),
  mk("keyEmoteThanks", "感谢", "快捷键", "keyboard", "Alpha3", "快捷表情：感谢"),
  mk("keyEmoteWow", "惊叹", "快捷键", "keyboard", "Alpha4", "快捷表情：惊叹"),
  mk("keyEmoteOops", "失误", "快捷键", "keyboard", "Alpha5", "快捷表情：失误"),
  mk("keyEmoteThreaten", "威胁", "快捷键", "keyboard", "Alpha6", "快捷表情：威胁"),
  // 模拟开包 & 设备
  mk("isFakeOpenEnable", "模拟开包状态", "开发", "bool", "false", "是否启用模拟开包（修改后建议重启炉石）"),
  mk("fakePackCount", "数量", "模拟", "int", "233", "模拟卡包数量"),
  mk("fakeBoosterDbId", "类型", "模拟", "enum", "GOLDEN_CLASSIC_PACK", "模拟卡包类型", { enumValues: ["CLASSIC", "GOLDEN_CLASSIC_PACK", "TITANS", "WHIZBANGS_WORKSHOP", "PERILS_IN_PARADISE", "THE_GREAT_DARK_BEYOND"] }),
  mk("fakeCatchupCount", "Catchup card num", "模拟", "int", "-1", "追赶包卡牌数量，小于5时数量随机"),
  mk("isFakeRandomResult", "随机结果", "模拟", "bool", "true", "是否启用随机开包结果"),
  mk("isFakeRandomRarity", "随机稀有度", "模拟", "bool", "true", "是否随机稀有度（基于随机结果）"),
  mk("isFakeRandomPremium", "随机品质", "模拟", "bool", "true", "是否随机品质（基于随机结果）"),
  mk("isFakeAtypicalRandomPremium", "随机其他特效", "模拟", "bool", "true", "随机品质中包括钻石或异画等"),
  mk("fakeRandomRarity", "稀有度类型", "模拟", "enum", "LEGENDARY", "指定随机稀有度", { enumValues: ["COMMON", "RARE", "EPIC", "LEGENDARY"] }),
  mk("fakeRandomPremium", "品质类型", "模拟", "enum", "GOLDEN", "指定品质", { enumValues: premiums }),
  mk("fakeCardID1", "卡牌1", "模拟", "int", "71984", "Card 1 DbID"),
  mk("fakeCardPremium1", "卡牌1品质", "模拟", "enum", "GOLDEN", "Card 1 Premium", { enumValues: premiums }),
  mk("fakeCardID2", "卡牌2", "模拟", "int", "71945", "Card 2 DbID"),
  mk("fakeCardPremium2", "卡牌2品质", "模拟", "enum", "GOLDEN", "Card 2 Premium", { enumValues: premiums }),
  mk("fakeCardID3", "卡牌3", "模拟", "int", "73446", "Card 3 DbID"),
  mk("fakeCardPremium3", "卡牌3品质", "模拟", "enum", "GOLDEN", "Card 3 Premium", { enumValues: premiums }),
  mk("fakeCardID4", "卡牌4", "模拟", "int", "71781", "Card 4 DbID"),
  mk("fakeCardPremium4", "卡牌4品质", "模拟", "enum", "GOLDEN", "Card 4 Premium", { enumValues: premiums }),
  mk("fakeCardID5", "卡牌5", "模拟", "int", "67040", "Card 5 DbID"),
  mk("fakeCardPremium5", "卡牌5品质", "模拟", "enum", "GOLDEN", "Card 5 Premium", { enumValues: premiums }),
  mk("fakeDevicePreset", "设备模拟模板", "模拟", "enum", "Default", "模拟设备模板（重启炉石后生效）", { enumValues: ["Default", "iPad", "iPhone", "Phone", "Tablet", "HuaweiPhone", "Custom"] }),
  mk("fakeDeviceOs", "设备模拟系统", "模拟", "enum", "PC", "当设备模板为 Custom 时有效", { enumValues: ["PC", "Mac", "iOS", "Android"] }),
  mk("fakeDeviceScreen", "设备屏幕大小", "模拟", "enum", "PC", "当设备模板为 Custom 时有效", { enumValues: ["Phone", "MiniTablet", "Tablet", "PC"] }),
  mk("fakeDeviceName", "设备设备型号", "模拟", "string", "HsMod", "当设备模板为 Custom 时有效"),
  // 开发
  mk("buyAdventure", "冒险购买", "开发", "enum", "DoNothing", "选择一个绝版冒险尝试金币购买", { enumValues: ["DoNothing", "BuyNAX", "BuyBRM", "BuyLOE", "BuyKara"] }),
  mk("isKarazhanFixEnable", "卡拉赞修复", "开发", "bool", "false", "卡拉赞黑鸦翱翔修复，打完请关闭"),
  mk("autoQuitTimer", "定时退出", "开发", "long", "0", "游戏运行 x 秒后在对局结束时自动退出，<=0 无效"),
  mk("autoRefershQuestTimer", "自动刷新任务", "开发", "long", "0", "游戏运行 x 秒后自动刷新 0 进度任务，<=0 无效"),
  mk("webServerPort", "网站端口", "开发", "int", "58744", "HsMod 内置 WebServer 监听端口", { min: 1, max: 65535 }),
  mk("isWebshellEnable", "Webshell", "开发", "bool", "false", "启用内置 WebShell 远程命令接口"),
  mk("isInternalModeEnable", "内部模式", "开发", "bool", "false", "切换到暴雪内部调试模式（需重启炉石）"),
  mk("webPageBackImg", "网页背景图", "开发", "string", "https://imgapi.cn/cos.php", "HsMod 内置网页的背景图片地址"),
  mk("hsLogPath", "炉石日志", "开发", "string", "", "炉石进程日志文件位置（相对于游戏目录）"),
  mk("hsMatchLogPath", "对局日志", "开发", "string", "BepInEx\\HsMod\\match.log", "炉石对局日志文件位置"),
];

export const MOCK_SKINS: SkinsDatabase = {
  loaded: true,
  categories: {
    coin: [
      { id: "-1", name: "不做修改" },
      { id: "1746", name: "初始幸运币" },
      { id: "64652", name: "通灵学园幸运币" },
      { id: "90852", name: "泰坦诸神星界幸运币" },
      { id: "110521", name: "深暗领域虚空幸运币" },
    ],
    cardBack: [
      { id: "-1", name: "不做修改" },
      { id: "0", name: "经典卡背" },
      { id: "1", name: "潘达利亚" },
      { id: "11", name: "传说" },
      { id: "152", name: "艾泽拉斯之星" },
    ],
    board: [
      { id: "-1", name: "不做修改" },
      { id: "1", name: "暴风城" },
      { id: "2", name: "奥格瑞玛" },
      { id: "42", name: "深暗领域星舰" },
    ],
    bgsBoard: [
      { id: "-1", name: "不做修改" },
      { id: "25", name: "达拉然紫罗兰城堡", subName: "达拉然" },
      { id: "38", name: "翡翠梦境林地", subName: "翡翠梦境" },
    ],
    bgsFinisher: [
      { id: "-1", name: "不做修改" },
      { id: "12", name: "拉格纳罗斯陨石打击", subName: "炎魔打击" },
      { id: "27", name: "霜之哀伤冰封终结", subName: "巫妖王打击" },
    ],
    bob: [
      { id: "-1", name: "不做修改" },
      { id: "60001", name: "经典调酒师鲍勃" },
      { id: "78211", name: "大法师卡德加" },
      { id: "91420", name: "维拉努斯" },
    ],
    pet: [
      { id: "-1", name: "不做修改" },
      { id: "0", name: "隐藏" },
      { id: "101", name: "暴龙王克鲁什" },
      { id: "102", name: "鱼人宝宝奔波尔霸" },
      { id: "103", name: "星界幼龙" },
    ],
    opposingPet: [
      { id: "-1", name: "不做修改" },
      { id: "0", name: "隐藏" },
      { id: "101", name: "暴龙王克鲁什" },
      { id: "102", name: "鱼人宝宝奔波尔霸" },
      { id: "103", name: "星界幼龙" },
    ],
    hero: [
      { id: "-1", name: "不做修改" },
      { id: "274", name: "玛法里奥·怒风" },
      { id: "57761", name: "大导师玛法里奥" },
      { id: "637", name: "吉安娜·普罗德摩尔" },
      { id: "893", name: "古尔丹" },
      { id: "1066", name: "阿尔萨斯王子" },
    ],
    bgsHero: [
      { id: "-1", name: "不做修改" },
      { id: "60211", name: "布莱恩·铜须" },
      { id: "60215", name: "海盗帕奇斯" },
      { id: "60230", name: "鼠王" },
    ],
  },
};

export const MOCK_GAME_INFO: GameInfo = {
  gamePath: "C:\\Program Files (x86)\\Hearthstone\\Hearthstone.exe",
  gameDir: "C:\\Program Files (x86)\\Hearthstone",
  hasNonAsciiPath: false,
  bepinexInstalled: true,
  hsmodVersion: "13.1.0.0",
  cfgExists: true,
  modDataDir: "C:\\Program Files (x86)\\Hearthstone\\ModData",
};

export const MOCK_RELEASE: ReleaseInfo = {
  version: "13.1.0.0",
  downloadUrl: "https://github.com/Cliencer/HsMod/releases/download/13.1.0.0/HsMod.dll",
  assetName: "HsMod.dll",
  size: 569344,
  sourceRepo: "Cliencer/HsMod",
};

export const MOCK_HSSKINS_CFG = `# 皮肤映射表
# 格式：原始皮肤ID:替换皮肤ID（支持逗号分隔多值实现随机皮肤）
274:57761
637:1066
`;

export const MOCK_MOD_TEXTURES: ModTextureItem[] = [
  {
    fileName: "进化融合怪-异画-VAC_958.jpg",
    fullPath: "C:\\Program Files (x86)\\Hearthstone\\ModData\\进化融合怪-异画-VAC_958.jpg",
    cardId: "VAC_958",
    isSignature: true,
    size: 186420,
  },
  {
    fileName: "奇利亚斯-TOY_330.png",
    fullPath: "C:\\Program Files (x86)\\Hearthstone\\ModData\\奇利亚斯-TOY_330.png",
    cardId: "TOY_330",
    isSignature: false,
    size: 245120,
  },
];

export const MOCK_BG_STATS: BgStatRecord[] = [
  { time: "2026-12-16 19:20:00", duo: false, place: 4, ratingBefore: 8120, ratingAfter: 8145, delta: 25, uncertain: false, synced: false, hero: "布莱恩·铜须" },
  { time: "2026-12-16 20:05:00", duo: false, place: 1, ratingBefore: 8145, ratingAfter: 8247, delta: 102, uncertain: false, synced: false, hero: "海盗帕奇斯" },
  { time: "2026-12-17 21:10:00", duo: false, place: 6, ratingBefore: 8247, ratingAfter: 8191, delta: -56, uncertain: false, synced: false, hero: "鼠王" },
  { time: "2026-12-18 18:40:00", duo: false, place: 2, ratingBefore: 8191, ratingAfter: 8262, delta: 71, uncertain: false, synced: false, hero: "布莱恩·铜须" },
  { time: "2026-12-18 22:15:00", duo: false, place: 3, ratingBefore: 8262, ratingAfter: 8308, delta: 46, uncertain: false, synced: false, hero: "米尔豪斯" },
  { time: "2026-12-19 11:30:00", duo: false, place: 1, ratingBefore: 8308, ratingAfter: 8405, delta: 97, uncertain: false, synced: false, hero: "海盗帕奇斯" },
  { time: "2026-12-19 14:10:00", duo: true, place: 1, ratingBefore: 7240, ratingAfter: 7342, delta: 102, uncertain: false, synced: false, hero: "芬利爵士" },
  { time: "2026-12-19 15:05:00", duo: true, place: 2, ratingBefore: 7342, ratingAfter: 7398, delta: 56, uncertain: false, synced: false, hero: "布莱恩·铜须" },
];

export const MOCK_LOG = `[Info   :   BepInEx] Loading [HsMod 13.1.0.0]
[Info   :     HsMod] WebServer listening on http://+:58744/
[Info   :     HsMod] BgSessionStats: loaded 8 games from history
[Info   :     HsMod] PatchActorMod: ModData directory ready (2 custom textures)
[Info   :     HsMod] HsMod initialized cleanly for Hearthstone 37.2.0`;

export const MOCK_APP_UPDATE: import("../api/bridge").AppUpdateInfo = {
  currentVersion: "2.0.1",
  latestVersion: "2.0.2",
  hasUpdate: true,
  releaseNotes:
    "- 优化版本检查与自动更新体验\n- 支持自定义 GitHub 加速镜像快速下载单文件 EXE\n- 修复若干界面交互细节",
  releaseUrl: "https://github.com/Cliencer/HsMod-Configuration/releases/latest",
  downloadUrl:
    "https://github.com/Cliencer/HsMod-Configuration/releases/download/2.0.2/HsModConfiguration.exe",
  assetName: "HsModConfiguration.exe",
  size: 3548160,
};
