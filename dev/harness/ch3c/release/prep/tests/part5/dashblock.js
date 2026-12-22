  // within reach: the ring is on it (it comes on at JUMP_R, and goes off only past JUMP_OFF), or it was a moment ago
  function canJump(v, P) {
    if (!v || v.state !== 'graze' || !v.h.group.visible) return false;
    const d = bodyDist(v.h, P.pos);
    return d <= TUNE.JUMP_R + 0.5 || (v.ringAt !== undefined && now - v.ringAt <= TUNE.JUMP_GRACE && d <= TUNE.JUMP_OFF + 0.5);
  }
  function jump(v, P) {
    v.offBalance = v.glanceT > 0 || v.alarm > 0.5;   // mid-glance: it lands, but off balance
    v.state = 'jump'; v.t = 0; v.lunge = 0; jumpFrom.copy(P.pos);
    audio.dash?.(0.6); fx.bubbles?.(P.pos, 8, 0.12, 0.6);
    hud.setLock(null); v.inReach = false;
    api.log.push({ ev: 'jump', t: +now.toFixed(2), d: +bodyDist(v.h, P.pos).toFixed(2) });
  }
  function takeDash(P) {
    const v = visit;
    if (!active || !canJump(v, P)) return false;
    // swimming in fast and jumping: it is gone before you land (the dash goes on as an ordinary dash, a miss)
    if (P.vel.length() > TUNE.RUSH) { bolt(now, 'rush'); return false; }
    jump(v, P);
    return true;
  }
  // a DASH that isn't the jump. Within 8 m it is always noticed; but a hidden, slow penguin dashing straight at it from
  // just out of reach is a near miss: the dash may carry it into reach (then it is the jump after all), and if not, the
  // stallion only looks up (the alarm rises; it bolts only if that fills it)
  function onDash(P) {
    const v = visit;
    if (!active || !v || (v.state !== 'graze' && v.state !== 'coming')) return;
    const d = bodyDist(v.h, P.pos);   // (body() has just set tail and lips)
    if (d >= TUNE.ALWAYS_R) return;
    if (v.state === 'graze' && isHidden(P) && P.vel.length() < TUNE.SLOW && d <= TUNE.JUMP_R + TUNE.NEAR) {
      // aimed at it? the dash's way against the way to the nearest point of its body
      v1.subVectors(lips, tail);
      const k = clamp(v2.subVectors(P.pos, tail).dot(v1) / (v1.lengthSq() || 1), 0, 1);
      v3.copy(tail).addScaledVector(v1, k).sub(P.pos);
      const dir = P.dashDir && P.dashDir.lengthSq() > 0.5 ? P.dashDir : P.fwd;
      if (v3.lengthSq() < 1e-6 || dir.angleTo(v3) <= TUNE.NEAR_AIM) { v.lunge = TUNE.LUNGE; api.log.push({ ev: 'lunge', t: +now.toFixed(2), d: +d.toFixed(2) }); return; }
    }
    bolt(now, 'dash');
  }
  function onRing(pt) {
    const v = visit;
    if (active && v && (v.state === 'graze' || v.state === 'coming') && v.h.pos.distanceTo(pt) < TUNE.ALWAYS_R) bolt(now, 'ring');
  }
