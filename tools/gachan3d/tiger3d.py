"""がちゃん（立体版）を Blender で作り、庭と同じ見下ろしの角度で画像にする。
使い方（このフォルダで）:
  node geo.mjs                         # js/gachan-vec.js の形の数字を geo.json に書き出す
  pip install bpy pillow               # Blender を Python から使う（Python 3.13）
  python tiger3d.py OUTDIR             # 体（正面・まばたき・歩き2コマ）と、身につけるものの画像
置き場所（庭の座標）は OUTDIR/tiger3d.json にまとめる。
身につけるものは体を「影を受けるだけの透明なもの」にして写すので、体に隠れる部分は消え、体に落ちる影は残る。
"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector, Quaternion
import common3d as C3
from common3d import box, cyl, torus, mesh

GEO = json.load(open(os.environ.get('GACHAN_GEO', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'geo.json'))))
G = None
legend = False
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

def init_mats():
    global M, STRIPE
    MATS.clear()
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
        'mouth': mat('mouth', '#8a2438', 0.45),
        'tongue': mat('tongue', '#ff7f9a', 0.4),
        'tear': mat('tear', '#9fdcff', 0.05, emit=0.35),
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


TIGER = []
def to_lines(o):
    for c in list(o.users_collection): c.objects.unlink(o)
    C3.LINES.objects.link(o)

def ell(loc, radii, m, seg=48, line=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc)
    o = bpy.context.object
    if line is None: line = m.name in ('blue', 'blue2', 'white', 'pink')
    if line: to_lines(o)
    TIGER.append(o)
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
    TIGER.append(o)
    o.data.materials.append(m)
    return o

def Z(y):  # scene y -> world z
    return 61 - y

# ------------------------------------------------------------------ front (standing, facing camera)
def build_front(face='front'):
    blink = face in ('blink', 'happy')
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
    mzr = (Mz['rx'], hr[1] * 0.42, Mz['ry'] * 1.1)
    uz = lambda z: (z - mc[2]) / mzr[2]
    if face == 'sad':
        # しょんぼりした「へ」の字の口
        tube([(-mw * 0.9, my + 0.02, mz - 0.95), (0, my - 0.06, mz - 0.45), (mw * 0.9, my + 0.02, mz - 0.95)], 0.12, M['line'], 1.0)
        tube([(0, my - 0.05, mz - 0.05), (0, my - 0.06, mz - 0.45)], 0.1, M['line'], 1.0)
    else:
        tube([(-mw, my, mz - 0.1), (-mw / 2, my - 0.02, mz - 0.55), (0, my - 0.05, mz - 0.05)], 0.12, M['line'], 1.0)
        tube([(0, my - 0.05, mz - 0.05), (mw / 2, my - 0.02, mz - 0.55), (mw, my, mz - 0.1)], 0.12, M['line'], 1.0)
    if face == 'happy':
        # 大きく開けて笑う口と舌
        decal(mc, mzr, (0, -1, uz(mz - 0.95)), (mw * 1.55, 0.3, w * 0.045), M['mouth'], sink=0.25)
        decal(mc, mzr, (0, -1, uz(mz - 1.2)), (mw * 0.85, 0.32, w * 0.022), M['tongue'], sink=0.1)
    # cheeks
    Ey = g['eye']
    bl = 1.25 if face == 'happy' else 1.0
    for k in (-1, 1):
        decal(hc, hr, (k * 0.62, -0.62, -0.3), (w * 0.075 * bl, 0.12, w * 0.045 * bl), M['blush'], sink=0.2)
    # eyes
    ez = Z(Ey['y'])
    for k in (-1, 1):
        ex = k * Ey['dx']
        u = Vector((ex / hr[0], 0, (ez - hc[2]) / hr[2]))
        yy = -hr[1] * math.sqrt(max(0.0, 1 - u.x ** 2 - u.z ** 2))
        if face == 'sad':
            ry = Ey['ry'] * 0.82; ez2 = ez - Ey['ry'] * 0.12
            ell((ex, yy + 0.05, ez2), (Ey['rx'] * 0.95, 0.55, ry), M['eye'])
            ell((ex - Ey['rx'] * 0.3, yy - 0.42, ez2 + ry * 0.3), (Ey['rx'] * 0.34, 0.12, Ey['rx'] * 0.34), M['shine'], 24)
            # 下がりまゆ（内側が上がる）
            bz = ez + Ey['ry'] * 1.3
            ub = Vector((ex / hr[0], 0, (bz - hc[2]) / hr[2]))
            by = -hr[1] * math.sqrt(max(0.0, 1 - ub.x ** 2 - ub.z ** 2))
            ox = ex + k * Ey['rx'] * 1.05; ix = ex - k * Ey['rx'] * 0.75
            tube([(ox, by - 0.1, bz - Ey['ry'] * 0.12), (ex, by - 0.18, bz + Ey['ry'] * 0.12), (ix, by - 0.16, bz + Ey['ry'] * 0.42)], 0.19, M['line'], 1.0)
            if k == 1:
                tz = ez2 - ry * 1.35
                ell((ex + Ey['rx'] * 0.35, yy - 0.25, tz), (Ey['rx'] * 0.34, 0.25, Ey['rx'] * 0.48), M['tear'], 24, line=False)
                ell((ex + Ey['rx'] * 0.25, yy - 0.5, tz + Ey['rx'] * 0.1), (Ey['rx'] * 0.1, 0.06, Ey['rx'] * 0.12), M['shine'], 12)
        elif not blink:
            ell((ex, yy + 0.05, ez), (Ey['rx'], 0.55, Ey['ry']), M['eye'])
            ell((ex - Ey['rx'] * 0.32, yy - 0.42, ez + Ey['ry'] * 0.36), (Ey['rx'] * 0.42, 0.12, Ey['rx'] * 0.42), M['shine'], 24)
            ell((ex + Ey['rx'] * 0.38, yy - 0.42, ez - Ey['ry'] * 0.42), (Ey['rx'] * 0.2, 0.1, Ey['rx'] * 0.2), M['shine'], 16)
        elif face == 'happy':
            rx = Ey['rx'] * 1.1
            tube([(ex - rx, yy - 0.12, ez - 0.45), (ex, yy - 0.32, ez + rx * 0.85), (ex + rx, yy - 0.12, ez - 0.45)], 0.3, M['eye'], 1.0)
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


# ------------------------------------------------------------------ 身につけるもの
AC1, AC2, AC3 = '#1f3a8a', '#0f1f55', '#9cc4ff'
IMP7 = ['#e46a6a', '#ef9a5c', '#eccd62', '#69bf8c', '#6c9de6', '#a78ae0', '#e0479a']


def acc_mat(c, rough=0.55, metal=0.0, name=None):
    return C3.mat(c, rough=rough, metal=metal, name=name)


def gold():
    return C3.mat('#ffcf4a', rough=0.25, metal=0.85, name='gold')


def front_geo():
    g = G['front']; H = g['head']; B = g['body']
    hc = Vector((0, 0, Z(H['cy']))); hr = Vector((H['rx'], H['ry'] * 0.92, H['ry']))
    bc = Vector((0, 0.6, Z(B['cy']))); br = Vector((B['rx'], B['rx'] * 0.8, B['ry'] * 1.05))
    neck_z = hc.z - hr.z + 0.55
    t = (neck_z - bc.z) / br.z
    s = math.sqrt(max(0.05, 1 - t * t))
    return dict(g=g, hc=hc, hr=hr, bc=bc, br=br, nz=neck_z, nrx=br.x * s + 0.15, nry=br.y * s + 0.15)


def side_geo():
    g = G['side']; fw = G['front']['w']; H = g['head']; B = g['body']
    hc = Vector((H['cx'] - 64, 0, Z(H['cy']))); hr = Vector((H['rx'], fw * 0.4, H['ry']))
    bc = Vector((B['cx'] - 64, 0, Z(B['cy']))); br = Vector((B['rx'], fw * 0.3, B['ry']))
    # 首：胴の前と頭の後ろのあいだ。首輪は頭から胴へ向かう向きに直角
    n = Vector((hc.x - hr.x * 0.72, 0, hc.z - hr.z * 0.42))
    axis = (hc - bc).normalized()
    return dict(g=g, hc=hc, hr=hr, bc=bc, br=br, n=n, axis=axis, nr=min(hr.z, br.z) * 0.9)


def ring(center, rx, ry, minor, m, normal=Vector((0, 0, 1))):
    o = C3.torus(tuple(center), 1.0, minor, m, scale=(1, 1, 1))
    me = o.data
    for v in me.vertices:
        p = v.co
        k = math.hypot(p.x, p.y)
        if k > 1e-6:
            ux, uy = p.x / k, p.y / k
            v.co = Vector((ux * rx + (k - 1) * ux, uy * ry + (k - 1) * uy, p.z))
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(normal)
    return o


def collar_front(f, minor, m):
    return ring(Vector((0, f['bc'].y * 0.5, f['nz'])), f['nrx'], f['nry'], minor, m)


def acc_front(name):
    f = front_geo(); hc, hr, bc, br = f['hc'], f['hr'], f['bc'], f['br']
    nz, nry = f['nz'], f['nry']
    front_y = -nry - 0.2
    top = hc.z + hr.z
    if name in ('scarf', 'bluescarf'):
        c1, c2 = ('#e2474f', '#a82a35') if name == 'scarf' else (AC1, AC2)
        m = acc_mat(c1, 0.75, name='scarf-' + c1)
        collar_front(f, 1.05, m)
        o = C3.box(br.x * 0.35, front_y - 0.2, nz - 5.2, 2.6, 0.9, 5.0, m, bevel=0.35)
        o.rotation_euler = (math.radians(-8), math.radians(-10), 0)
        for dz in (-1.6, -3.2):
            C3.box(br.x * 0.35 + 0.1, front_y - 0.75, nz + dz, 2.4, 0.2, 0.35, acc_mat(c2, name='sd' + c2), bevel=0, line=False).rotation_euler = (math.radians(-8), math.radians(-10), 0)
    elif name == 'bell':
        collar_front(f, 0.42, acc_mat('#e2474f', 0.5, name='collar'))
        b = C3.ell((0, front_y - 0.7, nz - 1.4), (1.35, 1.25, 1.3), gold(), seg=28)
        C3.torus((0, front_y - 0.7, nz - 1.4), 1.25, 0.12, C3.mat('#d89a1c', rough=0.3, metal=0.8, name='gold2'), scale=(1, 1, 0.2), line=False)
        C3.ell((0, front_y - 1.9, nz - 1.9), (0.35, 0.2, 0.35), C3.mat('#5a3a10', name='slot'), seg=10, line=False)
    elif name == 'glasses':
        # まるいめがね：両目のまわりの細い金ぶち、まんなかのブリッジ、耳へのつる（レンズは描かない＝目が見える）
        Ey = G['front']['eye']; ez = Z(Ey['y'])
        m = C3.mat('#c9962e', rough=0.3, metal=0.8, name='frame')
        R = max(Ey['rx'], Ey['ry']) * 1.45
        ys = []
        for k in (-1, 1):
            ex = k * Ey['dx']
            u = Vector((ex / hr.x, 0, (ez - hc.z) / hr.z))
            yy = hc.y - hr.y * math.sqrt(max(0.0, 1 - u.x ** 2 - u.z ** 2)) - 0.55
            ys.append(yy)
            ring(Vector((ex, yy, ez)), R, R, 0.22, m, Vector((0, -1, 0)))
            C3.tube([(ex + k * R, yy + 0.2, ez + 0.2), (k * (hr.x - 0.2), hc.y - 0.6, ez + 0.6), (k * (hr.x + 0.1), hc.y + 1.2, ez + 0.8)], 0.16, m)
        yb = min(ys)
        C3.tube([(-Ey['dx'] + R, yb, ez + 0.3), (0, yb - 0.25, ez + 0.6), (Ey['dx'] - R, yb, ez + 0.3)], 0.2, m, 1.0)
    elif name == 'bowtie':
        m = acc_mat(AC1, 0.5, name='bow')
        for k in (-1, 1):
            bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=1.6, depth=3.0, location=(k * 1.55, front_y - 1.3, nz - 1.5), rotation=(0, math.radians(90) * k, 0))
            o = bpy.context.object; o.scale = (0.85, 0.55, 1.0); C3._finish(o, m, True)
        C3.ell((0, front_y - 1.65, nz - 1.5), (0.95, 0.7, 0.9), acc_mat(AC2, 0.5, name='bowk'), seg=20)
    elif name in ('badge', 'badge-s'):
        z = nz - (3.4 if name == 'badge-s' else 2.4)
        x = -br.x * 0.32
        y = bc.y - br.y * 1.02 - 0.25
        r = 1.55; verts = [(0, 0, 0)]; faces = []
        for i in range(43):
            a = i / 42 * math.tau
            verts.append((r * math.cos(a), 0, r * math.sin(a)))
        mats = [acc_mat(c, 0.4, name='imp' + c) for c in IMP7]
        me = bpy.data.meshes.new('badge')
        me.from_pydata(verts, [], [(0, i + 1, i + 2) for i in range(42)])
        for m_ in mats: me.materials.append(m_)
        for i, p in enumerate(me.polygons): p.material_index = min(6, i // 6)
        o = bpy.data.objects.new('badge', me); bpy.context.collection.objects.link(o)
        sol = o.modifiers.new('s', 'SOLIDIFY'); sol.thickness = 0.35
        o.location = (x, y, z); o.rotation_euler = (0, 0, math.radians(-12))
        C3.LINES.objects.link(o); bpy.context.collection.objects.unlink(o)
        C3.cyl(0, 0, 0, 0.5, 0.1, C3.mat('#ffffff', name='bw'), seg=16, line=False)
        c = bpy.context.object; c.rotation_euler = (math.radians(90), 0, math.radians(-12)); c.location = (x, y - 0.45, z)
    elif name == 'phones':
        hx = hr.x + 0.45; ez = Z(G['front']['eye']['y'])
        pts = [(-hx + 0.2, 0.3, ez + 1.4)]
        for i in range(1, 8):
            a = math.pi * i / 8
            pts.append((-math.cos(a) * (hx + 0.2), 0.3, hc.z + math.sin(a) * (hr.z + 1.5) * 1.0 + (ez + 1.4 - hc.z) * (1 - math.sin(a))))
        pts.append((hx - 0.2, 0.3, ez + 1.4))
        C3.tube(pts, 0.55, C3.mat('#2a2f45', rough=0.4, name='phone'), res=4)
        for k in (-1, 1):
            o = C3.cyl(0, 0, 0, 2.0, 1.6, C3.mat('#2a2f45', rough=0.4, name='phone'), seg=28, bevel=0.2)
            o.rotation_euler = (0, math.radians(90), 0); o.location = (k * (hx + 0.3), 0.6, ez)
            g_ = C3.cyl(0, 0, 0, 1.1, 0.3, gold(), seg=24, line=False)
            g_.rotation_euler = (0, math.radians(90), 0); g_.location = (k * (hx + 1.15), 0.6, ez)
    elif name in ('beret', 'beret-p'):
        lift = 0.9 if name == 'beret-p' else 0
        o = C3.ell((0.4, 0.3, top - 0.9 + lift), (5.6, 5.0, 1.9), acc_mat(AC1, 0.75, name='beret'), seg=40)
        o.rotation_euler = (0, math.radians(-9), 0)
        C3.cyl(0.7, 0.3, top + 0.7 + lift, 0.35, 1.1, acc_mat(AC2, name='stem'), seg=10)
    elif name in ('crown', 'crown-p'):
        lift = 1.6 if name == 'crown-p' else 0
        z0 = top - 1.6 + lift; R = 3.4
        verts, faces = [], []
        n = 40
        for i in range(n):
            a = i / n * math.tau
            spike = 1 + 0.9 * max(0, math.cos(a * 5)) ** 3
            x, y = R * math.cos(a), R * 0.8 * math.sin(a)
            verts += [(x, y, z0), (x, y, z0 + 1.5 * spike + 0.4)]
        for i in range(n):
            j = (i + 1) % n
            faces.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
        o = C3.mesh(verts, faces, gold(), smooth=True, name='crown')
        sol = o.modifiers.new('s', 'SOLIDIFY'); sol.thickness = 0.35
        o.location = (0, 0.3, 0)
        C3.ell((0, -R * 0.8 + 0.1, z0 + 1.0), (0.7, 0.4, 0.7), C3.mat('#e2474f', rough=0.15, name='gem'), seg=16, line=False)
        for a in (0.5, -0.5):
            C3.ell((R * math.sin(a) * 1.2, -R * 0.8 * math.cos(a) + 0.4, z0 + 0.9), (0.4, 0.3, 0.4), C3.mat('#4fa3e6', rough=0.15, name='gem2'), seg=12, line=False)
    elif name == 'cape':
        # 胴より少し大きな殻の、背中側だけ
        verts, faces = [], []
        nu, nv = 28, 12
        z_top, z_bot = f['nz'] + 0.4, 0.3
        for j in range(nv + 1):
            z = z_top + (z_bot - z_top) * j / nv
            rr = 1.08 + 0.75 * (j / nv) ** 1.2
            for i in range(nu + 1):
                a = math.radians(-22) + math.radians(224) * i / nu      # 肩の前まで回りこむ
                verts.append((-math.cos(a) * (f['nrx'] + 0.7) * rr, 0.6 + math.sin(a) * (f['nry'] + 0.7) * rr * 0.95, z))
        for j in range(nv):
            for i in range(nu):
                a = j * (nu + 1) + i; b = a + nu + 1
                faces.append((a, a + 1, b + 1, b))
        o = C3.mesh(verts, faces, acc_mat('#7d4bd1', 0.7, name='cape'), smooth=True, name='cape')
        sol = o.modifiers.new('s', 'SOLIDIFY'); sol.thickness = 0.45
        for k in (-1, 1):
            C3.ell((k * (f['nrx'] * 0.72), -f['nry'] * 0.55, z_top - 0.3), (0.75, 0.6, 0.75), gold(), seg=16)


def acc_side(name):
    s = side_geo(); hc, hr, bc, br, n, ax, nr = s['hc'], s['hr'], s['bc'], s['br'], s['n'], s['axis'], s['nr']
    top = hc.z + hr.z
    down = Vector((ax.z, 0, -ax.x)).normalized()       # 首の下向き（あご側）
    if name in ('scarf', 'bluescarf'):
        c1 = '#e2474f' if name == 'scarf' else AC1
        m = acc_mat(c1, 0.75, name='scarf-' + c1)
        ring(n, nr, br.y * 0.95, 1.0, m, ax)
        p = n + down * (nr * 0.55)
        o = C3.box(p.x - 1.0, -br.y * 0.95 - 0.7, p.z - 3.4, 1.9, 0.6, 3.6, m, bevel=0.3)
        o.rotation_euler = (0, math.radians(18), 0)
    elif name == 'bell':
        ring(n, nr, br.y * 0.95, 0.4, acc_mat('#e2474f', 0.5, name='collar'), ax)
        p = n + down * (nr + 1.0)
        C3.ell(tuple(p), (1.15, 1.1, 1.1), gold(), seg=24)
    elif name == 'glasses':
        ex, ez = hc.x + hr.x * 0.38, hc.z + hr.z * 0.08
        u = Vector(((ex - hc.x) / hr.x, 0, (ez - hc.z) / hr.z))
        yy = -hr.y * math.sqrt(max(0.0, 1 - u.x ** 2 - u.z ** 2)) - 0.55
        m = C3.mat('#c9962e', rough=0.3, metal=0.8, name='frame')
        R = hr.z * 0.36
        ring(Vector((ex, yy, ez)), R * 0.8, R, 0.22, m, Vector((0, -1, 0)))
        def on_head(x, z, lift=0.3):   # 頭の表面にそわせる
            ux, uz = (x - hc.x) / hr.x, (z - hc.z) / hr.z
            return (x, -hr.y * math.sqrt(max(0.0, 1 - ux * ux - uz * uz)) - lift, z)
        C3.tube([(ex - R * 0.8, yy + 0.2, ez + 0.2)] + [on_head(hc.x + hr.x * t, ez + 0.3 + 0.5 * (0.2 - t)) for t in (0.1, -0.1, -0.3, -0.5)], 0.17, m)
    elif name == 'bowtie':
        p = n + down * (nr + 0.3) + Vector((0.4, -br.y * 0.55, 0))
        m = acc_mat(AC1, 0.5, name='bow')
        for k in (-1, 1):
            bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=1.3, depth=2.4, location=(p.x, p.y + k * 1.3, p.z), rotation=(math.radians(90) * -k, 0, 0))
            o = bpy.context.object; o.scale = (0.5, 0.8, 1.0); C3._finish(o, m, True)
        C3.ell(tuple(p), (0.6, 0.75, 0.75), acc_mat(AC2, 0.5, name='bowk'), seg=16)
    elif name in ('badge', 'badge-s'):
        return
    elif name == 'phones':
        x = hc.x - hr.x * 0.3
        pts = [(x, -hr.y - 0.2, hc.z + 0.6)]
        for i in range(1, 8):
            a = math.pi * i / 8
            pts.append((x, -math.cos(a) * (hr.y + 0.4), hc.z + 0.6 + math.sin(a) * (hr.z + 0.4 - 0.6)))
        pts.append((x, hr.y + 0.2, hc.z + 0.6))
        C3.tube(pts, 0.5, C3.mat('#2a2f45', rough=0.4, name='phone'), res=4)
        o = C3.cyl(0, 0, 0, 1.9, 1.4, C3.mat('#2a2f45', rough=0.4, name='phone'), seg=28, bevel=0.2)
        o.rotation_euler = (math.radians(90), 0, 0); o.location = (x, -hr.y - 0.2, hc.z)
        g_ = C3.cyl(0, 0, 0, 1.05, 0.3, gold(), seg=24, line=False)
        g_.rotation_euler = (math.radians(90), 0, 0); g_.location = (x, -hr.y - 0.95, hc.z)
    elif name in ('beret', 'beret-p'):
        lift = 0.8 if name == 'beret-p' else 0
        o = C3.ell((hc.x - 0.6, 0, top - 0.8 + lift), (4.6, 4.8, 1.7), acc_mat(AC1, 0.75, name='beret'), seg=40)
        o.rotation_euler = (0, math.radians(-14), 0)
        C3.cyl(hc.x - 0.3, 0, top + 0.6 + lift, 0.32, 1.0, acc_mat(AC2, name='stem'), seg=10)
    elif name in ('crown', 'crown-p'):
        lift = 1.5 if name == 'crown-p' else 0
        z0 = top - 1.5 + lift; R = 3.0
        verts, faces = [], []
        nn = 40
        for i in range(nn):
            a = i / nn * math.tau
            spike = 1 + 0.9 * max(0, math.cos(a * 5 + 0.3)) ** 3
            x, y = R * math.cos(a), R * 0.9 * math.sin(a)
            verts += [(x, y, z0), (x, y, z0 + 1.4 * spike + 0.4)]
        for i in range(nn):
            j = (i + 1) % nn
            faces.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
        o = C3.mesh(verts, faces, gold(), smooth=True, name='crown')
        o.modifiers.new('s', 'SOLIDIFY').thickness = 0.35
        o.location = (hc.x - 0.4, 0, 0)
        C3.ell((hc.x - 0.4, -R * 0.9 - 0.1, z0 + 1.0), (0.6, 0.35, 0.6), C3.mat('#e2474f', rough=0.15, name='gem'), seg=16, line=False)
    elif name == 'cape':
        verts, faces = [], []
        nu, nv = 20, 12
        x0, x1 = n.x + 0.5, bc.x - br.x * 0.95
        for j in range(nv + 1):
            x = x0 + (x1 - x0) * j / nv
            t = (x - bc.x) / br.x
            k = math.sqrt(max(0.02, 1 - t * t))
            for i in range(nu + 1):
                a = math.pi * (0.08 + 0.84 * i / nu)
                verts.append((x, -math.cos(a) * (br.y * k + 0.6) * 1.05, bc.z + math.sin(a) * (br.z * k + 0.6) - (0.4 * j / nv)))
        for j in range(nv):
            for i in range(nu):
                a = j * (nu + 1) + i; b = a + nu + 1
                faces.append((a, a + 1, b + 1, b))
        o = C3.mesh(verts, faces, acc_mat('#7d4bd1', 0.7, name='cape'), smooth=True, name='cape')
        o.modifiers.new('s', 'SOLIDIFY').thickness = 0.4


FRONTS = ('front', 'blink', 'happy', 'sad')
ACCS = ['scarf', 'bluescarf', 'bell', 'bowtie', 'badge', 'badge-s', 'glasses', 'phones', 'beret', 'beret-p', 'crown', 'crown-p', 'cape']


# ------------------------------------------------------------------ 書き出し
def make(stage, kind, leg, acc=None):
    """kind: front / blink / walk1 / walk2。acc を渡すと、その身につけるものだけの画像"""
    global G, legend
    G = GEO[stage]; legend = leg
    C3.reset(); TIGER.clear(); MATS.clear(); init_mats()
    C3.setup(ground=True, line_px=1.6, samples=64, world=0.75)
    if kind in FRONTS:
        build_front(kind)
    else:
        build_side(0 if kind == 'walk1' else 1)
    body_rect = C3.bounds((3.5, 9.0, 11.0, 2.5)) if not acc else C3.bounds((3.5, 9.0, 4.5, 1.5))
    if acc:
        for o in TIGER:
            o.is_shadow_catcher = True
            for c in list(o.users_collection):
                if c == C3.LINES:
                    c.objects.unlink(o); bpy.context.scene.collection.objects.link(o)
        bpy.data.objects['ground'].hide_render = True
        (acc_front if kind in FRONTS else acc_side)(acc)
    return body_rect


if __name__ == '__main__':
    OUT = sys.argv[1]; ONLY = sys.argv[2:]
    os.makedirs(OUT, exist_ok=True)
    mp = os.path.join(OUT, 'tiger3d.json')
    man = json.load(open(mp)) if os.path.exists(mp) else {}
    jobs = []
    for st in ('baby', 'young', 'adult'):
        for k in ('front', 'blink', 'walk1', 'walk2', 'happy', 'sad'):
            jobs.append((f'{st}-{k}', st, k, False, None))
        for a in ACCS:
            for view in ('front', 'walk1'):
                if view == 'walk1' and a.startswith('badge'):
                    continue
                jobs.append((f'{st}-{"front" if view == "front" else "side"}-{a}', st, view, False, a))
    for st in ('young', 'adult'):   # 金の縞もよう（着せ替え）。いまの姿は young
        for k in ('front', 'blink', 'walk1', 'walk2', 'happy', 'sad'):
            jobs.append((f'{st}-{k}-gold', st, k, True, None))
    for name, st, k, leg, a in jobs:
        if ONLY and not any(name.startswith(o) for o in ONLY):
            continue
        rect = make(st, k, leg, a)
        r = C3.render(os.path.join(OUT, name + '.png'), rect)
        man[name] = [round(v, 3) for v in r]
        print('rendered', name, man[name], flush=True)
        json.dump(man, open(mp, 'w'), indent=1)
