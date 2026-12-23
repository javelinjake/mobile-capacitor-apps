import type { Exercise } from './entry'
import { entry } from './entry'

export const machines: Exercise[] = [
  entry('machine', 'machine-leg-press', 'Leg press', 'squat', 'sled press|quads'),
  entry('machine', 'machine-hack-squat', 'Hack squat', 'squat', 'quads'),
  entry('machine', 'machine-smith-squat', 'Smith machine squat', 'squat'),
  entry('machine', 'machine-leg-extension', 'Leg extension', 'squat', 'quads|knee extension'),
  entry('machine', 'machine-seated-leg-curl', 'Seated leg curl', 'hinge', 'hamstring curl'),
  entry('machine', 'machine-lying-leg-curl', 'Lying leg curl', 'hinge', 'hamstring curl|prone leg curl'),
  entry('machine', 'machine-standing-calf-raise', 'Machine calf raise', 'squat', 'standing calf raise'),
  entry('machine', 'machine-seated-calf-raise', 'Seated calf raise', 'squat', 'soleus'),
  entry('machine', 'machine-hip-abduction', 'Hip abduction', 'hinge', 'abductor|outer thigh|glutes'),
  entry('machine', 'machine-hip-adduction', 'Hip adduction', 'squat', 'adductor|inner thigh'),
  entry('machine', 'machine-hip-thrust', 'Machine hip thrust', 'hinge', 'glute drive'),
  entry('machine', 'machine-back-extension', 'Machine back extension', 'hinge', 'lower back|hyperextension'),
  entry('machine', 'machine-chest-press', 'Machine chest press', 'push', 'seated chest press'),
  entry('machine', 'machine-smith-bench-press', 'Smith machine bench press', 'push', 'chest press'),
  entry('machine', 'machine-pec-deck', 'Pec deck', 'push', 'chest fly|machine fly|flye'),
  entry('machine', 'machine-shoulder-press', 'Machine shoulder press', 'push', 'overhead press'),
  entry('machine', 'machine-tricep-press', 'Machine tricep press', 'push', 'seated dip'),
  entry('machine', 'machine-row', 'Machine row', 'pull', 'seated row|plate loaded row'),
  entry('machine', 'machine-t-bar-row', 'T-bar row', 'pull', 'tbar|landmine row'),
  entry('machine', 'machine-reverse-pec-deck', 'Reverse pec deck', 'pull', 'rear delt|reverse fly'),
  entry('machine', 'machine-preacher-curl', 'Machine preacher curl', 'pull', 'biceps'),
  entry('machine', 'machine-crunch', 'Machine crunch', 'core', 'ab machine|abs'),
  // The weight on these takes load off, so more is easier. Reps are what can be compared; the assistance goes in a note.
  entry('machine', 'machine-assisted-pull-up', 'Assisted pull-up', 'pull', 'gravitron|assisted chin up', { measure: 'reps' }),
  entry('machine', 'machine-assisted-dip', 'Assisted dip', 'push', 'gravitron', { measure: 'reps' }),
  entry('machine', 'machine-sled-push', 'Sled push', 'carry', 'prowler', { measure: 'load-time' }),
]

export const cables: Exercise[] = [
  entry('cable', 'cable-lat-pulldown', 'Lat pulldown', 'pull', 'pull down|wide grip pulldown|lats'),
  entry('cable', 'cable-close-grip-pulldown', 'Close grip pulldown', 'pull', 'pull down|neutral grip pulldown|lats'),
  entry('cable', 'cable-seated-row', 'Seated cable row', 'pull', 'low row'),
  entry('cable', 'cable-face-pull', 'Face pull', 'pull', 'rear delt|rope pull'),
  entry('cable', 'cable-straight-arm-pulldown', 'Straight arm pulldown', 'pull', 'pull down|lats'),
  entry('cable', 'cable-curl', 'Cable curl', 'pull', 'biceps'),
  entry('cable', 'cable-fly', 'Cable fly', 'push', 'cable crossover|chest fly|flye'),
  entry('cable', 'cable-lateral-raise', 'Cable lateral raise', 'push', 'side raise|side delts'),
  entry('cable', 'cable-tricep-pushdown', 'Tricep pushdown', 'push', 'rope pushdown|push down'),
  entry('cable', 'cable-overhead-tricep-extension', 'Overhead cable extension', 'push', 'tricep extension'),
  entry('cable', 'cable-pull-through', 'Cable pull-through', 'hinge', 'glutes'),
  entry('cable', 'cable-kickback', 'Cable glute kickback', 'hinge', 'donkey kick|glutes'),
  entry('cable', 'cable-crunch', 'Cable crunch', 'core', 'kneeling crunch|abs'),
  entry('cable', 'cable-pallof-press', 'Pallof press', 'core', 'anti rotation'),
  entry('cable', 'cable-woodchop', 'Cable woodchop', 'core', 'wood chop|rotation'),
]
