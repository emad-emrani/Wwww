using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace RahatBus.EditorTools
{
    /// <summary>
    /// Automates Scene generation, PlayerSettings (Bundle ID, Portrait Safe Area, Metal / Vulkan Graphics),
    /// and headless builds for Android (APK/AAB), iOS (Xcode Project), and WebGL via GitHub Actions!
    /// </summary>
    public static class CloudBuildRunner
    {
        private const string ScenePath = "Assets/Scenes/RahatMain.unity";

        [MenuItem("RAHATBUS/1. Generate & Configure RahatMain URP Scene")]
        public static void EnsureSceneAndSettings()
        {
            Directory.CreateDirectory("Assets/Scenes");
            PlayerSettings.companyName = "RahatPost";
            PlayerSettings.productName = "حافلات رهط";
            PlayerSettings.SetApplicationIdentifier(BuildTargetGroup.Android, "com.rahatpost.rahatbus");
            PlayerSettings.SetApplicationIdentifier(BuildTargetGroup.iOS, "com.rahatpost.rahatbus");
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.Portrait;
            PlayerSettings.colorSpace = ColorSpace.Linear; // Essential for photorealistic URP Golden-Hour lighting!

            if (!File.Exists(ScenePath))
            {
                Scene newScene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
                var camGo = new GameObject("Main Camera");
                camGo.tag = "MainCamera";
                camGo.AddComponent<Camera>();
                camGo.AddComponent<AudioListener>();
                EditorSceneManager.SaveScene(newScene, ScenePath);
            }

            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
            AssetDatabase.SaveAssets();
        }

        [MenuItem("RAHATBUS/2. Build Android APK")]
        public static void BuildAndroidApk()
        {
            EnsureSceneAndSettings();
            Directory.CreateDirectory("Builds/Android");
            EditorUserBuildSettings.buildAppBundle = false;
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
            PlayerSettings.SetScriptingBackend(BuildTargetGroup.Android, ScriptingImplementation.IL2CPP);

            var report = BuildPipeline.BuildPlayer(new[] { ScenePath }, "Builds/Android/RAHATBUS-UnityURP.apk", BuildTarget.Android, BuildOptions.None);
            CheckReport(report);
        }

        [MenuItem("RAHATBUS/3. Build iOS Xcode Project")]
        public static void BuildIosXcode()
        {
            EnsureSceneAndSettings();
            Directory.CreateDirectory("Builds/iOS");
            PlayerSettings.iOS.targetOSVersionString = "16.0";
            PlayerSettings.SetScriptingBackend(BuildTargetGroup.iOS, ScriptingImplementation.IL2CPP);

            var report = BuildPipeline.BuildPlayer(new[] { ScenePath }, "Builds/iOS", BuildTarget.iOS, BuildOptions.None);
            CheckReport(report);
        }

        [MenuItem("RAHATBUS/4. Build WebGL (Browser Embed)")]
        public static void BuildWebGL()
        {
            EnsureSceneAndSettings();
            Directory.CreateDirectory("Builds/WebGL");
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;

            var report = BuildPipeline.BuildPlayer(new[] { ScenePath }, "Builds/WebGL", BuildTarget.WebGL, BuildOptions.None);
            CheckReport(report);
        }

        private static void CheckReport(BuildReport report)
        {
            if (report.summary.result != BuildResult.Succeeded)
            {
                throw new Exception($"[RAHATBUS] Unity Build Failed: {report.summary.result} ({report.summary.totalErrors} errors)");
            }
            Debug.Log($"[RAHATBUS] Unity URP Build Succeeded -> {report.summary.outputPath}");
        }
    }
}
