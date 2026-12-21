"""Blender (bpy) script: model がちゃん in 3D and render to a transparent PNG.
World units = garden units. X = sceneX - 64, Z = 61 - sceneY, camera looks along +Y from -Y.
使い方（このフォルダで）:
  node geo.mjs            # js/gachan-vec.js の形の数字を geo.json に書き出す
  pip install bpy pillow  # Blender を Python から使う（Python 3.13）
  PY=python sh make.sh    # 16枚を描いて ../../img/gachan3d/ に WebP で保存
usage: python gachan3d.py STAGE KIND(front|blink|walk1|walk2) LEGEND(0|1) OUT.png
"""
import sys, json, math
import bpy
from mathutils import Vector

stage, kind, legend, out = sys.argv[1], sys.argv[2], sys.argv[3] == '1', sys.argv[4]
import os
G = json.load(open(os.environ.get('GACHAN_GEO', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'geo.json'))))[stage]
SCALE = 8  # px per unit

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def hexc(h, a=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    # sRGB -> linear
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*c, a)

MATS = {}
def mat(name, color, rough=0.55, spec=0.25, emit=0.0, coat=0.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = spec
    if coat:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = 0.05
    if emit:
        b.inputs['Emission Color'].default_value = hexc(color)
        b.inputs['Emission Strength'].default_value = emit
    MATS[name] = m
    return m

STRIPE = '#ffcf4a' if legend else '#1d4596'
M = {
    'blue': mat('blue', '#4a8fef', 0.5),
    'blue2': mat('blue2', '#3a7ee0', 0.55),
    'white': mat('white', '#f7f9ff', 0.6),
    'pink': mat('pink', '#ff8fab', 0.5),
    'pink2': mat('pink2', '#ff6f93', 0.35),
    'blush': mat('blush', '#ffb0c4', 0.7),
    'stripe': mat('stripe', STRIPE, 0.5),
    'eye': mat('eye', '#141a33', 0.08, 0.6, coat=1.0),
    'shine': mat('shine', '#ffffff', 0.2, emit=2.0),
    'line': mat('line', '#1a2238', 0.6),
}

def tail_mat():
    """Blue with stripe bands along the world Z axis (tail is mostly upright)."""
    m = bpy.data.materials.new('tailmat'); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    b = N['Principled BSDF']; b.inputs['Roughness'].default_value = 0.5; b.inputs['Specular IOR Level'].default_value = 0.25
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ')
    L.new(tc.outputs['Object'], sep.inputs[0])
    mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 2 * math.pi / (G['front']['w'] * 0.11)
    L.new(sep.outputs['Z'], mul.inputs[0])
    sn = N.new('ShaderNodeMath'); sn.operation = 'SINE'; L.new(mul.outputs[0], sn.inputs[0])
    gt = N.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.35; L.new(sn.outputs[0], gt.inputs[0])
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = hexc('#4a8fef'); mix.inputs['B'].default_value = hexc(STRIPE)
    L.new(gt.outputs[0], mix.inputs['Factor']); L.new(mix.outputs['Result'], b.inputs['Base Color'])
    return m

LINES = bpy.data.collections.new('lines'); bpy.context.scene.collection.children.link(LINES)
def to_lines(o):
    for c in list(o.users_collection): c.objects.unlink(o)
    LINES.objects.link(o)

def ell(loc, radii, m, seg=48, line=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc)
    o = bpy.context.object
    if line is None: line = m.name in ('blue', 'blue2', 'white', 'pink')
    if line: to_lines(o)
    o.scale = radii
    bpy.ops.object.shade_smooth()
    o.data.materials.append(m)
    return o

def surf(c, r, u):
    """point and normal on ellipsoid (center c, radii r) in normalized direction u"""
    u = Vector(u).normalized()
    p = Vector((c[0] + r[0] * u.x, c[1] + r[1] * u.y, c[2] + r[2] * u.z))
    n = Vector((u.x / r[0], u.y / r[1], u.z / r[2])).normalized()
    return p, n

def decal(c, r, u, size, m, sink=0.35, up=None):
    """flattened ellipsoid lying on the surface. size=(across, thickness, along)"""
    p, n = surf(c, r, u)
    o = ell(p - n * size[1] * sink, size, m, 32, line=False)
    q = Vector((0, -1, 0)).rotation_difference(n)
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = q
    if up is not None:
        o.rotation_mode = 'XYZ'
        e = o.rotation_euler.copy()
        o.rotation_euler = e
    return o

def tube(points, radius, m, taper_end=0.7):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1)
    for bp, pt in zip(sp.bezier_points, points):
        bp.co = pt; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    sp.bezier_points[-1].radius = taper_end
    cu.bevel_depth = radius; cu.bevel_resolution = 6; cu.use_fill_caps = True
    o = bpy.data.objects.new('tube', cu); bpy.context.collection.objects.link(o)
    if m.name == 'tailmat' or m.name.startswith('blue'): to_lines(o)
    o.data.materials.append(m)
    return o

def Z(y):  # scene y -> world z
    return 61 - y

# ------------------------------------------------------------------ front (standing, facing camera)
def build_front(blink):
    g = G['front']; w = g['w']
    H = g['head']; hc = (0, 0, Z(H['cy'])); hr = (H['rx'], H['ry'] * 0.92, H['ry'])
    B = g['body']; bc = (0, 0.6, Z(B['cy'])); br = (B['rx'], B['rx'] * 0.8, B['ry'] * 1.05)
    # body, belly
    ell(bc, br, M['blue'])
    ell((0, bc[1] - br[1] * 0.42, bc[2] - br[2] * 0.08), (br[0] * 0.62, br[1] * 0.62, br[2] * 0.72), M['white'], line=False)
    for k in (-1, 1):
        decal(bc, br, (k * 0.92, -0.15, 0.1), (0.35, 0.18, br[2] * 0.45), M['stripe'])
        decal(bc, br, (k * 0.8, 0.45, 0.35), (0.35, 0.18, br[2] * 0.4), M['stripe'])
    # arms and feet
    for k in (-1, 1):
        ell((k * br[0] * 0.8, bc[1] - br[1] * 0.55, bc[2] + br[2] * 0.05), (w * 0.075, w * 0.07, w * 0.11), M['blue'])
        ell((k * w * 0.17, -br[1] * 0.55, Z(60.4)), (w * 0.11, w * 0.13, w * 0.065), M['white'])
    # tail: from behind the body, curling up on the right
    t0 = (br[0] * 0.7, bc[1] + br[1] * 0.6, Z(59.8))
    tail = tube([t0, (w * 0.42, 2.2, Z(58.5)), (w * 0.55, 2.0, Z(g['top'] + g['h'] * 0.65)), (w * 0.5, 1.6, Z(g['top'] + g['h'] * 0.45))], w * 0.04, tail_mat(), 0.85)
    # head
    ell(hc, hr, M['blue'])
    # ears
    E = g['ear']
    for k in (-1, 1):
        ec = (k * E['dx'], 0.8, Z(E['cy']))
        ell(ec, (E['r'], E['r'] * 0.5, E['r'] * 1.05), M['blue'])
        ell((ec[0], ec[1] - E['r'] * 0.32, ec[2] - E['r'] * 0.1), (E['r'] * 0.58, E['r'] * 0.25, E['r'] * 0.64), M['pink'], line=False)
    # forehead stripes (3) and cheek stripes (2 per side)
    for dx, ln in ((-0.2, 0.32), (0.0, 0.42), (0.2, 0.32)):
        decal(hc, hr, (dx, -0.62, 0.72), (0.45, 0.16, H['ry'] * ln * 0.5), M['stripe'])
    for k in (-1, 1):
        for dz in (-0.05, -0.32):
            decal(hc, hr, (k * 0.92, -0.4, dz), (H['ry'] * 0.12, 0.16, 0.4), M['stripe'])
    # muzzle, nose, mouth
    Mz = g['muzzle']
    mc = (0, -hr[1] * 0.72, Z(Mz['cy']))
    ell(mc, (Mz['rx'], hr[1] * 0.42, Mz['ry'] * 1.1), M['white'])
    nz = Z(Mz['cy'] - Mz['ry'] * 0.5)
    ell((0, mc[1] - hr[1] * 0.4, nz), (w * 0.055, w * 0.04, w * 0.035), M['pink2'])
    mw = w * 0.07; my = mc[1] - hr[1] * 0.39; mz = nz - w * 0.06
    tube([(-mw, my, mz - 0.1), (-mw / 2, my - 0.02, mz - 0.55), (0, my - 0.05, mz - 0.05)], 0.12, M['line'], 1.0)
    tube([(0, my - 0.05, mz - 0.05), (mw / 2, my - 0.02, mz - 0.55), (mw, my, mz - 0.1)], 0.12, M['line'], 1.0)
    # cheeks
    Ey = g['eye']
    for k in (-1, 1):
        decal(hc, hr, (k * 0.62, -0.62, -0.3), (w * 0.075, 0.12, w * 0.045), M['blush'], sink=0.2)
    # eyes
    ez = Z(Ey['y'])
    for k in (-1, 1):
        ex = k * Ey['dx']
        u = Vector((ex / hr[0], 0, (ez - hc[2]) / hr[2]))
        yy = -hr[1] * math.sqrt(max(0.0, 1 - u.x ** 2 - u.z ** 2))
        if not blink:
            ell((ex, yy + 0.05, ez), (Ey['rx'], 0.55, Ey['ry']), M['eye'])
            ell((ex - Ey['rx'] * 0.32, yy - 0.42, ez + Ey['ry'] * 0.36), (Ey['rx'] * 0.42, 0.12, Ey['rx'] * 0.42), M['shine'], 24)
            ell((ex + Ey['rx'] * 0.38, yy - 0.42, ez - Ey['ry'] * 0.42), (Ey['rx'] * 0.2, 0.1, Ey['rx'] * 0.2), M['shine'], 16)
        else:
            rx = Ey['rx'] * 1.05
            tube([(ex - rx, yy - 0.12, ez - 0.25), (ex, yy - 0.3, ez + rx * 0.62), (ex + rx, yy - 0.12, ez - 0.25)], 0.2, M['eye'], 1.0)

# ------------------------------------------------------------------ side (walking, facing +X)
def build_side(frame):
    g = G['side']; w = g['w']; fw = G['front']['w']
    H = g['head']; hc = (H['cx'] - 64, 0, Z(H['cy'])); hr = (H['rx'], fw * 0.4, H['ry'])
    B = g['body']; bc = (B['cx'] - 64, 0, Z(B['cy'])); br = (B['rx'], fw * 0.3, B['ry'])
    legY = Z(B['cy'] + B['ry'] * 0.5); foot = Z(60.4); lr = w * 0.045
    legs = [(-0.72, 0, 1), (-0.32, 1, -1), (0.32, 0, 1), (0.7, 1, -1)]   # rel x, phase, near(-y)/far(+y)
    for rel, ph, side in legs:
        sw = (1 if ph == frame else -1) * w * 0.035
        x = bc[0] + rel * br[0]
        y = side * br[1] * 0.5
        m = M['blue'] if side < 0 else M['blue2']
        tube([(x, y, legY), (x + sw * 0.5, y, (legY + foot) / 2), (x + sw, y, foot + 0.5)], lr, m, 1.0)
        ell((x + sw + 0.3, y, foot + 0.2), (lr * 1.4, lr * 1.2, lr * 0.85), M['white'])
    ell(bc, br, M['blue'])
    ell((bc[0] + br[0] * 0.15, bc[1] - br[1] * 0.12, bc[2] - br[2] * 0.42), (br[0] * 0.7, br[1] * 0.92, br[2] * 0.62), M['white'], line=False)
    for r in (-0.5, -0.15, 0.2):
        decal(bc, br, (r, -0.35, 0.93), (0.4, 0.16, br[2] * 0.42), M['stripe'])
    # tail from the back, rising to the upper left
    tx = bc[0] - br[0] * 0.9
    xl = g['x0'] - 64
    tz0, tz1 = bc[2] + br[2] * 0.35, Z(g['y0'] + g['h'] * 0.1 - frame * 0.6)
    tube([(tx + 0.8, 0, tz0 - 0.3), (tx - w * 0.06, 0, tz0 + 0.1), (xl + 1.0, 0, tz0 + (tz1 - tz0) * 0.4), (xl + 1.4 + frame * 0.4, 0, tz0 + (tz1 - tz0) * 0.75), (xl + 2.6 + frame * 0.4, 0, tz1)], w * 0.035, tail_mat(), 0.85)
    # head
    ell(hc, hr, M['blue'])
    for side in (1, -1):
        ec = (hc[0] - hr[0] * 0.3, side * hr[1] * 0.45, hc[2] + hr[2] * 0.85)
        ell(ec, (hr[0] * 0.28, hr[1] * 0.16, hr[2] * 0.32), M['blue'])
        if side < 0:
            ell((ec[0] + hr[0] * 0.05, ec[1] - 0.3, ec[2] - 0.1), (hr[0] * 0.14, 0.2, hr[2] * 0.17), M['pink'], line=False)
    for dx in (-0.55, -0.3):
        decal(hc, hr, (dx, -0.3, 0.9), (0.42, 0.16, hr[2] * 0.22), M['stripe'])
    ell((hc[0] + hr[0] * 0.66, 0, hc[2] - hr[2] * 0.4), (hr[0] * 0.48, hr[1] * 0.62, hr[2] * 0.36), M['white'])
    ell((hc[0] + hr[0] * 1.08, 0, hc[2] - hr[2] * 0.15), (hr[0] * 0.13, hr[1] * 0.18, hr[2] * 0.11), M['pink2'])
    decal(hc, hr, (0.45, -0.7, -0.4), (hr[0] * 0.15, 0.12, hr[2] * 0.09), M['blush'], sink=0.2)
    # eye on the near side
    ex, ez = hc[0] + hr[0] * 0.38, hc[2] + hr[2] * 0.08
    u = Vector(((ex - hc[0]) / hr[0], 0, (ez - hc[2]) / hr[2]))
    yy = -hr[1] * math.sqrt(max(0.0, 1 - u.x ** 2 - u.z ** 2))
    ell((ex, yy + 0.05, ez), (hr[0] * 0.2, 0.5, hr[2] * 0.29), M['eye'])
    ell((ex - hr[0] * 0.06, yy - 0.4, ez + hr[2] * 0.11), (hr[0] * 0.09, 0.1, hr[0] * 0.09), M['shine'], 16)

# ------------------------------------------------------------------ render setup
front = kind in ('front', 'blink')
if front:
    build_front(kind == 'blink')
    g = G['front']; bx0, bx1, by0, by1 = -(g['w'] / 2 + 4), g['w'] / 2 + 4, -(g['h'] + 5), 2
else:
    build_side(0 if kind == 'walk1' else 1)
    g = G['side']; bx0, bx1, by0, by1 = -(g['w'] / 2 + 3), g['w'] / 2 + 3, -(g['h'] + 4), 2
bw, bh = bx1 - bx0, by1 - by0
cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = max(bw, bh)
cam = bpy.data.objects.new('cam', cam_d); scene.collection.objects.link(cam); scene.camera = cam
cam.location = ((bx0 + bx1) / 2, -60, -(by0 + by1) / 2)
cam.rotation_euler = (math.radians(90), 0, 0)
scene.render.resolution_x = int(round(bw * SCALE)); scene.render.resolution_y = int(round(bh * SCALE))
scene.render.resolution_percentage = 100

# lights: soft key from upper-left front, fill, rim from behind
def light(kind_, loc, energy, size=10, color=(1, 1, 1)):
    d = bpy.data.lights.new('l', kind_); d.energy = energy; d.color = color
    if kind_ == 'AREA': d.size = size
    o = bpy.data.objects.new('l', d); scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o
light('AREA', (-25, -40, 35), 9000, 30)
light('AREA', (30, -30, 5), 2500, 30, (0.9, 0.95, 1))
light('AREA', (10, 40, 30), 5000, 20, (0.85, 0.92, 1))
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 0.55

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 64
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'
# outline (anime-like line around the shape)
scene.render.use_freestyle = True
scene.render.line_thickness_mode = 'ABSOLUTE'
scene.render.line_thickness = 1.6
vl = scene.view_layers[0]
ls = vl.freestyle_settings.linesets[0] if vl.freestyle_settings.linesets else vl.freestyle_settings.linesets.new('ls')
ls.select_by_visibility = True
ls.select_by_collection = True; ls.collection = LINES
ls.select_silhouette = True; ls.select_border = True; ls.select_crease = False; ls.select_contour = True
if ls.linestyle is None: ls.linestyle = bpy.data.linestyles.new('line')
ls.linestyle.color = (0.10, 0.13, 0.22)
ls.linestyle.thickness = 1.6
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print('rendered', out, scene.render.resolution_x, scene.render.resolution_y)
