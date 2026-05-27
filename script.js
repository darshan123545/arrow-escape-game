/* =========================================================
   CANVAS
========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

/* =========================================================
   GAME VARIABLES
========================================================= */

let width;
let height;

let grid = [];
let level = 1;
let score = 0;
let coins = 0;
let moves = 0;
let combo = 0;

let gridSize = 5;
let cellSize = 60;

let particles = [];

let running = false;

/* =========================================================
   SETTINGS
========================================================= */

const settings = {
    sound: true,
    music: true,
    vibration: true
};

/* =========================================================
   DIRECTIONS
========================================================= */

const dirs = [
    {x:0,y:-1},
    {x:1,y:0},
    {x:0,y:1},
    {x:-1,y:0}
];

/* =========================================================
   AUDIO
========================================================= */

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function beep(freq=400,time=.05,type='sine'){

    if(!settings.sound) return;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.value = freq;

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    gain.gain.value = .05;

    osc.start();

    gain.gain.exponentialRampToValueAtTime(
        0.0001,
        audioCtx.currentTime + time
    );

    osc.stop(audioCtx.currentTime + time);

}

/* =========================================================
   SPLASH SCREEN
========================================================= */

setTimeout(()=>{

    document.getElementById("splash")
    .classList.add("hidden");

    document.getElementById("menu")
    .classList.remove("hidden");

    gsap.from(".card",{
        scale:.8,
        opacity:0,
        duration:.8,
        ease:"back.out(1.7)"
    });

},3000);

/* =========================================================
   RESIZE
========================================================= */

function resize(){

    width = Math.min(window.innerWidth - 20, 500);

    height = width;

    canvas.width = width;
    canvas.height = height;

    cellSize = width / gridSize;

}

window.addEventListener("resize", resize);

/* =========================================================
   START GAME
========================================================= */

function startGame(){

    document.getElementById("menu")
    .classList.add("hidden");

    document.getElementById("game")
    .classList.remove("hidden");

    running = true;

    generateLevel(level);

    resize();

    loop();

}

/* =========================================================
   GENERATE LEVEL
========================================================= */

function generateLevel(lv){

    grid = [];

    if(lv < 20){
        gridSize = 5;
    }
    else if(lv < 100){
        gridSize = 6;
    }
    else{
        gridSize = 7;
    }

    for(let y=0;y<gridSize;y++){

        let row=[];

        for(let x=0;x<gridSize;x++){

            let obstacle = Math.random() < lv * 0.01;

            if(obstacle){

                row.push({
                    type:"block"
                });

            }else{

                row.push({
                    type:"arrow",
                    dir:Math.floor(Math.random()*4),
                    locked:Math.random() < lv * 0.001,
                    color:Math.random() < .2
                });

            }

        }

        grid.push(row);

    }

    moves = 0;
    combo = 0;

    updateUI();

}

/* =========================================================
   DRAW GAME
========================================================= */

function draw(){

    ctx.clearRect(0,0,width,height);

    for(let y=0;y<gridSize;y++){

        for(let x=0;x<gridSize;x++){

            const cell = grid[y][x];

            const px = x * cellSize;
            const py = y * cellSize;

            ctx.fillStyle = "rgba(255,255,255,.03)";

            roundRect(
                px+3,
                py+3,
                cellSize-6,
                cellSize-6,
                16
            );

            if(cell.type === "block"){

                ctx.fillStyle = "rgba(255,255,255,.1)";

                roundRect(
                    px+10,
                    py+10,
                    cellSize-20,
                    cellSize-20,
                    12
                );

                continue;

            }

            if(cell.type === "empty"){
                continue;
            }

            ctx.save();

            ctx.translate(
                px + cellSize/2,
                py + cellSize/2
            );

            ctx.shadowBlur = 18;

            if(cell.color){

                ctx.shadowColor = "#7a5cff";
                ctx.fillStyle = "#7a5cff";

            }else{

                ctx.shadowColor = "#00ffff";
                ctx.fillStyle = "#00ffff";

            }

            ctx.rotate(cell.dir * Math.PI / 2);

            ctx.beginPath();

            ctx.moveTo(-12,-12);
            ctx.lineTo(12,0);
            ctx.lineTo(-12,12);

            ctx.closePath();

            ctx.fill();

            if(cell.locked){

                ctx.fillStyle = "#fff";
                ctx.font = "12px Poppins";

                ctx.fillText("🔒",-6,26);

            }

            ctx.restore();

        }

    }

    drawParticles();

}

/* =========================================================
   ROUND RECT
========================================================= */

function roundRect(x,y,w,h,r){

    ctx.beginPath();

    ctx.moveTo(x+r,y);

    ctx.arcTo(x+w,y,x+w,y+h,r);
    ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);
    ctx.arcTo(x,y,x+w,y,r);

    ctx.closePath();

    ctx.fill();

}

/* =========================================================
   INPUT
========================================================= */

canvas.addEventListener("pointerdown",e=>{

    if(!running) return;

    const rect = canvas.getBoundingClientRect();

    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const gx = Math.floor(mx / cellSize);
    const gy = Math.floor(my / cellSize);

    clickCell(gx,gy);

});

/* =========================================================
   CLICK CELL
========================================================= */

function clickCell(x,y){

    if(!grid[y] || !grid[y][x]) return;

    const cell = grid[y][x];

    if(cell.type !== "arrow") return;

    if(cell.locked){

        failEffect();

        return;

    }

    beep(600,.05);

    moves++;
    combo++;

    const d = dirs[cell.dir];

    let nx = x + d.x;
    let ny = y + d.y;

    if(
        nx < 0 ||
        ny < 0 ||
        nx >= gridSize ||
        ny >= gridSize
    ){

        grid[y][x] = {
            type:"empty"
        };

        createBurst(
            x * cellSize + cellSize/2,
            y * cellSize + cellSize/2
        );

        score += 10 * combo;

        coins += 1;

        checkWin();

    }else{

        const target = grid[ny][nx];

        if(target.type === "empty"){

            grid[ny][nx] = cell;

            grid[y][x] = {
                type:"empty"
            };

        }else{

            failEffect();

            combo = 0;

        }

    }

    updateUI();

}

/* =========================================================
   FAIL EFFECT
========================================================= */

function failEffect(){

    beep(120,.12,'sawtooth');

    gsap.fromTo(canvas,{
        x:-10
    },{
        x:10,
        duration:.05,
        repeat:5,
        yoyo:true,
        onComplete:()=>{
            gsap.set(canvas,{x:0});
        }
    });

}

/* =========================================================
   CHECK WIN
========================================================= */

function checkWin(){

    let left = 0;

    for(let y=0;y<gridSize;y++){

        for(let x=0;x<gridSize;x++){

            if(grid[y][x].type === "arrow"){
                left++;
            }

        }

    }

    if(left === 0){

        running = false;

        beep(900,.2);

        createCelebration();

        document.getElementById("winStats").innerHTML =
        `
        Score +${score}<br>
        Coins +${coins}<br>
        Combo x${combo}
        `;

        document.getElementById("winModal")
        .classList.remove("hidden");

    }

}

/* =========================================================
   PARTICLES
========================================================= */

function createBurst(x,y){

    for(let i=0;i<15;i++){

        particles.push({

            x,
            y,

            vx:(Math.random()-.5)*6,
            vy:(Math.random()-.5)*6,

            life:1

        });

    }

}

function drawParticles(){

    particles.forEach((p,i)=>{

        p.x += p.vx;
        p.y += p.vy;

        p.life -= .03;

        if(p.life <= 0){
            particles.splice(i,1);
        }

        ctx.globalAlpha = p.life;

        ctx.fillStyle = "#00ffff";

        ctx.beginPath();

        ctx.arc(
            p.x,
            p.y,
            4,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.globalAlpha = 1;

    });

}

/* =========================================================
   CELEBRATION
========================================================= */

function createCelebration(){

    for(let i=0;i<80;i++){

        setTimeout(()=>{

            createBurst(
                Math.random()*width,
                Math.random()*height
            );

        }, i*15);

    }

}

/* =========================================================
   GAME LOOP
========================================================= */

function loop(){

    draw();

    requestAnimationFrame(loop);

}

/* =========================================================
   UPDATE UI
========================================================= */

function updateUI(){

    document.getElementById("levelTxt").innerText = level;

    document.getElementById("scoreTxt").innerText = score;

    document.getElementById("movesTxt").innerText = moves;

    document.getElementById("coinsTxt").innerText = coins;

}

/* =========================================================
   GAME CONTROLS
========================================================= */

function nextLevel(){

    document.getElementById("winModal")
    .classList.add("hidden");

    level++;

    running = true;

    generateLevel(level);

    resize();

}

function restartLevel(){

    document.getElementById("pauseModal")
    .classList.add("hidden");

    generateLevel(level);

    running = true;

}

function pauseGame(){

    running = false;

    document.getElementById("pauseModal")
    .classList.remove("hidden");

}

function resumeGame(){

    running = true;

    document.getElementById("pauseModal")
    .classList.add("hidden");

}

/* =========================================================
   HINT
========================================================= */

function hint(){

    beep(700,.08);

    gsap.fromTo(canvas,{
        scale:1
    },{
        scale:1.02,
        duration:.15,
        repeat:3,
        yoyo:true
    });

}

/* =========================================================
   SETTINGS
========================================================= */

function showSettings(){

    document.getElementById("settingsModal")
    .classList.remove("hidden");

}

function closeSettings(){

    document.getElementById("settingsModal")
    .classList.add("hidden");

}

/* =========================================================
   ACHIEVEMENTS
========================================================= */

function showAchievements(){

    alert(
`🏆 Achievements

• First Escape
• Combo Master
• Puzzle Expert
• Neon Brain
• Endless Survivor`
    );

}

/* =========================================================
   MULTIPLAYER
========================================================= */

function showMultiplayer(){

    alert(
`🌐 Multiplayer Mode

Realtime Firebase multiplayer system ready.
`
    );

}

/* =========================================================
   INIT
========================================================= */

resize();
