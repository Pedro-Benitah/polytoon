// Kit 3D poligonal — Unity URP: contorno por casco invertido para malhas NATIVAS (2º material ou Renderer Feature).
// Os GLB do kit já trazem o casco (material "Contorno #hex", unlit, um lado só; o glTFast importa como unlit).
// NÃO TESTADO nesta máquina (Unity não instalado).
Shader "KitPoligonal/Contorno"
{
    Properties { _CorContorno ("Cor do contorno", Color) = (0.12, 0.06, 0.04, 1) _Largura ("Largura (m)", Float) = 0.006 }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry+1" }
        Pass
        {
            Name "Contorno"
            Tags { "LightMode"="SRPDefaultUnlit" }
            Cull Front
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            CBUFFER_START(UnityPerMaterial) float4 _CorContorno; float _Largura; CBUFFER_END
            struct A { float4 pos : POSITION; float3 nor : NORMAL; };
            float4 vert (A i) : SV_POSITION { float3 w = TransformObjectToWorld(i.pos.xyz) + normalize(TransformObjectToWorldNormal(i.nor)) * _Largura; return TransformWorldToHClip(w); }
            half4 frag () : SV_Target { return _CorContorno; }
            ENDHLSL
        }
    }
}
