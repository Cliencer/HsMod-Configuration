use crate::models::{BgStatRecord, ConfigItem, SkinEntry, SkinsDatabase};
use std::collections::{HashMap, HashSet};

/// Maps known Chinese/English HsMod localized setting names back to canonical PluginConfig field names.
/// This allows offline HsMod.cfg editing and legacy HsMod /hsmod.cfg fallback to work seamlessly
/// with the exact same structured UI as HsMod 13.x's /api/config endpoint.
pub fn lookup_canonical_field(localized_name: &str) -> Option<&'static str> {
    match localized_name.trim() {
        // 全局 / Global
        "HsMod状态" | "HsMod Status" => Some("isPluginEnable"),
        "HsMod语言" | "HsMod Language" => Some("pluginLanague"),
        "设置模板" | "Configuration Template" => Some("configTemplate"),
        "快捷键状态" | "Shortcut Status" => Some("isShortcutsEnable"),
        "变速齿轮状态" | "Speed Gear Status" => Some("isTimeGearEnable"),
        "变速倍率" | "Speed Multiplier" => Some("timeGear"),
        "显示FPS" | "Show FPS" => Some("isShowFPSEnable"),
        "游戏帧率" | "Game Frame Rate" => Some("targetFrameRate"),
        "插件设置按钮" | "Mod Settings Button" => Some("isModSettingsButtonShow"),
        // 优化 / Optimization
        "游戏内消息" | "In-Game Messages" => Some("isIGMMessageShow"),
        "弹出消息" | "Popup Messages" => Some("isAlertPopupShow"),
        "弹出响应" | "Popup Response" => Some("responseAlertPopup"),
        "应用焦点" | "Application Focus" => Some("isOnApplicationFocus"),
        "结算展示" | "Settlement Display" => Some("isRewardToastShow"),
        "自动开盒" | "Auto Open Boxes" => Some("isAutoOpenBoxesRewardEnable"),
        "报错退出" | "Auto Exit on Error" => Some("isAutoExit"),
        "收藏卡牌数量" | "Show Card Quantity" => Some("isShowCardLargeCount"),
        "显示卡牌ID" | "Show Card ID" => Some("isShowCollectionCardIdEnable"),
        "卡组分享代码检测" | "Deck Share Code Check" => Some("isBypassDeckShareCodeCheckEnable"),
        "显示放弃" | "Show Concede" => Some("isShowRetireForever"),
        "允许掉线" | "Allow Disconnect" => Some("isIdleKickEnable"),
        "套牌模式检测" => Some("checkCollDeckValidForMode"),
        "自动置换卡牌" => Some("isAutoRedundantNDE"),
        // 开包 / Pack Opening
        "开包加速" | "Quick Pack Opening" => Some("isQuickPackOpeningEnable"),
        "自动开包" | "Auto Pack Opening" => Some("isAutoPackOpeningEnable"),
        "自动分解" | "Auto Disenchant" => Some("isAutoRefundCardDisenchantEnable"),
        // 好友 / Friends
        "自动举报" | "Auto Report" => Some("isAutoReportEnable"),
        "观战展示卡牌" | "Spectate Show Cards" => Some("isMoveEnemyCardsEnable"),
        // 炉石 / Hearthstone
        "快速战斗" | "Quick Battle" => Some("isQuickModeEnable"),
        "显示全名" | "Show Full Name" => Some("isFullnameShow"),
        "屏蔽主播模式" | "Block Streamer Mode" => Some("isBlockStreamerMode"),
        "显示天梯等级" | "Show Ladder Rank" => Some("isOpponentRankInGameShow"),
        "卡牌追踪" | "Card Tracker" => Some("isCardTrackerEnable"),
        "卡牌揭示" | "Card Reveal" => Some("isCardRevealedEnable"),
        "跳过英雄介绍" | "Skip Hero Intro" => Some("isSkipHeroIntro"),
        "表情无冷却" | "Emote No Cooldown" => Some("isExtendedBMEnable"),
        "思考表情" | "Think Emotes" => Some("isThinkEmotesEnable"),
        "表情数量" | "Emote Limit" => Some("receiveEnemyEmoteLimit"),
        "对手卡牌特效" | "Opponent Card Effects" => Some("isOpponentGoldenCardShow"),
        "异画特效" | "Signature Card Effects" => Some("isSignatureCardStateEnable"),
        "异画优先" => Some("signatureFirst"),
        "卡牌预览播放音效" => Some("previewCardPlaySounds"),
        "美化旧异画" => Some("oldSignatureSave"),
        "金卡特效" | "Golden Card Effects" => Some("goldenCardState"),
        "卡牌最高特效" | "Max Card Effects" => Some("maxCardState"),
        "屏蔽主页暗月宝藏" => Some("shieldMainBoxLuckyDraw"),
        "卡牌原画导出" => Some("SaveCardTextures"),
        // 佣兵 / Mercenaries
        "自动领奖" | "Auto Claim Rewards" => Some("isAutoRecvMercenaryRewardEnable"),
        "允许缩放" | "Allow Zoom" => Some("isMercenaryBattleZoom"),
        "钻石皮肤替换" | "Diamond Skin Replace" => Some("mercenaryDiamondCardState"),
        "随机皮肤" | "Random Skin" => Some("randomMercenarySkinEnable"),
        // 酒馆 / Battlegrounds
        "沉默鲍勃" | "Shut Up Bob" => Some("isShutUpBobEnable"),
        "酒馆镀金" | "BG Golden" => Some("isBgsGoldenEnable"),
        "酒馆礼遇解锁" | "Unlock BG Perks" => Some("isBgsSeasonTicketUnlock"),
        "解锁酒馆藏品" | "Unlock BG Collection" => Some("isBgsUnlockCollectionEnable"),
        "对手MMR" | "Opponent MMR" => Some("isBgRankEnable"),
        "对局统计" | "Session Stats" => Some("isBgSessionStatsEnable"),
        "自动静默表情" | "Auto Squelch Emotes" => Some("isBgAutoSquelchEnable"),
        // 皮肤 / Skins
        "反和谐" | "Anti-Censorship" => Some("isPatchAssetLoader"),
        "硬币" | "Coin" => Some("skinCoin"),
        "卡背" | "Card Back" => Some("skinCardBack"),
        "对战面板" | "Battle Board" => Some("skinBoard"),
        "酒馆战斗面板" | "BG Board" => Some("skinBgsBoard"),
        "酒馆击杀特效" | "BG Finisher" => Some("skinBgsFinisher"),
        "鲍勃" | "Bob" => Some("skinBob"),
        "无中生友" => Some("isFakePet"),
        "宠物" | "Pet" => Some("skinPet"),
        "对手宠物" | "Opposing Pet" => Some("skinOpposingPet"),
        "默认英雄" | "Default Hero" => Some("isSkinDefalutHeroEnable"),
        "英雄" | "Hero" => Some("skinHero"),
        "对手英雄" | "Opposing Hero" => Some("skinOpposingHero"),
        // 卡牌美化
        "卡牌MOD" => Some("ModTextures"),
        // 快捷键 / Shortcuts
        "齿轮倍率+1" => Some("keyTimeGearUp"),
        "齿轮倍率-1" => Some("keyTimeGearDown"),
        "齿轮倍率归零" => Some("keyTimeGearDefault"),
        "齿轮倍率最大" => Some("keyTimeGearMax"),
        "模拟拔线" => Some("keySimulateDisconnect"),
        "复制对手战网标签" => Some("keyCopyBattleTag"),
        "复制所选对手战网标签" => Some("keyCopySelectBattleTag"),
        "投降" => Some("keyConcede"),
        "结束回合" => Some("keyContinueMulligan"),
        "沉默对手" => Some("keySquelch"),
        "静音/恢复音量" => Some("keySoundMute"),
        "闭了，鲍勃" => Some("keyShutUpBob"),
        "一键全额分解" => Some("keyRefund"),
        "零元购" => Some("keyZeroDollarShopping"),
        "朕，已阅！" => Some("keyReadNewCards"),
        "显示/隐藏帧率" => Some("keyShowFPS"),
        "酒馆：刷新" => Some("keyBgsRefresh"),
        "酒馆：冻结" => Some("keyBgsFreeze"),
        "酒馆：升级" => Some("keyBgsUpgrade"),
        "酒馆：英雄技能" => Some("keyBgsHeroPower"),
        "酒馆：队友棋盘" => Some("keyBgsTeammateBoard"),
        "问候" => Some("keyEmoteGreetings"),
        "称赞" => Some("keyEmoteWellPlayed"),
        "感谢" => Some("keyEmoteThanks"),
        "惊叹" => Some("keyEmoteWow"),
        "失误" => Some("keyEmoteOops"),
        "威胁" => Some("keyEmoteThreaten"),
        // 开发 / Dev
        "炉石日志" => Some("hsLogPath"),
        "对局日志" => Some("hsMatchLogPath"),
        "定时退出" => Some("autoQuitTimer"),
        "自动刷新任务" => Some("autoRefershQuestTimer"),
        "模拟开包状态" => Some("isFakeOpenEnable"),
        "冒险购买" => Some("buyAdventure"),
        "卡拉赞修复" => Some("isKarazhanFixEnable"),
        "网站端口" => Some("webServerPort"),
        "网页背景图" => Some("webPageBackImg"),
        "Webshell" => Some("isWebshellEnable"),
        "内部模式" => Some("isInternalModeEnable"),
        // 模拟 / Simulation
        "设备模拟模板" => Some("fakeDevicePreset"),
        "设备模拟系统" => Some("fakeDeviceOs"),
        "设备屏幕大小" => Some("fakeDeviceScreen"),
        "设备设备型号" => Some("fakeDeviceName"),
        "数量" => Some("fakePackCount"),
        "类型" => Some("fakeBoosterDbId"),
        "随机结果" => Some("isFakeRandomResult"),
        "随机稀有度" => Some("isFakeRandomRarity"),
        "随机品质" => Some("isFakeRandomPremium"),
        "随机其他特效" => Some("isFakeAtypicalRandomPremium"),
        "稀有度类型" => Some("fakeRandomRarity"),
        "品质类型" => Some("fakeRandomPremium"),
        "Catchup card num" => Some("fakeCatchupCount"),
        "卡牌1" => Some("fakeCardID1"),
        "卡牌1品质" => Some("fakeCardPremium1"),
        "卡牌2" => Some("fakeCardID2"),
        "卡牌2品质" => Some("fakeCardPremium2"),
        "卡牌3" => Some("fakeCardID3"),
        "卡牌3品质" => Some("fakeCardPremium3"),
        "卡牌4" => Some("fakeCardID4"),
        "卡牌4品质" => Some("fakeCardPremium4"),
        "卡牌5" => Some("fakeCardID5"),
        "卡牌5品质" => Some("fakeCardPremium5"),
        "HsMod.Init.Language" => Some("pluginInitLanague"),
        "HsMod.Init.Eula" => Some("isEulaRead"),
        _ => None,
    }
}

/// Parses BepInEx `HsMod.cfg` text format into structured `ConfigItem` entries.
pub fn parse_hsmod_cfg(content: &str) -> Vec<ConfigItem> {
    let mut items = Vec::new();
    let mut current_section = String::new();
    let mut desc_lines: Vec<String> = Vec::new();
    let mut setting_type = String::new();
    let mut default_value: Option<String> = None;
    let mut acceptable_values: Option<Vec<String>> = None;
    let mut min_val: Option<f64> = None;
    let mut max_val: Option<f64> = None;

    for raw_line in content.lines() {
        let line = raw_line.trim_start_matches('\u{feff}').trim();
        if line.is_empty() {
            continue;
        }
        if line.starts_with('[') && line.ends_with(']') && !line.starts_with("##") {
            current_section = line[1..line.len() - 1].trim().to_string();
            desc_lines.clear();
            setting_type.clear();
            default_value = None;
            acceptable_values = None;
            min_val = None;
            max_val = None;
            continue;
        }
        if let Some(rest) = line.strip_prefix("##") {
            let trimmed = rest.trim();
            if !trimmed.is_empty() {
                desc_lines.push(trimmed.to_string());
            }
            continue;
        }
        if let Some(rest) = line.strip_prefix('#') {
            let comment = rest.trim();
            if let Some(v) = comment.strip_prefix("Setting type:") {
                setting_type = v.trim().to_string();
            } else if let Some(v) = comment.strip_prefix("Default value:") {
                default_value = Some(v.trim().to_string());
            } else if let Some(v) = comment.strip_prefix("Acceptable values:") {
                let vals: Vec<String> = v
                    .split(',')
                    .map(|s| s.trim().to_string())
                    .filter(|s| !s.is_empty())
                    .collect();
                if !vals.is_empty() {
                    acceptable_values = Some(vals);
                }
            } else if let Some(v) = comment.strip_prefix("Acceptable value range:") {
                let (min, max) = parse_range_bounds(v);
                min_val = min;
                max_val = max;
            }
            continue;
        }

        if let Some((raw_k, raw_v)) = line.split_once('=') {
            let cfg_name = raw_k.trim().to_string();
            let value = raw_v.trim().to_string();
            if !cfg_name.is_empty() {
                let canonical = lookup_canonical_field(&cfg_name)
                    .map(|s| s.to_string())
                    .unwrap_or_else(|| cfg_name.clone());
                let api_key = if lookup_canonical_field(&cfg_name).is_some() {
                    format!("{canonical}.name")
                } else {
                    cfg_name.clone()
                };
                let value_type = map_bepinex_type(&setting_type, acceptable_values.is_some());
                let is_advanced = matches!(
                    canonical.as_str(),
                    "pluginInitLanague" | "isEulaRead" | "isDynamicFpsEnable"
                );
                items.push(ConfigItem {
                    key: canonical,
                    name: cfg_name,
                    label: current_section.clone(),
                    description: desc_lines.join(" "),
                    value_type,
                    value,
                    default_value: default_value.take(),
                    is_advanced,
                    enum_values: acceptable_values.take(),
                    min: min_val.take(),
                    max: max_val.take(),
                    key_codes: None,
                    api_key,
                });
            }
            desc_lines.clear();
            setting_type.clear();
        }
    }

    items
}

fn map_bepinex_type(raw: &str, has_acceptable_values: bool) -> String {
    match raw.trim() {
        "Boolean" => "bool".into(),
        "Int32" => "int".into(),
        "Int64" => "long".into(),
        "Single" | "Float" | "Double" => "float".into(),
        "KeyboardShortcut" => "keyboard".into(),
        "String" => "string".into(),
        _ if has_acceptable_values => "enum".into(),
        _ => "string".into(),
    }
}

fn parse_range_bounds(text: &str) -> (Option<f64>, Option<f64>) {
    // Format: "From -32 to 32" or "From -1 to 2333"
    let nums: Vec<f64> = text
        .split(|c: char| !(c.is_ascii_digit() || c == '-' || c == '.'))
        .filter(|tok| !tok.is_empty() && *tok != "-" && *tok != ".")
        .filter_map(|tok| tok.parse::<f64>().ok())
        .collect();
    if nums.len() >= 2 {
        (Some(nums[0]), Some(nums[1]))
    } else {
        (None, None)
    }
}

/// Updates key values inside a BepInEx `HsMod.cfg` file while preserving comments, section order, and formatting.
pub fn update_hsmod_cfg_content(
    content: &str,
    updates: &[(String, String, String)], // (section, cfg_key, new_value)
) -> (String, usize) {
    let line_ending = if content.contains("\r\n") { "\r\n" } else { "\n" };
    let mut current_section = String::new();
    let mut updated_count = 0usize;
    let mut out_lines: Vec<String> = Vec::new();

    for raw_line in content.lines() {
        let trimmed = raw_line.trim_start_matches('\u{feff}').trim();
        if trimmed.starts_with('[') && trimmed.ends_with(']') && !trimmed.starts_with("##") {
            current_section = trimmed[1..trimmed.len() - 1].trim().to_string();
            out_lines.push(raw_line.to_string());
            continue;
        }
        if !trimmed.is_empty() && !trimmed.starts_with('#') {
            if let Some((raw_k, _)) = raw_line.split_once('=') {
                let k = raw_k.trim();
                let matched = updates.iter().find(|(sec, key, _)| {
                    key == k && (sec.is_empty() || sec == &current_section)
                });
                if let Some((_, _, new_val)) = matched {
                    out_lines.push(format!("{k} = {new_val}"));
                    updated_count += 1;
                    continue;
                }
            }
        }
        out_lines.push(raw_line.to_string());
    }

    let mut result = out_lines.join(line_ending);
    if content.ends_with('\n') {
        result.push_str(line_ending);
    }
    (result, updated_count)
}

/// Parses HsMod's `skins.log` into categorized deduplicated skin entries.
pub fn parse_skins_log(content: &str) -> SkinsDatabase {
    let mut categories: HashMap<String, Vec<SkinEntry>> = HashMap::new();
    let mut seen: HashMap<String, HashSet<String>> = HashMap::new();

    let default_cats = [
        "coin",
        "cardBack",
        "board",
        "bgsBoard",
        "bgsFinisher",
        "bob",
        "pet",
        "opposingPet",
        "hero",
        "bgsHero",
    ];
    for cat in default_cats {
        let mut list = vec![SkinEntry {
            id: "-1".into(),
            name: "不做修改".into(),
            sub_name: None,
        }];
        let mut set = HashSet::new();
        set.insert("-1".into());
        if cat == "pet" || cat == "opposingPet" {
            list.push(SkinEntry {
                id: "0".into(),
                name: "隐藏".into(),
                sub_name: None,
            });
            set.insert("0".into());
        }
        categories.insert(cat.into(), list);
        seen.insert(cat.into(), set);
    }

    let lines: Vec<&str> = content
        .lines()
        .map(|l| l.trim_start_matches('\u{feff}').trim_end())
        .filter(|l| !l.trim().is_empty())
        .collect();

    if lines.is_empty() {
        return SkinsDatabase {
            loaded: false,
            categories,
        };
    }

    let mut current_kind = "";
    let mut data_rows = 0usize;

    let mut push_entry = |cat: &str, id: String, name: String, sub_name: Option<String>| {
        if id.is_empty() {
            return;
        }
        let set = seen.entry(cat.to_string()).or_default();
        if set.insert(id.clone()) {
            let display = if name.trim().is_empty() {
                format!("#{id}")
            } else {
                name
            };
            categories
                .entry(cat.to_string())
                .or_default()
                .push(SkinEntry {
                    id,
                    name: display,
                    sub_name,
                });
        }
    };

    for line in lines {
        if line.starts_with('#') {
            if line.contains("硬币皮肤") {
                current_kind = "coin";
            } else if line.contains("卡背信息") {
                current_kind = "cardBack";
            } else if line.contains("游戏面板信息") {
                current_kind = "board";
            } else if line.contains("酒馆战斗面板") {
                current_kind = "bgsBoard";
            } else if line.contains("酒馆终结特效") {
                current_kind = "bgsFinisher";
            } else if line.contains("英雄皮肤") {
                current_kind = "hero_mixed";
            } else if line.contains("宠物皮肤") {
                current_kind = "pet_mixed";
            }
            continue;
        }

        let parts: Vec<&str> = line.split('\t').collect();
        if parts.len() < 2 {
            continue;
        }
        let id = parts[0].trim().to_string();
        let name = parts[1].trim().to_string();
        let col2 = parts.get(2).map(|s| s.trim()).unwrap_or("");
        data_rows += 1;

        match current_kind {
            "hero_mixed" => {
                let target_cat = match col2 {
                    "BATTLEGROUNDS_HERO" => "bgsHero",
                    "BATTLEGROUNDS_GUIDE" => "bob",
                    _ => "hero",
                };
                push_entry(target_cat, id, name, Some(col2.to_string()));
            }
            "pet_mixed" => {
                push_entry("pet", id.clone(), name.clone(), None);
                push_entry("opposingPet", id, name, None);
            }
            "bgsBoard" | "bgsFinisher" => {
                let display = if !col2.is_empty() && col2 != name {
                    col2.to_string()
                } else {
                    name.clone()
                };
                let sub = if !name.is_empty() && name != display {
                    Some(name)
                } else {
                    None
                };
                push_entry(current_kind, id, display, sub);
            }
            "" => {}
            other => {
                push_entry(other, id, name, None);
            }
        }
    }

    SkinsDatabase {
        loaded: data_rows > 0,
        categories,
    }
}

/// Parses HsMod 13.x `bg_session.csv` (semicolon-delimited).
pub fn parse_bg_session_csv(content: &str) -> Vec<BgStatRecord> {
    let mut records = Vec::new();
    for raw_line in content.lines() {
        let line = raw_line.trim_start_matches('\u{feff}').trim();
        if line.is_empty() || line.starts_with("time;") {
            continue;
        }
        let parts: Vec<&str> = line.split(';').collect();
        if parts.len() < 6 {
            continue;
        }
        let Ok(place) = parts[2].trim().parse::<i32>() else {
            continue;
        };
        let Ok(rating_before) = parts[3].trim().parse::<i32>() else {
            continue;
        };
        let Ok(rating_after) = parts[4].trim().parse::<i32>() else {
            continue;
        };
        let delta = parts[5]
            .trim()
            .parse::<i32>()
            .unwrap_or(rating_after - rating_before);
        let note = parts.get(6).map(|s| s.trim()).unwrap_or("");
        let hero = parts.get(7).map(|s| s.trim()).unwrap_or("").to_string();
        records.push(BgStatRecord {
            time: parts[0].trim().to_string(),
            duo: parts[1].trim() == "duo",
            place,
            rating_before,
            rating_after,
            delta,
            uncertain: note == "uncertain",
            synced: note == "synced",
            hero,
        });
    }
    records
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_and_update_hsmod_cfg() {
        let sample = "\
[全局]

## 变速齿轮倍速，1和0倍率相同，负数表示变慢
# Setting type: Single
# Default value: 0
# Acceptable value range: From -32 to 32
变速倍率 = 0

## 是否启用快捷键
# Setting type: Boolean
# Default value: false
快捷键状态 = false

[炉石]

## 强制金卡特效
# Setting type: CardState
# Default value: Default
# Acceptable values: Default, OnlyMy, All, Disabled
金卡特效 = Default
";
        let items = parse_hsmod_cfg(sample);
        assert_eq!(items.len(), 3);
        assert_eq!(items[0].key, "timeGear");
        assert_eq!(items[0].value_type, "float");
        assert_eq!(items[0].min, Some(-32.0));
        assert_eq!(items[0].max, Some(32.0));
        assert_eq!(items[1].key, "isShortcutsEnable");
        assert_eq!(items[1].value_type, "bool");
        assert_eq!(items[2].key, "goldenCardState");
        assert_eq!(items[2].value_type, "enum");
        assert_eq!(
            items[2].enum_values.as_ref().unwrap(),
            &vec!["Default", "OnlyMy", "All", "Disabled"]
        );

        let (updated, count) = update_hsmod_cfg_content(
            sample,
            &[
                ("全局".into(), "变速倍率".into(), "4".into()),
                ("炉石".into(), "金卡特效".into(), "All".into()),
            ],
        );
        assert_eq!(count, 2);
        assert!(updated.contains("变速倍率 = 4"));
        assert!(updated.contains("金卡特效 = All"));
        assert!(updated.contains("## 变速齿轮倍速"));
    }

    #[test]
    fn test_parse_skins_log() {
        let sample = "\
# 2026/12/19 10:00:00\t获取到硬币皮肤如下：
# [CARD_ID]\t[Name]
1746\t初始幸运币
1746\t初始幸运币
# 2026/12/19 10:00:00\t获取到英雄皮肤（包括酒馆）如下：
# [CARD_ID]\t[Name]\t[HeroType]
274\t玛法里奥·怒风\tNORMAL
60001\t调酒师鲍勃\tBATTLEGROUNDS_GUIDE
60002\t布莱恩·铜须\tBATTLEGROUNDS_HERO
# 2026/12/19 10:00:00\t获取到宠物皮肤如下：
# [PET_ID]\t[Name]
101\t暴龙王克鲁什
";
        let db = parse_skins_log(sample);
        assert!(db.loaded);
        assert_eq!(db.categories["coin"].len(), 2); // -1 + 1746 deduplicated
        assert_eq!(db.categories["bob"].len(), 2);
        assert_eq!(db.categories["hero"].len(), 2);
        assert_eq!(db.categories["bgsHero"].len(), 2);
        assert_eq!(db.categories["pet"].len(), 3); // -1, 0, 101
        assert_eq!(db.categories["opposingPet"].len(), 3);
    }

    #[test]
    fn test_parse_bg_session_csv() {
        let sample = "\
time;mode;place;rating_before;rating_after;delta;note;hero
2026-12-18 20:00:00;solo;1;7800;7902;102;;布莱恩·铜须
2026-12-18 20:35:00;duo;3;6500;6465;-35;uncertain;芬利爵士
2026-12-18 21:00:00;solo;0;7902;7950;48;synced;
";
        let recs = parse_bg_session_csv(sample);
        assert_eq!(recs.len(), 3);
        assert_eq!(recs[0].place, 1);
        assert_eq!(recs[0].delta, 102);
        assert!(!recs[0].duo);
        assert!(recs[1].duo);
        assert!(recs[1].uncertain);
        assert!(recs[2].synced);
    }
}
