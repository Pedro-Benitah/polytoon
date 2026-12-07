// Kit 3D poligonal — Unity: menu "Kit Poligonal/Ajustar seleção" para modelos do kit importados com glTFast
// (com.unity.cloud.gltfast) ou convertidos para FBX. Faz: renderers só de contorno não projetam nem recebem sombra;
// materiais do corpo passam para "KitPoligonal/Corpo" (cor do vértice + facetas + luz em degraus), mantendo a cor.
// Coloque em Assets/KitPoligonal/Editor/. NÃO TESTADO nesta máquina (Unity não instalado).
#if UNITY_EDITOR
using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;

public static class KitPoligonal
{
    [MenuItem("Kit Poligonal/Ajustar seleção")]
    public static void AjustarSelecao()
    {
        var corpo = Shader.Find("KitPoligonal/Corpo");
        int n = 0;
        foreach (var go in Selection.gameObjects)
            foreach (var r in go.GetComponentsInChildren<Renderer>(true))
            {
                bool soContorno = true;
                var mats = r.sharedMaterials;
                for (int i = 0; i < mats.Length; i++)
                {
                    var m = mats[i];
                    if (m == null) continue;
                    if (m.name.StartsWith("Contorno")) continue;
                    soContorno = false;
                    if (corpo != null && m.shader != corpo)
                    {
                        var novo = new Material(corpo) { name = m.name };
                        var c = m.HasProperty("baseColorFactor") ? m.GetColor("baseColorFactor") : m.HasProperty("_BaseColor") ? m.GetColor("_BaseColor") : m.color;
                        novo.SetColor("_Cor", c);
                        mats[i] = novo; n++;
                    }
                }
                r.sharedMaterials = mats;
                if (soContorno) { r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false; }
            }
        Debug.Log($"Kit Poligonal: {n} material(is) trocado(s).");
    }
}
#endif
