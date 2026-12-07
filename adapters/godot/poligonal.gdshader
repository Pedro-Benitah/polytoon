// Kit 3D poligonal — Godot 4.x (Forward+/Mobile). Material do corpo para malhas NATIVAS do Godot (os GLB do kit já
// trazem facetas e cor por vértice; para eles basta importar_kit.gd). Faz: normal por face (facetado, mesmo em malha
// suavizada), cor base × cor do vértice (tom por face), luz em degraus (toon) e borda de luz suave.
// NÃO TESTADO nesta máquina (Godot não instalado): conferir num projeto antes de usar em produção.
shader_type spatial;
render_mode diffuse_toon, specular_toon;

uniform vec4 cor : source_color = vec4(0.95, 0.48, 0.21, 1.0);
uniform float rugosidade : hint_range(0.0, 1.0) = 0.75;
uniform float metalico : hint_range(0.0, 1.0) = 0.0;
uniform bool usar_cor_vertice = true;
uniform float degraus : hint_range(1.0, 6.0) = 3.0;
uniform float borda_luz : hint_range(0.0, 1.0) = 0.15;

void fragment() {
	// facetado: normal do triângulo pelas derivadas da posição em espaço de visão
	NORMAL = normalize(cross(dFdx(VERTEX), dFdy(VERTEX)));
	vec3 base = cor.rgb;
	if (usar_cor_vertice) base *= COLOR.rgb;
	ALBEDO = base;
	ROUGHNESS = rugosidade;
	METALLIC = metalico;
	RIM = borda_luz;
	RIM_TINT = 0.5;
}

void light() {
	// luz em degraus: N·L quantizado
	float ndl = clamp(dot(NORMAL, LIGHT), 0.0, 1.0);
	float q = floor(ndl * degraus + 0.5) / degraus;
	DIFFUSE_LIGHT += q * ATTENUATION * LIGHT_COLOR / PI;
}
