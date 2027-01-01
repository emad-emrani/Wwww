using System;
using System.Collections.Generic;
using UnityEngine;

namespace RahatBus
{
    public enum GameLang { Ar = 0, He = 1, En = 2 }
    public enum GamePhase { Login = 0, Garage = 1, Playing = 2, Crashed = 3 }

    [Serializable]
    public class BusConfigData
    {
        public string id = "bus-rahat-1";
        public string nameAr = "باص رهط السريع - خط 1";
        public string nameHe = "אוטובוס רהט אקספרס - קו 1";
        public string nameEn = "Rahat Express - Line 1";
        public string lineNumber = "1";
        public string color = "#FACC15";
        public float speed = 26f;
        public float nitroBoost = 1.75f;
        public int price = 0;
        public string glbUrl = "bus.glb";
        public bool enabled = true;
    }

    [Serializable]
    public class ObstacleConfigData
    {
        public string type = "camel"; // camel | barrier | border_vehicle | accident
        public string nameAr = "جمل عابر";
        public string nameHe = "גמל חוצה";
        public string nameEn = "Crossing Camel";
        public bool enabled = true;
        public float spawnWeight = 35f;
        public string color = "#C28E5C";
        public float scale = 1.25f;
        public string glbUrl = "camel.glb";
    }

    [Serializable]
    public class AdMobConfigData
    {
        public bool enabled = false;
        public bool bannerEnabled = false;
        public bool interstitialEnabled = false;
        public bool rewardedEnabled = false;
        public string iosAppId = "";
        public string androidAppId = "";
        public string bannerUnitId = "";
        public string interstitialUnitId = "";
        public string rewardedUnitId = "";
    }

    [Serializable]
    public class RahatGameSettings
    {
        public int pointsPerMeter = 2;
        public int coinValue = 10;
        public int prestigeThreshold = 5000;
        public string houseGlbUrl = "billboard.glb";
        public bool hideAdminButton = false;
        public List<BusConfigData> buses = new List<BusConfigData>();
        public List<ObstacleConfigData> obstacles = new List<ObstacleConfigData>();
        public AdMobConfigData admob = new AdMobConfigData();

        public static RahatGameSettings CreateDefaults()
        {
            var s = new RahatGameSettings();
            s.buses = new List<BusConfigData>
            {
                new BusConfigData {
                    id = "bus-rahat-1", nameAr = "باص رهط السريع - خط 1", nameHe = "רהט אקספרס - קו 1",
                    nameEn = "Rahat Express - Line 1", lineNumber = "1", color = "#FACC15",
                    speed = 26f, nitroBoost = 1.75f, price = 0, glbUrl = "bus.glb", enabled = true
                },
                new BusConfigData {
                    id = "bus-rahat-7", nameAr = "حافلة النقب الذهبية - خط 7", nameHe = "אוטובוס הנגב - קו 7",
                    nameEn = "Golden Negev - Line 7", lineNumber = "7", color = "#F59E0B",
                    speed = 31f, nitroBoost = 1.95f, price = 250, glbUrl = "bus.glb", enabled = true
                },
                new BusConfigData {
                    id = "bus-turbo-99", nameAr = "تيربو الضواحي - خط 99", nameHe = "טורבו שכונות - קו 99",
                    nameEn = "Suburb Turbo - Line 99", lineNumber = "99", color = "#F3F4F6",
                    speed = 36f, nitroBoost = 2.20f, price = 600, glbUrl = "bus.glb", enabled = true
                }
            };
            s.obstacles = new List<ObstacleConfigData>
            {
                new ObstacleConfigData { type = "camel", nameAr = "جمل عابر", nameHe = "גמל חוצה", nameEn = "Crossing Camel", enabled = true, spawnWeight = 35f, color = "#C6925B", scale = 1.3f, glbUrl = "camel.glb" },
                new ObstacleConfigData { type = "barrier", nameAr = "حاجز تفتيش", nameHe = "מחסום כביש", nameEn = "Checkpoint Barrier", enabled = true, spawnWeight = 30f, color = "#F97316", scale = 1.05f, glbUrl = "barrier.glb" },
                new ObstacleConfigData { type = "border_vehicle", nameAr = "مركبة حرس حدود", nameHe = "רכב משמר גבול", nameEn = "Border Police SUV", enabled = true, spawnWeight = 20f, color = "#2F483B", scale = 1.25f, glbUrl = "police.glb" },
                new ObstacleConfigData { type = "accident", nameAr = "حادث سير متوقف", nameHe = "תאונת דרכים", nameEn = "Traffic Accident", enabled = true, spawnWeight = 15f, color = "#DC2626", scale = 1.15f, glbUrl = "" }
            };
            return s;
        }
    }

    [Serializable]
    public class RahatPlayerProfile
    {
        public string id = "";
        public string name = "سائق رهط";
        public string provider = "guest";
        public int coins = 150;
        public int highScore = 0;
        public int prestigeLevel = 1;
        public string selectedBusId = "bus-rahat-1";
        public List<string> unlockedBusIds = new List<string> { "bus-rahat-1" };
        public int totalRuns = 0;
    }
}
