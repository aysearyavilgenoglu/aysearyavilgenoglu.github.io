// Lab 10 — Designing for Change
// States · a target · personalities (personalities.js)

// one state instead of a pile of true/false variables
const STATES = {
  wandering: "wandering",
  chasing: "chasing",
  fleeing: "fleeing",
  // IDEA 1 · NEW STATE — sleeping (see update() and show())
  sleeping: "sleeping",
};

const NUM_CREATURES = 20;
const CHASE_DISTANCE = 150;
const SCARE_DISTANCE = 110;
const WAKE_DISTANCE = 45;
const FLEE_FRAMES = 80;

let creatures = [];

// IDEA 2 · REACT TO SOMETHING ELSE — food.
// Press F to drop food at the mouse. Every creature goes for whichever is closer:
// the food or the mouse. The Creature class doesn't change, draw() just hands it a different target.
let food = null;

function setup() {
  const canvas = createCanvas(720, 480);
  canvas.parent("sketch-holder");
  textFont("JetBrains Mono");
  for (let i = 0; i < NUM_CREATURES; i++) {
    creatures.push(new Creature(random(40, width - 40), random(60, height - 40), randomPersonality()));
  }
}

function draw() {
  background("#0B0C10");
  drawGrid();

  const mouse = { x: mouseX, y: mouseY };

  for (const creature of creatures) {
    // IDEA 2: choose the target for this creature, the closer of food and mouse
    let target = mouse;
    if (food && dist(creature.x, creature.y, food.x, food.y) < dist(creature.x, creature.y, mouse.x, mouse.y)) {
      target = food;
    }
    creature.update(target);
    creature.show();

    // IDEA 2: creatures nibble the food when they reach it
    if (food && target === food && dist(creature.x, creature.y, food.x, food.y) < 14) {
      food.left -= 0.0015;
    }
  }

  if (food) {
    drawFood();
    if (food.left <= 0) food = null;
  }

  // the red ball: the mouse target
  noStroke();
  fill("#FF5A3C");
  circle(mouse.x, mouse.y, 16);

  drawHud();
}

function mousePressed() {
  for (const creature of creatures) {
    if (dist(creature.x, creature.y, mouseX, mouseY) < SCARE_DISTANCE) creature.scare();
  }
}

function keyPressed() {
  // IDEA 2: drop food
  if (key === "f" || key === "F") food = { x: mouseX, y: mouseY, left: 1 };
  // BONUS: every creature gets a new personality while the sketch is running
  if (key === "c" || key === "C") {
    for (const creature of creatures) creature.personality = randomPersonality();
  }
}

class Creature {
  constructor(x, y, personality) {
    this.x = x;
    this.y = y;
    this.personality = personality;
    this.state = STATES.wandering;
    this.timer = 0;
  }

  update(target) {
    const d = dist(this.x, this.y, target.x, target.y);

    switch (this.state) {
      case STATES.wandering:
        this.x += random(-1.5, 1.5);
        this.y += random(-1.5, 1.5);
        if (d < CHASE_DISTANCE) {
          this.state = STATES.chasing;
        } else if (random() < 0.0012) {
          // IDEA 1: way in — wandering creatures sometimes fall asleep
          this.state = STATES.sleeping;
          this.timer = 0;
        }
        break;

      case STATES.chasing:
        this.personality.chase(this, target); // "you're a personality, how do I chase?"
        if (d > CHASE_DISTANCE * 1.4) this.state = STATES.wandering;
        break;

      case STATES.fleeing:
        this.personality.flee(this, target);
        this.timer--;
        if (this.timer <= 0) this.state = STATES.wandering;
        break;

      // IDEA 1: sleeping — it doesn't move. Way out: the target comes very close,
      // the creature wakes up startled and runs. Or it wakes up by itself after ~10 s.
      case STATES.sleeping:
        this.timer++;
        if (d < WAKE_DISTANCE) {
          this.state = STATES.fleeing;
          this.timer = FLEE_FRAMES / 2;
        } else if (this.timer > 600) {
          this.state = STATES.wandering;
        }
        break;
    }

    this.x = constrain(this.x, 12, width - 12);
    this.y = constrain(this.y, 52, height - 12);
  }

  scare() {
    this.state = STATES.fleeing;
    this.timer = FLEE_FRAMES;
  }

  show() {
    const s = this.personality.size; // BONUS: each personality has its own size
    push();
    translate(this.x, this.y);
    noStroke();

    if (this.state === STATES.sleeping) {
      // IDEA 1: new look — dim body, closed eyes and floating z's
      const c = color(this.personality.color);
      c.setAlpha(110);
      fill(c);
      circle(0, 0, s * (1 + sin(frameCount * 0.05) * 0.04)); // slow breathing
      stroke("#0B0C10");
      strokeWeight(2);
      line(-s * 0.3, -s * 0.05, -s * 0.1, -s * 0.05);
      line(s * 0.1, -s * 0.05, s * 0.3, -s * 0.05);
      noStroke();
      fill("#F6F3EC");
      textSize(10 + (frameCount % 60) / 12);
      text("z", s * 0.5, -s * 0.6 - (frameCount % 60) / 6);
    } else {
      fill(this.state === STATES.fleeing ? "#FF5A3C" : this.personality.color);
      circle(0, 0, s);
      fill("#0B0C10");
      circle(-s * 0.2, -s * 0.08, s * 0.18);
      circle(s * 0.2, -s * 0.08, s * 0.18);
    }
    pop();
  }
}

function drawGrid() {
  stroke(44, 46, 52);
  strokeWeight(1);
  for (let x = 40; x < width; x += 40) for (let y = 80; y < height; y += 40) point(x, y);
}

function drawFood() {
  noStroke();
  fill("#5BD6C0");
  circle(food.x, food.y, 8 + 14 * food.left);
  textSize(10);
  textAlign(CENTER, CENTER);
  text("food", food.x, food.y + 18);
}

function drawHud() {
  noStroke();
  fill(11, 12, 16, 230);
  rect(0, 0, width, 40);
  stroke(44, 46, 52);
  line(0, 40, width, 40);
  noStroke();
  textAlign(LEFT, CENTER);
  textSize(12);
  fill("#9A9FA8");
  text("mouse = red ball · click = scare · F = drop food · C = new personalities", 14, 20);
  const sleeping = creatures.filter((c) => c.state === STATES.sleeping).length;
  textAlign(RIGHT, CENTER);
  fill("#C8DE58");
  text(`asleep ${sleeping}/${creatures.length}`, width - 14, 20);
}
