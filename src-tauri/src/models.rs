use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AliveResponse {
    pub pid: i64,
    pub login: bool,
    pub reachable: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConfigItem {
    /// Canonical field name in HsMod PluginConfig (e.g. "isQuickModeEnable"), or cfg key fallback
    pub key: String,
    /// Localized display name (e.g. "快速战斗")
    pub name: String,
    /// Section / group label (e.g. "炉石")
    pub label: String,
    /// Description / tooltip text
    pub description: String,
    /// One of: "bool", "int", "long", "float", "string", "enum", "keyboard"
    pub value_type: String,
    /// Current serialized string value
    pub value: String,
    /// Default value (if known from .cfg)
    pub default_value: Option<String>,
    /// Whether HsMod marks this as advanced/internal
    pub is_advanced: bool,
    /// Allowed enum values (for type == "enum")
    pub enum_values: Option<Vec<String>>,
    /// Numeric minimum bound
    pub min: Option<f64>,
    /// Numeric maximum bound
    pub max: Option<f64>,
    /// Available Unity KeyCodes (for type == "keyboard")
    pub key_codes: Option<Vec<String>>,
    /// Exact key string to POST to /config (either "<fieldName>.name" or localized key)
    pub api_key: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConfigPayload {
    /// "online" or "offline"
    pub mode: String,
    pub language: String,
    pub items: Vec<ConfigItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveConfigItem {
    pub api_key: String,
    pub cfg_key: String,
    pub section: String,
    pub value: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveError {
    pub key: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveResult {
    pub succeeded: usize,
    pub failed: Vec<SaveError>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkinEntry {
    pub id: String,
    pub name: String,
    pub sub_name: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkinsDatabase {
    pub loaded: bool,
    pub categories: HashMap<String, Vec<SkinEntry>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BgStatRecord {
    pub time: String,
    pub duo: bool,
    pub place: i32,
    pub rating_before: i32,
    pub rating_after: i32,
    pub delta: i32,
    pub uncertain: bool,
    pub synced: bool,
    pub hero: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameInfo {
    pub game_path: String,
    pub game_dir: String,
    pub has_non_ascii_path: bool,
    pub bepinex_installed: bool,
    pub hsmod_version: Option<String>,
    pub cfg_exists: bool,
    pub mod_data_dir: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReleaseInfo {
    pub version: String,
    pub download_url: String,
    pub asset_name: String,
    pub size: u64,
    pub source_repo: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallOptions {
    pub game_path: String,
    /// "full" | "update_only"
    pub mode: String,
    pub preserve_config: bool,
    pub mirror_prefix: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallProgress {
    pub step: String,
    pub percent: u8,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModTextureItem {
    pub file_name: String,
    pub full_path: String,
    pub card_id: String,
    pub is_signature: bool,
    pub size: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUpdateInfo {
    pub current_version: String,
    pub latest_version: String,
    pub has_update: bool,
    pub release_notes: String,
    pub release_url: String,
    pub download_url: String,
    pub asset_name: String,
    pub size: u64,
}
