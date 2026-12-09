// personalities.js — everything that makes creatures different lives here.
// A creature never asks "which one am I?". It just asks its personality to chase() or flee().

class Personality {
  // every personality has a colour, a flee speed and (bonus) its own size
  constructor(color, fleeSpeed, size = 20) {
    this.color = color;
    this.fleeSpeed = fleeSpeed;
    this.size = size;
  }

  chase(creature, target) {
    // a plain personality stays where it is
  }

  // default flee: run straight away from the target
  flee(creature, target) {
    const angle = atan2(creature.y - target.y, creature.x - target.x);
    creature.x += cos(angle) * this.fleeSpeed;
    creature.y += sin(angle) * this.fleeSpeed;
  }
}

// Brave: heads straight for the target
class Brave extends Personality {
  constructor() {
    super("#C8DE58", 3, 22); // lime
  }

  chase(creature, target) {
    const angle = atan2(target.y - creature.y, target.x - creature.x);
    creature.x += cos(angle) * 2.2;
    creature.y += sin(angle) * 2.2;
  }
}

// Timid: creeps closer slowly and nervously, but runs away fast
class Timid extends Personality {
  constructor() {
    super("#7FA0FF", 5, 16); // blue
  }

  chase(creature, target) {
    const angle = atan2(target.y - creature.y, target.x - creature.x);
    creature.x += cos(angle) * 0.8 + random(-1, 1);
    creature.y += sin(angle) * 0.8 + random(-1, 1);
  }
}

// IDEA 3 · NEW PERSONALITY — Orbiter.
// It never touches the target. It circles around it at 60 px, like a moon.
// Only this file changed: one new class and one new word in the list below.
class Orbiter extends Personality {
  constructor() {
    super("#F044FA", 4, 14); // magenta, small
  }

  chase(creature, target) {
    if (creature.orbitAngle === undefined) {
      creature.orbitAngle = atan2(creature.y - target.y, creature.x - target.x);
    }
    creature.orbitAngle += 0.06;
    const goalX = target.x + cos(creature.orbitAngle) * 60;
    const goalY = target.y + sin(creature.orbitAngle) * 60;
    creature.x = lerp(creature.x, goalX, 0.12);
    creature.y = lerp(creature.y, goalY, 0.12);
  }
}

// picks a personality for a new creature
function randomPersonality() {
  const kinds = [Brave, Timid, Orbiter];
  const Kind = random(kinds);
  return new Kind();
}
