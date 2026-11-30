(function(){
  var C = window.PCFL || {};
  var $ = function(id){return document.getElementById(id)};
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}

  // static copy from config
  if(C.DRAFT_DATE){ $("factDraft").textContent="Draft: "+C.DRAFT_DATE; $("draftDate").textContent=C.DRAFT_DATE; }
  if(C.ENTRY_DEADLINE) $("deadline").textContent=C.ENTRY_DEADLINE;
  $("prizeLine").textContent = (C.PRIZE && !/^to be announced/i.test(C.PRIZE)) ? C.PRIZE : "To be announced.";
  if(C.COMMISSIONER) $("commish").textContent=C.COMMISSIONER;
  if(C.CONTACT_EMAIL) $("contactLine").innerHTML='Questions? <a href="mailto:'+esc(C.CONTACT_EMAIL)+'">'+esc(C.CONTACT_EMAIL)+'</a>';
  var fb=$("formBtn");
  if(C.FORM_URL){ fb.href=C.FORM_URL; fb.target="_blank"; fb.rel="noopener"; }
  else { fb.classList.add("off"); fb.setAttribute("aria-disabled","true"); $("formNote").textContent="The entry form opens soon."; }

  // CSV
  function parseCSV(t){
    var rows=[],row=[],f="",q=false;
    for(var i=0;i<t.length;i++){
      var ch=t[i];
      if(q){ if(ch=='"'){ if(t[i+1]=='"'){f+='"';i++} else q=false } else f+=ch }
      else if(ch=='"') q=true;
      else if(ch==","){row.push(f);f=""}
      else if(ch=="\n"||ch=="\r"){ if(ch=="\r"&&t[i+1]=="\n")i++; row.push(f);f="";rows.push(row);row=[] }
      else f+=ch;
    }
    if(f!==""||row.length){row.push(f);rows.push(row)}
    return rows;
  }
  function toObjects(rows){
    if(!rows.length) return [];
    var h=rows[0].map(function(x){return x.trim()});
    return rows.slice(1).filter(function(r){return r.some(function(x){return x.trim()!==""})}).map(function(r){
      var o={}; h.forEach(function(k,i){o[k]=(r[i]||"").trim()}); return o;
    });
  }
  function load(url){
    return fetch(url+(url.indexOf("?")>-1?"&":"?")+"t="+Date.now()).then(function(r){
      if(!r.ok) throw new Error("HTTP "+r.status); return r.text();
    }).then(function(t){return toObjects(parseCSV(t))});
  }

  var CATS=["That's So Random!","Celebrity Canoodling","I've Got That (Box Office) Mojo","Music to My Ears","Awardz Szn","Sports!","Wildcard"];
  var picksData=[], view="cat", activeCat=CATS[0];

  function renderStandings(rows){
    var el=$("standingsBody");
    rows=rows.filter(function(r){return r.Team});
    if(!rows.length){ el.innerHTML='<div class="pending-note">No teams on the board yet.</div>'; return; }
    var h='<div class="tablewrap"><table class="data"><thead><tr><th>Place</th><th>Team</th><th class="num">Points</th><th class="num">Picks left</th></tr></thead><tbody>';
    rows.forEach(function(r){
      var first = String(r.Place)==="1";
      h+='<tr'+(first?' class="first"':'')+'><td class="rank num">'+esc(r.Place)+'</td><td><span class="team">'+esc(r.Team)+'</span>'+(r.Players?'<div class="players">'+esc(r.Players)+'</div>':'')+'</td><td class="pts num">'+esc(r.Points||0)+'</td><td class="num" style="text-align:right">'+esc(r.Remaining)+'</td></tr>';
    });
    el.innerHTML=h+'</tbody></table></div>';
  }
  function badge(s){ var k=(s||"Pending").toLowerCase(); return '<span class="status '+(k==="hit"?"hit":k==="miss"?"miss":"")+'">'+esc(s||"Pending")+'</span>'; }

  function renderPicks(){
    var el=$("picksBody");
    if(!picksData.length){ el.innerHTML='<div class="pending-note">No picks yet.</div>'; return; }
    var h='<div class="tabs" role="tablist">';
    h+='<button class="tab" role="tab" data-v="team" aria-selected="'+(view==="team")+'">By team</button>';
    CATS.forEach(function(c){ h+='<button class="tab" role="tab" data-v="cat" data-c="'+esc(c)+'" aria-selected="'+(view==="cat"&&activeCat===c)+'">'+esc(c)+'</button>'; });
    h+='</div>';
    if(view==="cat"){
      var rows=picksData.filter(function(p){return p.Category===activeCat});
      h+='<div class="tablewrap"><table class="data"><thead><tr><th>Team</th><th>Pick</th><th>Status</th><th class="num">Pts</th></tr></thead><tbody>';
      rows.forEach(function(p){ h+='<tr><td class="team">'+esc(p.Team)+'</td><td>'+(p["Pick / Prediction"]?esc(p["Pick / Prediction"]):'<span class="empty">Not picked yet</span>')+(p.Source?' <a href="'+esc(p.Source)+'" target="_blank" rel="noopener">Source</a>':'')+'</td><td>'+badge(p.Status)+'</td><td class="num" style="text-align:right">'+esc(p.Points||0)+'</td></tr>'; });
      h+='</tbody></table></div>';
    } else {
      var order=[],by={};
      picksData.forEach(function(p){ if(!by[p.Team]){by[p.Team]=[];order.push(p.Team)} by[p.Team].push(p) });
      order.forEach(function(t){
        var tot=by[t].reduce(function(a,p){return a+(+p.Points||0)},0);
        h+='<div class="teamblock"><h3><span>'+esc(t)+'</span><span class="pts num">'+tot+'</span></h3><ul>';
        by[t].forEach(function(p){ h+='<li><span class="c">'+esc(p.Category)+'</span><span>'+(p["Pick / Prediction"]?esc(p["Pick / Prediction"]):'<span class="empty">Not picked yet</span>')+'</span>'+badge(p.Status)+'</li>'; });
        h+='</ul></div>';
      });
    }
    el.innerHTML=h;
    el.querySelectorAll(".tab").forEach(function(b){ b.addEventListener("click",function(){ view=b.dataset.v; if(b.dataset.c) activeCat=b.dataset.c; renderPicks(); }) });
  }

  function hidden(id,msg){ $(id).innerHTML='<div class="pending-note">'+msg+'</div>'; }
  var demo = /[?&]demo=1/.test(location.search);

  function start(){
    if(!C.REVEAL && !demo){
      hidden("standingsBody","Standings go live after the draft.");
      hidden("picksBody","Picks are revealed after the draft, so nobody gets a head start on anyone else's ideas.");
      return;
    }
    function pull(){
      if(demo && window.PCFL_DEMO){
        renderStandings(window.PCFL_DEMO.standings); picksData=window.PCFL_DEMO.picks; renderPicks(); return;
      }
      if(C.LEADERBOARD_CSV) load(C.LEADERBOARD_CSV).then(renderStandings).catch(function(){hidden("standingsBody","Standings are unavailable right now. Try again in a few minutes.")});
      else hidden("standingsBody","Standings are not connected yet.");
      if(C.PICKS_CSV) load(C.PICKS_CSV).then(function(d){picksData=d;renderPicks()}).catch(function(){hidden("picksBody","Picks are unavailable right now. Try again in a few minutes.")});
      else hidden("picksBody","Picks are not connected yet.");
    }
    pull();
    if(!demo) setInterval(pull,Math.max(1,C.REFRESH_MINUTES||5)*60000);
  }

  if(demo){ var s=document.createElement("script"); s.src="demo.js"; s.onload=start; s.onerror=start; document.head.appendChild(s); }
  else start();
})();
