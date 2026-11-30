# Gaha in 3D (6.102), part 2: his moves as key poses (data), matched to his drawn sheets.
# gaha3d_render.py keys these on the Rigify rig and Blender fills the in-between frames.
#
# Units are the model's (his soles at z = 0, about 0.95 tall). He faces -Y; +X is his left.
# A pose lists only what moves away from his rest pose (the standing pose Tripo modelled: spear on his left shoulder):
#   torso  (x, y, z, turn_x, turn_y, turn_z)  the whole upper body: moved, and turned (degrees)
#   hips, chest, head (turn_x, turn_y, turn_z)  turned on top of that (turn_x > 0 leans back, turn_z > 0 turns to his left)
#   footL, footR  (x, y, z, turn_x, turn_y, turn_z)  moved from where they stand at rest
#   spear  None = on his shoulder as modelled; or (butt x, y, z, dir x, dir y, dir z): where the butt is, which way it points
#   gripL, gripR  how far along the shaft each hand holds it (from the butt), or None = that hand is free
#   handR  (x, y, z)  where the free right hand goes, moved from rest (when gripR is None)
#   lift  how far the whole figure is off the ground (only for the knocked-off-his-feet poses; the game arcs leaps itself)
#   tilt  (turn_x, turn_y, turn_z) the whole figure turned round his feet (falls)

REST = dict(head=(12, 0, 0))

# the battle stance (his "battle" sheet): low and wide, left foot forward, spear in both hands, point forward and up
BATTLE = dict(torso=(0, 0.01, -0.07, -2, 0, 22), chest=(2, 0, 8), head=(20, 0, -26),
              footL=(0.03, -0.10, 0, 0, 0, 20), footR=(-0.06, 0.09, 0, 0, 0, 40),
              spear=(-0.13, 0.10, 0.30, 0.25, -0.70, 0.75), gripR=0.16, gripL=0.44)

# the Lunge, his three sheets: the wind-up (coiled, spear drawn back), the leap (in the air, spear high and aimed down),
# the thrust (landed in a long lunge, spear driven forward at full reach)
COIL = dict(torso=(0.01, 0.06, -0.13, -8, 0, 38), chest=(0, 0, 18), head=(22, 0, -44),
            footL=(0.03, -0.12, 0, 0, 0, 20), footR=(-0.07, 0.13, 0, 0, 0, 45),
            spear=(-0.20, 0.30, 0.42, 0.15, -0.90, 0.10), gripR=0.14, gripL=0.40)
LEAP = dict(torso=(0, -0.02, 0.02, -10, 0, 20), chest=(-4, 0, 6), head=(24, 0, -20), lift=0.0,
            footL=(0.02, -0.08, 0.24, -50, 0, 10), footR=(-0.05, 0.14, 0.30, 40, 0, 30),
            spear=(-0.12, 0.18, 0.86, 0.10, -0.75, -0.40), gripR=0.16, gripL=0.42)
THRUST = dict(torso=(0, -0.08, -0.15, -16, 0, 10), chest=(-6, 0, 4), head=(30, 0, -10),
              footL=(0.04, -0.26, 0, 0, 0, 5), footR=(-0.05, 0.22, 0, 0, 0, 50),
              spear=(-0.06, 0.06, 0.44, 0.10, -0.98, -0.08), gripR=0.22, gripL=0.50)

# hurt (his hurt sheet): rocked back upright, head thrown back, spear held upright at his side, free hand to his chest
HURT = dict(torso=(0, 0.05, -0.03, 12, 4, -8), chest=(8, 0, -6), head=(14, 6, 10),
            footL=(0.02, -0.04, 0, 0, 0, 10), footR=(-0.04, 0.07, 0, 0, 0, 20),
            spear=(0.17, -0.12, 0.03, 0.02, 0.08, 1.0), gripL=0.52, gripR=None, handR=(0.10, -0.10, 0.18))
HURT_PEAK = dict(HURT, torso=(0, 0.08, -0.02, 20, 6, -12), head=(26, 6, 12))

# dodge (his dodge sheet): a hop back, knees up, leaning away, the spear held flat across his body
DODGE = dict(torso=(0, 0.06, -0.10, 14, 0, 6), chest=(6, 0, 0), head=(4, 0, 0),
             footL=(0.02, -0.06, 0.07, 20, 0, 0), footR=(-0.03, 0.05, 0.05, 10, 0, 20),
             spear=(-0.34, -0.12, 0.40, 1.0, -0.05, 0.10), gripR=0.20, gripL=0.50)

# falls (his falls sheet): thrown back off his feet; lands crouched on one knee and a hand; gets up, spear upright
FALL_AIR = dict(torso=(0, 0.04, 0.0, 18, 0, 0), chest=(10, 0, 0), head=(6, 0, 0), lift=0.10, tilt=(34, 0, 0),
                footL=(0, -0.12, 0.14, -30, 0, 0), footR=(0, 0.0, 0.06, -10, 0, 0),
                spear=(0.18, 0.10, 0.30, -0.10, -0.55, 0.83), gripL=0.40, gripR=None, handR=(-0.06, -0.06, 0.18))
FALL_LAND = dict(torso=(0, -0.02, -0.26, -22, 0, 6), chest=(-4, 0, 0), head=(18, 0, 0),
                 footL=(0.03, -0.12, 0, 0, 0, 10), footR=(-0.05, 0.20, 0.02, -60, 0, 20),
                 spear=(0.16, 0.30, 0.10, -0.05, -1.0, 0.05), gripL=0.62, gripR=None, handR=(0.0, -0.16, -0.38))
FALL_RISE = dict(torso=(0, 0.02, -0.08, -4, 0, 6), chest=(0, 0, 4), head=(8, 0, -6),
                 footL=(0.03, -0.06, 0.0, 0, 0, 10), footR=(-0.05, 0.06, 0.0, 0, 0, 20),
                 spear=(-0.18, -0.08, 0.02, 0.0, 0.0, 1.0), gripR=0.56, gripL=None, handL=(0.04, 0.10, -0.18))
# knocked out: on his back
DOWN = dict(torso=(0, 0.06, -0.30, 30, 0, 0), chest=(6, 0, 0), head=(-10, 0, 10), tilt=(84, 0, 0),
            footL=(0.02, -0.18, 0.08, -60, 0, 0), footR=(-0.02, -0.08, 0.02, -70, 0, 0),
            spear=(0.30, 0.20, 0.06, -0.10, -0.99, 0.0), gripL=None, gripR=None, handR=(-0.06, 0.12, -0.20), handL=(0.06, 0.12, -0.24))

# the walk: spear on his shoulder, a step every 4 frames (a contact, a pass, the other contact, a pass)
def walk(k):
    import math
    a = 2 * math.pi * k / 8
    s = math.sin(a)
    c = math.cos(a)
    return dict(torso=(0.012 * s, 0, -0.012 + 0.012 * abs(c), 3, 0, -6 * s), chest=(0, 0, 4 * s), head=(0, 0, -3 * s),
                footL=(0, -0.09 * s, max(0, 0.045 * c), 22 * s if c > 0 else 0, 0, 0),
                footR=(0, 0.09 * s, max(0, -0.045 * c), -22 * s if c < 0 else 0, 0, 0),
                handR=(0, 0.06 * s, 0.01))

# each move: the key poses and the frame each one lands on; frames: how many pictures the game gets
# (the in-betweens come from Blender's smooth curves between keys)
MOVES = {
    'stand':  dict(keys=[(0, REST)], frames=[0]),
    'battle': dict(keys=[(0, BATTLE)], frames=[0]),
    'walk':   dict(keys=[(k, walk(k)) for k in range(9)], frames=list(range(8)), linear=True),
    'windup': dict(keys=[(0, BATTLE), (9, COIL)], frames=[0, 3, 6, 9]),
    'leap':   dict(keys=[(0, COIL), (4, dict(COIL, torso=(0.01, 0.06, -0.17, -16, 0, 40))), (12, LEAP)], frames=[3, 6, 9, 12]),
    'thrust': dict(keys=[(0, LEAP), (6, dict(THRUST, spear=(-0.10, 0.16, 0.48, 0.10, -0.98, -0.12))), (9, THRUST)], frames=[3, 5, 7, 9]),
    'attack': dict(keys=[(0, BATTLE), (4, COIL), (10, THRUST)], frames=[2, 4, 6, 8, 10]),
    'hurt':   dict(keys=[(0, BATTLE), (3, HURT_PEAK), (10, HURT)], frames=[1, 2, 3, 4, 6, 8, 9, 10]),
    'dodge':  dict(keys=[(0, BATTLE), (4, dict(DODGE, torso=(-0.13, 0.05, -0.11, 8, -24, -14))), (10, DODGE)], frames=[1, 2, 3, 4, 6, 8, 9, 10]),
    'fallAir':  dict(keys=[(0, HURT_PEAK), (8, FALL_AIR)], frames=[2, 4, 6, 8]),
    'fallLand': dict(keys=[(0, FALL_AIR), (6, FALL_LAND)], frames=[2, 4, 5, 6]),
    'fallRise': dict(keys=[(0, FALL_LAND), (5, dict(FALL_RISE, torso=(0, 0.0, -0.18, -12, 0, 4))), (10, FALL_RISE)], frames=[3, 5, 8, 10]),
    'down':   dict(keys=[(0, DOWN)], frames=[0]),
}
