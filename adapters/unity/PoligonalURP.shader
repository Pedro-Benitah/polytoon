// Kit 3D poligonal — Unity URP (2022.3+/Unity 6): corpo facetado com cor por vértice e luz em degraus.
// O URP Lit ignora a cor do vértice; este shader usa (tom por face do kit) e faceta qualquer malha pelas derivadas.
// NÃO TESTADO nesta máquina (Unity não instalado): conferir num projeto URP antes de usar em produção.
Shader "KitPoligonal/Corpo"
{
    Properties
    {
        _Cor ("Cor", Color) = (0.95, 0.48, 0.21, 1)
        _Degraus ("Degraus de luz", Range(1, 6)) = 3
        _Ambiente ("Luz ambiente mínima", Range(0, 1)) = 0.35
        [Toggle] _UsarCorVertice ("Usar cor do vértice", Float) = 1
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry" }
        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode"="UniversalForward" }
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            CBUFFER_START(UnityPerMaterial)
                float4 _Cor; float _Degraus; float _Ambiente; float _UsarCorVertice;
            CBUFFER_END
            struct A { float4 pos : POSITION; float4 cor : COLOR; };
            struct V { float4 pos : SV_POSITION; float3 posW : TEXCOORD0; float4 cor : COLOR; };
            V vert (A i) { V o; o.posW = TransformObjectToWorld(i.pos.xyz); o.pos = TransformWorldToHClip(o.posW); o.cor = i.cor; return o; }
            half4 frag (V i) : SV_Target
            {
                float3 n = normalize(cross(ddy(i.posW), ddx(i.posW)));          // normal por face
                Light luz = GetMainLight(TransformWorldToShadowCoord(i.posW));
                float ndl = saturate(dot(n, luz.direction)) * luz.shadowAttenuation;
                float q = floor(ndl * _Degraus + 0.5) / _Degraus;
                float3 base = _Cor.rgb * lerp(1.0.xxx, i.cor.rgb, _UsarCorVertice);
                float3 c = base * (_Ambiente + (1 - _Ambiente) * q) * luz.color;
                return half4(c, 1);
            }
            ENDHLSL
        }
        UsePass "Universal Render Pipeline/Lit/ShadowCaster"
        UsePass "Universal Render Pipeline/Lit/DepthOnly"
    }
}
