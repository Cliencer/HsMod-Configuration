export interface SectionGroup {
  id: string;
  title: string;
  subtitle?: string;
  keys: string[];
  badge?: string;
}

export type PageId =
  | "general"
  | "battle"
  | "skins"
  | "shortcuts"
  | "simulation"
  | "bgstats"
  | "developer";

export interface NavItemDef {
  id: PageId;
  label: string;
  shortDesc: string;
  requiresData?: boolean;
}

export const NAV_ITEMS: NavItemDef[] = [
  { id: "general", label: "常规设置", shortDesc: "连接、安装与核心开关" },
  { id: "battle", label: "对战增强", shortDesc: "炉石、酒馆与佣兵增强" },
  { id: "skins", label: "皮肤与美化", shortDesc: "外观替换、英雄映射与卡牌MOD" },
  { id: "shortcuts", label: "快捷按键", shortDesc: "全局、酒馆购物与表情热键" },
  { id: "simulation", label: "模拟与设备", shortDesc: "模拟开包与设备伪装" },
  { id: "bgstats", label: "酒馆战绩", shortDesc: "单双排 MMR 走势与英雄统计" },
  { id: "developer", label: "高级工具", shortDesc: "开发选项、日志与 WebShell" },
];

/**
 * Curated grouping for every HsMod 13.1.0.0 configuration entry.
 * Any future HsMod config keys not listed here are automatically discovered
 * and surfaced in the Developer page's "新增 / 未分类配置" card so the tool never goes stale.
 */
export const PAGE_GROUPS: Record<Exclude<PageId, "bgstats">, SectionGroup[]> = {
  general: [
    {
      id: "global-core",
      title: "核心与性能",
      subtitle: "插件开关、帧率控制与变速齿轮",
      keys: [
        "isPluginEnable",
        "isModSettingsButtonShow",
        "isShortcutsEnable",
        "isTimeGearEnable",
        "timeGear",
        "isShowFPSEnable",
        "targetFrameRate",
        "configTemplate",
        "pluginLanague",
      ],
    },
    {
      id: "pack-automation",
      title: "开包与自动化",
      subtitle: "快速开包、自动分解与奖励领取",
      keys: [
        "isQuickPackOpeningEnable",
        "isAutoPackOpeningEnable",
        "isAutoRefundCardDisenchantEnable",
        "isAutoOpenBoxesRewardEnable",
        "isAutoRecvMercenaryRewardEnable",
        "isAutoReportEnable",
      ],
    },
    {
      id: "ui-optimization",
      title: "弹窗与体验优化",
      subtitle: "过滤广告、弹窗响应与防掉线控制",
      keys: [
        "isIdleKickEnable",
        "isIGMMessageShow",
        "isRewardToastShow",
        "isAlertPopupShow",
        "responseAlertPopup",
        "isAutoExit",
        "isOnApplicationFocus",
      ],
    },
    {
      id: "collection-qol",
      title: "收藏与套牌工具",
      subtitle: "卡牌 ID、数量显示与狂野防误选",
      keys: [
        "isShowCardLargeCount",
        "isShowCollectionCardIdEnable",
        "isAutoRedundantNDE",
        "isShowRetireForever",
        "checkCollDeckValidForMode",
        "isBypassDeckShareCodeCheckEnable",
      ],
    },
  ],
  battle: [
    {
      id: "battle-core",
      title: "对战加速与情报",
      subtitle: "快速战斗、卡牌追踪与对手信息",
      keys: [
        "isQuickModeEnable",
        "isCardTrackerEnable",
        "isCardRevealedEnable",
        "isMoveEnemyCardsEnable",
        "isSkipHeroIntro",
        "isFullnameShow",
        "isBlockStreamerMode",
        "isOpponentRankInGameShow",
        "shieldMainBoxLuckyDraw",
      ],
    },
    {
      id: "battle-emotes",
      title: "表情与交互控制",
      subtitle: "无冷却表情、自动屏蔽上限与思考表情",
      keys: [
        "isExtendedBMEnable",
        "isThinkEmotesEnable",
        "receiveEnemyEmoteLimit",
      ],
    },
    {
      id: "battle-effects",
      title: "卡牌品质与特效",
      subtitle: "金卡、钻石、异画优先级与原画导出",
      keys: [
        "isOpponentGoldenCardShow",
        "isSignatureCardStateEnable",
        "signatureFirst",
        "oldSignatureSave",
        "previewCardPlaySounds",
        "goldenCardState",
        "maxCardState",
        "SaveCardTextures",
      ],
    },
    {
      id: "battlegrounds",
      title: "酒馆战棋专项",
      subtitle: "对手 MMR、对局统计、藏品解锁与自动静默",
      badge: "HsMod 13.1",
      keys: [
        "isBgRankEnable",
        "isBgSessionStatsEnable",
        "isBgAutoSquelchEnable",
        "isShutUpBobEnable",
        "isBgsGoldenEnable",
        "isBgsSeasonTicketUnlock",
        "isBgsUnlockCollectionEnable",
      ],
    },
    {
      id: "mercenaries",
      title: "佣兵战纪专项",
      subtitle: "战斗缩放、钻石皮肤与随机皮肤",
      keys: [
        "isMercenaryBattleZoom",
        "mercenaryDiamondCardState",
        "randomMercenarySkinEnable",
      ],
    },
  ],
  skins: [
    {
      id: "skin-toggles",
      title: "皮肤全局与反和谐",
      subtitle: "反和谐、无中生友、默认英雄与卡牌插画 MOD",
      badge: "HsMod 13.1",
      keys: [
        "isPatchAssetLoader",
        "isFakePet",
        "isSkinDefalutHeroEnable",
        "ModTextures",
      ],
    },
  ],
  shortcuts: [
    {
      id: "sc-gear",
      title: "变速与网络",
      subtitle: "齿轮倍速调节与模拟拔线",
      keys: [
        "keyTimeGearUp",
        "keyTimeGearDown",
        "keyTimeGearDefault",
        "keyTimeGearMax",
        "keySimulateDisconnect",
      ],
    },
    {
      id: "sc-bg-shop",
      title: "酒馆战棋购物热键",
      subtitle: "仅在酒馆购物阶段生效，大幅提升操作效率",
      badge: "新增",
      keys: [
        "keyBgsRefresh",
        "keyBgsFreeze",
        "keyBgsUpgrade",
        "keyBgsHeroPower",
        "keyBgsTeammateBoard",
      ],
    },
    {
      id: "sc-match",
      title: "对局与社交操作",
      subtitle: "投降、结束回合、沉默对手与复制战网标签",
      keys: [
        "keyCopyBattleTag",
        "keyCopySelectBattleTag",
        "keyConcede",
        "keyContinueMulligan",
        "keySquelch",
      ],
    },
    {
      id: "sc-utility",
      title: "音频、收藏与实用工具",
      subtitle: "静音、屏蔽鲍勃、一键全额分解与帧率开关",
      keys: [
        "keySoundMute",
        "keyShutUpBob",
        "keyRefund",
        "keyReadNewCards",
        "keyShowFPS",
        "keyZeroDollarShopping",
      ],
    },
    {
      id: "sc-emotes",
      title: "快捷表情",
      subtitle: "数字键一键触发六大经典表情",
      keys: [
        "keyEmoteGreetings",
        "keyEmoteWellPlayed",
        "keyEmoteThanks",
        "keyEmoteWow",
        "keyEmoteOops",
        "keyEmoteThreaten",
      ],
    },
  ],
  simulation: [
    {
      id: "sim-pack-core",
      title: "模拟开包主控",
      subtitle: "自定义卡包数量、类型与追赶包数量",
      keys: [
        "isFakeOpenEnable",
        "fakePackCount",
        "fakeBoosterDbId",
        "fakeCatchupCount",
      ],
    },
    {
      id: "sim-pack-random",
      title: "随机规则与品质",
      subtitle: "控制随机结果、稀有度分布与异画/钻石特效",
      keys: [
        "isFakeRandomResult",
        "isFakeRandomRarity",
        "isFakeRandomPremium",
        "isFakeAtypicalRandomPremium",
        "fakeRandomRarity",
        "fakeRandomPremium",
      ],
    },
    {
      id: "sim-pack-cards",
      title: "固定卡牌槽位（1 ~ 5）",
      subtitle: "关闭随机结果时指定每张卡牌 DbID 与品质",
      keys: [
        "fakeCardID1",
        "fakeCardPremium1",
        "fakeCardID2",
        "fakeCardPremium2",
        "fakeCardID3",
        "fakeCardPremium3",
        "fakeCardID4",
        "fakeCardPremium4",
        "fakeCardID5",
        "fakeCardPremium5",
      ],
    },
    {
      id: "sim-device",
      title: "设备伪装模拟",
      subtitle: "用于领取 iPad / iPhone / Android / 华为等设备奖励（重启生效）",
      keys: [
        "fakeDevicePreset",
        "fakeDeviceOs",
        "fakeDeviceScreen",
        "fakeDeviceName",
      ],
    },
  ],
  developer: [
    {
      id: "dev-adventure",
      title: "冒险与特殊解锁",
      subtitle: "金币购买绝版冒险与卡拉赞修复（注意账号风险）",
      keys: ["buyAdventure", "isKarazhanFixEnable"],
    },
    {
      id: "dev-timers",
      title: "定时任务与自动化",
      subtitle: "定时退出游戏与自动刷新 0 进度任务（单位：秒，<=0 禁用）",
      badge: "HsMod 13.1",
      keys: ["autoQuitTimer", "autoRefershQuestTimer"],
    },
    {
      id: "dev-server",
      title: "内置服务与开发者模式",
      subtitle: "WebServer 端口、日志路径、WebShell 与内部调试模式",
      keys: [
        "webServerPort",
        "isWebshellEnable",
        "isInternalModeEnable",
        "webPageBackImg",
        "hsLogPath",
        "hsMatchLogPath",
      ],
    },
  ],
};

/** Skin selector fields mapped to their parsed category in SkinsDatabase */
export interface SkinFieldDef {
  configKey: string;
  category: string;
  title: string;
  note?: string;
}

export const SKIN_FIELDS: SkinFieldDef[] = [
  { configKey: "skinCoin", category: "coin", title: "幸运币", note: "对局中模拟拔线可实时更新" },
  { configKey: "skinCardBack", category: "cardBack", title: "卡背", note: "实时生效" },
  { configKey: "skinBoard", category: "board", title: "对战面板", note: "测试功能，酒馆中可能卡住" },
  { configKey: "skinBgsBoard", category: "bgsBoard", title: "酒馆战斗面板" },
  { configKey: "skinBgsFinisher", category: "bgsFinisher", title: "酒馆击杀特效" },
  { configKey: "skinBob", category: "bob", title: "鲍勃皮肤" },
  { configKey: "skinPet", category: "pet", title: "我方宠物", note: "0 可隐藏宠物" },
  { configKey: "skinOpposingPet", category: "opposingPet", title: "对手宠物", note: "0 可隐藏宠物" },
  { configKey: "skinHero", category: "hero", title: "全局英雄皮肤", note: "推荐使用下方 HsSkins.cfg 精确映射" },
  { configKey: "skinOpposingHero", category: "hero", title: "对手英雄皮肤", note: "优先级低于默认英雄开关" },
];

/** Friendly Chinese labels for HsMod enum values */
export const ENUM_LABELS: Record<string, string> = {
  Default: "默认（不做修改）",
  OnlyMy: "仅友方生效",
  All: "全部生效",
  Disabled: "禁用特效",
  DoNothing: "不修改（默认）",
  AwayFromKeyboard: "挂机模板",
  AntiAwayFromKeyboard: "反挂机 / 正常游玩模板",
  BuyNAX: "纳克萨玛斯的诅咒",
  BuyBRM: "黑石山的火焰",
  BuyLOE: "探险者协会",
  BuyKara: "卡拉赞之夜",
  DONOTHING: "不做响应",
  NORMAL: "普通",
  GOLDEN: "金色",
  DIAMOND: "钻石",
  SIGNATURE: "异画",
  COMMON: "普通（白）",
  RARE: "稀有（蓝）",
  EPIC: "史诗（紫）",
  LEGENDARY: "传说（橙）",
};

/** Keys explicitly handled by specialized sections/pages (so we can identify any extra/new keys) */
export const KNOWN_KEYS: Set<string> = new Set([
  ...Object.values(PAGE_GROUPS).flatMap((groups) => groups.flatMap((g) => g.keys)),
  ...SKIN_FIELDS.map((s) => s.configKey),
]);

/** Browser KeyboardEvent -> Unity KeyCode converter matching BepInEx KeyboardShortcut format */
export function keyboardEventToUnityShortcut(e: KeyboardEvent): string | null {
  const modifierKeys = new Set(["Control", "Shift", "Alt", "Meta"]);
  if (modifierKeys.has(e.key)) {
    return null;
  }

  let mainKey = "";
  const code = e.code;

  if (code.startsWith("Key") && code.length === 4) {
    mainKey = code.slice(3).toUpperCase();
  } else if (code.startsWith("Digit") && code.length === 6) {
    mainKey = "Alpha" + code.slice(5);
  } else if (code.startsWith("Numpad") && code.length === 7 && /\d/.test(code[6])) {
    mainKey = "Keypad" + code[6];
  } else if (/^F([1-9]|1[0-5])$/.test(code)) {
    mainKey = code;
  } else {
    const map: Record<string, string> = {
      ArrowUp: "UpArrow",
      ArrowDown: "DownArrow",
      ArrowLeft: "LeftArrow",
      ArrowRight: "RightArrow",
      Space: "Space",
      Enter: "Return",
      NumpadEnter: "KeypadEnter",
      Backspace: "Backspace",
      Tab: "Tab",
      Delete: "Delete",
      Insert: "Insert",
      Home: "Home",
      End: "End",
      PageUp: "PageUp",
      PageDown: "PageDown",
      Minus: "Minus",
      Equal: "Equals",
      BracketLeft: "LeftBracket",
      BracketRight: "RightBracket",
      Backslash: "Backslash",
      Semicolon: "Semicolon",
      Quote: "Quote",
      Comma: "Comma",
      Period: "Period",
      Slash: "Slash",
      Backquote: "BackQuote",
    };
    mainKey = map[code] || (e.key.length === 1 ? e.key.toUpperCase() : e.key);
  }

  if (!mainKey) return null;

  const mods: string[] = [];
  if (e.ctrlKey) mods.push("LeftControl");
  if (e.shiftKey) mods.push("LeftShift");
  if (e.altKey) mods.push("LeftAlt");

  return mods.length > 0 ? `${mainKey} + ${mods.join(" + ")}` : mainKey;
}

export const COMMON_UNITY_KEYS = [
  "None",
  "Mouse0",
  "Mouse1",
  "Mouse2",
  "Mouse3",
  "Mouse4",
  "Space",
  "UpArrow",
  "DownArrow",
  "LeftArrow",
  "RightArrow",
  "Alpha0",
  "Alpha1",
  "Alpha2",
  "Alpha3",
  "Alpha4",
  "Alpha5",
  "Alpha6",
  "Alpha7",
  "Alpha8",
  "Alpha9",
  "F1",
  "F2",
  "F3",
  "F5",
  "F6",
  "F7",
  "F8",
  "F9",
  "F10",
  "F11",
  "F12",
];

export const MIRROR_PRESETS = [
  { label: "直连 GitHub", value: "" },
  { label: "gh-proxy.com 镜像", value: "https://gh-proxy.com/" },
  { label: "ghfast.top 镜像", value: "https://ghfast.top/" },
];
