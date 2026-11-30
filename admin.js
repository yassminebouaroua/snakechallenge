const socket=io(); const $=id=>document.getElementById(id);
const url=`${location.origin}/play.html`; $("playerUrl").value=url;
if(window.QRCode) new QRCode($("qrcode"),{text:url,width:150,height:150,colorDark:"#14251a",colorLight:"#ffffff"});
function password(){return $("password").value}
$("start").onclick=()=>socket.emit("admin:start",password());
$("reset").onclick=()=>{if(confirm("Reset the competition and clear all scores?"))socket.emit("admin:reset",password())};
$("copy").onclick=async()=>{try{await navigator.clipboard.writeText(url);$("status").textContent="Player link copied."}catch(e){$("playerUrl").select();document.execCommand("copy");$("status").textContent="Player link selected/copied."}};
socket.on("admin:error",msg=>$("status").textContent=msg);
socket.on("state",s=>{
  $("phase").textContent=s.phase.toUpperCase();$("count").textContent=s.players.length;
  const list=$("leaderboard");list.innerHTML="";
  if(!s.players.length){list.innerHTML="<li>No players yet.</li>";}
  s.players.forEach((p,i)=>{const li=document.createElement("li");li.textContent=`${i+1}. ${p.name} — ${p.bestScore}`;list.appendChild(li)});
  if(s.phase==="waiting")$("status").textContent="Waiting for the organizer to start.";
  if(s.phase==="running")$("status").textContent="Competition is live! Scores update automatically.";
  if(s.phase==="finished")$("status").textContent="Time is up. Final ranking is ready.";
});
socket.on("started",()=>$("status").textContent="Started! The shared 60-second timer is running.");
socket.on("finished",()=>$("status").textContent="Finished! Here are the final results.");
socket.on("reset",()=>$("status").textContent="Competition reset. Share the player link and start when ready.");
setInterval(()=>{
  const phase=$("phase").textContent;
  // Server state includes deadline, cached from latest state/start event.
  if(window.deadline && phase==="RUNNING")$("time").textContent=`00:${String(Math.max(0,Math.ceil((window.deadline-Date.now())/1000))).padStart(2,"0")}`;
  else $("time").textContent=phase==="FINISHED"?"00:00":"--";
},150);
socket.on("state",s=>{window.deadline=s.deadline});
socket.on("started",d=>{window.deadline=d.deadline});
socket.on("reset",()=>{window.deadline=null});
