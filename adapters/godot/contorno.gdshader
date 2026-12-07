// Kit 3D poligonal — Godot 4.x: contorno por casco invertido para malhas NATIVAS (use como next_pass do material).
// Os GLB do kit já trazem o casco pronto (material "Contorno #hex", unlit, um lado só): não use este shader neles.
// Largura em metros (0,35% do tamanho do objeto é o padrão do kit; 6 mm para uma pessoa de 1,75 m).
// NÃO TESTADO nesta máquina (Godot não instalado).
shader_type spatial;
render_mode unshaded, cull_front, shadows_disabled;

uniform vec4 cor_contorno : source_color = vec4(0.12, 0.06, 0.04, 1.0);
uniform float largura = 0.006;

void vertex() {
	VERTEX += normalize(NORMAL) * largura;
}

void fragment() {
	ALBEDO = cor_contorno.rgb;
}
