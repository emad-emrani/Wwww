using System;
using System.Collections;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

namespace RahatBus
{
    /// <summary>
    /// Syncs buses, obstacles, points, AdMob flags, and custom .glb URLs directly from the exact same
    /// Supabase database (`rahatbus_settings` and `rahatbus_players`) controlled by your mobile `/admin` panel!
    /// </summary>
    public class SupabaseBridge : MonoBehaviour
    {
        [Header("Supabase Project Credentials (Same as /admin)")]
        public string supabaseUrl = "";
        public string supabaseAnonKey = "";
        public string adminDashboardUrl = "https://rahatbus.vercel.app/admin";

        private const string PREF_SETTINGS = "rahatbus_unity_settings_v1";
        private const string PREF_PLAYER = "rahatbus_unity_player_v1";
        private const string PREF_SB_URL = "rahatbus_sb_url";
        private const string PREF_SB_KEY = "rahatbus_sb_key";

        public void Awake()
        {
            if (string.IsNullOrEmpty(supabaseUrl))
                supabaseUrl = PlayerPrefs.GetString(PREF_SB_URL, "");
            if (string.IsNullOrEmpty(supabaseAnonKey))
                supabaseAnonKey = PlayerPrefs.GetString(PREF_SB_KEY, "");
        }

        public bool IsConfigured => !string.IsNullOrWhiteSpace(supabaseUrl) && !string.IsNullOrWhiteSpace(supabaseAnonKey);

        public RahatGameSettings LoadCachedSettings()
        {
            string raw = PlayerPrefs.GetString(PREF_SETTINGS, "");
            if (!string.IsNullOrEmpty(raw))
            {
                try
                {
                    var parsed = JsonUtility.FromJson<RahatGameSettings>(raw);
                    if (parsed != null && parsed.buses != null && parsed.buses.Count > 0)
                        return parsed;
                }
                catch { }
            }
            return RahatGameSettings.CreateDefaults();
        }

        public void SaveCachedSettings(RahatGameSettings settings)
        {
            PlayerPrefs.SetString(PREF_SETTINGS, JsonUtility.ToJson(settings));
            PlayerPrefs.Save();
        }

        public RahatPlayerProfile LoadLocalPlayer()
        {
            string raw = PlayerPrefs.GetString(PREF_PLAYER, "");
            if (!string.IsNullOrEmpty(raw))
            {
                try
                {
                    var p = JsonUtility.FromJson<RahatPlayerProfile>(raw);
                    if (p != null && !string.IsNullOrEmpty(p.id)) return p;
                }
                catch { }
            }
            var fresh = new RahatPlayerProfile
            {
                id = "rb_" + Guid.NewGuid().ToString("N").Substring(0, 12),
                name = "سائق رهط",
                provider = "guest",
                coins = 150,
                highScore = 0,
                prestigeLevel = 1,
                selectedBusId = "bus-rahat-1"
            };
            SaveLocalPlayer(fresh);
            return fresh;
        }

        public void SaveLocalPlayer(RahatPlayerProfile player)
        {
            PlayerPrefs.SetString(PREF_PLAYER, JsonUtility.ToJson(player));
            PlayerPrefs.Save();
        }

        [Serializable]
        private class SettingsRowWrapper
        {
            public RahatGameSettings config;
        }

        public IEnumerator FetchLiveAdminSettings(Action<RahatGameSettings> onLoaded)
        {
            if (!IsConfigured)
            {
                onLoaded?.Invoke(LoadCachedSettings());
                yield break;
            }

            string endpoint = $"{supabaseUrl.TrimEnd('/')}/rest/v1/rahatbus_settings?id=eq.global&select=config";
            using (var req = UnityWebRequest.Get(endpoint))
            {
                req.SetRequestHeader("apikey", supabaseAnonKey);
                req.SetRequestHeader("Authorization", "Bearer " + supabaseAnonKey);
                req.timeout = 8;
                yield return req.SendWebRequest();

                if (req.result == UnityWebRequest.Result.Success)
                {
                    string txt = req.downloadHandler.text.Trim();
                    // Supabase returns JSON array: [{"config":{...}}]
                    if (txt.StartsWith("[") && txt.EndsWith("]") && txt.Length > 10)
                    {
                        string firstObj = txt.Substring(1, txt.Length - 2).Trim();
                        try
                        {
                            var row = JsonUtility.FromJson<SettingsRowWrapper>(firstObj);
                            if (row != null && row.config != null && row.config.buses != null && row.config.buses.Count > 0)
                            {
                                SaveCachedSettings(row.config);
                                onLoaded?.Invoke(row.config);
                                yield break;
                            }
                        }
                        catch (Exception ex)
                        {
                            Debug.LogWarning("[RAHATBUS] Settings JSON parse fallback: " + ex.Message);
                        }
                    }
                }
            }
            onLoaded?.Invoke(LoadCachedSettings());
        }

        [Serializable]
        private class PlayerUpsertPayload
        {
            public string id;
            public string name;
            public string provider;
            public int coins;
            public int high_score;
            public int prestige_level;
            public string selected_bus_id;
            public int total_runs;
        }

        public IEnumerator SyncPlayerScoreToSupabase(RahatPlayerProfile p)
        {
            SaveLocalPlayer(p);
            if (!IsConfigured) yield break;

            var payload = new PlayerUpsertPayload
            {
                id = p.id,
                name = p.name,
                provider = p.provider,
                coins = p.coins,
                high_score = p.highScore,
                prestige_level = p.prestigeLevel,
                selected_bus_id = p.selectedBusId,
                total_runs = p.totalRuns
            };

            string json = JsonUtility.ToJson(payload);
            string endpoint = $"{supabaseUrl.TrimEnd('/')}/rest/v1/rahatbus_players";
            using (var req = new UnityWebRequest(endpoint, "POST"))
            {
                byte[] bodyRaw = Encoding.UTF8.GetBytes(json);
                req.uploadHandler = new UploadHandlerRaw(bodyRaw);
                req.downloadHandler = new DownloadHandlerBuffer();
                req.SetRequestHeader("Content-Type", "application/json");
                req.SetRequestHeader("apikey", supabaseAnonKey);
                req.SetRequestHeader("Authorization", "Bearer " + supabaseAnonKey);
                req.SetRequestHeader("Prefer", "resolution=merge-duplicates");
                req.timeout = 8;
                yield return req.SendWebRequest();
            }
        }
    }
}
