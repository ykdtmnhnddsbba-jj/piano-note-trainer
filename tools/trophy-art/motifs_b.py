"""トロフィーの形（黄・紫・オレンジ）と、部屋がそろったときのピアノ、台"""
from soft import *
from soft import mix
from motifs_a import note8, note1, WOOD, GOLD, CREAM, RED, PINK, GREEN, BLUE


# ===== 黄 =====
def ballet(p):
    def shoe(dx, d):
        q = lambda s: rot(tr(path(s), dx, 0), d, 200 + dx, 250)
        p.fill(q('M150 170C150 130 236 128 240 170C246 220 252 270 244 318C238 366 226 388 206 388C184 388 170 366 162 318C152 270 146 220 150 170Z'), '#ffd987', '#eeb04e')
        p.fill(q('M166 172C168 148 222 146 226 172C230 210 226 252 198 254C168 252 162 210 166 172Z'), '#fff6df', '#efd9ae', lw=4)
        p.fill(q('M172 352C182 342 224 342 236 350C230 376 222 388 206 388C188 388 178 372 172 352Z'), '#fff0c8', lw=4)
    p.line(blob([(118, 176), (66, 120), (120, 60), (200, 96), (150, 20)], False), '#d99a3c', 14, 1, False); p.line(blob([(118, 176), (66, 120), (120, 60), (200, 96), (150, 20)], False), '#ffe3a0', 8, 1, False)
    p.line(blob([(290, 176), (344, 116), (284, 56), (204, 98), (258, 18)], False), '#d99a3c', 14, 1, False); p.line(blob([(290, 176), (344, 116), (284, 56), (204, 98), (258, 18)], False), '#ffe3a0', 8, 1, False)
    shoe(-68, 8); shoe(68, -8)
    p.fill(path('M200 98C160 64 134 70 138 100C142 128 170 122 200 98C230 122 258 128 262 100C266 70 240 64 200 98Z'), '#ffcf74', '#eda94a', lw=4); p.fill(ell(200, 98, 14), '#ffe7ae', lw=3)
    p.shine([(100, 280), (106, 320), (118, 350)], 9, .8)

def sunflower(p):
    p.fill(path('M190 240L210 240C214 290 212 340 210 388L190 388C188 340 186 290 190 240Z'), '#8cca86', '#5f9f68', lw=4)
    p.fill(path('M206 340C230 284 290 276 330 296C314 342 262 366 206 340Z'), '#9ad694', '#62a66c'); p.fill(path('M194 362C172 310 112 300 72 322C90 364 144 386 194 362Z'), '#9ad694', '#62a66c')
    p.line([(214, 336), (262, 316), (306, 304)], '#4c8a58', 4); p.line([(186, 356), (140, 340), (96, 330)], '#4c8a58', 4)
    for r, off, c in ((1, 0, '#ffc652'), (.92, 11.25, '#ffd976')):
        for k in range(16): p.fill(rot(path(f'M250 144C{270} {118} {310*r+20} 122 {346*r} 144C{310*r+20} 166 270 170 250 144Z'), k * 22.5 + off, 200, 144), c, '#f2a93c', lw=3)
    p.fill(ell(200, 144, 70), '#b5774a', '#8c5636')
    for x in (174, 226): p.fill(ell(x, 134, 8, 11), '#4a2c20', lo=0); p.dot(x - 2, 129, 3.4, '#ffffff')
    p.line([(180, 158), (200, 174), (220, 158)], '#4a2c20', 6); p.dot(158, 156, 11, '#f3957a', .7, 8); p.dot(242, 156, 11, '#f3957a', .7, 8)

def giraffe(p):
    p.fill(blob([(150, 388), (140, 300), (150, 230), (168, 150), (232, 140), (246, 230), (276, 300), (290, 388)]), '#ffd67c', '#eeae50')
    for q in ([(168, 200), (196, 192), (200, 222), (172, 230)], [(212, 236), (240, 238), (246, 268), (216, 270)], [(160, 262), (192, 256), (198, 292), (162, 298)], [(222, 296), (258, 300), (266, 338), (226, 336)], [(160, 326), (200, 316), (208, 356), (164, 362)]): p.fill(rounded(poly(q), 10), '#d08b46', lo=.4, lw=3)
    for s in (1, -1):
        f = lambda x: 200 + s * x
        p.line([(f(30), 60), (f(36), 24)], '#8f5c34', 13, 1, False); p.line([(f(30), 60), (f(36), 24)], '#ffd67c', 7, 1, False); p.fill(ell(f(37), 20, 13), '#b9743c', lw=4)
        p.fill(blob([(f(56), 82), (f(100), 56), (f(124), 70), (f(104), 100), (f(64), 106)]), '#ffd67c', '#eeae50')
    p.fill(blob([(200, 48), (260, 66), (272, 118), (258, 168), (238, 196), (200, 204), (162, 196), (142, 168), (128, 118), (140, 66)]), '#ffdc8a', '#f0b458')
    p.fill(blob([(200, 142), (246, 150), (250, 180), (228, 202), (200, 206), (172, 202), (150, 180), (154, 150)]), '#fff2d6', '#f1d6a8', lw=4)
    for x in (164, 236): p.fill(ell(x, 116, 11, 15), '#4a3326', lo=0); p.dot(x - 3, 110, 4.6, '#ffffff')
    for x in (184, 216): p.dot(x, 164, 5, '#a8733e')
    p.line([(180, 180), (200, 190), (220, 180)], '#8f5c34', 5); p.dot(146, 142, 12, '#f79b86', .65, 8); p.dot(254, 142, 12, '#f79b86', .65, 8)
    p.shine([(148, 92), (160, 74), (182, 64)], 9, .8)

def bento(p):
    p.fill(rr(26, 178, 374, 386, 40), '#ffcf70', '#e9a544'); p.fill(rr(44, 150, 356, 272, 34), '#fff7e6', '#e8d9bd')
    for x in (108, 186): p.fill(rounded(path(f'M{x} 116L{x+48} 206Q{x+52} 222 {x+34} 222L{x-34} 222Q{x-52} 222 {x-48} 206Z'), 20), '#ffffff', '#e6e6ee', lw=4); p.fill(rr(x - 18, 184, x + 18, 224, 4), '#54685a', lw=3)
    p.fill(rounded(rr(236, 160, 290, 218, 14), 8), '#ffe08a', '#f2b64a', lw=4); p.line([(248, 176), (264, 170), (278, 180), (264, 194), (252, 190)], '#d9963a', 4)
    p.fill(ell(316, 176, 24), '#f38474', lw=4); p.line([(306, 154), (316, 160), (328, 152)], '#5e9a5e', 5); p.fill(blob([(290, 214), (306, 196), (326, 200), (342, 190), (346, 220), (318, 228)]), '#95cf8c', lw=4)
    p.fill(path('M26 246C110 234 290 234 374 246L374 346Q374 386 334 386L66 386Q26 386 26 346Z'), '#ffd888', '#eeac4c')
    p.fill(path('M200 334C168 312 164 288 182 280Q196 276 200 290Q204 276 218 280C236 288 232 312 200 334Z'), '#fff6df', lw=4)
    p.fill(rot(rr(60, 30, 74, 170, 6), 32, 67, 100), '#f08d72', lw=3) if 0 else None
    p.shine([(48, 276), (46, 316), (60, 350)], 12, .8)

def pochi(p):
    p.fill(rot(rr(92, 24, 296, 374, 16), 9, 200, 200), '#fff4d6', '#ead5a2')
    p.fill(rot(rr(104, 28, 304, 384, 16), -5, 200, 200), '#ffda84', '#f0b352')
    p.fill(rot(path('M104 44Q104 28 120 28L288 28Q304 28 304 44L304 84L204 122L104 84Z'), -5, 200, 200), '#ffe9b4', '#f5ca70', lw=4)
    for k in range(5): p.fill(rot(ell(204, 176, 24, 31), 0, 0, 0) if 0 else rot(ell(204, 184, 25, 29), k * 72, 204, 218), '#f59a86', '#e2705f', lw=4)
    p.fill(ell(204, 218, 17), '#ffe9a8', lw=3)
    p.line(rot(blob([(118, 300), (200, 294), (292, 300)], False), -5, 200, 200), '#e2705f', 7, .95); p.line(rot(blob([(118, 312), (200, 306), (292, 312)], False), -5, 200, 200), '#ffffff', 6, .95)
    p.fill(path('M204 302C176 270 150 276 154 300C160 326 186 322 204 302C224 322 250 322 254 296C254 270 228 272 204 302Z'), '#f08674', lw=4)
    p.sparkle(56, 78, 22); p.sparkle(350, 330, 20)

def chicks(p):
    def ch(x, y, s, d=1):
        t = lambda q: tr(q, x, y, s)
        for k in (-26, 26): p.line(t(blob([(k, 82), (k, 104)], False)), '#e58a3c', 8 * s, 1, False); p.line(t(blob([(k - 14, 106), (k + 14, 106)], False)), '#e58a3c', 8 * s, 1, False)
        p.fill(t(blob([(0, -92), (62, -62), (82, 0), (66, 62), (0, 88), (-66, 62), (-82, 0), (-62, -62)])), '#ffe07e', '#f7bd52')
        p.fill(t(blob([(-10, -92), (-14, -118), (0, -106), (12, -122), (12, -92)])), '#ffd564', lw=3)
        p.fill(t(blob([(-d * 78, 6), (-d * 104, 30), (-d * 82, 44), (-d * 58, 30)])), '#ffcf5e', lw=4)
        for k in (-30, 30): p.dot(x + k * s, y - 22 * s, 9 * s, '#54382a'); p.dot(x + (k - 3) * s, y - 26 * s, 3.4 * s, '#ffffff')
        p.fill(t(path('M-15 -6L15 -6L0 14Z')), '#f39a4e', lw=3); p.dot(x - 50 * s, y + 2 * s, 12 * s, '#f79b7c', .7, 8 * s); p.dot(x + 50 * s, y + 2 * s, 12 * s, '#f79b7c', .7, 8 * s)
    ch(100, 290, .84); ch(300, 290, .84, -1); ch(200, 252, 1.16)
    p.fill(path('M200 92C160 66 156 34 178 28Q196 26 200 44Q204 26 222 28C244 34 240 66 200 92Z'), '#f7a08c', lw=4)

def lyric(p):
    p.fill(rot(rr(62, 40, 330, 372, 20), -6, 200, 200), '#f3bd58', '#d6943a'); p.fill(rot(rr(78, 34, 338, 364, 14), -6, 200, 200), '#fffdf3', '#efe3c4', lw=4)
    p.fill(rot(rr(58, 34, 100, 372, 16), -6, 200, 200), '#ffd27a', '#e9a848', lw=4)
    for i in range(5): p.line(rot(blob([(116, 92 + i * 14), (316, 92 + i * 14)], False), -6, 200, 200), '#b9a67c', 3, .8, False)
    for x, y in ((142, 106), (190, 92), (238, 120), (286, 106)):
        p.fill(rot(ell(x, y + 14, 14, 10), -20, x, y), '#e08a4a', lw=3); p.line([(x + 11, y + 12), (x + 11, y - 34)], '#b5673a', 5, 1, False)
    for y, x1 in ((208, 300), (238, 316), (268, 270)): p.line(rot(blob([(120, y), ((120 + x1) / 2, y + 3), (x1, y)], False), -6, 200, 200), '#c9b283', 6, .7)
    p.fill(path('M150 340C126 322 124 304 136 300Q148 298 150 308Q152 298 164 300C176 304 174 322 150 340Z'), '#f59a86', lw=3)
    d = 40; p.fill(rot(rr(276, 190, 312, 340, 5), d, 294, 270), '#f7a08c', '#e07a66', lw=4); p.fill(rot(rr(276, 162, 312, 194, 8), d, 294, 270), '#fff0d2', lw=4); p.fill(rot(path('M276 340L312 340L294 380Z'), d, 294, 270), '#fbe6c8', lw=4)

def pudding(p):
    p.fill(ell(200, 352, 184, 34), '#ffffff', '#dcdfe8')
    p.fill(path('M104 134L296 134C312 210 330 290 336 336C300 360 100 360 64 336C70 290 88 210 104 134Z'), '#ffe08c', '#f3b64c')
    p.fill(path('M104 134C118 104 282 104 296 134C304 166 308 188 306 206C294 214 286 190 272 188C258 188 262 222 244 222C228 222 232 184 212 184C192 184 198 236 176 236C158 236 164 188 144 188C126 188 124 216 98 206C94 188 98 164 104 134Z'), '#b8733c', '#8f5228')
    p.fill(blob([(150, 122), (152, 94), (178, 90), (186, 66), (214, 66), (222, 90), (248, 94), (250, 122), (200, 134)]), '#fffdf6', '#e8e2ea', lw=4)
    p.fill(ell(202, 58, 24), '#f06f68', '#cc4a50', lw=4); p.line([(204, 36), (216, 16), (236, 10)], '#6a8f4e', 6); p.dot(194, 50, 6, '#ffffff', .9)
    for x in (166, 234): p.dot(x, 272, 9, '#7a4a28'); p.dot(x - 3, 268, 3, '#ffffff')
    p.line([(184, 288), (200, 300), (216, 288)], '#7a4a28', 6); p.dot(142, 294, 13, '#f79b7c', .7, 9); p.dot(258, 294, 13, '#f79b7c', .7, 9)
    p.shine([(98, 236), (92, 274), (86, 310)], 11, .7)


# ===== 紫 =====
def baseball(p):
    p.fill(blob([(74, 150), (60, 90), (84, 52), (112, 64), (124, 34), (156, 28), (176, 56), (200, 24), (236, 26), (246, 64), (278, 46), (308, 66), (306, 128), (340, 150), (362, 200), (344, 268), (296, 340), (220, 384), (132, 366), (70, 300), (48, 220)]), '#a988d8', '#7552ae')
    p.line([(114, 68), (124, 130), (140, 176)], '#54378a', 6, .8); p.line([(178, 60), (180, 120), (186, 160)], '#54378a', 6, .8); p.line([(246, 68), (238, 120), (232, 160)], '#54378a', 6, .8); p.line([(300, 134), (276, 170), (268, 206)], '#54378a', 6, .8)
    p.line([(80, 300), (150, 340), (236, 350)], '#e9dcfb', 5, .7)
    p.fill(ell(204, 236, 92), '#fffdf6', '#dcd8e6')
    p.clip(ell(204, 236, 92)); 
    for s in (1, -1):
        c = [(204 + s * 86, 150), (204 + s * 40, 236), (204 + s * 86, 322)]; p.line(c, '#e0687a', 5, 1, False)
        for t in range(9):
            y = 164 + t * 18; x = 204 + s * (42 + ((y - 236) / 86) ** 2 * 44); p.line([(x - 8, y - s * 0 - 5), (x + 8, y + 5)], '#e0687a', 4, 1)
    p.unclip(); p.shine([(138, 214), (150, 184), (178, 166)], 12, .9); p.shine([(76, 212), (74, 176), (86, 150)], 12, .5)

def koma(p):
    p.fill(rot(rr(96, 8, 312, 390, 16), 3, 200, 200), '#a988d8', '#7e5cb6'); p.fill(rot(rr(86, 8, 300, 384, 12), -2, 200, 200), '#fffdf8', '#e6e0ee')
    B = [rr(104, 24 + k * 88, 282, 24 + k * 88 + 78, 8) for k in range(4)]
    cs = ['#eee5fb', '#fdf0cf', '#e4eefb', '#fbe0ea']
    for q, c in zip(B, cs): p.fill(rot(q, -2, 200, 200), c, lo=.8, lw=4, brush=.4)
    def face(x, y, m, r=24):
        p.fill(ell(x, y, r), '#ffffff', '#e8e2f2', lw=4)
        for k in (-8, 8): p.dot(x + k, y - 4, 3.4, '#4a3572')
        if m == 0: p.line([(x - 6, y + 9), (x + 6, y + 9)], '#4a3572', 4)
        if m == 1: p.line([(x - 8, y + 6), (x, y + 12), (x + 8, y + 6)], '#4a3572', 4)
        if m == 2: p.fill(ell(x, y + 10, 5, 6), '#4a3572', lo=0)
        if m == 3: p.fill(path(f'M{x-11} {y+3}L{x+11} {y+3}Q{x} {y+20} {x-11} {y+3}Z'), '#e0687a', lw=2)
    face(150, 66, 0); p.fill(ell(222, 56, 34, 20), '#ffffff', lw=3); p.line([(206, 56), (238, 56)], '#9a86bd', 4)
    face(150, 154, 1); p.fill(tr(note1(), 208, 124, .18), '#8d6bc6', lw=8); p.fill(tr(note1(), 240, 132, .15), '#8d6bc6', lw=8)
    face(236, 240, 2); p.line([(118, 226), (150, 236)], '#8d6bc6', 5); p.line([(118, 248), (158, 246)], '#8d6bc6', 5); p.line([(186, 214), (196, 226)], '#8d6bc6', 5)
    face(192, 328, 3, 28)
    for a in range(0, 360, 45):
        r = math.radians(a); p.line([(192 + 42 * math.cos(r), 328 + 34 * math.sin(r)), (192 + 62 * math.cos(r), 328 + 40 * math.sin(r))], '#e88aa6', 5)

def harisen(p):
    for k in range(7):
        a = -36 + k * 12; p.fill(rot(path('M192 300L208 300L232 62Q200 48 168 62Z'), a, 200, 300), '#fdfaff' if k % 2 else '#dccdf5', '#dcd2ea' if k % 2 else '#b9a0e2', lw=4)
    p.fill(rot(rr(178, 272, 222, 392, 14), 0, 200, 330), '#9673cb', '#6d4ca6'); p.line([(180, 312), (200, 318), (220, 312)], '#e9dcfb', 6); p.line([(180, 344), (200, 350), (220, 344)], '#e9dcfb', 6)
    p.sparkle(60, 46, 26); p.sparkle(344, 44, 24); p.sparkle(330, 290, 16)

def headset(p):
    A = [(56, 230), (64, 92), (200, 26), (336, 92), (344, 230)]
    p.line(blob(A, False), '#573c8c', 40, 1, False); p.line(blob(A, False), '#a988d8', 28, 1, False); p.line(blob([(74, 160), (108, 84), (180, 50)], False), '#e9dcfb', 7, .8)
    for s in (1, -1):
        x = 200 - s * 142; p.fill(rr(x - 46, 176, x + 46, 318, 40), '#9a78d0', '#6d4ca6'); p.fill(rr(x - s * 0 - 22, 200, x + 22, 294, 20), '#e6d9fb', '#b9a0e2', lw=4)
    p.line(blob([(66, 312), (96, 366), (170, 372)], False), '#573c8c', 14, 1, False); p.fill(rr(160, 350, 226, 390, 18), '#6f5a94', lw=4); p.dot(212, 370, 6, '#7ef0b0')
    # 照準
    p.line(ell(200, 232, 52), '#f08aa0', 8, .95, False); 
    for a in ((200, 166, 200, 206), (200, 258, 200, 298), (134, 232, 174, 232), (226, 232, 266, 232)): p.line([(a[0], a[1]), (a[2], a[3])], '#f08aa0', 8, 1)
    p.dot(200, 232, 7, '#f08aa0')

def clapper(p):
    p.fill(rr(34, 164, 366, 386, 22), '#8f6cc6', '#6646a0'); p.fill(rr(52, 236, 348, 366, 12), '#fdfaff', '#ded3ee', lw=4)
    def bar(y, d, cx):
        q = rot(rr(34, y, 366, y + 48, 10), d, 50, y + 24); p.fill(q, '#fdfaff', lw=5); p.clip(q)
        for k in range(-1, 7): p.fill(rot(poly([(50 + k * 62, y - 4), (82 + k * 62, y - 4), (58 + k * 62, y + 54), (26 + k * 62, y + 54)]), d, 50, y + 24), '#7a58b4', lo=0)
        p.unclip(); p.outline(q, '#4a3278', 5)
    bar(164, 0, 0); bar(112, -14, 0); p.fill(ell(58, 162, 13), GOLD, lw=4)
    p.fill(path('M122 264L122 338L186 301Z'), '#f2b45c', lw=4); p.line([(214, 276), (320, 276)], '#b39ad8', 8); p.line([(214, 302), (300, 302)], '#b39ad8', 8); p.line([(214, 328), (320, 328)], '#b39ad8', 8)
    p.sparkle(346, 44, 22) if 0 else None

def harmony(p):
    p.fill(tr(note1(), -24, 40, 1.05), '#a07dd6', '#6e4cac'); p.fill(tr(note1(), 160, 8, .82), '#f0a5c4', '#d5749f')
    for x, y in ((106, 322), (260, 228)):
        for k in (-17, 17): p.line([(x + k - 9, y - 2), (x + k, y - 11), (x + k + 9, y - 2)], '#4a3278', 6)
        p.line([(x - 10, y + 10), (x, y + 18), (x + 10, y + 10)], '#4a3278', 6); p.dot(x - 34, y + 10, 9, '#f58fa0', .7, 7); p.dot(x + 34, y + 10, 9, '#f58fa0', .7, 7)
    p.line([(196, 372), (240, 352), (284, 366), (330, 350)], '#c4b0e6', 9, .9); p.sparkle(216, 60, 18)

def cassette(p):
    p.fill(rr(16, 78, 384, 344, 30), '#a785d8', '#7350ae'); p.fill(rr(44, 104, 356, 262, 16), '#fff8e8', '#ecdfc8', lw=4)
    p.fill(rr(44, 104, 356, 144, 14), '#ffd27a', '#f0ae54', lw=4); p.line([(66, 124), (190, 124)], '#8a5a34', 6, .7)
    p.fill(rr(96, 164, 304, 240, 36), '#7a5cae', lw=4)
    for x in (140, 260):
        p.fill(ell(x, 202, 30), '#fffdf8', lw=4)
        for a in range(0, 360, 60): r = math.radians(a); p.line([(x + 16 * math.cos(r), 202 + 16 * math.sin(r)), (x + 27 * math.cos(r), 202 + 27 * math.sin(r))], '#7a5cae', 6, 1, False)
    p.fill(rr(178, 182, 222, 222, 5), '#cbb8ec', lw=3); p.fill(path('M96 344L116 284L284 284L304 344Z'), '#c0a6e6', '#9270c8', lw=4)
    for x in (140, 260): p.dot(x, 318, 8, '#573c8c')
    for x in (36, 364): p.dot(x, 96, 6, '#573c8c'); p.dot(x, 324, 6, '#573c8c')
    p.line([(150, 48), (176, 28), (206, 52), (240, 26)], '#f0a5c4', 10, .95); p.shine([(32, 226), (30, 170), (34, 122)], 9, .6)

def zabuton(p):
    cs = [('#b99be6', '#8765bf'), ('#f3b4cc', '#d983a8'), ('#a886da', '#7552ae'), ('#f8d489', '#e2aa52')]
    for i, (a, b) in enumerate(cs):
        y = 348 - i * 72; dx = (-1) ** i * 7
        p.fill(blob([(22 + dx, y - 30), (90 + dx, y - 40), (200 + dx, y - 44), (310 + dx, y - 40), (378 + dx, y - 30), (370 + dx, y), (378 + dx, y + 30), (310 + dx, y + 38), (200 + dx, y + 40), (90 + dx, y + 38), (22 + dx, y + 30), (30 + dx, y)]), a, b)
        p.line([(70 + dx, y + 2), (200 + dx, y + 8), (330 + dx, y + 2)], b, 4, .7)
        for x in (24 + dx, 376 + dx): p.line([(x, y + 28), (x + (6 if x > 200 else -6), y + 42)], '#fff3d8', 7)
    p.fill(ell(193, 98, 40, 12), '#fbe6b4', lo=.5, lw=3); p.sparkle(330, 42, 24); p.sparkle(66, 48, 18)


# ===== オレンジ =====
def sneaker(p):
    p.fill(path('M56 120C96 146 140 138 164 112L190 128C214 190 270 214 338 226C378 234 388 262 386 306L34 306C26 236 40 180 56 120Z'), '#ffa868', '#ec7c3e')
    p.fill(path('M22 296L388 296C392 330 384 352 358 352L52 352C26 352 18 330 22 296Z'), '#fffaf0', '#dfd6cc'); p.line([(30, 326), (380, 326)], '#f08a4c', 6, .9)
    p.fill(path('M300 218C360 226 390 248 386 300L302 300C286 268 286 240 300 218Z'), '#fff3e2', '#e8d5c0', lw=4)
    for i, (x, y) in enumerate(((176, 142), (196, 172), (222, 194), (250, 210))): p.line([(x - 26, y + 22), (x + 14, y - 8)], '#b8582c', 13, 1); p.line([(x - 26, y + 22), (x + 14, y - 8)], '#fffaf0', 8, 1)
    p.fill(rounded(star(98, 226, 40), 8), '#fff0c4', lw=4); p.fill(path('M56 120C48 100 70 92 86 104L78 134Z'), '#f08a4c', lw=4)
    p.shine([(54, 250), (54, 210), (64, 170)], 10, .7)
    for x, y in ((20, 70), (120, 60)): p.line([(x + 10, y), (x + 40, y + 10)], '#f7b56a', 8, 0)
    p.sparkle(318, 130, 26); p.sparkle(262, 86, 16)

def camera(p):
    p.fill(path('M130 96L150 56Q156 44 170 44L230 44Q244 44 250 56L270 96Z'), '#f59a5c', '#d6743c'); p.fill(rr(62, 70, 112, 104, 8), '#ffd27a', lw=4)
    p.fill(rr(20, 92, 380, 344, 36), '#ffb274', '#ee8446'); p.fill(rr(20, 158, 380, 280, 0), '#fff5e6', '#ecd9c4', lw=4)
    p.fill(ell(200, 218, 98), '#6c5f6a', '#4c414c'); p.fill(ell(200, 218, 72), '#8fc3e6', '#4f86bd', lw=4); p.fill(ell(200, 218, 40), '#46689c', '#2e4672', lw=3); p.dot(176, 190, 17, '#ffffff', .9); p.dot(222, 242, 8, '#ffffff', .7)
    p.fill(rr(306, 112, 350, 142, 8), '#fffbe8', lw=4); p.dot(64, 128, 9, '#f06f68')
    p.shine([(40, 150), (44, 124), (66, 108)], 9, .0); p.line([(60, 344), (60, 384), (130, 388)], '#b8582c', 9, 0)
    p.fill(rr(110, 344, 290, 386, 10), '#fffdf6', lw=4); p.line([(130, 364), (200, 358), (270, 364)], '#f0a868', 7, .8)

def dumbbell(p):
    p.fill(rr(96, 196, 304, 236, 14), '#dfe3ea', '#a9b2c2')
    for s in (1, -1):
        f = lambda a, b, y0, y1, r: rr(min(200 + s * a, 200 + s * b), y0, max(200 + s * a, 200 + s * b), y1, r)
        p.fill(f(154, 192, 160, 272, 14), '#f7a261', '#d8743a'); p.fill(f(104, 160, 108, 324, 22), '#ffb274', '#ea7f42'); p.fill(f(78, 110, 146, 286, 12), '#f7a261', '#d8743a', lw=4)
    p.shine([(58, 150), (56, 190), (58, 230)], 10, .75); p.shine([(258, 150), (256, 190), (258, 230)], 10, .0)
    for x, y in ((150, 60), (200, 40), (250, 60)): p.fill(path(f'M{x} {y-28}C{x+18} {y} {x+16} {y+18} {x} {y+20}C{x-16} {y+18} {x-18} {y} {x} {y-28}Z'), '#a5dcf0', '#6fb6d6', lw=4)
    p.fill(path('M200 390C140 350 130 316 158 304Q184 298 200 326Q216 298 242 304C270 316 260 350 200 390Z'), '#ff9d86', '#ea6f58', lw=4)

def mill(p):
    p.line(blob([(200, 104), (200, 46), (300, 40)], False), '#7c5a40', 18, 1, False); p.line(blob([(200, 104), (200, 46), (300, 40)], False), '#cfd6e0', 10, 1, False); p.fill(ell(312, 38, 24), '#f59a5c', '#d6743c', lw=4)
    p.fill(path('M96 148C100 104 300 104 304 148Z'), '#e6eaf0', '#aab4c4'); p.fill(path('M76 146L324 146L300 206L100 206Z'), '#f8c08a', '#dd8a4c')
    p.fill(rounded(path('M88 204L312 204L330 356L70 356Z'), 10), '#e09a62', '#b26a3c'); p.fill(rr(56, 350, 344, 388, 12), '#c07a48', '#93542e')
    p.fill(rr(130, 254, 270, 334, 10), '#fbd8ae', '#e2a870', lw=4); p.fill(ell(200, 294, 13), GOLD, lw=4)
    for x, y, a in ((44, 330, 20), (360, 316, -30), (372, 366, 10), (28, 372, -14)): p.fill(rot(ell(x, y, 22, 15), a, x, y), '#8f5c3a', '#6d4028', lw=4); p.line(rot(blob([(x - 18, y), (x, y + 3), (x + 18, y)], False), a, x, y), '#4e2c1a', 3)
    p.shine([(112, 226), (106, 280), (100, 330)], 9, .5); p.shine([(122, 134), (150, 120), (190, 116)], 9, .9)

def sauna(p):
    for x in (120, 196, 272): p.line([(x, 118), (x - 18, 88), (x + 6, 58), (x - 12, 20)], '#d9c3b4', 13, .8)
    p.line(blob([(70, 210), (80, 120), (320, 120), (330, 210)], False), '#8f5a34', 16, 1, False) if 0 else None
    p.fill(ell(196, 196, 150, 46), '#c98a55', '#a3683c'); p.fill(ell(196, 202, 128, 34), '#a9dff0', '#74bcd8', lw=4); p.line([(130, 200), (170, 194), (210, 204)], '#ffffff', 6, .9)
    b = path('M46 196L64 360C70 392 322 392 328 360L346 196C330 254 62 254 46 196Z'); p.fill(b, '#f1b47c', '#c98048'); p.clip(b)
    for x in range(84, 340, 38): p.line([(x - (200 - x) * .1, 200), (x, 390)], '#a3683c', 4, .6, False)
    p.unclip(); p.line([(52, 268), (196, 306), (340, 268)], '#8d95a5', 13, 1, False); p.line([(62, 334), (196, 366), (330, 334)], '#8d95a5', 13, 1, False)
    p.line(blob([(224, 214), (300, 150), (374, 92)], False), '#8f5a34', 18, 1, False); p.line(blob([(224, 214), (300, 150), (374, 92)], False), '#f1c08c', 10, 1, False)
    p.fill(rot(rr(206, 296, 300, 372, 12), 0, 200, 300), '#fffaf0', '#e6dccf', lw=4) if 0 else None

def tidybox(p):
    p.fill(tr(note1(), 74, 20, .56), '#f2a0b2', '#dd7690', lw=7); p.fill(rot(rr(214, 60, 262, 220, 8), 10, 240, 140), '#9cc6f3', '#6a9ad6', lw=4); p.fill(rot(rr(262, 84, 300, 220, 8), 16, 280, 150), '#a4d9a2', '#74b67c', lw=4)
    p.fill(rounded(star(128, 128, 44), 8), '#ffe08a', lw=4) if 0 else p.fill(ell(96, 176, 36), '#ffe08a', '#f0b04e', lw=4)
    p.fill(rounded(path('M26 190L374 190L350 368Q348 388 326 388L74 388Q52 388 50 368Z'), 12), '#ffb476', '#e8803f'); p.fill(rr(14, 178, 386, 224, 14), '#ffc892', '#ee9554')
    p.fill(rr(122, 262, 278, 336, 14), '#fffaf0', '#ecdcc8', lw=4)
    for i, x in enumerate((150, 175, 200, 225, 250)): p.fill(ell(x, 299, 9), ['#f07b70', '#f7c25c', '#7dc488', '#7ba8e4', '#a988d8'][i], lw=2.5)
    p.shine([(62, 250), (66, 300), (74, 350)], 11, .7); p.sparkle(338, 76, 28); p.sparkle(46, 104, 18)

def mirrorball(p):
    p.line([(200, 0), (200, 44)], '#8d95a5', 8, 1, False); p.fill(rr(176, 32, 224, 62, 8), GOLD, lw=4)
    o = ell(200, 208, 152); p.fill(o, '#ffc79a', '#e8804a'); p.clip(o)
    cs = ['#fff3e0', '#ffd9b4', '#f9a86e', '#ffe39a', '#f7b6b0', '#ffffff', '#f08d58']; g = np.random.default_rng(4)
    ys = [math.sin(math.radians(a)) * 152 for a in range(-90, 91, 18)]
    for i in range(10):
        y0, y1 = 208 + ys[i], 208 + ys[i + 1]; r = math.sqrt(max(0, 152 ** 2 - ((y0 + y1) / 2 - 208) ** 2))
        for j in range(10):
            a0, a1 = -90 + j * 18, -72 + j * 18; x0, x1 = 200 + r * math.sin(math.radians(a0)), 200 + r * math.sin(math.radians(a1))
            if x1 - x0 > 8 and y1 - y0 > 6: p.flat(rr(x0 + 2, y0 + 2, x1 - 2, y1 - 2, 3), cs[int(g.integers(0, 7))], .72)
    p.unclip(); p.outline(o, '#7a5560', 5.5); p.shine([(82, 180), (100, 128), (142, 90)], 20, .75)
    p.sparkle(52, 74, 28); p.sparkle(352, 96, 22); p.sparkle(346, 340, 28); p.sparkle(48, 346, 20)

def shopbag(p):
    p.line(blob([(140, 140), (146, 40), (254, 40), (260, 140)], False), '#a8542a', 15, 1, False); p.line(blob([(140, 140), (146, 40), (254, 40), (260, 140)], False), '#fff0dc', 8, 1, False)
    p.fill(blob([(92, 150), (110, 96), (148, 112), (182, 84), (206, 118), (244, 90), (268, 118), (302, 100), (312, 150)]), '#fdeef2', '#edc6d2', lw=4)
    p.fill(rounded(path('M62 128L338 128L356 372Q358 388 340 388L60 388Q42 388 44 372Z'), 8), '#ffae70', '#ea7d3e'); p.fill(path('M306 128L338 128L356 372Q358 388 340 388L318 388Z'), '#f08f50', '#d6703a', lw=4)
    p.fill(path('M184 336C122 294 112 244 142 224Q170 210 184 244Q198 210 226 224C256 244 246 294 184 336Z'), '#fff5e4', '#f3d9bc', lw=4); p.fill(tr(note8(), 112, 218, .36), '#f0874a', lw=8)
    p.line([(140, 128), (150, 162)], '#a8542a', 5, 0); p.shine([(74, 176), (70, 250), (66, 320)], 12, .7)

def poker(p):
    # 扇にひらいた5枚のトランプと、つみかさねたチップ
    suits = ['spade', 'heart', 'club', 'dia', 'spade']
    def suit(k, x, y, s, a, cx, cy):
        c = '#4a3572' if k in ('spade', 'club') else '#e0687a'; t = lambda q: rot(q, a, cx, cy)
        if k == 'heart': p.flat(t(path(f'M{x} {y+20*s}C{x-26*s} {y+2*s} {x-24*s} {y-18*s} {x-11*s} {y-18*s}Q{x-2*s} {y-18*s} {x} {y-8*s}Q{x+2*s} {y-18*s} {x+11*s} {y-18*s}C{x+24*s} {y-18*s} {x+26*s} {y+2*s} {x} {y+20*s}Z')), c)
        if k == 'dia': p.flat(t(path(f'M{x} {y-22*s}Q{x+6*s} {y-8*s} {x+17*s} {y}Q{x+6*s} {y+8*s} {x} {y+22*s}Q{x-6*s} {y+8*s} {x-17*s} {y}Q{x-6*s} {y-8*s} {x} {y-22*s}Z')), c)
        if k == 'spade': p.flat(t(path(f'M{x} {y-20*s}C{x+8*s} {y-6*s} {x+22*s} {y} {x+20*s} {y+9*s}C{x+18*s} {y+18*s} {x+6*s} {y+16*s} {x+3*s} {y+9*s}L{x+7*s} {y+21*s}L{x-7*s} {y+21*s}L{x-3*s} {y+9*s}C{x-6*s} {y+16*s} {x-18*s} {y+18*s} {x-20*s} {y+9*s}C{x-22*s} {y} {x-8*s} {y-6*s} {x} {y-20*s}Z')), c)
        if k == 'club':
            for dx, dy in ((0, -10), (-11, 4), (11, 4)): p.flat(t(ell(x + dx * s, y + dy * s, 9.5 * s)), c)
            p.flat(t(path(f'M{x-3*s} {y}L{x+3*s} {y}L{x+7*s} {y+21*s}L{x-7*s} {y+21*s}Z')), c)
    p.c.save(); p.c.translate(40, 34); p.c.scale(.8, .8)
    for i, k in enumerate(suits):
        a = -32 + i * 16; x = 200
        p.fill(rot(rr(x - 54, 30, x + 54, 196, 14), a, 200, 370), '#fffdf8', '#e4dcee', lw=5, brush=.4)
        suit(k, x - 32, 58, .82, a, 200, 370)
        if i == 4: suit(k, x + 6, 122, 1.7, a, 200, 370)
    p.c.restore()
    def chips(x, y, n, cs):
        for j in range(n):
            c1, c2 = cs[j % len(cs)]; yy = y - j * 19
            side = path(f'M{x-56} {yy-9}L{x-56} {yy+9}C{x-56} {yy+32} {x+56} {yy+32} {x+56} {yy+9}L{x+56} {yy-9}Z'); p.fill(side, c1, c2, lw=4, brush=.3)
            p.clip(side)
            for dx in (-46, -14, 18, 48): p.flat(rr(x + dx - 7, yy - 10, x + dx + 7, yy + 40, 2), '#fffaf0', .92)
            p.unclip(); p.outline(side, mix(c2, INK, .6), 4)
            p.fill(ell(x, yy - 9, 56, 18), c1, c2, lw=4, brush=.3)
        p.fill(ell(x, y - (n - 1) * 19 - 9, 32, 10), '#fffaf0', '#e9dfd2', lw=3)
    V, R_, G_ = ('#a785d8', '#7350ae'), ('#f28a90', '#cc5a6a'), ('#ffdc86', '#e6a848')
    chips(200, 316, 5, [V, G_]); chips(94, 352, 3, [R_, V]); chips(306, 352, 4, [G_, R_])
    p.sparkle(44, 52, 22); p.sparkle(362, 40, 24)

YELLOW = [ballet, sunflower, giraffe, bento, pochi, chicks, lyric, pudding]
PURPLE = [baseball, koma, harisen, headset, clapper, harmony, cassette, zabuton, poker]
ORANGE = [sneaker, camera, dumbbell, mill, sauna, tidybox, mirrorball, shopbag]


# ===== 部屋がそろったときの、その色のグランドピアノ =====
def grand(c1, c2, deep, rainbow=False, tier=1):
    GOLD = {1: G1, 2: '#e3e9f3', 3: '#ffd257'}[tier]; wood = {1: ('#c98a55', '#9c6238'), 2: ('#eef2f8', '#aab6cb'), 3: ('#ffe08a', '#e2a02e')}[tier]; st = {1: ('#ffe38f', '#f3b94e'), 2: ('#ffffff', '#b9c5d9'), 3: ('#fff0a6', '#f2ab2a')}[tier]
    def f(p):
        for x, y in ((92, 262), (318, 262), (232, 224)): p.fill(path(f'M{x-15} {y}L{x+15} {y}L{x+8} {y+108}L{x-8} {y+108}Z'), c2, deep, lw=4); p.fill(ell(x, y + 112, 12, 9), GOLD, lw=3)
        p.fill(rr(196, 280, 208, 348, 4), GOLD, lw=3); p.fill(rr(174, 342, 230, 356, 6), GOLD, lw=3)
        lid = path('M72 196C70 120 96 60 160 34C216 14 246 52 284 62C330 72 352 92 356 130L344 190Z')
        p.fill(lid, c1, c2)
        if rainbow:
            p.clip(lid)
            for i, c in enumerate(['#f1746a', '#f7a05c', '#ffd56e', '#8fd19a', '#8fbdf0', '#a988d8', '#f29ac0']): p.flat(path(f'M{40+i*46} 0L{92+i*46} 0L{72+i*46} 220L{20+i*46} 220Z'), c, .85, 3)
            p.unclip(); p.outline(lid, '#6a5a86', 5.5)
        p.line([(318, 116), (326, 200)], '#8a6a4a', 7, 1, False)
        p.fill(path('M64 196L340 184C368 190 372 214 360 236L336 254L60 254Z'), *wood)
        for k in range(12): p.line([(112 + k * 18, 196), (104 + k * 19, 232)], '#ffe7ae' if tier == 1 else '#8a7a68', 2.5, .8, False)
        p.fill(path('M40 226C120 216 300 220 366 214C376 240 368 276 340 284L60 284C38 280 34 250 40 226Z'), c1, c2)
        p.fill(rr(48, 246, 316, 280, 6), '#fffdf6', '#e8e4ec', lw=4)
        for k in range(1, 15): p.line([(48 + k * 17.9, 248), (48 + k * 17.9, 278)], '#a9a4b8', 2.4, .9, False)
        for k in range(14):
            if k % 7 not in (2, 6): p.fill(rr(48 + (k + 1) * 17.9 - 5, 247, 48 + (k + 1) * 17.9 + 5, 265, 2), '#4a4660', lo=0)
        p.fill(rounded(star(196, 116, 44), 8), *st, lw=4); p.shine([(92, 156), (104, 104), (140, 64)], 14, .75)
        if tier == 1: p.sparkle(44, 60, 26); p.sparkle(366, 44, 22); p.sparkle(382, 170, 15)
    return f

ROOM_COL = {'r': ('#f28076', '#c24c50', '#93353f'), 'p': ('#f9a8c8', '#dd6699', '#b0487a'), 'g': ('#9ad8a2', '#5ba673', '#3f7f58'), 'b': ('#a5cdf6', '#6090d2', '#3f66a4'), 'y': ('#ffdc86', '#eeae4c', '#c4822e'), 'v': ('#b698e4', '#7c58b8', '#583a90'), 'o': ('#ffb67c', '#e87f40', '#b65a28')}
G1 = GOLD
PIANOS = {t: [grand(*ROOM_COL[k], tier=t) for k in 'rpgbyvo'] + [grand('#ffffff', '#e8def4', '#a898c8', True, t)] for t in (1, 2, 3)}
PIANO = PIANOS[1]


# ===== 台（木・銀・金）。400×110 =====
def plinth(tier, room):
    base = {1: ('#d8a878', '#ac7448'), 2: ('#e6ebf3', '#a8b4c8'), 3: ('#ffdf8c', '#e2a840')}[tier]
    c1, c2, d = ROOM_COL.get(room, ('#d9c8ee', '#a994cc', '#7d68a4'))
    def f(p):
        p.fill(path('M70 6L330 6Q344 6 346 18L352 40L48 40L54 18Q56 6 70 6Z'), c1, c2, lw=5)
        p.fill(rr(28, 36, 372, 104, 18), *base, lw=5.5)
        p.fill(rr(120, 52, 280, 88, 10), '#fffaf0' if tier == 1 else '#ffffff', lw=4)
        for i in range(3):
            if i < tier: p.fill(rounded(star(164 + i * 36, 71, 14), 3), '#ffc94e', lw=2.6, lo=.8)
            else: p.fill(rounded(star(164 + i * 36, 71, 13), 3), '#e8e2da', lo=.35, lw=2)
        if tier == 2:
            for x in (78, 322): p.fill(ell(x, 71, 9), '#ffffff', '#b4c0d6', lw=3)
        if tier == 3:
            for x in (78, 322): p.fill(path(f'M{x} 54L{x+17} 71L{x} 88L{x-17} 71Z'), mix(c1, '#ffffff', .15), c2, lw=3.5); p.shine([(x - 7, 70), (x, 62)], 4, .9)
            p.line([(44, 97), (356, 97)], '#fff2b8', 3.5, .9, False)
        p.shine([(50, 58), (74, 50), (104, 50)], 8, .8)
    return f
