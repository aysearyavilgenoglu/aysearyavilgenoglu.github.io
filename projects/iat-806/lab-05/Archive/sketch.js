// Lab 05 - Balls
// The balls move and change size. Click a ball to turn it red.
// (Body segmentation lives in Lab 06 - Neon Ball Garden.)

let balls = [];
let numBalls = 500;

function setup() {
  const canvas = createCanvas(600, 600);
  canvas.parent("sketch-holder");

  for (let i = 0; i < numBalls; i++) {
    balls.push(createRandomBall());
  }
}

function draw() {
  background(15, 16, 18);
  noStroke();

  for (let ball of balls) {
    ball.update(2);
  }
}

function mousePressed() {
  balls.forEach((ball) => {
    let active = ball.contains(mouseX, mouseY);
    ball.respond(active);
  });
}
