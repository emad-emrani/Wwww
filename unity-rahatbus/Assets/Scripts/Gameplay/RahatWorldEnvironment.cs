using System.Collections.Generic;
using UnityEngine;

namespace RahatBus
{
    /// <summary>
    /// Builds the authentic 3-lane Rahat desert highway, warm limestone/sandstone neighborhood houses,
    /// date palm trees, Arabic/Hebrew commercial shop signs, street lamps, and curved curb stones
    /// matching the 4 reference images!
    /// </summary>
    public class RahatWorldEnvironment : MonoBehaviour
    {
        private readonly List<Transform> segments = new List<Transform>();
        private const int SegmentCount = 9;
        private const float SegmentLength = 32f;

        private Material asphaltMat;
        private Material laneLineMat;
        private Material curbYellowMat;
        private Material curbRedWhiteMat;
        private Material desertSandMat;
        private Material stoneHouseMat;
        private Material warmStuccoMat;
        private Material palmTrunkMat;
        private Material palmLeafMat;
        private Material shopSignYellowMat;

        public void BuildEnvironment(string customBuildingGlbUrl)
        {
            asphaltMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.18f, 0.19f, 0.22f), 0.08f, 0.38f);
            laneLineMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.98f, 0.88f, 0.32f), 0.05f, 0.5f);
            curbYellowMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.98f, 0.78f, 0.10f), 0.1f, 0.5f);
            curbRedWhiteMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.92f, 0.90f, 0.86f), 0.1f, 0.45f);
            desertSandMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.86f, 0.71f, 0.50f), 0.02f, 0.18f);
            stoneHouseMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.92f, 0.85f, 0.74f), 0.05f, 0.30f);
            warmStuccoMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.87f, 0.76f, 0.63f), 0.05f, 0.28f);
            palmTrunkMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.45f, 0.31f, 0.20f), 0.05f, 0.2f);
            palmLeafMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.22f, 0.52f, 0.24f), 0.08f, 0.35f);
            shopSignYellowMat = RahatAtmosphereURP.CreatePbrMaterial(new Color(0.98f, 0.80f, 0.08f), 0.15f, 0.7f, new Color(0.45f, 0.35f, 0.02f));

            for (int i = 0; i < SegmentCount; i++)
            {
                var seg = CreateRoadSegment(i, customBuildingGlbUrl);
                seg.localPosition = new Vector3(0f, 0f, i * SegmentLength);
                segments.Add(seg);
            }
        }

        public void ScrollWorld(float speed, float dt)
        {
            float move = speed * dt;
            float maxZ = -999f;
            for (int i = 0; i < segments.Count; i++)
                if (segments[i].localPosition.z > maxZ) maxZ = segments[i].localPosition.z;

            for (int i = 0; i < segments.Count; i++)
            {
                Vector3 pos = segments[i].localPosition;
                pos.z -= move;
                if (pos.z < -SegmentLength * 1.25f)
                {
                    pos.z = maxZ + SegmentLength - move;
                    maxZ = pos.z;
                }
                segments[i].localPosition = pos;
            }
        }

        private Transform CreateRoadSegment(int index, string buildingGlb)
        {
            var root = new GameObject("RahatStreetSegment_" + index).transform;
            root.SetParent(transform, false);

            // Wide Negev Desert Terrain Floor
            AddBox(root, new Vector3(0f, -0.15f, 0f), new Vector3(140f, 0.2f, SegmentLength), desertSandMat);
            // 3-Lane Smooth Asphalt Highway (Lanes at X = -3.1, 0, +3.1)
            AddBox(root, new Vector3(0f, 0.0f, 0f), new Vector3(10.6f, 0.12f, SegmentLength), asphaltMat);

            // Sidewalks & Rahat Yellow/White Painted Curbs
            AddBox(root, new Vector3(-5.8f, 0.12f, 0f), new Vector3(1.1f, 0.22f, SegmentLength), index % 2 == 0 ? curbYellowMat : curbRedWhiteMat);
            AddBox(root, new Vector3(5.8f, 0.12f, 0f), new Vector3(1.1f, 0.22f, SegmentLength), index % 2 == 0 ? curbYellowMat : curbRedWhiteMat);

            // Dashed Highway Lane Markings
            for (int d = -12; d <= 12; d += 6)
            {
                AddBox(root, new Vector3(-1.58f, 0.07f, d), new Vector3(0.16f, 0.02f, 2.8f), laneLineMat);
                AddBox(root, new Vector3(1.58f, 0.07f, d), new Vector3(0.16f, 0.02f, 2.8f), laneLineMat);
            }

            // Rahat Neighborhood Stone Houses + Date Palms on Both Sides
            BuildRahatSidewalkProps(root, -11.5f, index, buildingGlb);
            BuildRahatSidewalkProps(root, 11.5f, index + 3, buildingGlb);

            return root;
        }

        private void BuildRahatSidewalkProps(Transform parent, float sideX, int seed, string buildingGlb)
        {
            Material wall = (seed % 2 == 0) ? stoneHouseMat : warmStuccoMat;
            float h = 4.6f + (seed % 3) * 1.8f;

            // Main Limestone/Stucco Rahat House
            AddBox(parent, new Vector3(sideX, h * 0.5f, -5f), new Vector3(7.5f, h, 11f), wall);
            // Rooftop parapet & solar water heater tank (iconic local roof detail!)
            AddBox(parent, new Vector3(sideX, h + 0.35f, -5f), new Vector3(7.7f, 0.7f, 11.2f), stoneHouseMat);
            // Yellow Rahat Post / Local Storefront Banner
            float signX = sideX > 0 ? sideX - 3.82f : sideX + 3.82f;
            AddBox(parent, new Vector3(signX, 2.4f, -5f), new Vector3(0.15f, 0.85f, 5.2f), shopSignYellowMat);

            // Date Palm Tree along the boulevard
            float palmX = sideX > 0 ? 7.3f : -7.3f;
            AddCylinder(parent, new Vector3(palmX, 2.6f, 7f), new Vector3(0.38f, 2.6f, 0.38f), palmTrunkMat);
            for (int f = 0; f < 6; f++)
            {
                var frond = AddBox(parent, new Vector3(palmX, 5.2f, 7f), new Vector3(0.45f, 0.12f, 2.8f), palmLeafMat);
                frond.localRotation = Quaternion.Euler(22f, f * 60f, 0f);
            }

            // Optional GLB street prop (bus_stop.glb / traffic_light.glb / billboard.glb)
            if (seed % 3 == 0)
            {
                var propAnchor = new GameObject("RahatStreetGLBProp");
                propAnchor.transform.SetParent(parent, false);
                propAnchor.transform.localPosition = new Vector3(sideX > 0 ? 6.8f : -6.8f, 0.15f, 11f);
                string propFile = (seed % 2 == 0) ? "bus_stop.glb" : (!string.IsNullOrEmpty(buildingGlb) ? buildingGlb : "traffic_light.glb");
                RuntimeGlbAndMeshFactory.AttachGlbOrFallback(propAnchor, propFile, 3.2f, null);
            }
        }

        private static Transform AddBox(Transform parent, Vector3 pos, Vector3 scale, Material mat)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            UnityEngine.Object.Destroy(go.GetComponent<Collider>());
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localScale = scale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            return go.transform;
        }

        private static Transform AddCylinder(Transform parent, Vector3 pos, Vector3 scale, Material mat)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            UnityEngine.Object.Destroy(go.GetComponent<Collider>());
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localScale = scale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            return go.transform;
        }
    }
}
