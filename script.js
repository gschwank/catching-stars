window.addEventListener('DOMContentLoaded',()=>{

// === Screens & Navigation ===
const screens=['startScreen','shopScreen','gameScreen','pauseScreen','gameOverScreen','levelCompleteScreen'];
let currentScreen='startScreen';
function showScreen(id){
    screens.forEach(s=>document.getElementById(s).style.display='none');
    document.getElementById(id).style.display='flex';
    currentScreen=id;
}

// === Sterne & Shop ===
let totalStars=parseInt(localStorage.getItem('totalStars'))||0;
function updateTotalStars(){document.getElementById('totalStars').innerText=totalStars;}

const shopItems=[
    {id:'turtle',emoji:'🐢',cost:20},
    {id:'octopus',emoji:'🐙',cost:30},
    {id:'starfish',emoji:'⭐',cost:40},
    {id:'shark',emoji:'🦈',cost:50},
    {id:'dolphin',emoji:'🐬',cost:60}
];

let skins=JSON.parse(localStorage.getItem('skins'))||{fish:true};
let selectedSkin=localStorage.getItem('selectedSkin')||'fish';
function saveData(){
    localStorage.setItem('totalStars',totalStars);
    localStorage.setItem('skins',JSON.stringify(skins));
    localStorage.setItem('selectedSkin',selectedSkin);
    localStorage.setItem('currentLevel',currentLevel);
}

// === Shop Funktionen ===
function initShop(){
    const container=document.getElementById('shopItems'); 
    container.innerHTML='';
    shopItems.forEach(item=>{
        const div=document.createElement('div'); div.className='shopItem';
        div.innerHTML=`<div>${item.emoji}</div><div>⭐${item.cost}</div><button id="btn_${item.id}"></button>`;
        container.appendChild(div); 
        updateShopButton(item);
        document.getElementById(`btn_${item.id}`).onclick=()=>handleShopClick(item);
    });
}

function updateShopButton(item){
    const btn=document.getElementById(`btn_${item.id}`);
    if(!skins[item.id]) btn.innerText='Kaufen';
    else if(selectedSkin===item.id) btn.innerText='Ausgewählt';
    else btn.innerText='Auswählen';
}

function handleShopClick(item){
    if(!skins[item.id]){
        if(totalStars>=item.cost){
            totalStars-=item.cost;
            skins[item.id]=true;
            selectedSkin=item.id;
            saveData();
            initShop();
        }else{
            document.getElementById('notEnoughStars').style.display='block';
        }
    } else {
        selectedSkin=item.id;
        saveData();
        initShop();
    }
    updateTotalStars();
}

document.getElementById('closeMsg').onclick=()=>document.getElementById('notEnoughStars').style.display='none';
document.getElementById('shopBtn').onclick=()=>{initShop();showScreen('shopScreen');};
document.getElementById('backToStart').onclick=()=>showScreen('startScreen');

// === Spiel-Variablen ===
let currentLevel= parseInt(localStorage.getItem('currentLevel')) || 0;
let collectedStars=0;
let fishY=200;
let obstacles=[], stars=[], strudels=[];
let gameStartTime=0, gamePaused=false, pauseTime=0;
const canvas=document.getElementById('gameCanvas'); 
const ctx=canvas.getContext('2d'); 
canvas.width=window.innerWidth; 
canvas.height=window.innerHeight-60;

// === Levels ===
const levels=[
    {stars:10,time:20,color:'#87CEFA',strudel:false},
    {stars:15,time:25,color:'#7EC0EE',strudel:false},
    {stars:20,time:30,color:'#6CA6CD',strudel:false},
    {stars:25,time:35,color:'#4682B4',strudel:false},
    {stars:30,time:40,color:'#1E90FF',strudel:true},
    {stars:35,time:45,color:'#1874CD',strudel:true},
    {stars:40,time:50,color:'#104E8B',strudel:true},
    {stars:45,time:55,color:'#0B3B66',strudel:true},
    {stars:50,time:60,color:'#062E47',strudel:true},
    {stars:55,time:65,color:'#001F3F',strudel:true}
];

const plingSound=document.getElementById('plingSound');
const winSound=document.getElementById('winSound');
const bgSeaSound=document.getElementById('bgSeaSound');
const crashSound=document.getElementById('crashSound');

let animationId;

// === Start Level ===
function startLevel(levelIdx){
    if(levelIdx===undefined) levelIdx=currentLevel;
    if(levelIdx>=levels.length) levelIdx=0;
    currentLevel = levelIdx;
    saveData();

    collectedStars=0;
    fishY = canvas.height/2;
    obstacles=[]; stars=[]; strudels=[];
    gamePaused=false;
    gameStartTime = Date.now();

    document.getElementById('levelDisplay').innerText = `Level ${currentLevel+1}`;
    document.getElementById('scoreDisplay').innerText = `${collectedStars}/${levels[currentLevel].stars} ⭐`;
    canvas.style.backgroundColor = levels[currentLevel].color;

    showScreen('gameScreen'); 
    bgSeaSound.play();
    generateLevelObjects();

    cancelAnimationFrame(animationId); // alte Loop stoppen
    animationId = requestAnimationFrame(gameLoop); // neue Loop starten
}

// === Gleichmäßig verteilte Objekte ===
function generateLevelObjects(){
    const lvl = levels[currentLevel];
    obstacles = [];
    stars = [];
    strudels = [];
    const totalWidth = canvas.width * 3; // Spielfeldbreite bis Ziellinie
    const margin = 150; 
    const endLineX = totalWidth - 100; // Ziellinie

    // === Sterne gleichmäßig verteilen ===
    for(let i=0;i<lvl.stars;i++){
        let x = margin + i * (endLineX - margin)/(lvl.stars-1);
        let y = 50 + Math.random()*(canvas.height-100);
        stars.push({x,y,collected:false});
    }

    // === Hindernisse gleichmäßig verteilen ===
    const numObstacles = Math.floor(lvl.stars/2 + currentLevel); 
    for(let i=0;i<numObstacles;i++){
        let x = margin + i * (endLineX - margin)/numObstacles + Math.random()*50; 
        let y = 50 + Math.random()*(canvas.height-100);
        obstacles.push({x,y});
    }

    // === Strudel (ab Level 5) ===
    if(lvl.strudel){
        const numStrudels = Math.floor(lvl.stars/3);
        for(let i=0;i<numStrudels;i++){
            let x = margin + i * (endLineX - margin)/numStrudels + Math.random()*50;
            let y = 50 + Math.random()*(canvas.height-100);
            strudels.push({x,y});
        }
    }
}

// === Key Controls ===
document.addEventListener('keydown',e=>{
    if(currentScreen==='gameScreen'){
        if(e.key==='ArrowUp') fishY=Math.max(50,fishY-30);
        if(e.key==='ArrowDown') fishY=Math.min(canvas.height-50,fishY+30);
    }
});

// === Pause ===
document.getElementById('pauseBtn').onclick=()=>{
    gamePaused=true;
    pauseTime=Date.now();
    showScreen('pauseScreen');
};
document.getElementById('resumeBtn').onclick=()=>{
    gamePaused=false;
    gameStartTime += Date.now()-pauseTime; 
    showScreen('gameScreen'); 
    cancelAnimationFrame(animationId);
    animationId = requestAnimationFrame(gameLoop);
};
document.getElementById('toStartBtn').onclick=()=>showScreen('startScreen');

// === Game Over ===
function gameOver(){
    cancelAnimationFrame(animationId);
    showScreen('gameOverScreen');
    crashSound.play();
}
document.getElementById('retryBtn').onclick=()=>startLevel(currentLevel);
document.getElementById('toStartFromGameOver').onclick=()=>showScreen('startScreen');

// === Level Complete ===
function levelComplete(){
    totalStars+=collectedStars;
    saveData();
    updateTotalStars();
    showScreen('levelCompleteScreen');
    document.getElementById('nextLevelBtn').innerText=`Level ${currentLevel+2>levels.length?1:currentLevel+2}`;
    winSound.play();
}
document.getElementById('nextLevelBtn').onclick=()=>startLevel(currentLevel+1);

// === Game Loop ===
function gameLoop(){
    if(gamePaused) return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const speed=3+currentLevel*0.2;

    obstacles.forEach(o=>o.x-=speed);
    stars.forEach(s=>s.x-=speed);
    strudels.forEach(s=>s.x-=speed);

    ctx.font='50px Arial';
    let playerEmoji='🐟';
    if(selectedSkin==='turtle') playerEmoji='🐢';
    else if(selectedSkin==='octopus') playerEmoji='🐙';
    else if(selectedSkin==='starfish') playerEmoji='⭐';
    else if(selectedSkin==='shark') playerEmoji='🦈';
    else if(selectedSkin==='dolphin') playerEmoji='🐬';
    ctx.fillText(playerEmoji,50,fishY);

    obstacles.forEach(o=>ctx.fillText('🦀',o.x,o.y));
    strudels.forEach(s=>ctx.fillText('🌀',s.x,s.y));
    stars.forEach(s=>{ if(!s.collected) ctx.fillText('⭐',s.x,s.y); });

    obstacles.forEach(o=>{if(o.x>=50 && o.x<=100 && Math.abs(o.y-fishY)<50){gameOver();}});
    strudels.forEach(s=>{if(s.x>=50 && s.x<=100 && Math.abs(s.y-fishY)<50){gameOver();}});
    stars.forEach(s=>{if(!s.collected && s.x>=50 && s.x<=100 && Math.abs(s.y-fishY)<50){s.collected=true; collectedStars++; document.getElementById('scoreDisplay').innerText=`${collectedStars}/${levels[currentLevel].stars} ⭐`; plingSound.play();}});

    const elapsed=(Date.now()-gameStartTime)/1000;
    if(elapsed>=levels[currentLevel].time){
        ctx.fillStyle='white';
        ctx.fillRect(canvas.width-10,0,10,canvas.height);
        levelComplete();
        return;
    }

    animationId = requestAnimationFrame(gameLoop);
}

// === Start Button ===
document.getElementById('playBtn').onclick=()=>startLevel();

updateTotalStars();
showScreen('startScreen');

});