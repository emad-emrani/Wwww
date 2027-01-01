using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using UnityEngine.EventSystems;

namespace RahatBus
{
    /// <summary>
    /// Complete Self-Bootstrapping 3rd-Person Arcade 3D Bus Racing Controller for Unity 6 URP!
    /// Automatically initializes on Play / App Launch with `[RuntimeInitializeOnLoadMethod]` —
    /// zero manual Unity Inspector wiring required, works out-of-the-box on iOS (iPhone 18 Pro Max Safe Areas), Android, & WebGL!
    /// </summary>
    public class RahatBusGameManager : MonoBehaviour
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void AutoBootstrap()
        {
            if (FindFirstObjectByType<RahatBusGameManager>() != null) return;
            var go = new GameObject("RAHATBUS_3D_EngineRoot");
            DontDestroyOnLoad(go);
            go.AddComponent<SupabaseBridge>();
            go.AddComponent<RahatWorldEnvironment>();
            go.AddComponent<RahatBusGameManager>();
        }

        private SupabaseBridge cloud;
        private RahatWorldEnvironment world;
        private RahatGameSettings settings;
        private RahatPlayerProfile player;

        private GameLang currentLang = GameLang.Ar;
        private GamePhase phase = GamePhase.Login;
        private int garageIndex = 0;

        // 3rd-Person Camera & Dynamic FOV / Shake
        private Camera mainCam;
        private float camShakeTimer = 0f;

        // Player Bus Physics & Smooth 3-Lane Arcade Steering + Body Roll
        private GameObject playerBusRoot;
        private ParticleSystem leftNitroFlame;
        private ParticleSystem rightNitroFlame;
        private readonly float[] laneX = { -3.1f, 0f, 3.1f };
        private int currentLane = 1;
        private float currentBusX = 0f;
        private bool nitroHeld = false;
        private float nitroCharge = 100f;

        // Active Obstacles & Golden Rahat Coins
        private class ActiveObstacle
        {
            public GameObject go;
            public int lane;
            public string type;
            public float z;
        }
        private class ActiveCoin
        {
            public GameObject go;
            public int lane;
            public float z;
        }
        private readonly List<ActiveObstacle> activeObstacles = new List<ActiveObstacle>();
        private readonly List<ActiveCoin> activeCoins = new List<ActiveCoin>();

        private float spawnTimer = 0f;
        private float runDistance = 0f;
        private int runScore = 0;
        private int runCoins = 0;
        private string lastCrashObstacleType = "camel";
        private Vector2 swipeStart;
        private bool swiping = false;

        // Safe-Area Mobile Portrait UI Elements
        private GameObject loginPanel;
        private GameObject garagePanel;
        private GameObject hudPanel;
        private GameObject crashPanel;
        private Text hudScoreText;
        private Text hudCoinsText;
        private Text hudPrestigeText;
        private Image nitroFillBar;
        private Text garageBusTitleText;
        private Text garageActionBtnText;
        private Text crashReasonText;
        private Text crashSummaryText;

        private void Start()
        {
            Application.targetFrameRate = 60;
            Screen.orientation = ScreenOrientation.Portrait;

            cloud = GetComponent<SupabaseBridge>();
            world = GetComponent<RahatWorldEnvironment>();
            settings = cloud.LoadCachedSettings();
            player = cloud.LoadLocalPlayer();

            mainCam = Camera.main;
            if (mainCam == null)
            {
                var camGo = new GameObject("MainCamera");
                camGo.tag = "MainCamera";
                mainCam = camGo.AddComponent<Camera>();
                camGo.AddComponent<AudioListener>();
            }
            mainCam.transform.position = new Vector3(0f, 4.35f, -7.8f);
            mainCam.transform.rotation = Quaternion.Euler(15.5f, 0f, 0f);

            RahatAtmosphereURP.SetupGoldenHourScene(mainCam);
            world.BuildEnvironment(settings.houseGlbUrl);
            SpawnOrRefreshPlayerBus();
            BuildPortraitMobileUI();
            SetPhase(GamePhase.Login);

            // Live background sync with your mobile `/admin` Supabase database
            StartCoroutine(cloud.FetchLiveAdminSettings(remoteSettings =>
            {
                settings = remoteSettings;
                SpawnOrRefreshPlayerBus();
                RefreshGarageLabels();
            }));
        }

        private BusConfigData CurrentBus
        {
            get
            {
                if (settings.buses == null || settings.buses.Count == 0)
                    settings = RahatGameSettings.CreateDefaults();
                garageIndex = Mathf.Clamp(garageIndex, 0, settings.buses.Count - 1);
                return settings.buses[garageIndex];
            }
        }

        private void SpawnOrRefreshPlayerBus()
        {
            if (playerBusRoot != null) Destroy(playerBusRoot);
            playerBusRoot = new GameObject("PlayerRahatBus");
            playerBusRoot.transform.position = new Vector3(currentBusX, 0.06f, 0f);

            Color busColor = new Color(0.98f, 0.80f, 0.08f);
            ColorUtility.TryParseHtmlString(CurrentBus.color, out busColor);

            // Build detailed PBR bus with dual nitro exhausts + overlay custom .glb if uploaded in /admin!
            RuntimeGlbAndMeshFactory.BuildDetailedRahatBus(playerBusRoot, busColor, out leftNitroFlame, out rightNitroFlame);
            if (!string.IsNullOrEmpty(CurrentBus.glbUrl) && CurrentBus.glbUrl.StartsWith("http"))
            {
                RuntimeGlbAndMeshFactory.AttachGlbOrFallback(playerBusRoot, CurrentBus.glbUrl, 6.2f, null);
            }
        }

        private void Update()
        {
            HandleKeyboardAndSwipeInput();

            if (phase == GamePhase.Login || phase == GamePhase.Garage)
            {
                // Showroom slow idle highway cruise & gentle camera sway
                world.ScrollWorld(8f, Time.deltaTime);
                mainCam.fieldOfView = Mathf.Lerp(mainCam.fieldOfView, 54f, Time.deltaTime * 4f);
                return;
            }

            if (phase == GamePhase.Crashed)
            {
                if (camShakeTimer > 0f)
                {
                    camShakeTimer -= Time.deltaTime;
                    mainCam.transform.position = new Vector3(
                        currentBusX * 0.45f + UnityEngine.Random.Range(-0.22f, 0.22f),
                        4.35f + UnityEngine.Random.Range(-0.18f, 0.18f),
                        -7.8f
                    );
                }
                return;
            }

            // === ACTIVE RACING LOOP ===
            var bus = CurrentBus;
            bool usingNitro = nitroHeld && nitroCharge > 1f;
            if (usingNitro)
            {
                nitroCharge = Mathf.Max(0f, nitroCharge - 28f * Time.deltaTime);
                if (leftNitroFlame != null && !leftNitroFlame.isPlaying) leftNitroFlame.Play();
                if (rightNitroFlame != null && !rightNitroFlame.isPlaying) rightNitroFlame.Play();
            }
            else
            {
                nitroCharge = Mathf.Min(100f, nitroCharge + 11f * Time.deltaTime);
                if (leftNitroFlame != null && leftNitroFlame.isPlaying) leftNitroFlame.Stop();
                if (rightNitroFlame != null && rightNitroFlame.isPlaying) rightNitroFlame.Stop();
            }

            float speedMultiplier = 1f + Mathf.Min(0.75f, runDistance / 1800f);
            float effectiveSpeed = bus.speed * speedMultiplier * (usingNitro ? bus.nitroBoost : 1f);

            // Dynamic FOV Warp on Nitro (Arcade Rush Feel!)
            float targetFov = usingNitro ? 69f : 56f;
            mainCam.fieldOfView = Mathf.Lerp(mainCam.fieldOfView, targetFov, Time.deltaTime * 7f);

            // Smooth Lane Interpolation + Realistic Bus Chassis Body Roll
            float targetX = laneX[currentLane];
            float prevX = currentBusX;
            currentBusX = Mathf.Lerp(currentBusX, targetX, Time.deltaTime * 11.5f);
            float lateralVel = (currentBusX - prevX) / Mathf.Max(0.0001f, Time.deltaTime);

            if (playerBusRoot != null)
            {
                playerBusRoot.transform.position = new Vector3(currentBusX, 0.06f, 0f);
                float tiltZ = Mathf.Clamp(-lateralVel * 1.45f, -9f, 9f);
                float yawY = Mathf.Clamp(lateralVel * 1.65f, -11f, 11f);
                playerBusRoot.transform.rotation = Quaternion.Euler(usingNitro ? -1.4f : 0f, yawY, tiltZ);
            }

            mainCam.transform.position = Vector3.Lerp(
                mainCam.transform.position,
                new Vector3(currentBusX * 0.48f, 4.35f, usingNitro ? -8.35f : -7.8f),
                Time.deltaTime * 8f
            );

            // Scroll Rahat Street & Update Score
            world.ScrollWorld(effectiveSpeed, Time.deltaTime);
            runDistance += effectiveSpeed * Time.deltaTime;
            runScore = Mathf.FloorToInt(runDistance * settings.pointsPerMeter) + (runCoins * settings.coinValue);

            UpdateObstaclesAndCoins(effectiveSpeed, Time.deltaTime);
            UpdateHudTexts();
        }

        private void HandleKeyboardAndSwipeInput()
        {
            if (phase != GamePhase.Playing) return;

            if (Input.GetKeyDown(KeyCode.LeftArrow) || Input.GetKeyDown(KeyCode.A)) ShiftLane(-1);
            if (Input.GetKeyDown(KeyCode.RightArrow) || Input.GetKeyDown(KeyCode.D)) ShiftLane(1);
            if (Input.GetKey(KeyCode.Space) || Input.GetKey(KeyCode.LeftShift)) nitroHeld = true;
            else if (Input.GetKeyUp(KeyCode.Space) || Input.GetKeyUp(KeyCode.LeftShift)) nitroHeld = false;

            if (Input.touchCount == 1)
            {
                Touch t = Input.GetTouch(0);
                if (t.phase == TouchPhase.Began)
                {
                    swipeStart = t.position;
                    swiping = true;
                }
                else if (t.phase == TouchPhase.Moved && swiping)
                {
                    Vector2 delta = t.position - swipeStart;
                    if (Mathf.Abs(delta.x) > 65f)
                    {
                        ShiftLane(delta.x > 0 ? 1 : -1);
                        swiping = false;
                    }
                }
            }
        }

        public void ShiftLane(int dir)
        {
            if (phase != GamePhase.Playing) return;
            currentLane = Mathf.Clamp(currentLane + dir, 0, 2);
        }

        private void UpdateObstaclesAndCoins(float speed, float dt)
        {
            spawnTimer -= dt;
            if (spawnTimer <= 0f)
            {
                SpawnWave();
                spawnTimer = Mathf.Max(0.68f, 1.55f - (speed * 0.018f));
            }

            // Move & check collisions for obstacles
            for (int i = activeObstacles.Count - 1; i >= 0; i--)
            {
                var ob = activeObstacles[i];
                ob.z -= speed * dt;
                if (ob.go != null)
                {
                    // Crossing camel subtle walk bobbing
                    float bob = ob.type == "camel" ? Mathf.Abs(Mathf.Sin(Time.time * 7f)) * 0.14f : 0f;
                    ob.go.transform.position = new Vector3(laneX[ob.lane], 0.06f + bob, ob.z);
                }

                // Bus bounding box check
                if (Mathf.Abs(ob.z) < 3.1f && Mathf.Abs(currentBusX - laneX[ob.lane]) < 1.35f)
                {
                    TriggerFunnyCrash(ob.type);
                    return;
                }

                if (ob.z < -14f)
                {
                    if (ob.go != null) Destroy(ob.go);
                    activeObstacles.RemoveAt(i);
                }
            }

            // Move & collect golden Rahat coins
            for (int i = activeCoins.Count - 1; i >= 0; i--)
            {
                var c = activeCoins[i];
                c.z -= speed * dt;
                if (c.go != null)
                {
                    c.go.transform.position = new Vector3(laneX[c.lane], 1.05f, c.z);
                    c.go.transform.Rotate(0f, 160f * dt, 0f, Space.World);
                }

                if (Mathf.Abs(c.z) < 2.8f && Mathf.Abs(currentBusX - laneX[c.lane]) < 1.45f)
                {
                    runCoins++;
                    if (c.go != null) Destroy(c.go);
                    activeCoins.RemoveAt(i);
                    continue;
                }

                if (c.z < -12f)
                {
                    if (c.go != null) Destroy(c.go);
                    activeCoins.RemoveAt(i);
                }
            }
        }

        private void SpawnWave()
        {
            var enabledObs = settings.obstacles.FindAll(o => o.enabled);
            if (enabledObs.Count == 0) return;

            // Weighted random pick configured from `/admin`
            float totalWeight = 0f;
            foreach (var o in enabledObs) totalWeight += Mathf.Max(1f, o.spawnWeight);
            float roll = UnityEngine.Random.Range(0f, totalWeight);
            ObstacleConfigData chosen = enabledObs[0];
            float acc = 0f;
            foreach (var o in enabledObs)
            {
                acc += Mathf.Max(1f, o.spawnWeight);
                if (roll <= acc) { chosen = o; break; }
            }

            int obsLane = UnityEngine.Random.Range(0, 3);
            float spawnZ = 105f;

            var obsGo = new GameObject("Obstacle_" + chosen.type);
            obsGo.transform.position = new Vector3(laneX[obsLane], 0.06f, spawnZ);

            Color tint = Color.white;
            ColorUtility.TryParseHtmlString(chosen.color, out tint);

            string modelPath = chosen.glbUrl;
            if (string.IsNullOrEmpty(modelPath))
            {
                if (chosen.type == "camel") modelPath = "camel.glb";
                else if (chosen.type == "border_vehicle") modelPath = "police.glb";
                else if (chosen.type == "barrier") modelPath = "barrier.glb";
            }

            RuntimeGlbAndMeshFactory.AttachGlbOrFallback(
                obsGo,
                modelPath,
                2.5f * Mathf.Max(0.75f, chosen.scale),
                root => RuntimeGlbAndMeshFactory.BuildObstacleFallback(root, chosen.type, tint)
            );

            activeObstacles.Add(new ActiveObstacle { go = obsGo, lane = obsLane, type = chosen.type, z = spawnZ });

            // Spawn line of Golden Coins in a safe lane!
            int coinLane = (obsLane + UnityEngine.Random.Range(1, 3)) % 3;
            var coinMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(1f, 0.82f, 0.10f), 0.85f, 0.9f, new Color(0.6f, 0.42f, 0.02f));
            for (int k = 0; k < 3; k++)
            {
                var cg = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                Destroy(cg.GetComponent<Collider>());
                cg.transform.localScale = new Vector3(0.78f, 0.08f, 0.78f);
                cg.transform.rotation = Quaternion.Euler(90f, 0f, 0f);
                cg.GetComponent<Renderer>().sharedMaterial = coinMat;
                float cz = spawnZ + k * 4.2f;
                cg.transform.position = new Vector3(laneX[coinLane], 1.05f, cz);
                activeCoins.Add(new ActiveCoin { go = cg, lane = coinLane, z = cz });
            }
        }

        private void StartNewRace()
        {
            ClearSpawnedEntities();
            currentLane = 1;
            currentBusX = 0f;
            nitroCharge = 100f;
            nitroHeld = false;
            runDistance = 0f;
            runScore = 0;
            runCoins = 0;
            SpawnOrRefreshPlayerBus();
            SetPhase(GamePhase.Playing);
        }

        private void TriggerFunnyCrash(string obstacleType)
        {
            lastCrashObstacleType = obstacleType;
            nitroHeld = false;
            if (leftNitroFlame != null) leftNitroFlame.Stop();
            if (rightNitroFlame != null) rightNitroFlame.Stop();
            camShakeTimer = 0.45f;

            player.coins += runCoins;
            player.totalRuns += 1;
            if (runScore > player.highScore) player.highScore = runScore;
            player.prestigeLevel = 1 + (player.highScore / Mathf.Max(1000, settings.prestigeThreshold));

            StartCoroutine(cloud.SyncPlayerScoreToSupabase(player));
            SetPhase(GamePhase.Crashed);
        }

        private void ClearSpawnedEntities()
        {
            foreach (var o in activeObstacles) if (o.go != null) Destroy(o.go);
            foreach (var c in activeCoins) if (c.go != null) Destroy(c.go);
            activeObstacles.Clear();
            activeCoins.Clear();
        }

        // =========================================================================
        // PORTRAIT SAFE-AREA MOBILE UI (MATCHING THE 4 RAHAT REFERENCE GRAPHICS)
        // =========================================================================
        private void BuildPortraitMobileUI()
        {
            if (FindFirstObjectByType<EventSystem>() == null)
            {
                var es = new GameObject("EventSystem");
                es.AddComponent<EventSystem>();
                es.AddComponent<StandaloneInputModule>();
            }

            var canvasGo = new GameObject("RahatPortraitCanvas");
            var canvas = canvasGo.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            var scaler = canvasGo.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1080f, 2340f); // iPhone 18 Pro Max Portrait Ratio
            scaler.matchWidthOrHeight = 0.5f;
            canvasGo.AddComponent<GraphicRaycaster>();

            Font uiFont = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf") ?? Font.CreateDynamicFontFromOSFont("Arial", 36);

            // 1. Arabic Calligraphy Yellow/White Login Screen (Image 3 Reference)
            loginPanel = CreateFullPanel(canvasGo.transform, new Color(0.06f, 0.08f, 0.12f, 0.76f));
            CreateLabel(loginPanel.transform, RahatLoc.Get("title", currentLang), 96, new Color(0.98f, 0.80f, 0.08f), new Vector2(0f, 460f), uiFont);
            CreateLabel(loginPanel.transform, RahatLoc.Get("subtitle", currentLang), 38, Color.white, new Vector2(0f, 340f), uiFont);

            CreateStyledButton(loginPanel.transform, RahatLoc.Get("guest_play", currentLang), new Color(0.98f, 0.80f, 0.08f), new Color(0.07f, 0.09f, 0.13f), new Vector2(0f, 80f), new Vector2(760f, 130f), uiFont, () =>
            {
                player.provider = "guest";
                SetPhase(GamePhase.Garage);
            });
            CreateStyledButton(loginPanel.transform, RahatLoc.Get("apple_login", currentLang), Color.white, Color.black, new Vector2(0f, -85f), new Vector2(760f, 122f), uiFont, () =>
            {
                player.provider = "apple";
                SetPhase(GamePhase.Garage);
            });
            CreateStyledButton(loginPanel.transform, RahatLoc.Get("google_login", currentLang), new Color(0.16f, 0.20f, 0.28f), Color.white, new Vector2(0f, -245f), new Vector2(760f, 122f), uiFont, () =>
            {
                player.provider = "google";
                SetPhase(GamePhase.Garage);
            });

            // Language Switcher (عربي | עברית | EN)
            CreateStyledButton(loginPanel.transform, "عربي / עברית / EN", new Color(0.12f, 0.15f, 0.20f), new Color(0.98f, 0.80f, 0.08f), new Vector2(0f, -440f), new Vector2(460f, 95f), uiFont, () =>
            {
                currentLang = (GameLang)(((int)currentLang + 1) % 3);
                Destroy(canvasGo);
                BuildPortraitMobileUI();
                SetPhase(phase);
            });

            // 2. Garage & Bus Selection Screen
            garagePanel = CreateFullPanel(canvasGo.transform, new Color(0.05f, 0.07f, 0.10f, 0.55f));
            CreateLabel(garagePanel.transform, RahatLoc.Get("garage", currentLang), 68, new Color(0.98f, 0.80f, 0.08f), new Vector2(0f, 760f), uiFont);
            garageBusTitleText = CreateLabel(garagePanel.transform, "", 46, Color.white, new Vector2(0f, -440f), uiFont);

            CreateStyledButton(garagePanel.transform, "◀", new Color(0.15f, 0.18f, 0.24f), Color.white, new Vector2(-370f, -440f), new Vector2(130f, 130f), uiFont, () =>
            {
                garageIndex = (garageIndex - 1 + settings.buses.Count) % settings.buses.Count;
                SpawnOrRefreshPlayerBus();
                RefreshGarageLabels();
            });
            CreateStyledButton(garagePanel.transform, "▶", new Color(0.15f, 0.18f, 0.24f), Color.white, new Vector2(370f, -440f), new Vector2(130f, 130f), uiFont, () =>
            {
                garageIndex = (garageIndex + 1) % settings.buses.Count;
                SpawnOrRefreshPlayerBus();
                RefreshGarageLabels();
            });

            var startBtn = CreateStyledButton(garagePanel.transform, RahatLoc.Get("start_race", currentLang), new Color(0.98f, 0.80f, 0.08f), Color.black, new Vector2(0f, -650f), new Vector2(780f, 145f), uiFont, OnGaragePrimaryAction);
            garageActionBtnText = startBtn.GetComponentInChildren<Text>();

            if (!settings.hideAdminButton)
            {
                CreateStyledButton(garagePanel.transform, RahatLoc.Get("admin_web", currentLang), new Color(0.12f, 0.14f, 0.19f, 0.9f), new Color(0.98f, 0.80f, 0.08f), new Vector2(0f, -840f), new Vector2(460f, 92f), uiFont, () =>
                {
                    Application.OpenURL(cloud.adminDashboardUrl);
                });
            }

            // 3. Racing HUD with Left/Right Steering + Glowing Nitro Boost Button (Image 1 & 2 Reference)
            hudPanel = CreateFullPanel(canvasGo.transform, new Color(0f, 0f, 0f, 0f));
            hudScoreText = CreateLabel(hudPanel.transform, "0", 54, Color.white, new Vector2(-330f, 940f), uiFont);
            hudCoinsText = CreateLabel(hudPanel.transform, "🪙 0", 48, new Color(0.98f, 0.82f, 0.12f), new Vector2(0f, 940f), uiFont);
            hudPrestigeText = CreateLabel(hudPanel.transform, "⭐ 1", 44, new Color(0.45f, 0.88f, 1f), new Vector2(330f, 940f), uiFont);

            // Nitro Charge Bar
            var barBg = CreateStyledPanel(hudPanel.transform, new Color(0.1f, 0.12f, 0.16f, 0.85f), new Vector2(0f, 840f), new Vector2(560f, 28f));
            var barFillGo = CreateStyledPanel(barBg.transform, new Color(0.18f, 0.82f, 1f, 1f), Vector2.zero, new Vector2(560f, 28f));
            nitroFillBar = barFillGo.GetComponent<Image>();
            nitroFillBar.type = Image.Type.Filled;
            nitroFillBar.fillMethod = Image.FillMethod.Horizontal;

            // Touch Steering Left / Right + Hold-to-Nitro Button
            CreateStyledButton(hudPanel.transform, "◀", new Color(0.10f, 0.12f, 0.16f, 0.78f), Color.white, new Vector2(-360f, -830f), new Vector2(220f, 185f), uiFont, () => ShiftLane(-1));
            CreateStyledButton(hudPanel.transform, "▶", new Color(0.10f, 0.12f, 0.16f, 0.78f), Color.white, new Vector2(-95f, -830f), new Vector2(220f, 185f), uiFont, () => ShiftLane(1));

            var nitroBtn = CreateStyledButton(hudPanel.transform, RahatLoc.Get("nitro", currentLang), new Color(0.98f, 0.45f, 0.06f, 0.94f), Color.white, new Vector2(300f, -830f), new Vector2(360f, 195f), uiFont, null);
            var trigger = nitroBtn.AddComponent<EventTrigger>();
            var downEntry = new EventTrigger.Entry { eventID = EventTriggerType.PointerDown };
            downEntry.callback.AddListener(_ => nitroHeld = true);
            var upEntry = new EventTrigger.Entry { eventID = EventTriggerType.PointerUp };
            upEntry.callback.AddListener(_ => nitroHeld = false);
            trigger.triggers.Add(downEntry);
            trigger.triggers.Add(upEntry);

            // 4. Funny Rahat Crash Screen (Image 4 Reference)
            crashPanel = CreateFullPanel(canvasGo.transform, new Color(0.08f, 0.05f, 0.05f, 0.84f));
            CreateLabel(crashPanel.transform, RahatLoc.Get("crash_title", currentLang), 60, new Color(0.98f, 0.80f, 0.08f), new Vector2(0f, 420f), uiFont);
            crashReasonText = CreateLabel(crashPanel.transform, "", 42, new Color(1f, 0.88f, 0.75f), new Vector2(0f, 260f), uiFont);
            crashSummaryText = CreateLabel(crashPanel.transform, "", 48, Color.white, new Vector2(0f, 80f), uiFont);

            CreateStyledButton(crashPanel.transform, RahatLoc.Get("retry", currentLang), new Color(0.98f, 0.80f, 0.08f), Color.black, new Vector2(0f, -180f), new Vector2(740f, 140f), uiFont, StartNewRace);
            CreateStyledButton(crashPanel.transform, RahatLoc.Get("garage", currentLang), new Color(0.18f, 0.21f, 0.28f), Color.white, new Vector2(0f, -360f), new Vector2(740f, 125f), uiFont, () => SetPhase(GamePhase.Garage));
        }

        private void OnGaragePrimaryAction()
        {
            var bus = CurrentBus;
            bool unlocked = player.unlockedBusIds.Contains(bus.id) || bus.price <= 0;
            if (unlocked)
            {
                player.selectedBusId = bus.id;
                cloud.SaveLocalPlayer(player);
                StartNewRace();
            }
            else if (player.coins >= bus.price)
            {
                player.coins -= bus.price;
                player.unlockedBusIds.Add(bus.id);
                player.selectedBusId = bus.id;
                StartCoroutine(cloud.SyncPlayerScoreToSupabase(player));
                RefreshGarageLabels();
            }
        }

        private void RefreshGarageLabels()
        {
            if (garageBusTitleText == null) return;
            var bus = CurrentBus;
            string busName = currentLang == GameLang.Ar ? RahatLoc.ShapeRtlLine(bus.nameAr)
                           : currentLang == GameLang.He ? RahatLoc.ShapeRtlLine(bus.nameHe)
                           : bus.nameEn;
            garageBusTitleText.text = $"{busName}  |  🪙 {player.coins}";

            bool unlocked = player.unlockedBusIds.Contains(bus.id) || bus.price <= 0;
            if (garageActionBtnText != null)
            {
                garageActionBtnText.text = unlocked
                    ? RahatLoc.Get("start_race", currentLang)
                    : $"{RahatLoc.Get("buy_bus", currentLang)} ({bus.price} 🪙)";
            }
        }

        private void UpdateHudTexts()
        {
            if (hudScoreText != null) hudScoreText.text = $"{RahatLoc.Get("score", currentLang)}: {runScore}";
            if (hudCoinsText != null) hudCoinsText.text = $"🪙 {player.coins + runCoins}";
            if (hudPrestigeText != null) hudPrestigeText.text = $"⭐ {player.prestigeLevel}";
            if (nitroFillBar != null) nitroFillBar.fillAmount = nitroCharge / 100f;
        }

        private void SetPhase(GamePhase next)
        {
            phase = next;
            if (loginPanel != null) loginPanel.SetActive(phase == GamePhase.Login);
            if (garagePanel != null) garagePanel.SetActive(phase == GamePhase.Garage);
            if (hudPanel != null) hudPanel.SetActive(phase == GamePhase.Playing);
            if (crashPanel != null) crashPanel.SetActive(phase == GamePhase.Crashed);

            if (phase == GamePhase.Garage) RefreshGarageLabels();
            if (phase == GamePhase.Crashed)
            {
                string jokeKey = lastCrashObstacleType == "border_vehicle" ? "crash_police" : "crash_camel";
                if (crashReasonText != null) crashReasonText.text = RahatLoc.Get(jokeKey, currentLang);
                if (crashSummaryText != null)
                    crashSummaryText.text = $"{RahatLoc.Get("score", currentLang)}: {runScore}   |   +{runCoins} 🪙   |   🏆 {player.highScore}";
            }
        }

        private static GameObject CreateFullPanel(Transform parent, Color bg)
        {
            var go = new GameObject("Panel");
            go.transform.SetParent(parent, false);
            var rt = go.AddComponent<RectTransform>();
            rt.anchorMin = Vector2.zero;
            rt.anchorMax = Vector2.one;
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = Vector2.zero;
            var img = go.AddComponent<Image>();
            img.color = bg;
            return go;
        }

        private static GameObject CreateStyledPanel(Transform parent, Color bg, Vector2 anchoredPos, Vector2 size)
        {
            var go = new GameObject("Box");
            go.transform.SetParent(parent, false);
            var rt = go.AddComponent<RectTransform>();
            rt.anchoredPosition = anchoredPos;
            rt.sizeDelta = size;
            var img = go.AddComponent<Image>();
            img.color = bg;
            return go;
        }

        private static Text CreateLabel(Transform parent, string content, int fontSize, Color color, Vector2 pos, Font font)
        {
            var go = new GameObject("Label");
            go.transform.SetParent(parent, false);
            var rt = go.AddComponent<RectTransform>();
            rt.anchoredPosition = pos;
            rt.sizeDelta = new Vector2(960f, 130f);
            var txt = go.AddComponent<Text>();
            txt.font = font;
            txt.text = content;
            txt.fontSize = fontSize;
            txt.fontStyle = FontStyle.Bold;
            txt.alignment = TextAnchor.MiddleCenter;
            txt.color = color;
            return txt;
        }

        private static GameObject CreateStyledButton(Transform parent, string label, Color bgColor, Color textColor, Vector2 pos, Vector2 size, Font font, Action onClick)
        {
            var go = CreateStyledPanel(parent, bgColor, pos, size);
            var btn = go.AddComponent<Button>();
            if (onClick != null) btn.onClick.AddListener(() => onClick());

            var txtGo = new GameObject("BtnText");
            txtGo.transform.SetParent(go.transform, false);
            var trt = txtGo.AddComponent<RectTransform>();
            trt.anchorMin = Vector2.zero;
            trt.anchorMax = Vector2.one;
            trt.offsetMin = Vector2.zero;
            trt.offsetMax = Vector2.zero;
            var txt = txtGo.AddComponent<Text>();
            txt.font = font;
            txt.text = label;
            txt.fontSize = 40;
            txt.fontStyle = FontStyle.Bold;
            txt.alignment = TextAnchor.MiddleCenter;
            txt.color = textColor;
            return go;
        }
    }
}
