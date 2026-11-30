const socket = io();
const $ = id => document.getElementById(id);
const joinPanel = $("joinPanel"), gamePanel = $("gamePanel");
const canvas = $("game"), ctx = canvas.getContext("2d");
let playerId = localStorage.getItem("snakePlayerId");
if (!playerId) { playerId = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())+Math.random()); localStorage.setItem("snakePlayerId", playerId); }
let joined = false, phase = "waiting", deadline = null, best = 0;
let snake, food, dir, nextDir, score = 0, alive = false, loop = null, clock = null;
const cells = 18, cell = 20;

function renderBoard(players) {
  const list = $("leaderboard"); list.innerHTML = "";
  if (!players.length) { list.innerHTML = "<li>Waiting for players…</li>"; return; }
  players.forEach((p,i) => {
    const li = document.createElement("li");
    li.textContent = `${i+1}. ${p.name} — ${p.bestScore}`;
    list.appendChild(li);
    if (p.id === playerId) { best = p.bestScore; $("best").textContent = best; }
  });
}
function join() {
  const name = $("playerName").value.trim();
  if (!name) { $("joinError").textContent = "Please enter a nickname."; return; }
  socket.emit("join", {id:playerId,name}, result => {
    if (!result.ok) { $("joinError").textContent = result.error; return; }
    joined = true; joinPanel.classList.add("hidden"); gamePanel.classList.remove("hidden");
    renderState(result.state);
  });
}
$("joinBtn").addEventListener("click", join);
$("playerName").addEventListener("keydown", e => { if(e.key==="Enter") join(); });

function renderState(state) {
  phase = state.phase; deadline = state.deadline;
  $("phase").textContent = phase.toUpperCase();
  renderBoard(state.players || []);
  if (phase === "waiting") $("gameMessage").textContent = "Wait for the organizer to start.";
  if (phase === "running") $("gameMessage").textContent = "Go! You can retry while the shared timer is running.";
  if (phase === "finished") { stopGame(); $("gameMessage").textContent = "Competition finished! Final results are shown above."; $("retry").disabled = true; }
}
socket.on("state", renderState);
socket.on("started", ({deadline:d}) => { deadline=d; phase="running"; $("phase").textContent="RUNNING"; $("gameMessage").textContent="Go! You can retry while the shared timer is running."; if (!alive) $("retry").disabled=false; });
socket.on("finished", () => { phase="finished"; stopGame(); $("phase").textContent="FINISHED"; $("gameMessage").textContent="Time is up! Check the final leaderboard."; $("retry").disabled=true; });
socket.on("reset", () => { phase="waiting"; stopGame(); $("score").textContent="0"; $("best").textContent="0"; best=0; $("gameMessage").textContent="New round ready. Wait for the organizer."; $("retry").disabled=true; });
socket.on("connect", () => { if(joined) socket.emit("join",{id:playerId,name:$("playerName").value.trim() || "Player"},()=>{}); });

function startGame() {
  if (phase !== "running" || Date.now() >= deadline) return;
  clearInterval(loop);
  snake=[{x:8,y:9},{x:7,y:9},{x:6,y:9}]; dir={x:1,y:0}; nextDir={x:1,y:0};
  score=0; alive=true; food=makeFood(); $("score").textContent=score; $("retry").disabled=true;
  draw();
  loop=setInterval(tick,115);
}
function makeFood(){let f; do{f={x:Math.floor(Math.random()*cells),y:Math.floor(Math.random()*cells)}}while(snake.some(s=>s.x===f.x&&s.y===f.y));return f}
function tick(){
  if (phase!=="running" || Date.now()>=deadline) { stopGame(); return; }
  dir=nextDir;
  const head={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
  if(head.x<0||head.y<0||head.x>=cells||head.y>=cells||snake.some(s=>s.x===head.x&&s.y===head.y)){crash();return}
  snake.unshift(head);
  if(head.x===food.x&&head.y===food.y){score+=10;food=makeFood();$("score").textContent=score}
  else snake.pop();
  draw();
}
function crash(){alive=false;clearInterval(loop);loop=null;sendScore();$("retry").disabled=phase!=="running"||Date.now()>=deadline;$("gameMessage").textContent="Game over! Try again before the shared timer ends."}
function stopGame(){if(loop){clearInterval(loop);loop=null}if(alive)sendScore();alive=false}
function sendScore(){socket.emit("score",score)}
function draw(){
  ctx.fillStyle="#c8dda9";ctx.fillRect(0,0,360,360);
  ctx.strokeStyle="rgba(50,75,45,.10)";for(let i=0;i<=cells;i++){ctx.beginPath();ctx.moveTo(i*cell,0);ctx.lineTo(i*cell,360);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*cell);ctx.lineTo(360,i*cell);ctx.stroke()}
  ctx.fillStyle="#304c32";ctx.fillRect(food.x*cell+4,food.y*cell+4,12,12);
  snake.forEach((s,i)=>{ctx.fillStyle=i===0?"#1d3b25":"#426c3d";ctx.fillRect(s.x*cell+1,s.y*cell+1,18,18)});
}
function setDirection(d){if(!alive)return;const dirs={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};const n=dirs[d];if(n&&!(n.x===-dir.x&&n.y===-dir.y))nextDir=n}
document.addEventListener("keydown",e=>{const map={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};if(map[e.key]){e.preventDefault();setDirection(map[e.key])}});
document.querySelectorAll("[data-dir]").forEach(b=>b.addEventListener("click",()=>setDirection(b.dataset.dir)));
$("retry").addEventListener("click",startGame);

setInterval(()=>{
  if(phase==="running"&&deadline){const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));$("time").textContent=`00:${String(left).padStart(2,"0")}`;if(left===0){stopGame();$("retry").disabled=true}}
  else $("time").textContent=phase==="finished"?"00:00":"--";
},150);
