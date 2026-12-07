# Kit 3D poligonal — Blender (bpy, testado no 5.2). Mesmo estilo do kit three.js, para modelar à mão no Blender,
# converter modelos prontos (GLB/FBX/OBJ/.blend) e exportar GLB que abre igual em three.js, Godot e Unity.
#
#   Como módulo (Text Editor do Blender ou outro script):  import poligonal; poligonal.estilizar(bpy.context.selected_objects)
#   Linha de comando (sem interface):
#     blender -b --factory-startup --python-exit-code 1 -P poligonal.py -- --demo saida.glb
#     blender -b --factory-startup --python-exit-code 1 -P poligonal.py -- --converter entrada.glb --saida saida.glb [--reduzir 0.5] [--jitter 0.05]
#     blender -b --factory-startup --python-exit-code 1 -P poligonal.py -- --preparar entrada.glb --blend saida.blend   (GLB do kit → cena pronta p/ EEVEE e Cycles)
#
# O que estilizar() faz em cada malha:
#  1. (opcional) Decimate "reduzir" para virar low-poly;  2. sombreamento chapado (normal por face);
#  3. atributo de cor "Color" no domínio CORNER com tom por face (±jitter) e material multiplicando a cor base por ele;
#  4. contorno por casco invertido: modificador Solidify (espessura negativa, normais invertidas, só casca, material
#     deslocado para "Contorno #hex") — o material do contorno tem backface culling (EEVEE/jogo) e é single-sided no GLB.
#     No Cycles (que ignora culling) chame preparar_cycles(), que troca o contorno por Mix(Backfacing: difuso, transparente).
# Largura do contorno = 0,35% da maior dimensão do objeto, entre 2 mm e 3 cm (igual ao kit three.js).
import bpy, bmesh, sys, os, random, colorsys
from mathutils import Vector

def _lin(c):
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]

def _cor_base(mat):
    if mat and mat.node_tree:
        for n in mat.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                return tuple(n.inputs['Base Color'].default_value[:3])
    return (0.8, 0.8, 0.8)

def material_contorno(cor_lin):
    """Material do casco: cor = cor base com luminosidade × 0,4 (calculada em sRGB, como no kit three.js)."""
    s = [x ** (1 / 2.2) for x in cor_lin]; h, l, sat = colorsys.rgb_to_hls(*s); r = colorsys.hls_to_rgb(h, l * 0.4, min(1, sat * 1.1 + 0.05))
    c = _lin(r); nome = 'Contorno #%02x%02x%02x' % tuple(int(round(x * 255)) for x in r)
    m = bpy.data.materials.get(nome)
    if m: return m
    m = bpy.data.materials.new(nome); m.use_nodes = True; m.use_backface_culling = True
    try: m.use_backface_culling_shadow = True
    except Exception: pass
    p = m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = 1.0
    if 'Specular IOR Level' in p.inputs: p.inputs['Specular IOR Level'].default_value = 0.0
    m['corContorno'] = list(c); m.diffuse_color = (*c, 1)
    return m

def _usar_cor_vertice(mat):
    """Multiplica a cor base pelo atributo "Color" (tom por face). Idempotente."""
    if not mat or not mat.use_nodes: return
    nt = mat.node_tree; p = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not p or any(n.type == 'VERTEX_COLOR' for n in nt.nodes): return
    base = p.inputs['Base Color']; ligado = base.links[0].from_socket if base.links else None; cor = tuple(base.default_value)
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1.0
    if ligado: nt.links.new(ligado, mix.inputs['A'])
    else: mix.inputs['A'].default_value = cor
    nt.links.new(vc.outputs['Color'], mix.inputs['B']); nt.links.new(mix.outputs['Result'], base)

def estilizar(objs=None, jitter=0.05, contorno=True, reduzir=None, semente=1, largura=None):
    objs = [o for o in (objs or bpy.context.scene.objects) if o.type == 'MESH' and not o.name.startswith('Contorno')]
    rng = random.Random(semente)
    for o in objs:
        me = o.data
        if reduzir and reduzir < 1:
            d = o.modifiers.new('Reduzir', 'DECIMATE'); d.ratio = reduzir
            bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=d.name)
        for p in me.polygons: p.use_smooth = False
        if not me.materials:
            m = bpy.data.materials.new('Material ' + o.name); m.use_nodes = True; me.materials.append(m)
        # tom por face
        ca = me.color_attributes.get('Color') or me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
        for p in me.polygons:
            k = 1 - jitter * rng.random()
            for li in p.loop_indices: ca.data[li].color = (k, k, k, 1)
        for m in me.materials: _usar_cor_vertice(m)
        if not contorno: continue
        # contorno: um material de casco por material da peça, na mesma ordem (deslocamento = n materiais)
        n = len(me.materials)
        for m in list(me.materials)[:n]:
            if m and m.name.startswith('Contorno'): continue
            me.materials.append(material_contorno(_cor_base(m)))
        dim = max(o.dimensions) or 1.0
        w = largura or max(0.002, min(0.03, 0.0035 * dim))
        sc = max(o.scale) or 1.0
        s = o.modifiers.get('Contorno') or o.modifiers.new('Contorno', 'SOLIDIFY')
        s.thickness = -w / sc; s.offset = -1.0; s.use_flip_normals = True; s.use_rim = False; s.material_offset = n; s.use_even_offset = True
    return objs

def preparar_cycles():
    """Cycles ignora backface culling: o contorno vira Mix(Backfacing: difuso na cor, transparente)."""
    for m in bpy.data.materials:
        if not m.name.startswith('Contorno'): continue
        cor = m.get('corContorno') or _cor_base(m)
        m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        g = nt.nodes.new('ShaderNodeNewGeometry'); lp = nt.nodes.new('ShaderNodeLightPath'); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); t = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); out = nt.nodes.new('ShaderNodeOutputMaterial')
        d.inputs['Color'].default_value = (float(cor[0]), float(cor[1]), float(cor[2]), 1)
        # transparente se for face de trás OU se o raio não vier da câmera (sombra, reflexo, difuso): o casco só existe para a câmera
        inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0; nt.links.new(lp.outputs['Is Camera Ray'], inv.inputs[1])
        mxv = nt.nodes.new('ShaderNodeMath'); mxv.operation = 'MAXIMUM'; nt.links.new(g.outputs['Backfacing'], mxv.inputs[0]); nt.links.new(inv.outputs[0], mxv.inputs[1])
        nt.links.new(mxv.outputs[0], mx.inputs['Fac']); nt.links.new(d.outputs['BSDF'], mx.inputs[1]); nt.links.new(t.outputs['BSDF'], mx.inputs[2]); nt.links.new(mx.outputs['Shader'], out.inputs['Surface'])
    bpy.context.scene.cycles.transparent_max_bounces = max(bpy.context.scene.cycles.transparent_max_bounces, 16)

def preparar_glb_do_kit():
    """GLB gerado pelo kit three.js: liga backface culling nos cascos e tira a sombra deles (EEVEE)."""
    for o in bpy.context.scene.objects:
        if o.type != 'MESH': continue
        mats = [s.material for s in o.material_slots if s.material]
        if mats and all(m.name.startswith('Contorno') for m in mats):
            o.visible_shadow = False
            for m in mats: m.use_backface_culling = True

def separar_contornos():
    """Cria, para cada malha com modificador 'Contorno', um objeto só com o casco (como no kit three.js) e desliga o
    modificador na original. Devolve uma função que desfaz (apaga os cascos e religa os modificadores)."""
    dg = bpy.context.evaluated_depsgraph_get(); criados, desligados = [], []
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.modifiers.get('Contorno')]:
        md = o.modifiers['Contorno']; n = md.material_offset
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index < n], context='FACES'); bm.to_mesh(me); bm.free()
        h = bpy.data.objects.new('Contorno ' + o.name, me); h.matrix_world = o.matrix_world.copy(); h['contorno'] = True; h.visible_shadow = False
        for col in o.users_collection: col.objects.link(h)
        criados.append(h); md.show_viewport = md.show_render = False; desligados.append(md)
    def desfazer():
        for h in criados: bpy.data.objects.remove(h, do_unlink=True)
        for md in desligados: md.show_viewport = md.show_render = True
    return desfazer

def exportar_glb(caminho):
    """GLB com os cascos em objetos próprios (o motor pode desligar a sombra deles), sem alterar a cena."""
    desfazer = separar_contornos()
    try: bpy.ops.export_scene.gltf(filepath=os.path.abspath(caminho), export_format='GLB', export_apply=True, export_extras=True, export_yup=True)
    finally: desfazer()

def importar(caminho):
    ext = os.path.splitext(caminho)[1].lower(); c = os.path.abspath(caminho)
    if ext in ('.glb', '.gltf'): bpy.ops.import_scene.gltf(filepath=c)
    elif ext == '.fbx': bpy.ops.import_scene.fbx(filepath=c)
    elif ext == '.obj': bpy.ops.wm.obj_import(filepath=c)
    elif ext == '.blend': bpy.ops.wm.open_mainfile(filepath=c)
    else: raise SystemExit('formato não suportado: ' + ext)

def _limpar():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)

def _mat(nome, cor_hex):
    r, g, b = [int(cor_hex[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    m = bpy.data.materials.new(nome); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*_lin((r, g, b)), 1)
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.7; return m

def demo():
    """Cena de teste: Suzanne baixa, um 'robô' de caixas e um foguete torneado — tudo estilizado."""
    _limpar()
    bpy.ops.mesh.primitive_monkey_add(location=(0, 0, 0.6)); mk = bpy.context.active_object; mk.data.materials.append(_mat('Macaco', 'f27b35'))
    bpy.ops.mesh.primitive_cube_add(size=0.6, location=(1.4, 0, 0.3)); c = bpy.context.active_object; c.data.materials.append(_mat('Robô', '3fb8af'))
    bv = c.modifiers.new('Chanfro', 'BEVEL'); bv.width = 0.06; bv.segments = 1; bpy.ops.object.modifier_apply(modifier=bv.name)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.22, location=(1.4, 0, 0.8)); h = bpy.context.active_object; h.data.materials.append(_mat('Cabeça do robô', 'd3d9df'))
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.35, radius2=0.0, depth=1.2, location=(-1.4, 0, 0.6)); f = bpy.context.active_object; f.data.materials.append(_mat('Foguete', 'd8452f'))
    estilizar([mk, c, h, f])
    return [mk, c, h, f]

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    A = {}; i = 0
    while i < len(argv):
        k = argv[i].lstrip('-')
        if i + 1 < len(argv) and not argv[i + 1].startswith('--'): A[k] = argv[i + 1]; i += 2
        else: A[k] = True; i += 1
    if 'demo' in A:
        demo(); exportar_glb(A['demo']); print('OK demo', A['demo'])
    elif 'converter' in A:
        _limpar(); importar(A['converter'])
        estilizar(None, jitter=float(A.get('jitter', 0.05)), reduzir=float(A['reduzir']) if 'reduzir' in A else None)
        exportar_glb(A.get('saida', 'estilizado.glb')); print('OK convertido', A.get('saida'))
    elif 'preparar' in A:
        _limpar(); importar(A['preparar']); preparar_glb_do_kit(); preparar_cycles()
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A.get('blend', 'cena.blend'))); print('OK preparado', A.get('blend'))
    elif argv:
        print(__doc__ if __doc__ else 'uso: veja o cabeçalho do arquivo')
