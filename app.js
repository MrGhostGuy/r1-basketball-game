// R1 Basketball Game - app.js
// A 2D basketball game for the Rabbit R1 device
// Controls: Scroll wheel = adjust power, Side button = launch ball

// === Canvas Setup ===
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const W = 240;
const H = 282;

// === Check if running on R1 ===
const isR1 = typeof PluginMessageHandler !== 'undefined';

// === Game State ===
let gameState = 'title'; // aiming, flying, scored, missed
let score = 0;
let attempts = 0;

// === Ball Properties ===
let ball = {
    x: 120,
    y: 250,
    radius: 8,
    vx: 0,
    vy: 0,
    gravity: 0.3,
    bounceFactor: 0.65,
    friction: 0.98,
    color: '#FF6B00',
    stripeColor: '#CC4400'
};

// === Launch Properties ===
let launch = {
    power: 50,
    minPower: 10,
    maxPower: 100,
    angle: -60,
    minAngle: -85,
    maxAngle: -20
};

// === Cup/Basket Properties ===
let cup = {
    x: 160,
    y: 80,
    width: 40,
    height: 30,
    rimWidth: 44,
    rimHeight: 4,
    color: '#FF0000',
    rimColor: '#FF4444',
    netColor: '#FFFFFF'
};

// === Ball starting position ===
let ballStart = { x: 30, y: 250 };

// === Timer for cup relocation ===
let cupTimer = 0;
let cupRelocateInterval = 500; // frames (~8 seconds at 60fps)


// === Title Screen ===
function drawTitleScreen() {
    ctx.fillStyle = '#1a0a2e';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FFF';
    for (var i = 0; i < 30; i++) { var sx = (i*97+13)%W; var sy = (i*53+7)%H; ctx.beginPath(); ctx.arc(sx, sy, 1, 0, Math.PI*2); ctx.fill(); }
    var bx=W/2, by=75;
    ctx.fillStyle='#FF6B00';
    ctx.beginPath(); ctx.arc(bx,by,22,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#CC4400'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.arc(bx,by,22,0,Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx-22,by); ctx.lineTo(bx+22,by); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx,by-22); ctx.lineTo(bx,by+22); ctx.stroke();
    ctx.save();
    ctx.shadowColor='#FF6B00'; ctx.shadowBlur=15;
    ctx.fillStyle='#FFF'; ctx.font='bold 22px sans-serif'; ctx.textAlign='center';
    ctx.fillText('Ghost', W/2, 135);
    ctx.fillText('Basketball', W/2, 160);
    ctx.restore();
    ctx.fillStyle='#AAAAFF'; ctx.font='9px sans-serif'; ctx.textAlign='center';
    ctx.fillText('Created by GhostLegacyX', W/2, 195);
    ctx.fillText('(Jeff Holloway)', W/2, 208);
    var a=(Math.sin(animFrame*0.08)+1)/2;
    ctx.fillStyle='rgba(255,255,255,'+(0.4+a*0.6)+')';
    ctx.font='10px sans-serif';
    ctx.fillText('Tap or Press to Start', W/2, 250);
    animFrame++;
}
// === Animation ===
let animFrame = 0;
let scoreFlash = 0;
let messageTimer = 0;
let message = 'Scroll: Power | Side: Shoot!';

// === Initialize ball position ===
function resetBall() {
    ball.x = ballStart.x;
    ball.y = ballStart.y;
    ball.vx = 0;
    ball.vy = 0;
    gameState = 'aiming';
}

// === Relocate cup to random position ===
function relocateCup() {
    cup.x = 40 + Math.random() * (W - 80 - cup.width);
    cup.y = 40 + Math.random() * 120;
}

// === Launch the ball ===
function launchBall() {
    if (gameState !== 'aiming') return;
    
    let radians = (launch.angle * Math.PI) / 180;
    let speed = launch.power / 8;
    ball.vx = Math.cos(radians) * speed;
    ball.vy = Math.sin(radians) * speed;
    gameState = 'flying';
    attempts++;
}

// === Check if ball is in the cup ===
function checkScore() {
    let cupCenterX = cup.x + cup.width / 2;
    let cupTopY = cup.y;
    let cupBottomY = cup.y + cup.height;
    
    if (ball.x > cup.x + 4 && ball.x < cup.x + cup.width - 4 &&
        ball.y > cupTopY - 2 && ball.y < cupBottomY &&
        ball.vy > 0) {
        return true;
    }
    return false;
}

// === Update ball physics ===
function updateBall() {
    if (gameState !== 'flying') return;
    
    // Apply gravity
    ball.vy += ball.gravity;
    
    // Apply friction to horizontal movement
    ball.vx *= ball.friction;
    
    // Update position
    ball.x += ball.vx;
    ball.y += ball.vy;
    
    // Bounce off left wall
    if (ball.x - ball.radius < 0) {
        ball.x = ball.radius;
        ball.vx = -ball.vx * ball.bounceFactor;
    }
    
    // Bounce off right wall
    if (ball.x + ball.radius > W) {
        ball.x = W - ball.radius;
        ball.vx = -ball.vx * ball.bounceFactor;
    }
    
    // Bounce off ceiling
    if (ball.y - ball.radius < 0) {
        ball.y = ball.radius;
        ball.vy = -ball.vy * ball.bounceFactor;
    }
    
    // Bounce off floor
    if (ball.y + ball.radius > H - 20) {
        ball.y = H - 20 - ball.radius;
        ball.vy = -ball.vy * ball.bounceFactor;
        ball.vx *= 0.9;
        
        // Stop if moving too slowly
        if (Math.abs(ball.vy) < 1 && Math.abs(ball.vx) < 0.5) {
            gameState = 'missed';
            message = 'Missed! Side btn to retry';
            messageTimer = 180;
        }
    }
    
    // Check scoring
    if (checkScore()) {
        score++;
        gameState = 'scored';
        scoreFlash = 30;
        message = 'SCORE! +1 Point!';
        messageTimer = 120;
        setTimeout(function() {
            relocateCup();
            resetBall();
        }, 1500);
    }
    
    // Ball out of bounds safety
    if (ball.y > H + 50 || ball.x < -50 || ball.x > W + 50) {
        gameState = 'missed';
        message = 'Out! Side btn to retry';
        messageTimer = 180;
    }
}

// === Draw background (Mario-style) ===
function drawBackground() {
    // Sky gradient
    let grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#1a1a4e');
    grad.addColorStop(0.6, '#2d2d7a');
    grad.addColorStop(1, '#0a0a2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    
    // Stars
    ctx.fillStyle = '#ffffff';
    let starPositions = [[20,15],[60,30],[100,10],[150,25],[200,18],[35,50],[180,45],[220,55],[80,42],[130,35]];
    for (let i = 0; i < starPositions.length; i++) {
        let s = starPositions[i];
        let twinkle = Math.sin(animFrame * 0.05 + i) * 0.5 + 0.5;
        ctx.globalAlpha = 0.3 + twinkle * 0.7;
        ctx.fillRect(s[0], s[1], 2, 2);
    }
    ctx.globalAlpha = 1.0;
    
    // Ground (brick style)
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(0, H - 20, W, 20);
    
    // Brick lines
    ctx.strokeStyle = '#6B3410';
    ctx.lineWidth = 1;
    for (let row = 0; row < 2; row++) {
        let y = H - 20 + row * 10;
        ctx.beginPath();
        ctx.moveTo(0, y + 10);
        ctx.lineTo(W, y + 10);
        ctx.stroke();
        let offset = row % 2 === 0 ? 0 : 15;
        for (let x = offset; x < W; x += 30) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + 10);
            ctx.stroke();
        }
    }
    
    // Ground top line
    ctx.fillStyle = '#00AA00';
    ctx.fillRect(0, H - 22, W, 3);
}

// === Draw the basketball ===
function drawBall() {
    ctx.save();
    
    // Ball shadow
    if (gameState === 'flying') {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(ball.x + 3, H - 18, ball.radius * 0.8, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Main ball
    ctx.fillStyle = ball.color;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    
    // Ball stripes
    ctx.strokeStyle = ball.stripeColor;
    ctx.lineWidth = 1;
    // Horizontal stripe
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.radius, ball.y);
    ctx.lineTo(ball.x + ball.radius, ball.y);
    ctx.stroke();
    // Vertical stripe
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y - ball.radius);
    ctx.lineTo(ball.x, ball.y + ball.radius);
    ctx.stroke();
    // Curved lines
    ctx.beginPath();
    ctx.arc(ball.x - 2, ball.y, ball.radius * 0.7, -0.8, 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ball.x + 2, ball.y, ball.radius * 0.7, Math.PI - 0.8, Math.PI + 0.8);
    ctx.stroke();
    
    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(ball.x - 3, ball.y - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
}

// === Draw the cup/basket ===
function drawCup() {
    ctx.save();
    
    // Backboard
    ctx.fillStyle = '#DDDDDD';
    ctx.fillRect(cup.x + cup.width - 2, cup.y - 20, 4, 35);
    ctx.strokeStyle = '#999999';
    ctx.lineWidth = 1;
    ctx.strokeRect(cup.x + cup.width - 2, cup.y - 20, 4, 35);
    
    // Backboard square
    ctx.strokeStyle = '#FF0000';
    ctx.lineWidth = 1;
    ctx.strokeRect(cup.x + cup.width - 8, cup.y - 12, 12, 10);
    
    // Net (simple lines)
    ctx.strokeStyle = cup.netColor;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 5; i++) {
        let nx = cup.x + 4 + i * (cup.width - 8) / 4;
        ctx.beginPath();
        ctx.moveTo(nx, cup.y + cup.rimHeight);
        ctx.lineTo(nx + (nx < cup.x + cup.width/2 ? 3 : -3), cup.y + cup.height);
        ctx.stroke();
    }
    // Horizontal net lines
    for (let j = 0; j < 3; j++) {
        let ny = cup.y + cup.rimHeight + 5 + j * 8;
        if (ny < cup.y + cup.height) {
            ctx.beginPath();
            ctx.moveTo(cup.x + 4, ny);
            ctx.lineTo(cup.x + cup.width - 4, ny);
            ctx.stroke();
        }
    }
    ctx.globalAlpha = 1.0;
    
    // Rim
    ctx.fillStyle = cup.rimColor;
    ctx.fillRect(cup.x - 2, cup.y, cup.rimWidth, cup.rimHeight);
    
    // Rim edge circles
    ctx.fillStyle = '#FF6666';
    ctx.beginPath();
    ctx.arc(cup.x - 2, cup.y + 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cup.x + cup.rimWidth - 2, cup.y + 2, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Score flash effect
    if (scoreFlash > 0) {
        ctx.fillStyle = 'rgba(255,255,0,' + (scoreFlash / 30) * 0.5 + ')';
        ctx.beginPath();
        ctx.arc(cup.x + cup.width / 2, cup.y + cup.height / 2, 25 + (30 - scoreFlash), 0, Math.PI * 2);
        ctx.fill();
    }
    
    ctx.restore();
}

// === Draw aiming guide ===
function drawAimGuide() {
    if (gameState !== 'aiming') return;
    
    ctx.save();
    let radians = (launch.angle * Math.PI) / 180;
    let len = launch.power / 3 + 10;
    let endX = ball.x + Math.cos(radians) * len;
    let endY = ball.y + Math.sin(radians) * len;
    
    // Dotted line
    ctx.strokeStyle = '#FFFF00';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Arrow head
    ctx.fillStyle = '#FFFF00';
    ctx.beginPath();
    ctx.arc(endX, endY, 3, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
}

// === Draw HUD (power bar, score, messages) ===
function drawHUD() {
    ctx.save();
    
    // Power bar background
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(5, 5, 52, 12);
    
    // Power bar label
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '7px sans-serif';
    ctx.fillText('PWR', 7, 13);
    
    // Power bar fill
    let powerWidth = (launch.power / launch.maxPower) * 30;
    let powerColor;
    if (launch.power < 33) powerColor = '#00FF00';
    else if (launch.power < 66) powerColor = '#FFFF00';
    else powerColor = '#FF4400';
    ctx.fillStyle = powerColor;
    ctx.fillRect(25, 7, powerWidth, 8);
    
    // Power bar border
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.strokeRect(25, 7, 30, 8);
    
    // Score display
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(W - 70, 5, 65, 24);
    
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('Score: ' + score, W - 65, 15);
    
    ctx.fillStyle = '#AAAAAA';
    ctx.font = '7px sans-serif';
    ctx.fillText('Shots: ' + attempts, W - 65, 25);
    
    // Angle display
    if (gameState === 'aiming') {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(5, 19, 52, 10);
        ctx.fillStyle = '#88CCFF';
        ctx.font = '7px sans-serif';
        ctx.fillText('ANG: ' + Math.abs(Math.round(launch.angle)) + '\u00B0', 7, 27);
    }
    
    // Message display
    if (messageTimer > 0 || gameState === 'aiming') {
        let msg = messageTimer > 0 ? message : 'Scroll:Pwr Side:Shoot';
        let msgAlpha = messageTimer > 0 ? Math.min(1, messageTimer / 30) : 0.7;
        
        ctx.fillStyle = 'rgba(0,0,0,' + (msgAlpha * 0.7) + ')';
        let msgWidth = ctx.measureText(msg).width + 10;
        ctx.fillRect((W - msgWidth) / 2, H - 42, msgWidth, 14);
        
        ctx.fillStyle = scoreFlash > 0 ? '#FFD700' : '#FFFFFF';
        ctx.globalAlpha = msgAlpha;
        ctx.font = '8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(msg, W / 2, H - 32);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1.0;
    }
    
    ctx.restore();
}

// === Draw player character (Mario-style) ===
function drawPlayer() {
    if (gameState !== 'aiming') return;
    
    let px = ballStart.x;
    let py = H - 22;
    
    ctx.save();
    
    // Body
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(px - 5, py - 18, 10, 10);
    
    // Head
    ctx.fillStyle = '#FFD4A0';
    ctx.beginPath();
    ctx.arc(px, py - 22, 6, 0, Math.PI * 2);
    ctx.fill();
    
    // Hat
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(px - 7, py - 28, 14, 4);
    ctx.fillRect(px - 4, py - 31, 8, 4);
    
    // Eyes
    ctx.fillStyle = '#000000';
    ctx.fillRect(px - 3, py - 23, 2, 2);
    ctx.fillRect(px + 1, py - 23, 2, 2);
    
    // Legs
    ctx.fillStyle = '#0000CC';
    ctx.fillRect(px - 5, py - 8, 4, 8);
    ctx.fillRect(px + 1, py - 8, 4, 8);
    
    // Shoes
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(px - 6, py - 1, 5, 2);
    ctx.fillRect(px + 1, py - 1, 5, 2);
    
    ctx.restore();
}

// === Main game loop ===
function gameLoop() {
    if (gameState === 'title') {
        drawTitleScreen();
        requestAnimationFrame(gameLoop);
        return;
    }
    animFrame++;
    
    // Update cup timer
    if (gameState === 'aiming') {
        cupTimer++;
        if (cupTimer >= cupRelocateInterval) {
            cupTimer = 0;
            relocateCup();
        }
    }
    
    // Update message timer
    if (messageTimer > 0) messageTimer--;
    
    // Update score flash
    if (scoreFlash > 0) scoreFlash--;
    
    // Update ball physics
    updateBall();
    
    // Draw everything
    drawBackground();
    drawCup();
    drawPlayer();
    drawAimGuide();
    drawBall();
    drawHUD();
    
    requestAnimationFrame(gameLoop);
}

// === Input Handlers ===

// Scroll wheel - adjust power (on R1: scrollUp/scrollDown events)
window.addEventListener('scrollUp', function() {
    if (gameState === 'aiming') {
        launch.power = Math.min(launch.maxPower, launch.power + 5);
    }
});

window.addEventListener('scrollDown', function() {
    if (gameState === 'aiming') {
        launch.power = Math.max(launch.minPower, launch.power - 5);
    }
});

// Side button - launch ball (on R1: sideClick event)
window.addEventListener('sideClick', function() {
    if (gameState === 'title') { gameState = 'aiming'; return; }
    if (gameState === 'aiming') {
        launchBall();
    } else if (gameState === 'missed' || gameState === 'scored') {
        resetBall();
    }
});

// === Keyboard fallback for testing on PC ===
window.addEventListener('keydown', function(e) {
    if (e.key === 'ArrowUp') {
        // Simulate scrollUp - increase power
        if (gameState === 'aiming') {
            launch.power = Math.min(launch.maxPower, launch.power + 5);
        }
    } else if (e.key === 'ArrowDown') {
        // Simulate scrollDown - decrease power
        if (gameState === 'aiming') {
            launch.power = Math.max(launch.minPower, launch.power - 5);
        }
    } else if (e.key === 'ArrowLeft') {
        // Adjust angle up (more vertical)
        if (gameState === 'aiming') {
            launch.angle = Math.max(launch.minAngle, launch.angle - 3);
        }
    } else if (e.key === 'ArrowRight') {
        // Adjust angle down (more horizontal)
        if (gameState === 'aiming') {
            launch.angle = Math.min(launch.maxAngle, launch.angle + 3);
        }
    } else if (e.key === ' ' || e.key === 'Enter') {
        // Simulate sideClick - launch or reset
        if (gameState === 'aiming') {
            launchBall();
        } else if (gameState === 'missed' || gameState === 'scored') {
            resetBall();
        }
    }
});

// Mouse wheel fallback for PC testing
window.addEventListener('wheel', function(e) {
    if (gameState === 'aiming') {
        if (e.deltaY < 0) {
            launch.power = Math.min(launch.maxPower, launch.power + 5);
        } else {
            launch.power = Math.max(launch.minPower, launch.power - 5);
        }
    }
    e.preventDefault();
}, { passive: false });

// === Initialize game ===
resetBall();
relocateCup();

// Title screen handlers
canvas.addEventListener('click', function() {
    if (gameState === 'title') { gameState = 'aiming'; }
});
canvas.addEventListener('touchstart', function(e) {
    if (gameState === 'title') { e.preventDefault(); gameState = 'aiming'; }
});

gameLoop();
