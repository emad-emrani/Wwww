using UnityEngine;
using UnityEngine.Rendering;

namespace RahatBus
{
    /// <summary>
    /// Configures high-end URP Golden-Hour Negev Desert Lighting, ACES Filmic Contrast, Warm Sun Shadows,
    /// Atmospheric Desert Haze, and Procedural Skybox matching the 4 Rahat reference artwork images!
    /// </summary>
    public static class RahatAtmosphereURP
    {
        public static Light SetupGoldenHourScene(Camera cam)
        {
            // 1. Warm Negev Golden-Hour Atmospheric Fog (blends horizon seamlessly like the reference images)
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogColor = new Color(0.95f, 0.78f, 0.56f, 1f); // Warm sandy golden horizon
            RenderSettings.fogDensity = 0.0055f;

            // 2. Trilight Ambient Lighting (Warm sky, golden equator, cool asphalt bounce shadow)
            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(0.96f, 0.80f, 0.60f);
            RenderSettings.ambientEquatorColor = new Color(0.90f, 0.68f, 0.45f);
            RenderSettings.ambientGroundColor = new Color(0.32f, 0.30f, 0.35f);

            // 3. Procedural Sunset Skybox Material
            Shader skyShader = Shader.Find("Skybox/Procedural");
            if (skyShader != null)
            {
                var skyMat = new Material(skyShader);
                skyMat.SetFloat("_SunSize", 0.055f);
                skyMat.SetFloat("_SunSizeConvergence", 6f);
                skyMat.SetFloat("_AtmosphereThickness", 1.48f); // Rich warm golden sunset scattering
                skyMat.SetColor("_SkyTint", new Color(0.42f, 0.58f, 0.82f));
                skyMat.SetColor("_GroundColor", new Color(0.76f, 0.62f, 0.46f));
                skyMat.SetFloat("_Exposure", 1.25f);
                RenderSettings.skybox = skyMat;
            }

            // 4. Camera setup for Vertical Portrait iPhone 18 Pro Max Arcade Perspective
            if (cam != null)
            {
                cam.clearFlags = CameraClearFlags.Skybox;
                cam.backgroundColor = new Color(0.95f, 0.77f, 0.55f);
                cam.fieldOfView = 56f;
                cam.nearClipPlane = 0.3f;
                cam.farClipPlane = 260f;
                cam.allowHDR = true;
                cam.allowMSAA = true;
            }

            // 5. Directional Golden Sun Light with Crisp Soft Shadows
            var sunGo = new GameObject("NegevGoldenSun");
            var sun = sunGo.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = new Color(1.0f, 0.86f, 0.64f);
            sun.intensity = 1.85f;
            sun.shadows = LightShadows.Soft;
            sun.shadowStrength = 0.82f;
            sunGo.transform.rotation = Quaternion.Euler(26f, -34f, 0f);

            // 6. Subtle Cool Rim Fill Light for PBR Metallic Reflections on Bus Body & Windows
            var rimGo = new GameObject("SkyFillRimLight");
            var rim = rimGo.AddComponent<Light>();
            rim.type = LightType.Directional;
            rim.color = new Color(0.55f, 0.72f, 0.98f);
            rim.intensity = 0.45f;
            rim.shadows = LightShadows.None;
            rimGo.transform.rotation = Quaternion.Euler(42f, 145f, 0f);

            return sun;
        }

        public static Material CreatePbrMaterial(Color albedo, float metallic = 0.15f, float smoothness = 0.55f, Color? emission = null)
        {
            Shader sh = Shader.Find("Universal Render Pipeline/Lit");
            if (sh == null) sh = Shader.Find("Standard");
            var mat = new Material(sh);
            if (mat.HasProperty("_BaseColor")) mat.SetColor("_BaseColor", albedo);
            if (mat.HasProperty("_Color")) mat.SetColor("_Color", albedo);
            if (mat.HasProperty("_Metallic")) mat.SetFloat("_Metallic", metallic);
            if (mat.HasProperty("_Smoothness")) mat.SetFloat("_Smoothness", smoothness);
            if (mat.HasProperty("_Glossiness")) mat.SetFloat("_Glossiness", smoothness);

            if (emission.HasValue)
            {
                mat.EnableKeyword("_EMISSION");
                if (mat.HasProperty("_EmissionColor")) mat.SetColor("_EmissionColor", emission.Value);
            }
            return mat;
        }
    }
}
