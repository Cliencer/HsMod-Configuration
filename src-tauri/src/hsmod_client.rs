use crate::cfg_parser::{parse_bg_session_csv, parse_hsmod_cfg, parse_skins_log};
use crate::models::{
    AliveResponse, BgStatRecord, ConfigItem, ConfigPayload, SaveConfigItem, SaveError, SaveResult,
    SkinsDatabase,
};
use serde::Deserialize;
use std::collections::HashMap;
use std::time::Duration;

fn build_local_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .connect_timeout(Duration::from_millis(2500))
        .timeout(Duration::from_secs(8))
        .no_proxy()
        .build()
        .map_err(|e| format!("初始化 HTTP 客户端失败: {e}"))
}

fn base_url(host: &str, port: &str) -> String {
    let clean_host = host
        .trim()
        .trim_start_matches("http://")
        .trim_start_matches("https://")
        .trim_end_matches('/');
    let clean_port = port.trim();
    format!("http://{clean_host}:{clean_port}")
}

#[derive(Deserialize)]
struct RawAlive {
    pid: Option<i64>,
    login: Option<serde_json::Value>,
}

pub async fn check_alive(host: &str, port: &str) -> AliveResponse {
    let Ok(client) = build_local_client() else {
        return AliveResponse {
            pid: 0,
            login: false,
            reachable: false,
        };
    };
    let url = format!("{}/alive", base_url(host, port));
    match client.get(&url).send().await {
        Ok(resp) if resp.status().is_success() => {
            if let Ok(text) = resp.text().await {
                if let Ok(parsed) = serde_json::from_str::<RawAlive>(&text) {
                    let login = match parsed.login {
                        Some(serde_json::Value::Bool(b)) => b,
                        Some(serde_json::Value::String(s)) => s.eq_ignore_ascii_case("true"),
                        _ => false,
                    };
                    return AliveResponse {
                        pid: parsed.pid.unwrap_or(0),
                        login,
                        reachable: true,
                    };
                }
            }
            AliveResponse {
                pid: 0,
                login: false,
                reachable: false,
            }
        }
        _ => AliveResponse {
            pid: 0,
            login: false,
            reachable: false,
        },
    }
}

#[derive(Deserialize)]
struct ApiConfigRoot {
    language: Option<String>,
    groups: HashMap<String, Vec<ApiConfigEntry>>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ApiConfigEntry {
    key: String,
    name: String,
    label: String,
    description: Option<String>,
    #[serde(rename = "type")]
    value_type: String,
    value: serde_json::Value,
    is_advanced: Option<bool>,
    enum_values: Option<Vec<String>>,
    min: Option<f64>,
    max: Option<f64>,
    key_codes: Option<Vec<String>>,
}

fn json_val_to_string(v: &serde_json::Value) -> String {
    match v {
        serde_json::Value::String(s) => s.clone(),
        serde_json::Value::Bool(b) => b.to_string(),
        serde_json::Value::Number(n) => n.to_string(),
        serde_json::Value::Null => String::new(),
        other => other.to_string(),
    }
}

pub async fn fetch_config(
    host: &str,
    port: &str,
    lang: Option<&str>,
) -> Result<ConfigPayload, String> {
    let client = build_local_client()?;
    let base = base_url(host, port);

    // 1. Prefer modern HsMod 12.x/13.x JSON metadata endpoint: GET /api/config
    let api_url = match lang {
        Some(l) if !l.trim().is_empty() && l != "auto" => format!("{base}/api/config?lang={l}"),
        _ => format!("{base}/api/config"),
    };

    if let Ok(resp) = client.get(&api_url).send().await {
        if resp.status().is_success() {
            if let Ok(text) = resp.text().await {
                if let Ok(root) = serde_json::from_str::<ApiConfigRoot>(&text) {
                    let mut items = Vec::new();
                    for (_group, entries) in root.groups {
                        for e in entries {
                            let api_key = format!("{}.name", e.key);
                            items.push(ConfigItem {
                                key: e.key,
                                name: e.name,
                                label: e.label,
                                description: e.description.unwrap_or_default(),
                                value_type: e.value_type,
                                value: json_val_to_string(&e.value),
                                default_value: None,
                                is_advanced: e.is_advanced.unwrap_or(false),
                                enum_values: e.enum_values,
                                min: e.min,
                                max: e.max,
                                key_codes: e.key_codes,
                                api_key,
                            });
                        }
                    }
                    if !items.is_empty() {
                        return Ok(ConfigPayload {
                            mode: "online".into(),
                            language: root.language.unwrap_or_else(|| "zhCN".into()),
                            items,
                        });
                    }
                }
            }
        }
    }

    // 2. Fallback for older HsMod versions: GET /hsmod.cfg
    let cfg_url = format!("{base}/hsmod.cfg");
    let resp = client
        .get(&cfg_url)
        .send()
        .await
        .map_err(|e| format!("无法连接 HsMod 本地服务: {e}"))?;
    if !resp.status().is_success() {
        return Err(format!("获取 hsmod.cfg 失败: HTTP {}", resp.status()));
    }
    let text = resp
        .text()
        .await
        .map_err(|e| format!("读取 hsmod.cfg 响应失败: {e}"))?;
    let items = parse_hsmod_cfg(&text);
    Ok(ConfigPayload {
        mode: "online".into(),
        language: "zhCN".into(),
        items,
    })
}

#[derive(Deserialize)]
struct PostConfigResp {
    status: Option<u16>,
    output: Option<String>,
}

/// Saves changed items sequentially to respect HsMod's `WebServer.pluginConfigLock`.
pub async fn save_configs(
    host: &str,
    port: &str,
    items: &[SaveConfigItem],
) -> Result<SaveResult, String> {
    let client = build_local_client()?;
    let url = format!("{}/config", base_url(host, port));
    let mut succeeded = 0usize;
    let mut failed = Vec::new();

    for item in items {
        let payload = serde_json::json!({
            "key": item.api_key,
            "value": item.value,
        });
        match client.post(&url).json(&payload).send().await {
            Ok(resp) => {
                let http_ok = resp.status().is_success();
                let body = resp.text().await.unwrap_or_default();
                if let Ok(parsed) = serde_json::from_str::<PostConfigResp>(&body) {
                    if parsed.status.unwrap_or(if http_ok { 200 } else { 500 }) == 200 {
                        succeeded += 1;
                    } else {
                        failed.push(SaveError {
                            key: item.cfg_key.clone(),
                            message: parsed.output.unwrap_or_else(|| "保存被插件拒绝".into()),
                        });
                    }
                } else if http_ok {
                    succeeded += 1;
                } else {
                    failed.push(SaveError {
                        key: item.cfg_key.clone(),
                        message: if body.is_empty() {
                            "请求失败".into()
                        } else {
                            body
                        },
                    });
                }
            }
            Err(e) => {
                failed.push(SaveError {
                    key: item.cfg_key.clone(),
                    message: e.to_string(),
                });
            }
        }
    }

    Ok(SaveResult { succeeded, failed })
}

pub async fn fetch_skins(
    host: &str,
    port: &str,
    trigger_dump: bool,
) -> Result<SkinsDatabase, String> {
    let client = build_local_client()?;
    let base = base_url(host, port);

    if trigger_dump {
        // Calling /skins invokes Utils.LeakInfo.Skins() inside HsMod and immediately writes skins.log!
        let _ = client.get(format!("{base}/skins")).send().await;
    }

    let url = format!("{base}/skins.log");
    let resp = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("拉取皮肤数据库失败: {e}"))?;
    let text = if resp.status().is_success() {
        resp.text().await.unwrap_or_default()
    } else {
        String::new()
    };

    let mut db = parse_skins_log(&text);
    // If skins.log hasn't been dumped yet, automatically trigger /skins once and re-read
    if !db.loaded && !trigger_dump {
        let _ = client.get(format!("{base}/skins")).send().await;
        if let Ok(retry) = client.get(&url).send().await {
            if retry.status().is_success() {
                if let Ok(retry_text) = retry.text().await {
                    db = parse_skins_log(&retry_text);
                }
            }
        }
    }
    Ok(db)
}

pub async fn fetch_hsskins_cfg(host: &str, port: &str) -> Result<String, String> {
    let client = build_local_client()?;
    let url = format!("{}/hsskins.cfg", base_url(host, port));
    let resp = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("读取 HsSkins.cfg 失败: {e}"))?;
    if !resp.status().is_success() {
        return Err(format!("读取 HsSkins.cfg 失败: HTTP {}", resp.status()));
    }
    resp.text()
        .await
        .map_err(|e| format!("解析 HsSkins.cfg 响应失败: {e}"))
}

pub async fn save_hsskins_cfg(host: &str, port: &str, content: &str) -> Result<String, String> {
    let client = build_local_client()?;
    let url = format!("{}/update", base_url(host, port));
    let payload = serde_json::json!({
        "key": "hsskins.cfg",
        "value": content,
    });
    let resp = client
        .post(&url)
        .json(&payload)
        .send()
        .await
        .map_err(|e| format!("更新 HsSkins.cfg 失败: {e}"))?;
    let status = resp.status();
    let body = resp.text().await.unwrap_or_default();
    if status.is_success() {
        Ok(body)
    } else {
        Err(format!("更新 HsSkins.cfg 失败 (HTTP {status}): {body}"))
    }
}

pub async fn run_webshell(host: &str, port: &str, command: &str) -> Result<String, String> {
    let client = build_local_client()?;
    let url = format!("{}/webshell", base_url(host, port));
    let payload = serde_json::json!({ "command": command });
    let resp = client
        .post(&url)
        .json(&payload)
        .send()
        .await
        .map_err(|e| format!("执行 WebShell 命令失败: {e}"))?;
    let body = resp.text().await.unwrap_or_default();
    Ok(body)
}

pub async fn fetch_bepinex_log(host: &str, port: &str) -> Result<String, String> {
    let client = build_local_client()?;
    let url = format!("{}/bepinex.min.log", base_url(host, port));
    let resp = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("读取 BepInEx 日志失败: {e}"))?;
    resp.text()
        .await
        .map_err(|e| format!("解析日志失败: {e}"))
}

pub async fn fetch_bg_stats(host: &str, port: &str) -> Result<Vec<BgStatRecord>, String> {
    let client = build_local_client()?;
    let url = format!("{}/bg_session.csv", base_url(host, port));
    let resp = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("读取酒馆战绩失败: {e}"))?;
    if !resp.status().is_success() {
        return Ok(Vec::new());
    }
    let text = resp.text().await.unwrap_or_default();
    Ok(parse_bg_session_csv(&text))
}
