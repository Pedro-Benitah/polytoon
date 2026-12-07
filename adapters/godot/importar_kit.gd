# Kit 3D poligonal — Godot 4.x: script de pós-importação para GLB do kit.
# Uso: selecione o .glb no FileSystem → aba Import → "Import Script" = este arquivo → Reimport.
# Faz: (1) malhas só de contorno ("Contorno*") não projetam sombra; (2) materiais do corpo passam a usar a cor do
# vértice como albedo (tom por face) e luz toon; (3) opcional: troca por poligonal.gdshader se USAR_SHADER = true.
# O contorno em si já funciona sem este script: o material vem unlit e com cull back (KHR_materials_unlit, um lado só).
# NÃO TESTADO nesta máquina (Godot não instalado).
@tool
extends EditorScenePostImport

const USAR_SHADER := false
const CAMINHO_SHADER := "res://kit_poligonal/poligonal.gdshader"

func _post_import(cena: Node) -> Object:
	_percorrer(cena)
	return cena

func _percorrer(n: Node) -> void:
	if n is MeshInstance3D:
		_ajustar(n)
	for f in n.get_children():
		_percorrer(f)

func _ajustar(mi: MeshInstance3D) -> void:
	var malha := mi.mesh
	if malha == null:
		return
	var so_contorno := true
	for i in malha.get_surface_count():
		var m := malha.surface_get_material(i)
		var nome := m.resource_name if m else ""
		if nome.begins_with("Contorno"):
			if m is BaseMaterial3D:
				m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
				m.cull_mode = BaseMaterial3D.CULL_BACK
			continue
		so_contorno = false
		if m is BaseMaterial3D:
			m.vertex_color_use_as_albedo = true
			m.diffuse_mode = BaseMaterial3D.DIFFUSE_TOON
			m.specular_mode = BaseMaterial3D.SPECULAR_TOON
			if USAR_SHADER:
				var sm := ShaderMaterial.new()
				sm.shader = load(CAMINHO_SHADER)
				sm.set_shader_parameter("cor", m.albedo_color)
				sm.set_shader_parameter("rugosidade", m.roughness)
				sm.set_shader_parameter("metalico", m.metallic)
				malha.surface_set_material(i, sm)
	if so_contorno:
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
