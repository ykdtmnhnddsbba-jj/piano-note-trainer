"""がちゃんの庭（立体版）の部品を Blender で作って画像にする。
使い方: python garden3d.py OUTDIR [部品の名前 ...]   （名前なしで全部）
書き出した画像の置き場所（庭の座標）は OUTDIR/garden3d.json にまとめる。
"""
import sys, os, json, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from common3d import *
import common3d as C3

OUT = sys.argv[1]
ONLY = sys.argv[2:]


class F:
    """正面がそろっている物の置き方。foot = 庭で足もとに見える y"""
    def __init__(self, foot):
        self.foot = foot; self.y = depth_at(foot)
    def x(self, px): return px - 64
    def z(self, py): return (self.foot - py) / COS


# ---------------------------------------------------------------- 色
COL = dict(
    grass='#6cc36a', grass2='#56a957', grass3='#8fd982', snow='#f4f8ff', snow2='#c9d6ee', hill='#93d39a', hill2='#7fc28c',
    white='#f6f4ee', white2='#cfd3d6', wood='#c98a4b', wood2='#a86d36', wood3='#6b3f1d', wood4='#e0a868', woodl='#4a2e1a',
    plank='#b8793f', plank2='#9a6232', roof='#d9584a', roof2='#b84236', teal='#4fa59a', teal2='#3b8077',
    cream='#f4eadb', cream2='#dccbb0', glass='#a9dcff', brick='#b5523b', log='#9a5b2e', log2='#b36d39', green='#3f8a5c', green2='#2f6b4a',
    stone='#c3cbdb', stone2='#99a4bb', water='#4fa3e6', water2='#9fd8ff', navy='#3a4f96', navy2='#2c3d7a', manor='#eef1fb', manor2='#c9d1ea',
    fish='#9fb7d6', fish2='#6f88ad', meat='#b5652f', meat2='#8a4520', cake='#ffb3cf', cloth='#fbfbff', pole='#3b3f55',
    leaf='#3f9e4f', pot='#c4673f', path='#e2d3b3', gold='#ffcf4a', gold2='#d89a1c', red='#e2474f', blue='#4a8fef', pink='#ff8fab',
    orange='#ff9f3a', mush='#e2474f',
)
M = lambda k, **kw: mat(COL.get(k, k), **kw)
GOLD = lambda: mat('#ffcf4a', rough=0.25, metal=0.85, name='gold')
GLASS = lambda: mat('#a9dcff', rough=0.15, spec=0.6, name='glass')


# ---------------------------------------------------------------- 部品
def window(cx, cz, w, h, y, frame='#ffffff', shutters=None, sill=None):
    """窓：枠・十字・ガラス（夜は光る）"""
    t = 0.45
    box(cx, y - 0.25, cz - h / 2, w, 0.5, h, mat(frame), bevel=0.1)
    lit(box(cx, y - 0.45, cz - h / 2 + t, w - 2 * t, 0.2, h - 2 * t, GLASS(), bevel=0, line=False))
    box(cx, y - 0.62, cz - h / 2 + t, 0.28, 0.15, h - 2 * t, mat(frame), bevel=0, line=False)
    box(cx, y - 0.62, cz - 0.14, w - 2 * t, 0.15, 0.28, mat(frame), bevel=0, line=False)
    if shutters:
        for k in (-1, 1):
            box(cx + k * (w / 2 + 0.9), y - 0.3, cz - h / 2, 1.6, 0.4, h, mat(shutters), bevel=0.08)
    if sill:
        box(cx, y - 0.9, cz - h / 2 - 1.4, w + 1.4, 1.6, 1.4, mat(sill), bevel=0.15)


def lamp_post(x, y, z_top, on_wall=False):
    """壁や柱につく小さなランプ"""
    cyl(x, y - (0.8 if on_wall else 0), z_top - 2.6, 0.75, 2.2, M('pole'), seg=12)
    lit(cyl(x, y - (0.8 if on_wall else 0), z_top - 2.4, 0.55, 1.8, mat('#f3eecb', emit=0.3), seg=12, line=False))
    cyl(x, y - (0.8 if on_wall else 0), z_top - 0.5, 0.95, 0.5, M('pole'), seg=12, r2=0.3)


def path_stones(cx, f):
    for dx, py in ((0, 58), (3, 61), (-1, 63)):
        d = depth_at(py)
        ell((cx - 64 + dx, d, 0.05), (2.1, 1.3, 0.35), mat('#e2d3b3', rough=0.9), seg=20, line=False)


def snow_cap(cx, y0, y1, z0, half, h, over=0.8):
    """屋根の雪：屋根の上の方だけ、白く厚めに"""
    k = 0.55
    gable(cx, y0, y1, z0 + h * (1 - k) + 0.25, half * k, h * k, mat('#f8fbff', rough=0.8), over=over + 0.1, thick=0.9)


def pot_plant(x, y, z0=0):
    cyl(x, y, z0, 1.6, 2.6, M('pot'), seg=16, r2=1.2)
    ell((x, y, z0 + 3.6), (1.5, 1.3, 1.6), M('leaf'), seg=16)
    for dx in (-0.6, 0.6):
        ell((x + dx, y - 0.9, z0 + 4.6), (0.55, 0.4, 0.55), M('red'), seg=12, line=False)


# ---------------------------------------------------------------- 地面と丘
def build_land(winter):
    C3.setup(ground=False, line_px=0, samples=40)
    g = noise_mat('#e9f1ff', '#ffffff', 0.25, name='snowg', c3='#c9d6ee') if winter else noise_mat('#5fb85e', '#7ccb6f', 0.22, name='grassg', c3='#4ea24f', scale2=1.4)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 22, 0))
    p = bpy.context.object; p.scale = (150, 72, 1); p.data.materials.append(g)
    # 草のふさ・小石
    rnd = random.Random(3)
    tuft = mat('#4f9d4f', rough=0.9) if not winter else mat('#dfe8f7', rough=0.9)
    tuft2 = mat('#8fd982', rough=0.9) if not winter else mat('#ffffff', rough=0.9)
    for i in range(110):
        x = rnd.uniform(-68, 68); y = rnd.uniform(-9, 27)
        for k in range(3):
            bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=0.35, radius2=0, depth=rnd.uniform(1.0, 1.9), location=(x + rnd.uniform(-0.6, 0.6), y + rnd.uniform(-0.3, 0.3), 0.5), rotation=(rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), 0))
            o = bpy.context.object; o.data.materials.append(tuft if k else tuft2)
    # 丘（奥と手前の2列）と、遠くの木
    hillB = mat('#e4ecfa', rough=0.9) if winter else noise_mat('#8fcd96', '#9fd8a4', 0.12, name='hillB')
    hillF = mat('#f2f6ff', rough=0.9) if winter else noise_mat('#79c07f', '#8acb8b', 0.15, name='hillF')
    for i, x in enumerate(range(-80, 81, 22)):
        ell((x + rnd.uniform(-5, 5), 56 + rnd.uniform(-3, 3), 0), (rnd.uniform(17, 24), 9, rnd.uniform(5.5, 8.5)), hillB, seg=48, line=False)
    for x in range(-74, 75, 17):
        ell((x + rnd.uniform(-4, 4), 42 + rnd.uniform(-2, 2), 0), (rnd.uniform(12, 17), 6, rnd.uniform(2.8, 4.6)), hillF, seg=40, line=False)
    treeC = mat('#cfe0f5', rough=0.9) if winter else mat('#5fae6a', rough=0.85)
    for x, y in ((-52, 50), (-30, 53), (12, 52), (40, 50), (58, 54)):
        cyl(x, y, 1.5, 0.45, 2.6, M('wood2'), seg=10, line=False)
        ell((x, y, 5), (2.0, 1.8, 2.4), treeC, seg=20, line=False)


def build_fence():
    C3.setup(line_px=1.1)
    f = F(50)
    wm, wm2 = M('white', rough=0.5), M('white2', rough=0.6)
    for pz in (f.z(48.5), f.z(44.5)):
        box(0, f.y + 0.6, pz - 0.6, 136, 0.6, 1.2, wm, bevel=0.15)
    for px in range(-2, 132, 8):
        x = px + 1 - 64
        box(x, f.y, 0, 1.9, 0.9, f.z(41.5), wm, bevel=0.2)
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=1.34, depth=1.4, location=(x, f.y, f.z(41.5) + 0.7), rotation=(0, 0, math.radians(45)))
        o = bpy.context.object; o.scale = (1, 0.48, 1); C3._finish(o, wm, True, smooth=False)


def build_tree(season, swing=False):
    C3.setup(line_px=1.2)
    f = F(53)
    x = 115 - 64
    bark = noise_mat('#a86d36', '#8a5426', 1.2, name='bark')
    tube([(x, f.y, -0.3), (x - 0.3, f.y, f.z(42)), (x + 0.2, f.y, f.z(30))], 2.3, bark, taper=0.7)
    for dx, dz, r in ((-3.4, f.z(30), 0.8), (3.2, f.z(28), 0.7)):
        tube([(x, f.y, f.z(36)), (x + dx, f.y - 0.5, dz)], r, bark, taper=0.5)
    for k in (-1, 1):
        tube([(x, f.y, 0.4), (x + k * 3.6, f.y - 0.8, 0)], 0.75, bark, taper=0.4)
    leaf = {'spring': ('#ffb3cf', '#ff8fb8', '#ffd3e2'), 'summer': ('#4aa85a', '#3a8f4a', '#6cc46f'),
            'autumn': ('#e88a2e', '#cf6f1f', '#f6b356'), 'winter': ('#e8f0ff', '#bccbe6', '#ffffff')}[season]
    lm = noise_mat(leaf[1], leaf[0], 0.5, name='leaf-' + season, c3=leaf[2], scale2=1.6)
    rnd = random.Random(7)
    for dx, dz, rx, rz in ((0, 24, 9.5, 8), (-7, 21, 6, 5.5), (7, 22, 6.5, 5.5), (-3, 29.5, 6.5, 5.5), (4.5, 29, 6, 5), (0, 18.5, 7, 4.5)):
        ell((x + dx, f.y + rnd.uniform(-1, 1), f.z(53 - dz)), (rx, rx * 0.8, rz), lm, seg=36)
    if season == 'winter':
        for dx, dz in ((-2, 33), (3, 32.5), (-7, 25.5), (8, 26)):
            ell((x + dx, f.y - 2, f.z(53 - dz)), (3.4, 2.4, 1.2), mat('#ffffff', rough=0.8), seg=20, line=False)
    if season in ('spring', 'autumn'):
        c = ('#ffb3cf', '#ff8fb8', '#ffd3e2') if season == 'spring' else ('#e88a2e', '#f2b34a', '#cf6f1f')
        for i, (px, py) in enumerate(((104, 56), (122, 58), (99, 60), (110, 57))):
            ell((px - 64, depth_at(py), 0.15), (0.8, 0.5, 0.18), mat(c[i % 3]), seg=10, line=False)


def build_swing():
    C3.setup(line_px=1.2)
    f = F(53)
    x0, x1 = 104 - 64, 110 - 64
    cyl(0, 0, 0, 0.01, 0.01, M('pole'), seg=3, line=False)   # 何もない時の保険
    bpy.data.objects.remove(bpy.context.object)
    box((x0 + x1) / 2 - 0.5, f.y - 2, f.z(33.5), 11, 0.9, 0.9, M('wood2'), bevel=0.15)
    for x in (x0, x1):
        cyl(x, f.y - 2, f.z(47.5), 0.22, f.z(34) - f.z(47.5), M('pole'), seg=8)
    box((x0 + x1) / 2 - 0.5 + 0.5, f.y - 2, f.z(48.8), 11, 2.2, 1.1, M('wood'), bevel=0.25)


# ---------------------------------------------------------------- おうち
def hut_box(w):
    f = F(57); y = f.y
    cb, cb2, cb3 = '#d3a26a', '#b9874f', '#e6bd88'
    cardboard = noise_mat(cb, '#c9965c', 2.0, name='card')
    box(f.x(22.5), y + 4, 0, 23, 8, f.z(44), cardboard, bevel=0.2)
    # 開いたふた
    for k, cx in ((-1, 9.5), (1, 34)):
        bpy.ops.mesh.primitive_cube_add(location=(f.x(cx), y + 2, f.z(42.5)))
        o = bpy.context.object; o.scale = (3.6, 0.15 + 3.6, 0.2); o.rotation_euler = (0, math.radians(-k * 35), 0)
        C3._finish(o, mat(cb3 if k > 0 else cb2), True, smooth=False)
    # 毛布・テープ・入り口・表札・マーク
    ell((f.x(16), y + 4, f.z(44) + 0.4), (3.2, 3, 1.2), mat('#ff9fb8', rough=0.9), seg=20)
    box(f.x(30), y - 0.05, 0.3, 2, 0.3, f.z(45) - 0.3, mat('#e9d9b0', rough=0.5), bevel=0, line=False)
    door = box(f.x(20), y - 0.1, 0, 6, 0.4, f.z(49), mat('#3a2414'), bevel=0, line=False)
    cyl(f.x(20), y - 0.1, f.z(49) - 3, 3, 0.4, mat('#3a2414'), seg=24, line=False).rotation_euler = (math.radians(90), 0, 0)
    ell((f.x(20), y - 0.3, 0.3), (2.6, 0.8, 0.7), mat('#ff9fb8'), seg=16, line=False)
    box(f.x(26.5), y - 0.3, f.z(51), 5, 0.4, 4, mat('#fbf7ec'), bevel=0.1)
    box(f.x(26), y - 0.55, f.z(49.4), 2, 0.1, 0.6, mat('#3f86e8'), bevel=0, line=False)
    box(f.x(31.5), y - 0.2, f.z(54.5), 2.2, 0.2, 2.4, mat('#c0392b'), bevel=0, line=False)
    lamp_post(f.x(37.5), y - 2, f.z(53), False)
    cyl(f.x(37.5), y - 2, 0, 0.3, f.z(54), M('pole'), seg=8)
    path_stones(20, f)


def hut_kennel(w):
    f = F(57); y = f.y
    wood = stripes_mat('#c98a4b', '#a86d36', 3.0 / COS * 0 + 3.0, axis='X', width=0.85, name='kwood')
    box(f.x(22.5), y + 4, 0, 21, 8, f.z(44), wood, bevel=0.2)
    gable_wall(f.x(22.5), y, y + 8, f.z(44), 10.5, f.z(34) - f.z(44) - 1.5, wood)
    gable(f.x(22.5), y, y + 8, f.z(44.5), 11, f.z(34) - f.z(44.5), M('roof', rough=0.55), over=1.0)
    if w: snow_cap(f.x(22.5), y, y + 8, f.z(44.5), 11, f.z(34) - f.z(44.5), over=1.0)
    box(f.x(22.5), y - 0.1, 0, 5.4, 0.4, f.z(50), mat('#3a2414'), bevel=0, line=False)
    o = cyl(f.x(22.5), y - 0.1, f.z(50) - 2.7, 2.7, 0.4, mat('#3a2414'), seg=24, line=False); o.rotation_euler = (math.radians(90), 0, 0)
    ell((f.x(22.5), y - 0.3, 0.3), (2.3, 0.8, 0.7), mat('#ff9fb8'), seg=16, line=False)
    box(f.x(22.5), y - 0.3, f.z(48.5), 7, 0.4, 2.6, M('gold', rough=0.4), bevel=0.1)
    lamp_post(f.x(29), y, f.z(47.5), True)
    pot_plant(f.x(36), y - 1)
    path_stones(22, f)


def hut_hut(w):
    f = F(57); y = f.y
    planks = stripes_mat('#b8793f', '#9a6232', 3.0, axis='Z', width=0.75, name='plank')
    box(f.x(22.5), y + 5, 0, 33, 10, f.z(42), planks, bevel=0.25)
    gable_wall(f.x(22.5), y, y + 10, f.z(42), 16.5, f.z(28) - f.z(42) - 1.5, planks)
    gable(f.x(22.5), y, y + 10, f.z(42.5), 18, f.z(27) - f.z(42.5), noise_mat('#4fa59a', '#3b8077', 0.8, name='tealroof'), over=1.0)
    if w: snow_cap(f.x(22.5), y, y + 10, f.z(42.5), 18, f.z(27) - f.z(42.5), over=1.0)
    box(f.x(16), y - 0.2, 0, 8, 0.6, f.z(46), M('wood3'), bevel=0.1)
    ell((f.x(18.5), y - 0.6, f.z(51.5)), (0.45, 0.3, 0.45), GOLD(), seg=12, line=False)
    window(f.x(30), f.z(49), 8, 6, y, frame='#4a2e1a', sill='#6b3f1d')
    lamp_post(f.x(21.5), y, f.z(45.5), True)
    path_stones(16, f)


def hut_house(w):
    f = F(57); y = f.y
    box(f.x(33.5), y + 6, f.z(36), 5, 4, f.z(22) - f.z(36), M('brick'), bevel=0.15)
    box(f.x(22.5), y + 5, 0, 35, 10, f.z(39), M('cream', rough=0.7), bevel=0.25)
    box(f.x(22.5), y - 0.2, 0, 35.4, 0.6, f.z(55), M('cream2'), bevel=0.1)
    gable_wall(f.x(22.5), y, y + 10, f.z(39), 17.5, f.z(23) - f.z(39) - 1.5, M('cream', rough=0.7))
    gable(f.x(22.5), y, y + 10, f.z(39.5), 19, f.z(22) - f.z(39.5), noise_mat('#d9584a', '#c74a3c', 0.9, name='redroof'), over=1.2)
    if w: snow_cap(f.x(22.5), y, y + 10, f.z(39.5), 19, f.z(22) - f.z(39.5), over=1.2)
    for x in (11.5, 33.5):
        window(f.x(x), f.z(46), 7, 6, y, frame='#ffffff', shutters='#4a8fef', sill='#a86d36')
        for i, c in enumerate(('#e2474f', '#ffcf4a', '#ff8fab')):
            ell((f.x(x) - 2 + i * 2, y - 1.3, f.z(48.3)), (0.7, 0.6, 0.7), mat(c), seg=10, line=False)
    box(f.x(22.5), y - 0.1, 0, 9, 0.6, f.z(44), M('blue', rough=0.45), bevel=0.15)
    ell((f.x(25), y - 0.6, f.z(50.5)), (0.45, 0.3, 0.45), GOLD(), seg=12, line=False)
    lamp_post(f.x(22.5), y, f.z(39.8), True)
    path_stones(22, f)


def hut_cabin(w):
    f = F(57); y = f.y
    box(f.x(36), y + 7, f.z(34), 6, 5, f.z(20) - f.z(34), noise_mat('#c3cbdb', '#99a4bb', 1.5, name='stonen'), bevel=0.2)
    logs = M('log', rough=0.8)
    for i, py in enumerate(range(55, 36, -3)):
        o = cyl(f.x(23), y + 5, 0, 1.55, 40, logs, seg=14)
        o.rotation_euler = (0, math.radians(90), 0); o.location = (f.x(23), y + 5 - 4.0, f.z(py) - 0.2)
        o2 = cyl(f.x(23), y + 5, 0, 1.55, 40, logs, seg=14)
        o2.rotation_euler = (0, math.radians(90), 0); o2.location = (f.x(23), y + 5 + 4.0, f.z(py) - 0.2)
        for k in (-1, 1):
            o3 = cyl(0, 0, 0, 1.55, 10, logs, seg=14)
            o3.rotation_euler = (math.radians(90), 0, 0); o3.location = (f.x(23) + k * 19.5, y + 5, f.z(py) - 1.0)
    box(f.x(23), y + 5, 0, 38, 8, f.z(37), M('log2', rough=0.8), bevel=0.1, line=False)
    gable_wall(f.x(23), y + 1, y + 9, f.z(37), 19, f.z(20) - f.z(37) - 1.5, M('log2', rough=0.8))
    gable(f.x(23), y + 0.6, y + 9.5, f.z(37.5), 21, f.z(19) - f.z(37.5), noise_mat('#3f8a5c', '#2f6b4a', 0.8, name='greenroof'), over=1.4)
    if w: snow_cap(f.x(23), y + 0.6, y + 9.5, f.z(37.5), 21, f.z(19) - f.z(37.5), over=1.4)
    box(f.x(23), y - 0.6, 0, 10, 0.6, f.z(43), M('wood3'), bevel=0.1)
    ell((f.x(26), y - 1.1, f.z(50)), (0.45, 0.3, 0.45), GOLD(), seg=12, line=False)
    for x in (11, 35):
        window(f.x(x), f.z(45.5), 8, 7, y - 0.5, frame='#4f2c13')
    box(f.x(23), y - 3, 0, 46, 6, 1.0, M('wood4', rough=0.7), bevel=0.15)
    for x in (15, 29):
        lamp_post(f.x(x), y - 0.6, f.z(41), True)
    cyl(f.x(22.5), y + 1, f.z(20), 0.2, f.z(11) - f.z(20), M('pole'), seg=8)
    box(f.x(26), y + 1, f.z(15), 6, 0.2, 4, M('gold', rough=0.5), bevel=0.05)


def hut_villa(w):
    f = F(57); y = f.y
    box(f.x(23), y + 6, 0, 42, 12, f.z(30), M('cream', rough=0.7), bevel=0.25)
    box(f.x(23), y - 0.2, f.z(44), 42.4, 0.6, 0.9, M('cream2'), bevel=0.1)
    gable_wall(f.x(23), y, y + 12, f.z(30), 21, f.z(14) - f.z(30) - 1.5, M('cream', rough=0.7))
    gable(f.x(23), y, y + 12, f.z(30.5), 23, f.z(14) - f.z(30.5), noise_mat('#3a4f96', '#2c3d7a', 0.8, name='navyroof'), over=1.4)
    if w: snow_cap(f.x(23), y, y + 12, f.z(30.5), 23, f.z(14) - f.z(30.5), over=1.4)
    for x in (10, 23, 36):
        window(f.x(x), f.z(36.5), 8, 7, y, frame='#ffffff')
    for x in (10, 36):
        window(f.x(x), f.z(49.5), 8, 7, y, frame='#ffffff')
    # バルコニー
    box(f.x(23), y - 1.6, f.z(42.5), 19, 3.4, 0.8, M('white'), bevel=0.15)
    box(f.x(23), y - 3.1, f.z(42.5) + 0.8, 19, 0.4, 0.5, M('white'), bevel=0.1)
    for px in range(14, 33, 3):
        cyl(f.x(px), y - 3.1, f.z(42.5), 0.3, 2.6, M('white'), seg=8)
    box(f.x(23), y - 3.1, f.z(39.2), 19, 0.6, 0.5, M('white'), bevel=0.1)
    box(f.x(23), y - 0.1, 0, 10, 0.6, f.z(45), M('wood3'), bevel=0.1)
    box(f.x(23), y - 0.45, 0, 0.3, 0.1, f.z(46), M('woodl'), bevel=0, line=False)
    for x in (21.5, 24.5):
        ell((f.x(x), y - 0.6, f.z(51)), (0.4, 0.3, 0.4), GOLD(), seg=12, line=False)
    for x in (15.5, 29.5):
        lamp_post(f.x(x), y, f.z(45.5), True)
    for x in (5, 41):
        ell((f.x(x), y - 2, 1.4), (3.6, 2.8, 2.4), noise_mat('#3f9e4f', '#56b85f', 1.0, name='bush'), seg=24)
    path_stones(23, f)


def hut_manor(w):
    f = F(57); y = f.y
    box(f.x(24), y + 6, 0, 44, 12, f.z(29), M('manor', rough=0.6), bevel=0.25)
    for py in (42, 54):
        box(f.x(24), y - 0.2, f.z(py) - 0.4, 44.4, 0.6, 0.8, M('manor2'), bevel=0.1)
    gable_wall(f.x(24), y, y + 12, f.z(29), 22, f.z(13) - f.z(29) - 1.5, M('manor', rough=0.6))
    gable(f.x(24), y, y + 12, f.z(29.5), 24, f.z(13) - f.z(29.5), noise_mat('#3a4f96', '#2c3d7a', 0.8, name='navyroof'), over=1.4)
    if w: snow_cap(f.x(24), y, y + 12, f.z(29.5), 24, f.z(13) - f.z(29.5), over=1.4)
    box(f.x(24), y - 1, f.z(29.6), 49, 1.2, 0.7, GOLD(), bevel=0.1)
    window(f.x(24), f.z(22.5), 6, 7, y + 2.2, frame='#d89a1c')
    for x in (8, 16, 32, 40):
        window(f.x(x), f.z(35.5), 6, 7, y, frame='#5d6680')
        box(f.x(x), y - 0.6, f.z(39.6), 6.4, 0.8, 0.5, GOLD(), bevel=0.05)
        window(f.x(x), f.z(48.5), 6, 7, y, frame='#5d6680')
    box(f.x(24), y - 0.2, 0, 10, 0.7, f.z(43), GOLD(), bevel=0.15)
    box(f.x(24), y - 0.6, 0, 0.4, 0.1, f.z(44), mat('#d89a1c'), bevel=0, line=False)
    for x in (17, 31):
        lamp_post(f.x(x), y, f.z(42.5), True)
    # 鍵盤の柵（白鍵と黒鍵）
    fy = y - 4.5
    for i, px in enumerate(range(0, 48, 3)):
        box(f.x(px + 1.5), fy, 0, 2.8, 1.6, f.z(53), M('white', rough=0.35), bevel=0.12)
    for px in range(2, 48, 3):
        if (px // 3) % 7 in (0, 1, 3, 4, 5):
            box(f.x(px + 1), fy - 0.6, f.z(57) + 2.2, 1.7, 1.2, f.z(53) - f.z(57) - 2.2 + 0.4, mat('#1a1a22', rough=0.3), bevel=0.1)


HUTS = dict(box=hut_box, kennel=hut_kennel, hut=hut_hut, house=hut_house, cabin=hut_cabin, villa=hut_villa, manor=hut_manor)


# ---------------------------------------------------------------- ごはん
def plate(cx, y, w, z0=0):
    cyl(cx, y, z0, w / 2 + 1, 0.5, mat('#f7f9ff', rough=0.3), seg=32, r2=w / 2 + 1.6)
    cyl(cx, y, z0 + 0.45, w / 2 - 0.5, 0.1, mat('#d5def2', rough=0.3), seg=32, line=False)


def fish_obj(x, y, z, s=1.0, m=None):
    m = m or mat('#9fb7d6', rough=0.35, metal=0.2)
    ell((x, y, z), (2.6 * s, 1.0 * s, 1.0 * s), m, seg=20)
    o = cyl(x + 2.9 * s, y, z - 1.0 * s, 1.0 * s, 2.0 * s, mat('#6f88ad'), seg=3)
    o.rotation_euler = (0, math.radians(90), 0); o.location = (x + 2.6 * s, y, z)
    o.scale = (1, 0.35, 1)
    ell((x - 1.7 * s, y - 0.75 * s, z + 0.25 * s), (0.25 * s, 0.1, 0.25 * s), mat('#1a2238'), seg=10, line=False)


def meat_obj(x, y, z, s=1.0):
    ell((x, y, z), (2.6 * s, 1.6 * s, 1.6 * s), noise_mat('#b5652f', '#8a4520', 1.5, name='meat'), seg=24)
    cyl(x + 2.4 * s, y, z - 0.3, 0.45 * s, 0.6, M('white'), seg=10).rotation_euler = (0, math.radians(90), 0)
    o = bpy.context.object; o.location = (x + 3.2 * s, y, z); o.scale = (1, 1, 4 * s)
    for dz in (-0.6, 0.6):
        ell((x + 4.5 * s, y, z + dz * s), (0.7 * s, 0.7 * s, 0.7 * s), M('white'), seg=12)


def build_food(kind):
    C3.setup(line_px=1.1)
    f = F(60.5); y = f.y
    if kind == 'milk':
        plate(f.x(93), y, 10)
        cyl(f.x(93), y, 0.55, 4.3, 0.3, mat('#fff1cc', rough=0.2, spec=0.5), seg=32, line=False)
    elif kind == 'fish':
        plate(f.x(92), y, 12); fish_obj(f.x(91.5), y, 1.6)
    elif kind == 'bowl':
        cyl(f.x(92), y, 0, 7, 5.2, mat('#e2474f', rough=0.35), seg=40, r2=8)
        meat_obj(f.x(89.5), y - 0.5, 5.8, 0.85); fish_obj(f.x(95.5), y + 0.5, 5.9, 0.85)
        cyl(f.x(104.5), y, 0, 3.3, 3.0, mat('#4a8fef', rough=0.35), seg=32, r2=3.8)
        cyl(f.x(104.5), y, 2.6, 3.0, 0.2, mat('#9fd8ff', rough=0.05, spec=0.8), seg=32, line=False)
    elif kind in ('stand', 'gold'):
        g = kind == 'gold'
        top = GOLD() if g else noise_mat('#c98a4b', '#b47a3d', 1.0, name='woodn')
        for x in (85, 105):
            box(f.x(x), y, 0, 1.6, 1.6, f.z(55), M('woodl'), bevel=0.15)
        box(f.x(95), y, f.z(55), 26, 6, f.z(52) - f.z(55), top, bevel=0.3)
        zt = f.z(52)
        cyl(f.x(89), y, zt, 4.8, 4.2, GOLD() if g else mat('#e2474f', rough=0.35), seg=40, r2=5.6)
        meat_obj(f.x(87.5), y - 0.4, zt + 4.8, 0.8); fish_obj(f.x(91.5), y + 0.6, zt + 4.9, 0.8)
        cyl(f.x(101), y, zt, 3.6, 3.0, GOLD() if g else mat('#4a8fef', rough=0.35), seg=32, r2=4.2)
        cyl(f.x(101), y, zt + 2.6, 3.3, 0.2, mat('#9fd8ff', rough=0.05, spec=0.8), seg=32, line=False)
        if g:
            for x, z in ((86, 6.5), (103, 5), (96, 1)):
                ell((f.x(x), y - 3.5, zt + z), (0.35, 0.35, 0.35), mat('#ffffff', emit=3), seg=10, line=False)
    elif kind == 'feast':
        for x in (81, 107):
            box(f.x(x), y, 0, 1.6, 1.6, f.z(54), M('woodl'), bevel=0.15)
        box(f.x(94), y, f.z(54), 33, 8, f.z(50) - f.z(54), mat('#fbfbff', rough=0.8), bevel=0.35)
        for px in range(79, 110, 4):
            ell((f.x(px), y - 4.1, f.z(53.2)), (0.6, 0.2, 0.6), M('red'), seg=10, line=False)
        zt = f.z(50)
        plate(f.x(83), y, 6, zt); meat_obj(f.x(82.5), y, zt + 1.6, 0.8)
        fish_obj(f.x(91.5), y, zt + 1.4, 0.8)
        cyl(f.x(100), y, zt, 3.4, 5.6, mat('#ffb3cf', rough=0.5), seg=32)
        cyl(f.x(100), y, zt + 5.6, 3.5, 0.8, mat('#ffffff', rough=0.5), seg=32)
        ell((f.x(100), y, zt + 7.0), (0.7, 0.7, 0.7), M('red'), seg=12)
        cyl(f.x(100.8), y, zt + 6.4, 0.18, 2.2, mat('#ffcf4a'), seg=8)
        ell((f.x(106), y, zt + 1.8), (2.0, 2.0, 1.8), mat('#ff9f3a', rough=0.5), seg=20)
        ell((f.x(106), y, zt + 3.6), (0.5, 0.3, 0.3), M('leaf'), seg=10)
    # 下の段（ごちそうなどの皿）は、上の物の z を足元の高さに合わせて置いた


# ---------------------------------------------------------------- 庭のもの
def build_garden(kind, season='summer', more=False):
    C3.setup(line_px=1.1)
    if kind == 'fountain':
        f = F(49); y = f.y; x = f.x(96)
        sn = noise_mat('#c3cbdb', '#b0b9cc', 1.2, name='stonen2')
        cyl(x, y, 0, 8.5, f.z(44), sn, seg=40)
        cyl(x, y, f.z(44) - 0.6, 7.6, 0.4, mat('#7cc0f2', rough=0.3, spec=0.35, name='fwater'), seg=40, line=False)
        cyl(x, y, f.z(44), 1.7, f.z(37) - f.z(44), sn, seg=20)
        cyl(x, y, f.z(37), 4.8, 1.4, sn, seg=32, r2=5.4)
        cyl(x, y, f.z(37) + 1.1, 4.4, 0.3, mat('#7cc0f2', rough=0.3, spec=0.35, name='fwater'), seg=32, line=False)
    elif kind == 'drops':
        f = F(49); y = f.y; x = f.x(96)
        for dx, py in ((-3, 32), (2, 32), (-5, 38), (4, 38), (0, 30)):
            ell((x + dx, y - 3, f.z(py)), (0.5, 0.5, 0.7), mat('#bfe6ff', rough=0.05, spec=0.9), seg=12, line=False)
    elif kind == 'pond':
        f = F(60); y = depth_at(59)
        rim = noise_mat('#9aa3b6', '#c3cbdb', 1.4, name='rim')
        for i in range(18):
            a = i / 18 * math.tau
            ell((f.x(36) + 12.5 * math.cos(a), y + 7 * math.sin(a), 0.4), (1.6, 1.3, 0.9), rim, seg=14)
        ell((f.x(36), y, 0.05), (12, 6.6, 0.2), mat('#3f8fd6', rough=0.05, spec=0.9), seg=48, line=False)
        for dx, dy, r in ((6, -2, 1.6), (-7, 2, 1.2)):
            cyl(f.x(36) + dx, y + dy, 0.2, r, 0.12, M('leaf'), seg=20, line=False)
    elif kind == 'fish':
        y = depth_at(59)
        ell((-28.5, y - 2, 0.35), (1.6, 0.8, 0.25), mat('#ff9f3a', rough=0.4), seg=16, line=False)
        ell((-26.6, y - 2, 0.35), (0.6, 0.6, 0.15), mat('#ffcf8a'), seg=10, line=False)
    elif kind == 'lamps':
        f = F(52); y = f.y
        for x in (49, 79):
            cyl(f.x(x), y, 0, 1.4, 0.6, M('pole'), seg=16)
            cyl(f.x(x), y, 0, 0.45, f.z(35), M('pole'), seg=12)
            lit(cyl(f.x(x), y, f.z(35), 1.25, f.z(32.3) - f.z(35), mat('#f3eecb', emit=0.25, rough=0.2), seg=6, line=False))
            cyl(f.x(x), y, f.z(32.4), 1.7, 1.2, M('pole'), seg=6, r2=0.4)
            cyl(f.x(x), y, f.z(35.3), 1.5, 0.5, M('pole'), seg=6)
    elif kind == 'flowers':
        PET = {'spring': ('#ff8fb8', '#ffd14d', '#ff6b6b'), 'summer': ('#ffd23f', '#ffb020', '#ffd23f'),
               'autumn': ('#ff8fc8', '#ff9f3a', '#e9a0ff'), 'winter': ('#d8344a', '#e8485e', '#d8344a')}[season]
        mid = '#7a4a1e' if season == 'summer' else '#ffe680'
        fl = [(3, 55), (42, 57), (80, 57), (98, 58), (121, 55), (46, 59)]
        if more:
            fl += [(14, 58), (86, 59), (116, 58), (28, 59)]
        for i, (px, py) in enumerate(fl):
            y = depth_at(py + 4.5); x = px + 1 - 64; zt = (py + 4.5 - py - 1) / COS
            tube([(x, y, 0), (x + 0.2, y, zt * 0.5), (x, y, zt)], 0.18, mat('#3f9e4f'), taper=1)
            ell((x - 0.8, y, zt * 0.35), (0.9, 0.3, 0.4), mat('#3f9e4f'), seg=10, line=False)
            c = PET[i % 3]
            for k in range(5):
                a = k / 5 * math.tau
                ell((x + 0.75 * math.cos(a), y - 0.3, zt + 0.75 * math.sin(a)), (0.6, 0.3, 0.6), mat(c, rough=0.6), seg=12)
            ell((x, y - 0.55, zt), (0.45, 0.25, 0.45), mat(mid), seg=10, line=False)
            if season == 'winter':
                ell((x - 0.3, y - 0.2, zt + 0.9), (0.8, 0.5, 0.35), mat('#ffffff'), seg=10, line=False)
    elif kind == 'mushroom':
        for px, py, s in ((108.5, 61, 1.25), (123.5, 58, 0.8)):
            x, y = px - 64, depth_at(py)
            cyl(x, y, 0, 0.9 * s, 2.6 * s, mat('#f7f2e8'), seg=16, r2=0.75 * s)
            o = ell((x, y, 2.5 * s), (2.6 * s, 2.6 * s, 1.7 * s), mat('#e2474f', rough=0.45), seg=24)
            for dx, dz in ((-1, 1.1), (1.1, 0.8), (0, 1.6)):
                ell((x + dx * s, y - 1.6 * s, 2.5 * s + dz * s * 0.6), (0.45 * s, 0.2, 0.4 * s), mat('#ffffff'), seg=10, line=False)
            for dx in (-2.2, 2.0, 1.0):
                bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=0.5, depth=2.2 * s, location=(x + dx * s, y + 0.5, 1.0 * s))
                bpy.context.object.data.materials.append(mat('#4f9d4f', rough=0.9))
    elif kind == 'butterfly':
        for px, py, c in ((41, 40, '#ffd36b'), (91, 36, '#9fd8ff')):
            y = depth_at(55); x = px - 64; z = (55 - py) / COS
            for k in (-1, 1):
                ell((x + k * 0.9, y, z + 0.2), (0.9, 0.2, 1.0), mat(c, rough=0.5), seg=12, line=False).rotation_euler = (0, k * 0.3, 0)
            ell((x, y - 0.2, z), (0.22, 0.22, 0.8), mat('#1a2238'), seg=10, line=False)


# ---------------------------------------------------------------- 飾り・記念日
def build_deco(kind):
    C3.setup(line_px=1.1)
    if kind == 'balloon':
        y = depth_at(30); f = F(30)
        ell((f.x(76), y, f.z(9.5)), (5.2, 5.2, 6.2), stripes_mat('#e2474f', '#ffffff', 1.75, axis='X', width=0.72, name='balloonst'), seg=40)
        for dx in (-3, 0, 3):
            tube([(f.x(76) + dx * 0.9, y - 1, f.z(13.5)), (f.x(76) + dx * 0.75, y - 1, f.z(18.5))], 0.08, mat('#ffffff'), line=False)
        box(f.x(76), y, f.z(22), 6, 4, 3.2, noise_mat('#c98a4b', '#a86d36', 2.5, name='basket'), bevel=0.4)
    elif kind == 'garland':
        f = F(50); y = f.y - 1.5
        pts = []
        for i in range(0, 129, 4):
            pts.append((i - 64, y, f.z(40 + 1.5 * math.sin((i % 32) / 32 * math.pi))))
        tube(pts, 0.12, mat('#8a7558'), line=False, res=2)
        cols = ['#ffe36b', '#ff8fb8', '#9fd8ff', '#b98cff']
        for i, c in enumerate(cols):
            for x in range(4 + i * 8, 128, 32):
                zz = f.z(41.3 + 1.5 * math.sin((x % 32) / 32 * math.pi))
                lit(ell((x - 64, y - 0.2, zz), (0.7, 0.7, 0.9), mat(c, emit=0.6, rough=0.2), seg=12, line=False))
    elif kind == 'birdhouse':
        f = F(42); y = f.y
        cyl(f.x(91), y, 0, 0.55, f.z(33), M('white2'), seg=12)
        box(f.x(91.5), y, f.z(35), 8, 5, f.z(29) - f.z(35), noise_mat('#c98a4b', '#b47a3d', 1.0, name='woodn'), bevel=0.2)
        gable(f.x(91.5), y - 2.5, y + 2.5, f.z(29.5), 4.5, 3.4, M('roof', rough=0.55), over=0.6, thick=0.5)
        cyl(f.x(91), y - 2.6, f.z(33) - 1.0, 1.0, 0.3, mat('#3a2414'), seg=16, line=False).rotation_euler = (math.radians(90), 0, 0)
        ell((f.x(94), y - 0.5, f.z(24.5)), (1.2, 1.0, 1.0), mat('#ffcf4a'), seg=16)
        ell((f.x(95.3), y - 0.6, f.z(24.4)), (0.5, 0.3, 0.3), mat('#ff9f3a'), seg=10, line=False)
        ell((f.x(93.6), y - 1.2, f.z(24.0)), (0.2, 0.1, 0.2), mat('#1a2238'), seg=8, line=False)
    elif kind in ('pinwheel-a', 'pinwheel-b'):
        f = F(59); y = f.y
        cyl(f.x(80.5), y, 0, 0.3, f.z(47), M('woodl'), seg=8)
        rot = 0 if kind == 'pinwheel-a' else math.radians(45)
        for i, c in enumerate(('#ff6b6b', '#6bb8ff', '#ffe36b', '#7fd67a')):
            a = rot + i * math.pi / 2
            bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=1.9, depth=0.2, location=(f.x(80.5) + 1.4 * math.cos(a), y - 0.6, f.z(47) + 1.4 * math.sin(a)), rotation=(math.radians(90), a, 0))
            C3._finish(bpy.context.object, mat(c, rough=0.4), True, smooth=False)
        ell((f.x(80.5), y - 0.9, f.z(47)), (0.4, 0.3, 0.4), mat('#ffffff'), seg=10, line=False)
    elif kind == 'sign':
        f = F(63); y = f.y
        box(f.x(5.5), y, 0, 0.9, 0.9, f.z(54), M('woodl'), bevel=0.1)
        box(f.x(5.5), y - 0.4, f.z(58), 9, 0.8, f.z(53) - f.z(58), mat('#e0a868', rough=0.7), bevel=0.2)
        for dx, dz in ((-1, 0.4), (1, 0.4), (-2, 1.4), (2, 1.4)):
            ell((f.x(5.5) + dx, y - 0.9, f.z(56) + dz), (0.45, 0.1, 0.45), mat('#3f86e8'), seg=10, line=False)
        ell((f.x(5.5), y - 0.9, f.z(56) - 0.4), (0.8, 0.1, 0.7), mat('#3f86e8'), seg=12, line=False)
    elif kind == 'piano':
        f = F(62.5); y = f.y
        pm = mat('#1a1a22', rough=0.15, coat=1.0, spec=0.6)
        bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=6.5, depth=2.6, location=(f.x(118.5), y + 2, f.z(56) + 1.3))
        o = bpy.context.object; o.scale = (1, 0.55, 1); C3._finish(o, pm, True)
        box(f.x(118.5), y - 1.2, f.z(58.2), 13, 2.2, 1.3, pm, bevel=0.15)
        for i in range(12):
            box(f.x(113) + i * 1.0, y - 2.3, f.z(58.2) + 0.9, 0.85, 1.0, 0.35, mat('#f5f5f0', rough=0.3), bevel=0.03, line=False)
        for x in (113.5, 123.5, 118.5):
            cyl(f.x(x), y + (2.5 if x == 118.5 else -0.5), 0, 0.45, f.z(56.5), pm, seg=10)
        bpy.ops.mesh.primitive_cube_add(location=(f.x(116), y + 2.5, f.z(52.5)))
        o = bpy.context.object; o.scale = (5, 0.1, 2.5); o.rotation_euler = (0, math.radians(-12), 0); C3._finish(o, pm, True, smooth=False)
    elif kind == 'trophy':
        f = F(62.5); y = f.y
        box(f.x(15), y, 0, 6, 4, 2.0, mat('#8a5a1e', rough=0.5), bevel=0.2)
        cyl(f.x(15), y, 2.0, 0.8, 2.4, GOLD(), seg=16)
        cyl(f.x(15), y, 4.2, 1.4, 3.8, GOLD(), seg=32, r2=3.0)
        for k in (-1, 1):
            torus((f.x(15) + k * 3.0, y, 6.4), 1.0, 0.28, GOLD(), rot=(math.radians(90), 0, 0))


def build_event(kind):
    C3.setup(line_px=1.1)
    if kind == 'balloons':
        y = depth_at(40)
        for px, py, c in ((50, 18, '#3f86e8'), (56, 14, '#8cc0ff'), (74, 16, '#3f86e8'), (80, 20, '#c9e2ff')):
            x = px - 64; z = (40 - py) / COS
            ell((x, y, z), (2.4, 2.3, 3.0), mat(c, rough=0.25, spec=0.6), seg=28)
            tube([(x, y, z - 3.2), (x + 0.5, y, z - 7), (x - 0.2, y, z - 12.5)], 0.07, mat('#5d6680'), line=False)
    elif kind == 'pennants':
        y = depth_at(40)
        z = (40 - 10.5) / COS
        tube([(-36, y, z), (0, y, z - 0.6), (36, y, z)], 0.12, mat('#1a2238'), line=False)
        for i, c in enumerate(('#ff6b6b', '#ffb05a', '#ffe36b', '#7fd67a', '#3f86e8', '#9a7cff', '#ff8fb8')):
            x = 33 + i * 9 + 2.5 - 64
            v = [(x - 2.6, y, z - 0.2), (x + 2.6, y, z - 0.2), (x, y, z - 4.4)]
            mesh(v + [(p[0], p[1] + 0.25, p[2]) for p in v], [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], mat(c, rough=0.6), line=True)


# ---------------------------------------------------------------- 書き出し
JOBS = []
JOBS += [('land-green', lambda: build_land(False), False), ('land-snow', lambda: build_land(True), False), ('fence', build_fence, False)]
JOBS += [(f'tree-{s}', (lambda s=s: build_tree(s)), False) for s in ('spring', 'summer', 'autumn', 'winter')] + [('swing', build_swing, False)]
for k, fn in HUTS.items():
    JOBS.append((f'hut-{k}', (lambda fn=fn: (C3.setup(line_px=1.2), fn(False))), True))
    JOBS.append((f'hut-{k}-snow', (lambda fn=fn: (C3.setup(line_px=1.2), fn(True))), False))
JOBS += [(f'food-{k}', (lambda k=k: build_food(k)), False) for k in ('milk', 'fish', 'bowl', 'stand', 'gold', 'feast')]
JOBS += [(f'garden-{k}', (lambda k=k: build_garden(k)), k == 'lamps') for k in ('fountain', 'drops', 'pond', 'fish', 'lamps', 'mushroom', 'butterfly')]
JOBS += [(f'flowers-{s}{"-more" if m else ""}', (lambda s=s, m=m: build_garden('flowers', s, m)), False) for s in ('spring', 'summer', 'autumn', 'winter') for m in (False, True)]
JOBS += [(f'deco-{k}', (lambda k=k: build_deco(k)), k == 'garland') for k in ('balloon', 'garland', 'birdhouse', 'pinwheel-a', 'pinwheel-b', 'sign', 'piano', 'trophy')]
JOBS += [(f'ev-{k}', (lambda k=k: build_event(k)), False) for k in ('balloons', 'pennants')]

man_path = os.path.join(OUT, 'garden3d.json')
man = json.load(open(man_path)) if os.path.exists(man_path) else {}
os.makedirs(OUT, exist_ok=True)
for name, fn, has_light in JOBS:
    if ONLY and name not in ONLY:
        continue
    C3.reset(); C3.LIGHT_OBJS.clear()
    fn()
    if name.startswith('land'):
        rect = (0, 0, SCENE_W, SCENE_H)
    else:
        rect = bounds((2.0, 1.5, 10.0, 3.0))
    r = render(os.path.join(OUT, name + '.png'), rect)
    man[name] = [round(v, 3) for v in r]
    if has_light and C3.LIGHT_OBJS:
        rl, lights = render_lights(os.path.join(OUT, name + '-light.png'), rect)
        man[name + '-light'] = [round(v, 3) for v in rl]
        man[name + '-lights'] = lights
    print('rendered', name, man[name], flush=True)
    json.dump(man, open(man_path, 'w'), indent=1)
