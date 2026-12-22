"""がちゃんの庭（立体版）を Blender で描くための共通部品。
庭の座標（横128×縦64、1単位 = 8画素）と同じ枠を、少し上から見下ろすカメラで写す。
  世界の座標: x = 庭の x - 64、y = 奥行き（奥が +）、z = 高さ
  画面の位置: 庭の y = 61 - (z*cos(TILT) + y*sin(TILT))
がちゃんの足もと（64, 61）が世界の原点。物の「足もとの y」から奥行きを決める（depth_at）。
"""
import math, json, os
import bpy, bmesh
from mathutils import Vector

TILT = math.radians(22)
COS, SIN = math.cos(TILT), math.sin(TILT)
SCALE = 8                      # 1単位 = 8画素
SCENE_W, SCENE_H = 128, 64


def depth_at(foot_y):
    """庭で足もとが foot_y に見える物の奥行き"""
    return (61 - foot_y) / SIN


def H(h):
    """庭で高さ h に見せるための世界の高さ"""
    return h / COS


def screen(p):
    """世界の点 → 庭の座標 (x, y)"""
    return (p[0] + 64, 61 - (p[2] * COS + p[1] * SIN))


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    global LINES
    LINES = bpy.data.collections.new('lines')
    bpy.context.scene.collection.children.link(LINES)


MATS = {}
LINES = None


def mat(color, rough=0.6, emit=0.0, metal=0.0, spec=0.3, alpha=1.0, name=None, coat=0.0):
    key = name or f'{color}-{rough}-{emit}-{metal}-{alpha}-{coat}'
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    if coat:
        b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = (*srgb(color), 1)
        b.inputs['Emission Strength'].default_value = emit
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
    MATS[key] = m
    return m


def noise_mat(c1, c2, scale=0.35, rough=0.85, name='noise', detail=4, c3=None, scale2=2.2):
    """2〜3色がまだらに混ざる材質（草地・雪・木の葉）"""
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = 0.2
    tc = N.new('ShaderNodeTexCoord')
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = detail
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    ramp = N.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.38; ramp.color_ramp.elements[0].color = (*srgb(c1), 1)
    ramp.color_ramp.elements[1].position = 0.62; ramp.color_ramp.elements[1].color = (*srgb(c2), 1)
    L.new(nz.outputs['Fac'], ramp.inputs['Fac'])
    out = ramp.outputs['Color']
    if c3:
        nz2 = N.new('ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = scale2; L.new(tc.outputs['Object'], nz2.inputs['Vector'])
        r2 = N.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position = 0.6; r2.color_ramp.elements[0].color = (0, 0, 0, 1)
        r2.color_ramp.elements[1].position = 0.7; r2.color_ramp.elements[1].color = (1, 1, 1, 1)
        L.new(nz2.outputs['Fac'], r2.inputs['Fac'])
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
        L.new(r2.outputs['Color'], mix.inputs['Factor']); L.new(out, mix.inputs['A']); mix.inputs['B'].default_value = (*srgb(c3), 1)
        out = mix.outputs['Result']
    L.new(out, b.inputs['Base Color'])
    MATS[name] = m
    return m


def stripes_mat(c1, c2, period, axis='Z', name=None, width=0.5):
    """しま模様（板壁・丸太・屋根の段など）"""
    name = name or f'str-{c1}-{c2}-{period}-{axis}'
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    b = N['Principled BSDF']; b.inputs['Roughness'].default_value = 0.7; b.inputs['Specular IOR Level'].default_value = 0.2
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 1 / period
    L.new(sep.outputs[axis], mul.inputs[0])
    fr = N.new('ShaderNodeMath'); fr.operation = 'FRACT'; L.new(mul.outputs[0], fr.inputs[0])
    gt = N.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = width; L.new(fr.outputs[0], gt.inputs[0])
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = (*srgb(c1), 1); mix.inputs['B'].default_value = (*srgb(c2), 1)
    L.new(gt.outputs[0], mix.inputs['Factor']); L.new(mix.outputs['Result'], b.inputs['Base Color'])
    MATS[name] = m
    return m


def _finish(o, m, line=True, smooth=True, bevel=0.0):
    if m is not None:
        o.data.materials.append(m)
    if smooth and o.type == 'MESH':
        for p in o.data.polygons:
            p.use_smooth = True
    if bevel and o.type == 'MESH':
        md = o.modifiers.new('bv', 'BEVEL'); md.width = bevel; md.segments = 2; md.limit_method = 'ANGLE'
        o.data.shade_smooth() if hasattr(o.data, 'shade_smooth') else None
        try:
            o.data.set_sharp_from_angle(angle=math.radians(40))
        except Exception:
            pass
    if line:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        LINES.objects.link(o)
    return o


def box(x, y, z0, sx, sy, sz, m, bevel=0.15, line=True):
    """底の中心 (x, y, z0)、幅 sx・奥行き sy・高さ sz の箱"""
    bpy.ops.mesh.primitive_cube_add(location=(x, y, z0 + sz / 2))
    o = bpy.context.object; o.scale = (sx / 2, sy / 2, sz / 2)
    bpy.ops.object.transform_apply(scale=True)
    return _finish(o, m, line, smooth=False, bevel=bevel)


def ell(loc, radii, m, seg=40, line=True):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=max(8, seg // 2), location=loc)
    o = bpy.context.object; o.scale = radii
    return _finish(o, m, line)


def cyl(x, y, z0, r, h, m, seg=32, line=True, r2=None, bevel=0.0):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=h, location=(x, y, z0 + h / 2))
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r2, depth=h, location=(x, y, z0 + h / 2))
    o = bpy.context.object
    _finish(o, m, line, smooth=True, bevel=bevel)
    for p in o.data.polygons:
        if abs(p.normal.z) > 0.9:
            p.use_smooth = False
    return o


def torus(loc, R, r, m, rot=(0, 0, 0), scale=(1, 1, 1), line=True, seg=48):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=16, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = scale
    return _finish(o, m, line)


def mesh(verts, faces, m, line=True, smooth=False, bevel=0.0, name='m'):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return _finish(o, m, line, smooth=smooth, bevel=bevel)


def gable(cx, y0, y1, z0, half, h, m, over=0.8, thick=0.7, line=True):
    """三角屋根（正面が三角）。cx 中心、y0〜y1 奥行き、z0 軒の高さ、half 半幅、h 高さ"""
    a, b = y0 - over, y1 + over
    L, R, T = cx - half - over, cx + half + over, z0 + h
    t = thick
    v = [(L, a, z0), (R, a, z0), (cx, a, T), (L, b, z0), (R, b, z0), (cx, b, T),
         (L + t, a, z0 - t * 0.5), (R - t, a, z0 - t * 0.5), (cx, a, T - t), (L + t, b, z0 - t * 0.5), (R - t, b, z0 - t * 0.5), (cx, b, T - t)]
    f = [(0, 2, 5, 3), (2, 1, 4, 5), (0, 3, 9, 6), (1, 7, 10, 4), (6, 9, 11, 8), (8, 11, 10, 7),
         (0, 6, 8, 2), (2, 8, 7, 1), (3, 5, 11, 9), (5, 4, 10, 11)]
    return mesh(v, f, m, line, bevel=0.12, name='roof')


def gable_wall(cx, y0, y1, z0, half, h, m, line=True):
    """三角の壁（屋根の下の妻面）"""
    v = [(cx - half, y0, z0), (cx + half, y0, z0), (cx, y0, z0 + h), (cx - half, y1, z0), (cx + half, y1, z0), (cx, y1, z0 + h)]
    f = [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]
    return mesh(v, f, m, line, name='gw')


def tube(points, radius, m, line=True, taper=1.0, res=6):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1)
    for bp, pt in zip(sp.bezier_points, points):
        bp.co = pt; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    sp.bezier_points[-1].radius = taper
    cu.bevel_depth = radius; cu.bevel_resolution = res; cu.use_fill_caps = True
    o = bpy.data.objects.new('tube', cu); bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    if line:
        for c in list(o.users_collection): c.objects.unlink(o)
        LINES.objects.link(o)
    return o


# ---------------------------------------------------------------- 写す
LIGHT_OBJS = []     # 夜に光るもの（窓・ランプ）。光の画像を別に書き出す


def lit(o):
    LIGHT_OBJS.append(o)
    return o


def setup(ground=True, line_px=1.3, samples=48, world=0.7):
    sc = bpy.context.scene
    cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = SCENE_W
    cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
    fwd = Vector((0, COS, -SIN)); up = Vector((0, SIN, COS))
    center_up = 61 - SCENE_H / 2
    cam.location = up * center_up - fwd * 300
    cam.rotation_euler = (math.radians(90) - TILT, 0, 0)
    cam_d.clip_end = 1000
    sc.render.resolution_x = SCENE_W * SCALE; sc.render.resolution_y = SCENE_H * SCALE
    sc.render.resolution_percentage = 100
    # 光：左上手前からのやわらかい日ざし＋空の明るさ
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.2; sun.angle = math.radians(9); sun.color = (1, 0.97, 0.92)
    so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
    so.rotation_euler = (math.radians(34), math.radians(-22), math.radians(-25))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (*srgb('#dfeeff'), 1); bg.inputs[1].default_value = world
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.use_freestyle = line_px > 0
    if line_px > 0:
        sc.render.line_thickness_mode = 'ABSOLUTE'; sc.render.line_thickness = line_px
        vl = sc.view_layers[0]
        ls = vl.freestyle_settings.linesets[0] if vl.freestyle_settings.linesets else vl.freestyle_settings.linesets.new('ls')
        ls.select_by_visibility = True; ls.select_by_collection = True; ls.collection = LINES
        ls.select_silhouette = True; ls.select_border = True; ls.select_crease = False; ls.select_contour = True
        if ls.linestyle is None: ls.linestyle = bpy.data.linestyles.new('line')
        ls.linestyle.color = srgb('#2a2440'); ls.linestyle.thickness = line_px; ls.linestyle.alpha = 0.85
    if ground:
        # 影を受ける地面は、柵の少し奥まで（それより奥は丘に隠れるので、空に影が出ないように）
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 18, 0))
        g = bpy.context.object; g.scale = (300, 64, 1); g.is_shadow_catcher = True; g.name = 'ground'
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    return sc


def bounds(margin=(2, 2, 2, 2), extra=()):
    """写るものの庭の座標の範囲（左, 上, 右, 下）"""
    xs, ys = [], []
    for o in bpy.context.scene.objects:
        if o.type not in ('MESH', 'CURVE') or o.name == 'ground':
            continue
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            sx, sy = screen(p); xs.append(sx); ys.append(sy)
    for sx, sy in extra:
        xs.append(sx); ys.append(sy)
    l, t, r, b = margin
    return (max(-4, min(xs) - l), max(-4, min(ys) - t), min(SCENE_W + 4, max(xs) + r), min(SCENE_H + 4, max(ys) + b))


def render(out, rect, frame_from_scene=True):
    """rect（庭の座標）だけを切り出して書き出す。実際に写した範囲（画素単位にそろえた）を返す"""
    sc = bpy.context.scene
    x0, y0, x1, y1 = rect
    px0 = max(0, math.floor(x0 * SCALE)); px1 = min(sc.render.resolution_x, math.ceil(x1 * SCALE))
    py0 = max(0, math.floor(y0 * SCALE)); py1 = min(sc.render.resolution_y, math.ceil(y1 * SCALE))
    RX, RY = sc.render.resolution_x, sc.render.resolution_y
    sc.render.use_border = True; sc.render.use_crop_to_border = True
    sc.render.border_min_x = px0 / RX; sc.render.border_max_x = px1 / RX
    sc.render.border_min_y = 1 - py1 / RY; sc.render.border_max_y = 1 - py0 / RY
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
    return [px0 / SCALE, py0 / SCALE, (px1 - px0) / SCALE, (py1 - py0) / SCALE]


def render_lights(out, rect):
    """夜の光だけの画像：光るもの以外は「くり抜き」にして、窓とランプだけを写す"""
    sc = bpy.context.scene
    keep = set(o.name for o in LIGHT_OBJS)
    if 'ground' in bpy.data.objects:
        bpy.data.objects['ground'].hide_render = True     # 地面の影は、ふつうの画像の方にだけ
    for o in sc.objects:
        if o.type in ('MESH', 'CURVE') and o.name not in keep and o.name != 'ground':
            o.is_holdout = True
    for o in LIGHT_OBJS:
        for slot in o.material_slots:
            m = slot.material.copy(); slot.material = m
            b = m.node_tree.nodes['Principled BSDF']
            b.inputs['Emission Color'].default_value = (*srgb('#ffd27a'), 1); b.inputs['Emission Strength'].default_value = 1.6
            b.inputs['Base Color'].default_value = (*srgb('#ffe08a'), 1)
    sc.render.use_freestyle = False
    r = render(out, rect)
    lights = []
    for o in LIGHT_OBJS:
        c = o.matrix_world.translation
        bb = [o.matrix_world @ Vector(v) for v in o.bound_box]
        cx = sum(p[0] for p in bb) / 8; cy = sum(p[1] for p in bb) / 8; cz = sum(p[2] for p in bb) / 8
        sx, sy = screen((cx, cy, cz)); lights.append([round(sx, 1), round(sy, 1)])
    return r, lights
