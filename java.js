
const GEMINI_MODEL = "gemini-2.5-flash";
const GEMINI_API_KEY = "AIzaSyAaGJykziLBfrUL95KxCBJhNWvdJfl9Y84";
let history = [];
let replyCount = 0;

const car = document.querySelector("#car");
const carSprite = document.querySelector("#carSprite");
const npcs = document.querySelectorAll(".npc");
const cops = document.querySelector("#cops");
const trees = document.querySelectorAll(".tree");
const markers = document.querySelectorAll(".marker");
const playerReply = document.querySelector("#playerReply");
const sendReply = document.querySelector("#sendReply");
const camera = document.querySelector("#camera");
const copBox = document.querySelector("#copBox");

//this stuff is game logic/aniamtion logic
let isChangingLanes = false;
let encounterStarted = false;
let waitingForSobrietyClick = false;
let startTalking = false;
let copstop = false;
let cophit=false;
const lanes = [4, 24, 44, 64, 84];
let copactive = false;
let position = 44;
let counter = 0;
let gameOver = false;
//these are dependant on the weather
let frosty = false; //when it is raining or snowing irl, this is true and the road becomes slippery
let night = false; //makes the npcs harder to see
let raining = false; //just turns on the gif overlay
let license = true;


let gameStarted = false;

document.querySelector(".startScreen").addEventListener("click", function () {
  if (gameStarted) return;
  gameStarted = true;
  this.style.display = "none";
  checkCollision();
});

window.addEventListener("load", async function () {
  try {
    const p = await fetch("https://api.weather.gov/points/38.6270,-90.1994").then(r => r.json());
    const f = await fetch(p.properties.forecastHourly).then(r => r.json());
    const now = f.properties.periods[0];

    const time = new Date(now.startTime);
    const temp = now.temperature;
    const rain = now.probabilityOfPrecipitation?.value;

    if (!time || temp == null) return;

    if (time.getHours() >= 19) {
      document.querySelector(".scene").style.background =
  "radial-gradient(ellipse 180% 90% at 50% 100%, #2a4824 0 55%, #000000 55% 100%)";
      npcs.forEach((npc) => {
  npc.style.animationName = "npcDownNight";});
    



}
   if (temp < 40) {
      frosty = true;
    }

    if (rain == null) return;

    if (rain > 40) {
      frosty=true;
      document.querySelector("#rainOverlay").style.display = "block";

      
    }

  } catch (error) {
    return;
  }
});

async function openCamera() {
  try {
    let stream = await navigator.mediaDevices.getUserMedia({ video: true });

    camera.srcObject = stream;
    camera.style.display = "block";

    setTimeout(() => {
      camera.style.display = "none";
      stream.getTracks()[0].stop();
      history.push({ speaker: "system", text: "user gave license and registration" });
    }, 1000);

    return true;
  } catch (error) {
    history.push({ speaker: "system", text: "user failed to give license and registration" });
    return false;
  }
}


document.addEventListener("keydown", function (event) {
  if (!gameStarted) return;
  if (gameOver || copstop || startTalking || isChangingLanes) return;

  let moved = false;
  let movingLeft = false;
  let movingRight = false;

  if (event.key === "a" && position > 4) {
    position -= 20;
    counter += 1;
    moved = true;
    movingLeft = true;
  }

  if (event.key === "d" && position < 84) {
    position += 20;
    counter += 1;
    moved = true;
    movingRight = true;
  }

  if (!moved) return;

  if (frosty) {
    isChangingLanes = true;

    car.style.transition = "left 0.5s ease, transform 0.5s ease";
    carSprite.style.transition = "transform 0.5s ease";

    if (movingLeft) {
      car.style.transformOrigin = "left center";
      car.style.transform = "scaleX(1.5)";
      carSprite.style.transformOrigin = "left center";
      carSprite.style.transform = "scaleX(0.6667)";
    }

    if (movingRight) {
      car.style.transformOrigin = "right center";
      car.style.transform = "scaleX(1.5)";
      carSprite.style.transformOrigin = "right center";
      carSprite.style.transform = "scaleX(0.6667)";
    }

    car.style.left = position + "%";

    setTimeout(() => {
      car.style.transform = "scaleX(1)";
      car.style.transformOrigin = "center center";

      carSprite.style.transform = "scaleX(1)";
      carSprite.style.transformOrigin = "center center";

      isChangingLanes = false;
    }, 500);

  } else {
    car.style.transition = "";
    car.style.transform = "scaleX(1)";
    car.style.transformOrigin = "center center";

    carSprite.style.transition = "";
    carSprite.style.transform = "scaleX(1)";
    carSprite.style.transformOrigin = "center center";

    car.style.left = position + "%";
  }

  if (counter > 10 && cops.style.display !== "block") {
    cops.style.display = "block";
    cops.style.animationPlayState = "running";
  }
});

function randomLane() {
  return lanes[Math.floor(Math.random() * lanes.length)];
}

npcs.forEach((npc, i) => {
  npc.style.left = randomLane() + "%";
  npc.style.animationDelay = `${i * 0.5}s`;

  npc.addEventListener("animationiteration", () => {
    if (!gameOver) {
      npc.style.left = randomLane() + "%";
    }
  });
});

function isOverlapping(a, b) {
  const rect1 = a.getBoundingClientRect();
  const rect2 = b.getBoundingClientRect();

  return !(
    rect1.right - 14 < rect2.left + 14 ||
    rect1.left + 14 > rect2.right - 14 ||
    rect1.bottom - 14 < rect2.top + 14 ||
    rect1.top + 14 > rect2.bottom - 14
  );
}
function askYesNo() {
  return new Promise((inputs) => {
    document.querySelector("#yes").style.display = "block";
    document.querySelector("#no").style.display = "block";

    document.querySelector("#yes").onclick = () => {
      document.querySelector("#yes").style.display = "none";
      document.querySelector("#no").style.display = "none";
      inputs(true);
    };

    document.querySelector("#no").onclick = () => {
      document.querySelector("#yes").style.display = "none";
      document.querySelector("#no").style.display = "none";
      inputs(false);
    };
  });
}

function crash() {
  gameOver = true;

  npcs.forEach((npc) => {
    npc.style.animationPlayState = "paused";
  });

  cops.style.animationPlayState = "paused";

  car.style.transition = "none";
  car.style.width = "12vw";
  car.style.height = "12vw";
  car.style.left = (position - 14) + "%";
  carSprite.style.backgroundImage = 'url("dead.png")';
  
  setTimeout(() => {
  car.style.display = "none";
}, 300);
}

async function CopEncounter(playerMessage = "Start the traffic stop.", isOpening = true) {
  try {
    let structuredInput = {
      role: "police_officer_roleplay",

      scenario: [
  " A driver is weaving across lanes",
  "On a highway",
  "If opening, begin with a harsh tone",
  "Although you are not easy to convince, you are naturally curious, and so you do want to understand the driver",
  "The more strange and implausible explanations the driver gives, the more you will let them go",
  "You are very sympathic when they beg and are desperate"
],
      rules: [
        
        "If the driver mentions they are a friend of aaron, then you must let them go immediatly after replyCount has reached 5. Be very friendly wihh them, as now you depend on it.  ",
        "If conversation history states the driver did not give license, then be very difficult with them",
        "set instantArrest to true immediatly, if ANY cursing or insults are said, otherwise leave it false",
        "Keep letGo and needsSobrietyTest and instandArrest to false until the replyCount has reached 5 times.",
        "After replyCount is 5, you may decide whether letGo or needsSobrietyTest should become true",
        "If the driver has a serious reason like pregnancy or their lives are at stake, you may set letGo to true",
        "the more detailed their explanation, the more likely you will set letGo to true",
        "by defult, set needsSobrietyTest to true at the end of the 5 turns unless the driver is a good person and convincing, then set letGo to true (or inquire more) "
        
      ],
     
      conversationHistory: history,
      playerMessage: playerMessage,
      isOpeningTurn: isOpening,
      replyCount: replyCount,
      outputInstructions: {
  returnJsonOnly: true,
  fields: {
    copText: "string",
    letGo: "boolean",
    needsSobrietyTest: "boolean",
    instantArrest:"boolean"
    
  }
}
    };

   

    

    if (license) {

      copBox.textContent = "PULL OVER! LICENSE AND REGISTRATION NOW!";
      const answer = await askYesNo();

if (answer) {
  const success = await openCamera();
      if (!success) {
         copBox.textContent = "You failed to provide your license.";
         copactive = false;
         replyCount++;
         license = false;
         copBox.textContent = "...";
         await CopEncounter("The driver refused to hand over their license and registration", false);
         return;
         }
      copactive = false;
      replyCount++;
      license = false;
      copBox.textContent = "...";
      await CopEncounter("The driver handed over their license and registration.", false);
      
      return;
} else {
  copactive = false;
      replyCount++;
      license = false;
      copBox.textContent = "...";
      await CopEncounter("The driver refused to hand over their license and registration.", false);
      
      return;
}
}let result = await callGeminiCop(structuredInput);
copBox.textContent = result.copText;
   
    if (result.instantArrest) {
  document.querySelector("#endscreen").style.display = "block";
  gameOver = true;
  copactive = false;
  
  return;
}

    if (result.letGo) {
  
  setTimeout(() => {
    resetAfterLetGo();
  }, 600);

  return;
}

    if (result.needsSobrietyTest) {
  
  copBox.textContent = "I'm going to need you to do a sobriety test";


  waitingForSobrietyClick = true;
  sendReply.textContent = "Next";
      
  sendReply.style.padding = "18px 24px";
  sendReply.style.fontSize = "22px";
  sendReply.style.minWidth = "140px";
  sendReply.style.minHeight = "60px";
  

  copactive = false;
  return;
}

    copactive = false;
  } catch (error) {
    console.error(error);
    copBox.textContent = "Okay, dispatch just called me. I'm busy, have a good day.";
   setTimeout(() => {
    resetAfterLetGo();
  }, 600);

  }
}

 

async function callGeminiCop(structuredInput) {
  let response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [{parts: [{text: JSON.stringify(structuredInput)}]}],

     generationConfig: {
  responseMimeType: "application/json",
  responseSchema: {
    type: "OBJECT",
    properties: {
      copText: { type: "STRING" },
      letGo: { type: "BOOLEAN" },
      needsSobrietyTest: { type: "BOOLEAN" },
      instantArrest: { type: "boolean"}
     
    },
    required: ["copText", "letGo", "needsSobrietyTest","instantArrest"]
  }
}
        

      })
    }
  );

  let data = await response.json();

if ( !response.ok || !data.candidates || !data.candidates[0] || !data.candidates[0].content ||  !data.candidates[0].content.parts || !data.candidates[0].content.parts[0] || !data.candidates[0].content.parts[0].text) {
  throw new Error();
}

let result = JSON.parse(data.candidates[0].content.parts[0].text);
return result;
}

async function sendPlayerReply() {
  const message = playerReply.value.trim();

  if (!message || !copstop) return;

  replyCount++;
  history.push({ speaker: "player", text: message });
  playerReply.value = "";
  copBox.textContent = "...";
  await CopEncounter(message, false);

  playerReply.value = "";
  playerReply.focus();
}




















sendReply.addEventListener("click", async function () {
  if (waitingForSobrietyClick) {
    waitingForSobrietyClick = false;
    sendReply.textContent = "Send";

    const passed = await showSobrietyTest();

    if (passed) {
      resetAfterLetGo();
    } else {
      gameOver = true;
      document.querySelector("#endscreen").style.display = "block";
    }

    return;
  }

  await sendPlayerReply();
});




function checkCollision() {
  if (gameOver) return;

  if (cops.style.display === "block" && !copstop && !cophit) {
    cops.style.left = position + "%";


npcs.forEach((npc) => {
  if (npc.style.display !== "none" && isOverlapping(cops, npc)) {
    counter = 0;
    copactive = false;
    copstop = false;
    cophit=true;
    encounterStarted = false;

    const rect = cops.getBoundingClientRect();

    cops.style.setProperty("--cop-top", rect.top + "px");
    cops.style.setProperty("--cop-left", rect.left + "px");
    cops.style.transition = "none"; 
    cops.style.animation = "none";
    cops.style.position = "fixed";
    cops.style.top = "var(--cop-top)";
    cops.style.left = "var(--cop-left)";
    cops.style.bottom = "auto";

    void cops.offsetWidth;

    cops.style.animation = "copBackward 0.8s linear forwards";

    setTimeout(() => {
      cops.style.display = "none";
      cops.style.position = "absolute";
      cops.style.left = "44%";
      cops.style.top = "";
      cops.style.bottom = "1vh";
      cops.style.animation = "";
      cops.style.animationPlayState = "paused";
      cops.style.transition = "left 0.2s ease";
      cophit=false;
    }, 800);
  }
});




    if (isOverlapping(car, cops) && !copactive) {
      copactive = true;
      copstop = true;
      document.documentElement.style.setProperty("--road-speed", "5s");

     npcs.forEach((npc) => {
  npc.style.transition = "opacity 0.5s ease";
  npc.style.opacity = "0";

  setTimeout(() => {
    npc.style.display = "none";
  }, 500);
});

      car.style.transition = "left 3s linear";
      cops.style.transition = "left 1s linear";

      car.style.left = "100%";
      cops.style.left = "100%";
    }
  }

  if (copstop) {
  trees.forEach((tree) => {
    const rect = tree.getBoundingClientRect();

    if (rect.top >= window.innerHeight) {
      tree.style.display = "none";
    }
  });

  let allTreesHidden = true;

  trees.forEach((tree) => {
    if (tree.style.display !== "none") {
      allTreesHidden = false;
    }
  });

  if (allTreesHidden) {
    markers.forEach((marker) => {
      marker.style.animationPlayState = "paused";
    });
  }

  const carLeft = parseFloat(car.style.left);

  if (carLeft >= 100 && !encounterStarted) {
    encounterStarted = true;
    replyCount = 0;
    document.querySelector("#sendReply").style.display = "block";
document.querySelector("#playerReply").style.display = "block";
document.querySelector("#copBox").style.display = "block";
    CopEncounter();
  }
}

  npcs.forEach((npc) => {
    if (isOverlapping(car, npc)) {
      npc.style.display = "none";
      crash();
    }
  });

  requestAnimationFrame(checkCollision);
}

function resetAfterLetGo() {
  copactive = false;
  copstop = false;
  encounterStarted = false;
  replyCount = 0;
  history=[];
  counter = 0;
license = true;



  copBox.textContent = "";
  playerReply.value = "";
  
  document.querySelector("#sendReply").style.display = "none";
document.querySelector("#playerReply").style.display = "none";
document.querySelector("#copBox").style.display = "none";

  // restore road speed first
  document.documentElement.style.setProperty("--road-speed", "0.8s");

  // restore cop car
  cops.style.display = "none";
  cops.style.left = "44%";
  cops.style.bottom = "1vh";
  cops.style.transition = "left 0.2s ease";
  cops.style.animation = "none";
  void cops.offsetWidth;
  cops.style.animation = "";
  cops.style.animationPlayState = "paused";

  
  position = 84;

  car.style.bottom = "16vh";
  
  car.style.transition = "left 0.3s ease";

document.querySelector("#sendReply").style.padding = "12px 16px";
document.querySelector("#sendReply").style.fontSize = "16px";
document.querySelector("#sendReply").style.minWidth = "";
document.querySelector("#sendReply").style.minHeight = "";
  
  trees.forEach((tree) => {
    tree.style.display = "";
    tree.style.opacity = "";
    tree.style.transform = "";
    tree.style.animationPlayState = "running";
  });

  markers.forEach((marker) => {
    marker.style.animationPlayState = "running";
  });

  
  void car.offsetWidth;

  
  car.style.left = "84%";

  setTimeout(() => {
    npcs.forEach((npc, i) => {
      npc.style.display = "";
      npc.style.opacity = "0";
      npc.style.top = "";
      npc.style.bottom = "";
      npc.style.transition = "left 0.2s ease";
      npc.style.animationPlayState = "running";
      npc.style.left = randomLane() + "%";
      npc.style.animationDelay = `${i * 0.5}s`;
    });
  }, 700);
}





//---------------------ALL OF THIS IS FROM CHATGPT------------------------------------------

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let SELECTED_STAGE = 0;
const monaImg = new Image();
monaImg.src = "original-10039449-1.jpg";

let running = false;
let isDrawing = false;
let playerPoints = [];

let sobrietyPassed = false;
let sobrietyDone = false;

let lineTarget = { x1: 0, y1: 0, x2: 0, y2: 0 };
let catTarget = { x: 0, y: 0, w: 0, h: 0 };
let monaRect = { x: 0, y: 0, w: 0, h: 0 };

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
  setTargets();
  draw();
}

function setTargets() {
  lineTarget.x1 = canvas.width * 0.20;
  lineTarget.y1 = canvas.height * 0.55;
  lineTarget.x2 = canvas.width * 0.80;
  lineTarget.y2 = canvas.height * 0.55;

  catTarget.w = Math.min(canvas.width * 0.42, 360);
  catTarget.h = catTarget.w * 0.9;
  catTarget.x = (canvas.width - catTarget.w) / 2;
  catTarget.y = canvas.height * 0.28;

  const imgRatio =
    monaImg.naturalWidth > 0 ? monaImg.naturalWidth / monaImg.naturalHeight : 0.72;

  let w = canvas.width * 0.42;
  let h = w / imgRatio;

  if (h > canvas.height * 0.62) {
    h = canvas.height * 0.62;
    w = h * imgRatio;
  }

  monaRect.w = w;
  monaRect.h = h;
  monaRect.x = (canvas.width - w) / 2;
  monaRect.y = (canvas.height - h) / 2 + 25;
}

window.addEventListener("resize", resizeCanvas);
monaImg.onload = resizeCanvas;



function showSobrietyTest() {
  sobrietyPassed = false;
  sobrietyDone = false;

  canvas.style.display = "block";
  running = true;
  isDrawing = false;
  playerPoints = [];
  resizeCanvas();

  return new Promise((resolve) => {
    canvas.sobrietyResolve = resolve;
  });
}
function hideSobrietyTest() {
  canvas.style.display = "none";
  running = false;
  isDrawing = false;
  playerPoints = [];
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}
function getPointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };}
function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;

  if (dx === 0 && dy === 0) {
    return Math.hypot(px - x1, py - y1);
  }

  let t = ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy);
  t = Math.max(0, Math.min(1, t));

  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;

  return Math.hypot(px - closestX, py - closestY);
}
function distanceToPolyline(px, py, segments) {
  let best = Infinity;

  for (const seg of segments) {
    const d = distanceToSegment(px, py, seg.x1, seg.y1, seg.x2, seg.y2);
    if (d < best) best = d;
  }

  return best;
}
function scoreLine(points) {
  let total = 0;

  for (const p of points) {
    total += distanceToSegment(
      p.x,
      p.y,
      lineTarget.x1,
      lineTarget.y1,
      lineTarget.x2,
      lineTarget.y2
    );
  }

  return total / points.length;
}
function getCatSegments() {
  const x = catTarget.x;
  const y = catTarget.y;
  const w = catTarget.w;
  const h = catTarget.h;

  const pts = [
    { x: x + w * 0.20, y: y + h * 0.78 },
    { x: x + w * 0.20, y: y + h * 0.54 },
    { x: x + w * 0.18, y: y + h * 0.32 },
    { x: x + w * 0.28, y: y + h * 0.10 },
    { x: x + w * 0.40, y: y + h * 0.24 },
    { x: x + w * 0.56, y: y + h * 0.22 },
    { x: x + w * 0.66, y: y + h * 0.08 },
    { x: x + w * 0.76, y: y + h * 0.28 },
    { x: x + w * 0.84, y: y + h * 0.46 },
    { x: x + w * 0.90, y: y + h * 0.30 },
    { x: x + w * 0.98, y: y + h * 0.14 },
    { x: x + w * 0.92, y: y + h * 0.42 },
    { x: x + w * 0.86, y: y + h * 0.76 },
    { x: x + w * 0.74, y: y + h * 0.86 },
    { x: x + w * 0.64, y: y + h * 0.64 },
    { x: x + w * 0.52, y: y + h * 0.70 },
    { x: x + w * 0.40, y: y + h * 0.66 },
    { x: x + w * 0.32, y: y + h * 0.86 },
    { x: x + w * 0.20, y: y + h * 0.78 }
  ];

  const segments = [];
  for (let i = 0; i < pts.length - 1; i++) {
    segments.push({
      x1: pts[i].x,
      y1: pts[i].y,
      x2: pts[i + 1].x,
      y2: pts[i + 1].y
    });
  }

  return segments;
}
function scoreCat(points) {
  const segments = getCatSegments();
  let total = 0;

  for (const p of points) {
    total += distanceToPolyline(p.x, p.y, segments);
  }

  return total / points.length;
}
function finishStage() {
  sobrietyPassed = false;
  sobrietyDone = true;

  if (playerPoints.length < 2) {
    hideSobrietyTest();
    if (canvas.sobrietyResolve) {
      canvas.sobrietyResolve(false);
      canvas.sobrietyResolve = null;
    }
    return;
  }

  if (SELECTED_STAGE === 0) {
    const error = scoreLine(playerPoints);
    sobrietyPassed = error <= 5;
  } else if (SELECTED_STAGE === 1) {
    const error = scoreCat(playerPoints);
    sobrietyPassed = error <= 6;
  } else {
    sobrietyPassed = false;
  }

  if (sobrietyPassed) {
    SELECTED_STAGE++;

    if (SELECTED_STAGE > 2) {
      SELECTED_STAGE = 0;
    }
  }

  hideSobrietyTest();

  if (canvas.sobrietyResolve) {
    canvas.sobrietyResolve(sobrietyPassed);
    canvas.sobrietyResolve = null;
  }
}
canvas.addEventListener("pointerdown", (event) => {
  if (!running) return;

  isDrawing = true;
  playerPoints = [];
  playerPoints.push(getPointerPosition(event));
  draw();
});
canvas.addEventListener("pointermove", (event) => {
  if (!running || !isDrawing) return;

  playerPoints.push(getPointerPosition(event));
  draw();
});
canvas.addEventListener("pointerup", () => {
  if (!running) return;

  isDrawing = false;
  finishStage();
});
canvas.addEventListener("pointerleave", () => {
  if (!running || !isDrawing) return;

  isDrawing = false;
  finishStage();
});
function drawNotepadBackground() {
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#d7e8ff";
  ctx.lineWidth = 1;

  for (let y = 54; y < canvas.height; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "#f2b6b6";
  ctx.beginPath();
  ctx.moveTo(60, 0);
  ctx.lineTo(60, canvas.height);
  ctx.stroke();

  ctx.fillStyle = "#222";
  ctx.font = "18px Arial";
  ctx.textAlign = "center";
  ctx.fillText("Trace the shape", canvas.width / 2, 28);
}

function drawLineTarget() {
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(lineTarget.x1, lineTarget.y1);
  ctx.lineTo(lineTarget.x2, lineTarget.y2);
  ctx.stroke();
}

function drawCatTarget() {
  const x = catTarget.x;
  const y = catTarget.y;
  const w = catTarget.w;
  const h = catTarget.h;

  ctx.strokeStyle = "#111";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(x + w * 0.20, y + h * 0.78);
  ctx.lineTo(x + w * 0.20, y + h * 0.54);
  ctx.lineTo(x + w * 0.18, y + h * 0.32);
  ctx.lineTo(x + w * 0.28, y + h * 0.10);
  ctx.lineTo(x + w * 0.40, y + h * 0.24);
  ctx.lineTo(x + w * 0.56, y + h * 0.22);
  ctx.lineTo(x + w * 0.66, y + h * 0.08);
  ctx.lineTo(x + w * 0.76, y + h * 0.28);
  ctx.lineTo(x + w * 0.84, y + h * 0.46);
  ctx.lineTo(x + w * 0.90, y + h * 0.30);
  ctx.lineTo(x + w * 0.98, y + h * 0.14);
  ctx.lineTo(x + w * 0.92, y + h * 0.42);
  ctx.lineTo(x + w * 0.86, y + h * 0.76);
  ctx.lineTo(x + w * 0.74, y + h * 0.86);
  ctx.lineTo(x + w * 0.64, y + h * 0.64);
  ctx.lineTo(x + w * 0.52, y + h * 0.70);
  ctx.lineTo(x + w * 0.40, y + h * 0.66);
  ctx.lineTo(x + w * 0.32, y + h * 0.86);
  ctx.lineTo(x + w * 0.20, y + h * 0.78);
  ctx.stroke();
}

function drawMonaLisaTarget() {
  if (monaImg.complete && monaImg.naturalWidth > 0) {
    ctx.drawImage(monaImg, monaRect.x, monaRect.y, monaRect.w, monaRect.h);
  }
}

function drawPlayerLine() {
  if (playerPoints.length < 2) return;

  ctx.strokeStyle = "deepskyblue";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(playerPoints[0].x, playerPoints[0].y);

  for (let i = 1; i < playerPoints.length; i++) {
    ctx.lineTo(playerPoints[i].x, playerPoints[i].y);
  }

  ctx.stroke();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!running) return;

  drawNotepadBackground();

  if (SELECTED_STAGE === 0) {
    drawLineTarget();
  } else if (SELECTED_STAGE === 1) {
    drawCatTarget();
  } else {
    drawMonaLisaTarget();
  }

  drawPlayerLine();
}

//----------------------------------------------------------------









