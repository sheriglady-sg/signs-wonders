let scene = 0;
let bgMusic;

//Burning Bush and Red Sea

let fireIntensity = 0;
let fireTarget = 0;
let seaOpen = 0;
let seaGoal= 0;
let lastMouseDragFrame = 0;
let embers =[];
let waterDrops = [];
let ripples = [];
let stars = [];
let seaClosingSplashDone = false;

// Strike Rock

let rockDrops = [];
let rockRipples = [];
let draggingSea = false;
let dragStartX = 0;
let flashAmount = 0;

//Hand Tracking

let hands =[];
let h1 = null;
let handNormY = 0.5;
let handActive = false;
let handX= 0;
let handY = 0;
let punchDetected = false;
let punchCooldown = 0;
let prevWristY = 0.5;
let fingerCount1 = 0;


//MediaPipe

let videoEl;
let mpCamera;
let camReady = false;

//Bg music

function preload() {
  bgMusic = loadSound ('music_for_videos-turn-your-eyes-upon-jesus-146079.mp3');
}

//Setup

function setup() {
  createCanvas(windowWidth, windowHeight);
  frameRate(60);
  
//Star Area
  
for (let i = 0; i < 200; i++) {
    stars.push({
      x: random(width),
      y: random(height * 0.6),
      s: random(0.5, 2.5),
      b: random(100, 255)
    });
  } 
  
setupMediaPipe();
}

//MediaPipe

function setupMediaPipe() {
  const mpHands = new Hands({
    locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`
  });

  mpHands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.6
  });

  mpHands.onResults(onHandResults);

  videoEl = document.createElement('video');
  videoEl.style.display = 'none';
  document.body.appendChild(videoEl);

  mpCamera = new Camera(videoEl, {
    onFrame: async () => {
      await mpHands.send({ image: videoEl });
    },
    width: 320,
    height: 240
  });
}

function startCameraAndHideIntro() { //global button
    if (bgMusic && !bgMusic.isPlaying()) {
      bgMusic.setVolume(0.3);
      bgMusic.loop();
    }
  
    const overlay = document.getElementById('intro-overlay');
    if (overlay) overlay.style.display = 'none';
    
    if(!mpCamera) return;
    
    mpCamera.start().then(() => {
      camReady = true;
      console.log('MediaPipe camera started');
    }).catch(e => {
     
    console.error('Camera Error', e);
  });
}

function onHandResults(results) {
  hands = results.multiHandLandmarks || [];
  h1 = hands.length > 0 ? hands[0] : null;

if (h1) {
  fingerCount1 = countFingers(h1);
 
 let wristY = h1[0].y;
 let velY = wristY - prevWristY;

let handOpen = fingerCount1 >= 2;
let movingDownFast = velY > 0.055;
let strikeZoneStart = wristY < 0.78;

 if (handOpen && movingDownFast && strikeZoneStart && punchCooldown === 0) {
   
      punchDetected = true;
      punchCooldown = 24
      console.log("Strike detected");
    }
    
    prevWristY = wristY;
} else {
  fingerCount1 = 0;
  prevWristY = 0.5;
}

if (punchCooldown > 0) {
  punchCooldown--;
} else {
  punchDetected = false;
}
}

//Hand

function countFingers(lm) {
  const tips = [ 8, 12, 16, 20];
  const pips = [6, 10, 14, 18];
  let count = 0;
  
  for (let i = 0; i < 4; i++) {
    if (lm[tips[i]].y < lm[pips[i]].y) count++;
  }
  
  if (lm[4].x < lm[3].x) count++;
  return count;
}

function palmCentre(lm) {
  let pts = [0, 1, 5, 9, 13, 17];
  let sx = 0;
  let sy = 0;
  for (let i of pts) {
    sx += lm[i].x;
    sy += lm[i].y;
  }
  return { x: sx / pts.length, y: sy / pts.length };
}

function updateHandTracking() {
  handActive = false;
  
  if(h1) {
    let p = palmCentre(h1);
    let targetX = (1 - p.x) * width;
    let targetY = p.y * height;
    
    handX = lerp(handX, targetX, 0.35);
    handY = lerp(handY, targetY, 0.35);
    handNormY = p.y;
    handActive = true;
  }
}

function getControlX() {
  return handActive ? handX : mouseX;
}

function getControlY() {
  return handActive ? handY : mouseY;
}

function getHandWorldPos() {
  if(!h1) return null;
  let p = palmCentre(h1);
  return {
    x: (1 - p.x) * width,
    y: p.y * height
  };
}

//Camera preview

function drawCameraPreview() {
  if (!camReady || !videoEl) return;

  let camW = 220;
  let camH = 160;
  let camX = width - camW -20;
  let camY = 20;

  push();
  translate(camX + camW, camY);
  scale(-1, 1);
  drawingContext.drawImage(videoEl, 0, 0, camW, camH);
  pop();

  noFill();
  stroke(255);
  strokeWeight(2);
  rect(camX, camY, camW, camH);
  
  push();
  drawingContext.globalCompositeOperation = "source-over";
  drawingContext.shadowBlur = 0;
  noStroke();
  fill(255);
  textSize(14);
  textAlign(LEFT, TOP);
  text(handActive ? "Hand Tracking: ON" : "Hand Tracking: OFF", camX, camY + camH + 8);
  pop();
  
// hand overlay
  if (h1) {
    let p = palmCentre(h1);
    let px = camX + (1 - p.x) * camW;
    let py = camY + p.y * camH;
    noStroke();
    fill(0, 255, 0);
    circle(px, py, 10);
  }
}

// Core Draw

function draw() {
    updateHandTracking();
    
    if (scene === 0) drawBurningBush();
    if (scene === 1)  drawRedSea();
    if (scene === 2)  drawStrikeRock();
    
    drawCameraPreview();
    drawUI();
  }
  
function keyPressed() {
    if (key === '1') resetScene(0);
    if (key === '2') resetScene(1);
    if (key === '3') resetScene(2);
    if (key === 'r' || key === 'R') resetScene(scene);
  }
  
function resetScene(newScene) {
    scene = newScene;
    embers = [];
    waterDrops = [];
    ripples = [];
    rockDrops = [];
    rockRipples = [];
    fireIntensity = 0;
    fireTarget = 0;
    seaOpen = 0;
    seaGoal= 0;
    flashAmount = 0;
  }
  
// Shared 
  
function drawStars() {
    noStroke();
    for (let i = 0; i < stars.length; i++) {
    let s = stars[i];
    let twinkle = sin((frameCount * 0.08) + i * 1.7) * 110;
    let blink = noise(i * 0.3, frameCount * 0.02) * 60;
    let b = constrain(s.b + twinkle, 60, 255);
    fill(b, b, b, 220);
    circle(s.x, s.y, s.s);
   
    }
  }
  
// Burning Bush - Scene 1
  
function drawBurningBush() {
    background(8, 4, 5);
    drawStars();
    
    let bushX = width * 0.5;
    let bushY = height * 0.6;
   
// Background

    noStroke();
    fill(40, 24, 10);
    rect(0, height * 0.7, width, height * 0.3);
    
//Hills

    fill(26, 18, 10);
    beginShape();
    vertex(0, height * 0.68);
    for (let x = 0; x <=width; x += 40) {
      let y = height * 0.66 + noise(x * 0.002) * 40;
      vertex(x, y);
    }
    vertex(width, height);
    vertex(0, height);
    endShape(CLOSE);
    
    noStroke(); // orange haze
    for (let i = 0; i < 60; i++) {
      let alpha = map(i, 0, 59, 70, 0);
      fill(180, 80, 20, alpha);
      rect(0, height * 0.6 - i * 2, width, 2);
    }
    
    let controlX = getControlX();
    let controlY = getControlY();
    let d = dist(controlX, controlY, bushX, bushY);
    
    if (handActive) { //hand 
      let maxRadius = min(width, height) * 0.4;
      let nearFactor = constrain(1 - d / maxRadius, 0, 1);
      
      if (fingerCount1 >= 3) {
        fireTarget = nearFactor;
      } else {
        fireTarget = 0;
      }
    } else {
      fireTarget = map(d, 350, 0, 0, 1, true);
    }    
    fireIntensity = lerp(fireIntensity, fireTarget, 0.12);
    
//Fire glow

if (fireIntensity > 0.01) {
     let cx = bushX;
     let cy = bushY - height * 0.09;
     
 drawingContext.save();
    let g = drawingContext.createRadialGradient(cx, cy, 0, cx, cy, width * 0.4);
    
    g.addColorStop(0, `rgba(255,140,20,${0.55 * fireIntensity})`);
    g.addColorStop(0.3, `rgba(220,60,5,${0.28 * fireIntensity})`);
    g.addColorStop(0.65, `rgba(120,20,2,${0.09 * fireIntensity})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    drawingContext.fillStyle = g;
    drawingContext.beginPath();
    drawingContext.arc(cx, cy, width * 0.4, 0, TWO_PI);
    drawingContext.fill();

    let g2 = drawingContext.createRadialGradient
    (bushX, bushY + 8, 0, 
    bushX, bushY + 8, width * 0.5
    );
    
    g2.addColorStop(0, `rgba(255,120,10,${0.28 * fireIntensity})`);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    drawingContext.fillStyle = g2;
    drawingContext.fillRect(0, bushY - 40, width, height);
    drawingContext.restore();
  }

//Bush trunk

   fill(55, 30, 12);
   rect(bushX - 12, bushY + 40, 24, 130);

//Bush

  noStroke();
  let layers = [
  { r: 120, yOff:  20, col: color(22, 90, 32) },
  { r: 105, yOff: -18, col: color(20, 80, 30) },
  { r:  90, yOff: -50, col: color(18, 72, 28) },
  { r:  75, yOff: -78, col: color(16, 64, 26) }
];

  for (let layer of layers) {
  fill(layer.col);
  ellipse(bushX, bushY + layer.yOff, layer.r * 2.2, layer.r * 1.6);
  ellipse(bushX - layer.r * 0.9, bushY + layer.yOff + 10, layer.r * 1.6, 
  layer.r * 1.25);
  ellipse(bushX + layer.r * 0.9, bushY + layer.yOff + 10, layer.r * 1.6, 
  layer.r * 1.25);
}
 
//The embers

   if (fireIntensity > 0.1) {
    let n = ceil(fireIntensity * 25);
    for(let i = 0; i < n; i++) {
      embers.push(new Ember(bushX, bushY + 10, fireIntensity));
    }
   }
   
    for (let i = embers.length - 1; i >= 0; i--) {
      embers[i].update();
      embers[i].draw();
      if (embers[i].dead()) embers.splice(i, 1);
    }
 
// flash 

    if (flashAmount > 0) {
      noStroke();
      fill(255, 220, 180, 180 * flashAmount);
      rect(0, 0, width, height);
      flashAmount *= 0.9;
    }
    
    push();
    fill(255);
    textAlign(CENTER);
    textSize(15);
    text(
    handActive
    ? "Move hand to ignite and close to distinguish the Burning Bush"
    : "Hover mouse to ignite and move away to distinguish the Burning Bush", 
    width / 2, 
    height - 20
    );
    pop();
  }
  
// Red Sea - Scene 2

function drawRedSea() {
    background(1, 3, 8);
    drawStars();

//Hand action to open the red sea

if (handActive) {
  let handUp = handNormY < 0.6;
  
if (handUp) {
    let dragAmount =abs(handX - width * 0.5);
    seaGoal = constrain(map(dragAmount, 0, width * 0.18, 0, 1),0, 1);
    } else {
      seaGoal = 0;
    }
   }else if (draggingSea) {
  let dragAmount = abs(mouseX - dragStartX);
  seaGoal = constrain(map(dragAmount, 0, width * 0.18, 0, 1),0, 1);
  } else {
  seaGoal = 0;
}

let prevSeaOpen = seaOpen;
 
let ease = seaGoal < seaOpen ? 0.35 : 0.08; //open and close
    seaOpen = lerp(seaOpen, seaGoal, ease);
    
    if (seaOpen < 0.02 && seaGoal === 0) seaOpen = 0;
    
    if (prevSeaOpen > 0.08 && seaGoal === 0 && seaOpen < prevSeaOpen && 
    !seaClosingSplashDone) {
      for (let i = 0; i < 35; i++) {
     waterDrops.push(new WaterDrop(width * 0.5, height * 0.45));
      }
      ripples.push(new Ripple(width * 0.5, height * 0.72));
      seaClosingSplashDone = true;
    }
    
    if (seaGoal > 0.05) {
      seaClosingSplashDone = false;
    }
    
    let seaY = height * 0.36;
    let shift = seaOpen * width * 0.5;
    let leftEdge = width * 0.5 - shift;
    let rightEdge = width * 0.5 + shift;
    
//Moon

    noStroke();
    fill(245, 240, 220);
    circle(width * 0.78, height * 0.12, 42);
    
     drawingContext.save();
     let mg = drawingContext.createRadialGradient(
    width * 0.78, height * 0.12, 16,
    width * 0.78, height * 0.12, 95
  );
    mg.addColorStop(0, 'rgba(215,225,255,0.16)');
    mg.addColorStop(0.4, 'rgba(185,205,245,0.05)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    drawingContext.fillStyle = mg;
    drawingContext.beginPath();
    drawingContext.arc(width * 0.78, height * 0.12, 95, 0, TWO_PI);
    drawingContext.fill();
    drawingContext.restore();
   
//Water body

    for (let y = seaY; y < height; y += 2) {
    let t = map(y, seaY, height, 0, 1);
    stroke(
      lerp(20, 3, t),
      lerp(65, 18, t),
      lerp(130, 58, t)
      );
    line(0, y, leftEdge, y);
  }
    for (let y = seaY; y < height; y += 2) {
    let t = map(y, seaY, height, 0, 1);
    stroke(lerp(20, 3, t), lerp(65, 18, t), lerp(130, 58, t));
    line(rightEdge, y, width, y);
  }
  
//Waves

  noFill();
  for (let yy = seaY; yy < height; yy += 16) {
    let t = map(yy, seaY, height, 0, 1);
    let alpha = lerp(85, 18, t);

    stroke(110, 165, 235, alpha);
    strokeWeight(1);

//Left side waves
    
    beginShape();
    for (let x = 0; x <= leftEdge; x += 8) {
      let wave =
        sin(x * 0.018 + frameCount * 0.05 + yy * 0.01) * (2 + t * 7) +
        noise(x * 0.008 + frameCount * 0.02, yy * 0.02) * (1.5 + t * 3);
      curveVertex(x, yy + wave);
    }
    endShape();

//Right side waves
    
 beginShape();
    for (let x = rightEdge; x <= width; x += 8) {
      let wave =
        sin(x * 0.018 + frameCount * 0.05 + yy * 0.01) * (2 + t * 7) +
        noise(x * 0.008 + frameCount * 0.02, yy * 0.02) * (1.5 + t * 3);
      curveVertex(x, yy + wave);
    }
    endShape();
  }

//Seabed 

  for (let x = leftEdge; x < rightEdge; x += 2) {
    let n = noise(x * 0.01, frameCount * 0.005) * 25;
    stroke(120 + n, 92 + n * 0.4, 58);
    line(x, seaY, x, height);
  }
  
//Rocks

if (rightEdge - leftEdge > 120) {
  noStroke();
  fill(95, 70, 45, 180);
  let mid = (leftEdge + rightEdge) * 0.5;
  ellipse(mid, height * 0.83, 40, 22);
  ellipse(mid - 70, height * 0.79, 28, 18);
  ellipse(mid + 75, height * 0.81, 34, 20);
}
     
drawingContext.save(); //Moon reflection
  let mr = drawingContext.createLinearGradient(
    width * 0.78 - 20, seaY,
    width * 0.78 + 20, height
  );
  mr.addColorStop(0, 'rgba(220,230,255,0.10)');
  mr.addColorStop(1, 'rgba(0,0,0,0)');
  drawingContext.fillStyle = mr;
  drawingContext.beginPath();
  drawingContext.moveTo(width * 0.75, seaY);
  drawingContext.lineTo(width * 0.81, seaY);
  drawingContext.lineTo(width * 0.80, height);
  drawingContext.lineTo(width * 0.76, height);
  drawingContext.fill();
  drawingContext.restore();

//Splash and ripples

    for (let i = waterDrops.length - 1; i >= 0; i--) {
    waterDrops[i].update();
    waterDrops[i].draw();
    if (waterDrops[i].dead()) waterDrops.splice(i, 1);
  }
   for (let i = ripples.length - 1; i >= 0; i--) {
  ripples[i].update();
  ripples[i].draw();
  if (ripples[i].dead()) ripples.splice(i, 1);
}

    fill(255);
    textAlign(CENTER);
    textSize(15);
    text(
    handActive
    ? "Raise hand and move sideways to part the Red Sea"
    : "Drag mouse sideways to part the Red Sea", 
    width / 2, 
    height - 20
    );
    }
    
//Strike Rock - Scene 3

function drawStrikeRock() {
  background(5, 3, 6);

// Sky 

  for (let y = 0; y < height; y++) {
    let t = y / height;
    stroke(lerp(6, 48, t * t), lerp(2, 20, t * t), lerp(5, 10, t * t));
    line(0, y, width, y);
  }
  noStroke();

// Small sun

  fill(255, 170, 55, 190);
  ellipse(width * 0.65, height * 0.5, 26, 26);

  drawStars();

// Hills

  for (let layer = 0; layer < 3; layer++) {
    let hy = height * (0.38 + layer * 0.07);
    let c = 12 + layer * 9;
    fill(c, c * 0.7, c * 0.5);
    beginShape();
    vertex(0, height);
    for (let xi = 0; xi <= width; xi += width / 60) {
      let n =
        noise(xi * 0.005 + hy * 10, frameCount * 0.0004) * height * 0.05 +
        noise(xi * 0.015 + hy * 5) * height * 0.025;
      vertex(xi, hy - n);
    }
    vertex(width, height);
    endShape(CLOSE);
  }

  let rx = width * 0.5;

//Shadow of the rock

  drawingContext.save();
  let sh = drawingContext.createRadialGradient(
    rx + width * 0.03, height * 0.81, 0,
    rx + width * 0.03, height * 0.81, width * 0.28
  );
  sh.addColorStop(0, "rgba(0,0,0,0.62)");
  sh.addColorStop(1, "rgba(0,0,0,0)");
  drawingContext.fillStyle = sh;
  drawingContext.beginPath();
  ellipse(
    rx + width * 0.03, height * 0.81,
    width * 0.28, height * 0.055
  );
  drawingContext.fill();
  drawingContext.restore();

//Body rock

  noStroke();
  fill(38, 24, 14);  
  drawRockShape(rx, 1.04);
  fill(48, 32, 19);
  drawRockShape(rx, 0.96);
  fill(58, 40, 25);
  drawRockShape(rx, 0.88);
  fill(70, 50, 32);
  drawRockShape(rx, 0.80);
  fill(82, 59, 38);
  drawRockShape(rx, 0.72);

  fill(125, 90, 56, 190);
  beginShape();
  vertex(rx - width * 0.12, height * 0.60);
  bezierVertex(
  rx - width * 0.05, height * 0.54,
  rx + width * 0.05, height * 0.54,
  rx + width * 0.12, height * 0.60
);
  bezierVertex(
  rx + width * 0.06, height * 0.62,
  rx - width * 0.06, height * 0.62,
  rx - width * 0.12, height * 0.60
);
  endShape(CLOSE);

//Strike

  if (punchDetected) {
  const hPos = getHandWorldPos();
  if (hPos && overRock(hPos.x, hPos.y)) {
      for (let i = 0; i < 120; i++) {
        rockDrops.push(new WaterDrop
        (hPos.x + random(-18, 18),
        hPos.y + random(-8, 8)
        ));
      }
      for (let i = 0; i < 3; i++) {
      rockRipples.push(new Ripple(width * 0.5, height * 0.78 + i * 8));
    }
    punchDetected = false; 
  }
  }

//Ripples 
  
  for (let i = rockRipples.length - 1; i >= 0; i--) {
    rockRipples[i].update();
    rockRipples[i].draw();
    if (rockRipples[i].dead()) rockRipples.splice(i, 1);
  }

//Glow 

  if (rockDrops.length > 8) {
  noStroke();
  fill(50, 120,220, 70);
  ellipse(width * 0.5, height * 0.79, width * 0.24, height * 0.045);

  fill(90, 190, 255, 55);
  ellipse(width * 0.5, height * 0.785, width * 0.18, height * 0.03);

  fill(210, 245, 255, 28);
  ellipse(width * 0.5, height * 0.78, width * 0.1, height * 0.015);
}

//Water drops

  drawingContext.save();
  drawingContext.globalCompositeOperation = "lighter";
  for (let i = rockDrops.length - 1; i >= 0; i--) {
    rockDrops[i].update();
    rockDrops[i].draw();
    if (rockDrops[i].dead()) rockDrops.splice(i, 1);
  }
  drawingContext.restore();
  
  fill(255);
  textAlign(CENTER);
  textSize(15);
  text(
  handActive
  ? "Raise an open hand and strike downward over the rock to release water"
  : "Click or strike over the rock to release water", width / 2, height - 20);
}

// Mouse interactions

function mousePressed() {
  if (scene === 0) {
  }

  if (scene === 1 && !handActive) {
    draggingSea = true;
    dragStartX = mouseX;
  }

  if (scene === 2 && overRock(mouseX, mouseY)) {
    for (let i = 0; i < 120; i++) {
      rockDrops.push(new WaterDrop(
      mouseX + random(-18, 18),
      mouseY + random(-8, 8)
      ));
    }
    for (let i = 0; i < 3; i++) {
    rockRipples.push(new Ripple(mouseX, height * 0.78 * 8));
  }
}
}

function mouseDragged() {
  if (scene === 1 && draggingSea && !handActive) {
    let dragAmount = abs(mouseX - dragStartX);
    seaGoal = constrain(map(dragAmount, 0, width * 0.18, 0, 1), 0, 1);
    lastMouseDragFrame = frameCount;
  }
}

function mouseReleased() {
  if (scene === 1) {
    draggingSea = false;
    
    let wasOpen = seaOpen > 0.08;
    seaGoal = 0;
    
    if (wasOpen) {
    for (let i = 0; i < 35; i++) {
      waterDrops.push(new WaterDrop(width * 0.5, height * 0.45));
    }
    ripples.push(new Ripple(width * 0.5, height * 0.72));
  }
 }
}

function overRock(x, y) {
  let rx = width * 0.5;
  let ry = height * 0.64;
  let dx = (x - rx) / (width * 0.16);
  let dy = (y - ry) / (height * 0.11);
  return dx * dx + dy * dy < 1;
 
}

function drawRockShape(rx, s) {
  beginShape();
  vertex(rx - width * 0.23 * s, height * 0.8);
  bezierVertex(
    rx - width * 0.26 * s, height * 0.55,
    rx - width * 0.12 * s, height * 0.40,
    rx - width * 0.04 * s, height * 0.37
  );
  bezierVertex(
    rx,height * 0.34,
    rx + width * 0.04 * s, height * 0.37,
    rx + width * 0.12 * s, height * 0.40
  );
  bezierVertex(
    rx + width * 0.26 * s, height * 0.55,
    rx + width * 0.23 * s, height * 0.8,
    rx + width * 0.23 * s, height * 0.8
  );
  endShape(CLOSE);
}

//UI

function drawUI() {
   
   push();
   
   drawingContext.globalCompositeOperation = "source-over";
   drawingContext.shadowBlur = 0;
   drawingContext.shadowColor = "transparent";
   strokeWeight(0);
   noStroke();
   
   fill(255);
   textFont('Cinzel');
   textStyle(BOLD);
   textSize(15);
   textAlign(LEFT, TOP);
   text("Press  [1] Burning Bush  [2] Red Sea  [3] Strike the Rock  [R] Reset", 20, 30);

 if (scene === 2) {
   text (`Strike cooldown: ${punchCooldown}`, 20, 78);
  }
  pop();
 }
 
 function windowResized() {
   resizeCanvas(windowWidth, windowHeight);
  stars = [];
  for (let i = 0; i < 200; i++) {
   stars.push({
     x: random(width),
     y: random(height * 0.6),
     s: random(0.5, 2.5),
     b: random(100, 255)
   });
  }
 }
 
//Classes

class Ember {
  constructor(x, y, intensity) {
    let spreadX = 140 + 60 * intensity;
    let spreadY = 40;
    
    this.x = x + random(-spreadX, spreadX);
    this.y = y + random(-spreadY, spreadY);
    this.vx = random(-1.2, 1.2);
    this.vy = random(-3.8 - intensity * 2, -1.4 - intensity);
    this.size = random(8, 16) * (0.4 + intensity);
    this.life = 200 + intensity * 80;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.04;
    this.life -= 5;
    this.size *= 0.985;
  }

  draw() {
    if (this.life <= 0) return;
    let a = this.life;

    noStroke();
    // outer flame
    fill(255, 120, 20, a * 0.45);
    ellipse(this.x, this.y, this.size * 3.0, this.size * 3.4);
    // mid flame
    fill(255, 180, 60, a * 0.7);
    ellipse(this.x, this.y, this.size * 2.0, this.size * 2.3);
    // inner spark
    fill(255, 240, 180, a);
    ellipse(this.x, this.y, this.size * 1.0, this.size * 1.0);
  }

  dead() {
    return this.life <= 0 || this.size < 0.8;
  }
}
 
 class WaterDrop {
   constructor(x,y) {
     this.x = x;
     this.y = y;
     this.vx = random(-4.5, 4.5);
     this.vy = random(-13, -5);
     this.size = random(4, 10);
     this.life = 255;
     this.gravity = 0.22;
   }
   
   update() {
     this.x += this.vx;
     this.y += this.vy;
     this.vy += this.gravity;
     this.vy += 0.992;
     this.life -= 3.5;
   }
   
   draw() {
     if (this.life <= 0) return;
     
     noStroke();
     fill(80, 160, 255, this.life * 0.18); //outer
     ellipse(this.x, this.y, this.size * 3.2, this.size * 3.6);
     fill(70, 170, 255, this.life * 0.55);// middle
     ellipse(this.x, this.y, this.size * 1.9, this.size * 2.5);
     fill(210, 245, 255, this.life * 0.95);// brighter
     ellipse(this.x, this.y, this.size * 0.75, this.size * 1.1);
     
   }
   
   dead() {
     return this.life <= 0 || this.y > height + 20; 
   }
 }
 
 class Ripple {
   constructor(x,y) {
     this.x = x;
     this.y = y;
     this.r = 14;
     this.life = 255;
   }
   
   update() {
     this.r +=3.8;
     this.life -= 4;
   }
   
 draw() {
     noFill();
     stroke(120, 210, 255, this.life * 0.65);
     strokeWeight(2.2);
     ellipse(this.x, this.y, this.r * 2.4, this.r * 0.95);
     
     stroke(210, 245, 255, this.life * 0.35);
     strokeWeight(1.2);
     ellipse(this.x, this.y, this.r * 1.5, this.r * 0.55);
   }
   
 dead() {
     return this.life<= 0;
   }
 }
 window.startCameraAndHideIntro = startCameraAndHideIntro;
