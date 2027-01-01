using System;
using System.IO;
using System.Threading.Tasks;
using UnityEngine;
#if GLTFAST_PRESENT || true
using GLTFast;
#endif

namespace RahatBus
{
    /// <summary>
    /// Loads real 3D .glb assets at runtime from StreamingAssets/Models/*.glb OR remote Supabase Storage URLs
    /// uploaded from your mobile `/admin` panel, with high-detail PBR procedural fallbacks matching the 4 reference images!
    /// </summary>
    public static class RuntimeGlbAndMeshFactory
    {
        public static async void AttachGlbOrFallback(GameObject targetRoot, string glbUrlOrFile, float targetMaxDimension, Action<GameObject> buildFallback)
        {
            string resolvedUri = ResolveModelUri(glbUrlOrFile);
            bool loaded = false;

            if (!string.IsNullOrEmpty(resolvedUri))
            {
                try
                {
                    var gltf = new GltfImport();
                    bool ok = await gltf.Load(resolvedUri);
                    if (ok && targetRoot != null)
                    {
                        var modelHolder = new GameObject("GLB_Visual");
                        modelHolder.transform.SetParent(targetRoot.transform, false);
                        bool instOk = await gltf.InstantiateMainSceneAsync(modelHolder.transform);
                        if (instOk)
                        {
                            NormalizeBounds(modelHolder, targetMaxDimension);
                            loaded = true;
                        }
                        else
                        {
                            UnityEngine.Object.Destroy(modelHolder);
                        }
                    }
                }
                catch (Exception ex)
                {
                    Debug.LogWarning("[RAHATBUS] GLB load fallback (" + glbUrlOrFile + "): " + ex.Message);
                }
            }

            if (!loaded && targetRoot != null)
            {
                buildFallback?.Invoke(targetRoot);
            }
        }

        private static string ResolveModelUri(string glbUrlOrFile)
        {
            if (string.IsNullOrWhiteSpace(glbUrlOrFile)) return null;
            string clean = glbUrlOrFile.Trim();
            if (clean.StartsWith("http://") || clean.StartsWith("https://"))
                return clean;

            string fileName = Path.GetFileName(clean);
            if (string.IsNullOrEmpty(fileName)) return null;

            string localPath = Path.Combine(Application.streamingAssetsPath, "Models", fileName);
            if (localPath.Contains("://")) return localPath; // Android jar:file:// or WebGL http://
            if (File.Exists(localPath)) return "file://" + localPath;
            return null;
        }

        private static void NormalizeBounds(GameObject go, float targetSize)
        {
            var renderers = go.GetComponentsInChildren<Renderer>();
            if (renderers.Length == 0) return;

            Bounds b = renderers[0].bounds;
            for (int i = 1; i < renderers.Length; i++) b.Encapsulate(renderers[i].bounds);

            float maxDim = Mathf.Max(b.size.x, Mathf.Max(b.size.y, b.size.z));
            if (maxDim > 0.001f)
            {
                float factor = targetSize / maxDim;
                go.transform.localScale = Vector3.one * factor;

                // Recalculate so bottom touches y = 0
                renderers = go.GetComponentsInChildren<Renderer>();
                Bounds b2 = renderers[0].bounds;
                for (int i = 1; i < renderers.Length; i++) b2.Encapsulate(renderers[i].bounds);
                float yOffset = go.transform.position.y - b2.min.y;
                go.transform.localPosition += new Vector3(0f, yOffset, 0f);
            }
        }

        // High-detail PBR Bus mesh matching the Rahat Yellow/White/Grey Metallic City Bus in the 4 images
        public static void BuildDetailedRahatBus(GameObject root, Color primaryColor, out ParticleSystem leftFlame, out ParticleSystem rightFlame)
        {
            var holder = new GameObject("RahatCityBus_PBR");
            holder.transform.SetParent(root.transform, false);

            var bodyMat = RahatAtmosphereURP.CreatePbrMaterial(primaryColor, 0.35f, 0.78f);
            var whiteRoofMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.96f, 0.96f, 0.98f), 0.2f, 0.75f);
            var glassMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.11f, 0.16f, 0.22f), 0.85f, 0.95f);
            var bumperMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.14f, 0.15f, 0.17f), 0.4f, 0.45f);
            var tailLightMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.95f, 0.12f, 0.12f), 0.1f, 0.8f, new Color(2.2f, 0.15f, 0.1f));
            var headLightMat = RahatAtmosphereURP.CreatePbrMaterial(Color.white, 0.1f, 0.9f, new Color(2.5f, 2.3f, 1.7f));
            var ledSignMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.1f, 0.1f, 0.1f), 0.1f, 0.8f, new Color(1.9f, 1.35f, 0.1f));

            // Main Coach Chassis
            CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0f, 1.25f, 0f), new Vector3(2.35f, 1.85f, 6.4f), bodyMat);
            // White AC Roof Unit (iconic Israeli/Rahat public transit look)
            CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0f, 2.22f, -0.2f), new Vector3(1.85f, 0.24f, 4.2f), whiteRoofMat);
            // Panoramic Tinted Windows
            CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0f, 1.52f, 0.1f), new Vector3(2.39f, 0.78f, 5.5f), glassMat);
            // Front & Rear Bumpers
            CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0f, 0.42f, 3.22f), new Vector3(2.42f, 0.36f, 0.25f), bumperMat);
            CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0f, 0.42f, -3.22f), new Vector3(2.42f, 0.38f, 0.25f), bumperMat);
            // Glowing LED Line Number Header (Rear & Front)
            CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0f, 2.02f, -3.21f), new Vector3(1.1f, 0.24f, 0.08f), ledSignMat);
            CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0f, 2.02f, 3.21f), new Vector3(1.3f, 0.26f, 0.08f), ledSignMat);
            // Rear glowing brake lights & headlights
            CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(-0.92f, 0.78f, -3.22f), new Vector3(0.36f, 0.22f, 0.08f), tailLightMat);
            CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0.92f, 0.78f, -3.22f), new Vector3(0.36f, 0.22f, 0.08f), tailLightMat);
            CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(-0.90f, 0.72f, 3.22f), new Vector3(0.38f, 0.20f, 0.08f), headLightMat);
            CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0.90f, 0.72f, 3.22f), new Vector3(0.38f, 0.20f, 0.08f), headLightMat);

            // 6 Heavy Transit Wheels
            float[] wheelZ = { -2.05f, 2.05f };
            foreach (float wz in wheelZ)
            {
                CreateWheel(holder.transform, new Vector3(-1.18f, 0.44f, wz), bumperMat, whiteRoofMat);
                CreateWheel(holder.transform, new Vector3(1.18f, 0.44f, wz), bumperMat, whiteRoofMat);
            }

            // Dual Nitro Exhaust Flames (matches the bright blue/orange arcade nitro jets in the reference image!)
            leftFlame = CreateNitroEmitter(holder.transform, new Vector3(-0.68f, 0.36f, -3.35f));
            rightFlame = CreateNitroEmitter(holder.transform, new Vector3(0.68f, 0.36f, -3.35f));
        }

        private static void CreateWheel(Transform parent, Vector3 pos, Material tireMat, Material rimMat)
        {
            var tire = CreatePart(parent, PrimitiveType.Cylinder, pos, new Vector3(0.88f, 0.16f, 0.88f), tireMat);
            tire.transform.localRotation = Quaternion.Euler(0f, 0f, 90f);
            var rim = CreatePart(parent, PrimitiveType.Cylinder, pos, new Vector3(0.48f, 0.18f, 0.48f), rimMat);
            rim.transform.localRotation = Quaternion.Euler(0f, 0f, 90f);
        }

        private static ParticleSystem CreateNitroEmitter(Transform parent, Vector3 localPos)
        {
            var go = new GameObject("NitroExhaustFlame");
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localRotation = Quaternion.Euler(0f, 180f, 0f);

            var ps = go.AddComponent<ParticleSystem>();
            var main = ps.main;
            main.startLifetime = 0.22f;
            main.startSpeed = 11f;
            main.startSize = 0.55f;
            main.startColor = new Color(0.2f, 0.78f, 1f, 0.95f);
            main.simulationSpace = ParticleSystemSimulationSpace.Local;

            var emission = ps.emission;
            emission.rateOverTime = 48f;

            var shape = ps.shape;
            shape.shapeType = ParticleSystemShapeType.Cone;
            shape.angle = 12f;
            shape.radius = 0.12f;

            var psr = go.GetComponent<ParticleSystemRenderer>();
            Shader pShader = Shader.Find("Universal Render Pipeline/Particles/Unlit") ?? Shader.Find("Particles/Standard Unlit");
            if (pShader != null)
            {
                var mat = new Material(pShader);
                mat.SetColor("_BaseColor", new Color(0.25f, 0.85f, 1f, 1f));
                psr.material = mat;
            }
            ps.Stop();
            return ps;
        }

        public static void BuildObstacleFallback(GameObject root, string type, Color tint)
        {
            var holder = new GameObject("Fallback_" + type);
            holder.transform.SetParent(root.transform, false);

            if (type == "camel")
            {
                var fur = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.78f, 0.58f, 0.36f), 0.05f, 0.25f);
                CreatePart(holder.transform, PrimitiveType.Capsule, new Vector3(0f, 1.35f, 0f), new Vector3(0.95f, 0.75f, 1.65f), fur);
                CreatePart(holder.transform, PrimitiveType.Sphere, new Vector3(0f, 1.88f, -0.1f), new Vector3(0.75f, 0.65f, 0.8f), fur);
                CreatePart(holder.transform, PrimitiveType.Capsule, new Vector3(0f, 1.95f, 0.75f), new Vector3(0.32f, 0.65f, 0.32f), fur);
                CreatePart(holder.transform, PrimitiveType.Sphere, new Vector3(0f, 2.38f, 0.98f), new Vector3(0.36f, 0.32f, 0.55f), fur);
                float[] lx = { -0.32f, 0.32f };
                float[] lz = { -0.52f, 0.52f };
                foreach (float x in lx)
                    foreach (float z in lz)
                        CreatePart(holder.transform, PrimitiveType.Cylinder, new Vector3(x, 0.65f, z), new Vector3(0.16f, 0.65f, 0.16f), fur);
            }
            else if (type == "border_vehicle")
            {
                // Dark Olive-Green Magav / Border Patrol Armored SUV with Red/Blue Roof Lightbar
                var armorMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.18f, 0.27f, 0.21f), 0.45f, 0.62f);
                var glassMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.1f, 0.12f, 0.15f), 0.8f, 0.9f);
                var blueSiren = RahatAtmosphereURP.CreatePbrMaterial(Color.blue, 0.1f, 0.9f, new Color(0.1f, 0.5f, 3.2f));
                var redSiren = RahatAtmosphereURP.CreatePbrMaterial(Color.red, 0.1f, 0.9f, new Color(3.2f, 0.1f, 0.1f));

                CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0f, 0.85f, 0f), new Vector3(2.05f, 1.05f, 4.1f), armorMat);
                CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0f, 1.55f, -0.15f), new Vector3(1.85f, 0.68f, 2.5f), glassMat);
                CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(-0.35f, 1.96f, -0.1f), new Vector3(0.55f, 0.16f, 0.28f), blueSiren);
                CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0.35f, 1.96f, -0.1f), new Vector3(0.55f, 0.16f, 0.28f), redSiren);
            }
            else if (type == "accident")
            {
                // Two collided angled sedans + hazard warning triangle & smoke
                var car1 = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.85f, 0.18f, 0.18f), 0.5f, 0.7f);
                var car2 = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.88f, 0.89f, 0.92f), 0.5f, 0.7f);
                var c1 = CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(-0.45f, 0.65f, 0f), new Vector3(1.7f, 0.95f, 3.3f), car1);
                c1.transform.localRotation = Quaternion.Euler(0f, 28f, 4f);
                var c2 = CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0.55f, 0.65f, 0.65f), new Vector3(1.7f, 0.95f, 3.2f), car2);
                c2.transform.localRotation = Quaternion.Euler(3f, -36f, -3f);
            }
            else
            {
                // Orange/White Striped Checkpoint Road Barrier
                var orange = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.97f, 0.42f, 0.08f), 0.15f, 0.55f);
                var white = RahatAtmosphereURP.CreatePbrMaterial(Color.white, 0.15f, 0.65f);
                CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0f, 0.55f, 0f), new Vector3(2.3f, 1.0f, 0.55f), orange);
                CreatePart(holder.transform, PrimitiveType.Cube, new Vector3(0f, 0.72f, 0f), new Vector3(2.34f, 0.24f, 0.58f), white);
            }
        }

        private static GameObject CreatePart(Transform parent, PrimitiveType pt, Vector3 localPos, Vector3 localScale, Material mat)
        {
            var go = GameObject.CreatePrimitive(pt);
            var col = go.GetComponent<Collider>();
            if (col != null) UnityEngine.Object.Destroy(col);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localScale = localScale;
            var r = go.GetComponent<Renderer>();
            if (r != null) r.sharedMaterial = mat;
            return go;
        }
    }
}
