(function(){
  var CATS=["That's So Random!","Celebrity Canoodling","I've Got That (Box Office) Mojo","Music to My Ears","Awardz Szn","Sports!","Wildcard"];
  var SHORT=["Random","Canoodling","Box Office","Music","Awards","Sports","Wildcard"];
  var KEY="pcfl-draft-2027";
  var $=function(id){return document.getElementById(id)};
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function norm(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}
  function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}

  // state: teams [{name, celebs[]}], order [teamIdx...], assigned {teamIdx:celeb}, picks [{team,cat,text}]
  var S=null;
  function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)) }catch(e){} }
  function load(){ try{ var t=localStorage.getItem(KEY); return t?JSON.parse(t):null }catch(e){ return null } }
  function clearSaved(){ try{ localStorage.removeItem(KEY) }catch(e){} }

  function slots(){ // snake sequence of team indexes
    var n=S.teams.length, seq=[];
    for(var r=0;r<7;r++){ var rd=S.order.slice(); if(r%2) rd.reverse(); rd.forEach(function(t){seq.push({round:r,team:t})}); }
    return seq;
  }
  function used(t){ return S.picks.filter(function(p){return p.team===t}).map(function(p){return p.cat}) }

  // ---- setup
  function parseTSV(t){ // handles quoted cells that contain line breaks (as copied from Sheets)
    var rows=[],row=[],f="",q=false;
    for(var i=0;i<t.length;i++){
      var ch=t[i];
      if(q){ if(ch=='"'){ if(t[i+1]=='"'){f+='"';i++} else q=false } else f+=ch }
      else if(ch=='"'&&f==="") q=true;
      else if(ch==="\t"){row.push(f);f=""}
      else if(ch==="\n"||ch==="\r"){ if(ch==="\r"&&t[i+1]==="\n")i++; row.push(f);f="";rows.push(row);row=[] }
      else f+=ch;
    }
    if(f!==""||row.length){row.push(f);rows.push(row)}
    return rows;
  }
  function parseTeams(raw){
    var out=[], seen={};
    parseTSV(raw).forEach(function(r){
      var name=(r[0]||"").trim(); if(!name) return;
      var cel=(r.slice(1).join(",")).split(/[\n\r,;]+/).map(function(x){return x.trim()}).filter(Boolean);
      if(seen[norm(name)]) return; seen[norm(name)]=1;
      out.push({name:name,celebs:cel});
    });
    return out;
  }
  $("loadBtn").onclick=function(){
    $("loadErr").textContent=""; $("loadMsg").textContent="";
    var teams=parseTeams($("teamsIn").value);
    if(teams.length<2){ $("loadErr").textContent="Add at least two teams."; return; }
    S={teams:teams,order:null,assigned:null,picks:[],noOwn:$("noOwn").checked};
    var pool=poolOf(); save();
    $("loadMsg").textContent=teams.length+" teams loaded, "+pool.length+" unique celebrities.";
    render();
  };
  function poolOf(){
    var seen={}, pool=[];
    S.teams.forEach(function(t,i){ t.celebs.forEach(function(c){ var k=norm(c); if(!seen[k]){seen[k]=1;pool.push({name:c,by:[i]})} else pool.filter(function(p){return norm(p.name)===k})[0].by.push(i) }) });
    return pool;
  }

  // ---- draw
  $("orderBtn").onclick=function(){
    if(S.picks.length) return;
    var idx=S.teams.map(function(_,i){return i});
    S.order=shuffle(idx); S.assigned=null; save(); render();
  };
  $("celebBtn").onclick=function(){
    if(S.picks.length||!S.order) return;
    $("drawErr").textContent="";
    var pool=poolOf();
    if(pool.length<S.teams.length){ $("drawErr").textContent="The pool has "+pool.length+" celebrities for "+S.teams.length+" teams. Each team needs its own, so add more names."; return; }
    var assigned=null;
    for(var attempt=0;attempt<400&&!assigned;attempt++){
      var sh=shuffle(pool), a={}, ok=true;
      for(var t=0;t<S.teams.length;t++){
        var ti=S.order[t], pick=null;
        for(var k=0;k<sh.length;k++){
          if(S.noOwn && sh[k].by.indexOf(ti)>-1) continue;
          pick=sh.splice(k,1)[0]; break;
        }
        if(!pick){ ok=false; break; }
        a[ti]=pick.name;
      }
      if(ok) assigned=a;
    }
    if(!assigned){ $("drawErr").textContent="Could not make a valid draw with those rules. Untick the option or add more names."; return; }
    S.assigned=assigned; save(); render();
  };

  // ---- picks
  function current(){ var seq=slots(); return S.picks.length<seq.length ? seq[S.picks.length] : null; }
  function refreshForm(){
    var cur=current(); if(!cur) return;
    var u=used(cur.team), sel=$("catSel"), prev=sel.value;
    sel.innerHTML=""; CATS.forEach(function(c,i){ if(u.indexOf(c)===-1){ var o=document.createElement("option"); o.value=c;o.textContent=c; sel.appendChild(o);} });
    if(prev && u.indexOf(prev)===-1) sel.value=prev;
    syncHint();
  }
  function syncHint(){
    var cur=current(); if(!cur) return;
    var h=$("celebHint");
    if($("catSel").value===CATS[0]){ h.innerHTML='Assigned celebrity: <b style="color:var(--cyan)">'+esc(S.assigned[cur.team])+'</b>. Make a prediction about them.'; if(!$("pickIn").value) $("pickIn").value=S.assigned[cur.team]+": "; }
    else h.textContent="";
  }
  $("catSel").onchange=function(){ var v=$("pickIn").value; if(S.assigned && /: $/.test(v)) $("pickIn").value=""; syncHint(); };
  $("lockBtn").onclick=lock;
  $("pickIn").addEventListener("keydown",function(e){ if(e.key==="Enter") lock(); });
  function lock(){
    var cur=current(); if(!cur) return;
    var cat=$("catSel").value, text=$("pickIn").value.trim(), err=$("pickErr"); err.textContent="";
    if(!cat){ err.textContent="No category left for this team."; return; }
    if(!text || (cat===CATS[0] && norm(text)===norm(S.assigned[cur.team]))){ err.textContent="Enter the prediction."; return; }
    var dup=S.picks.filter(function(p){return norm(p.text)===norm(text)})[0];
    if(dup){ err.textContent="Already taken by "+S.teams[dup.team].name+" ("+SHORT[CATS.indexOf(dup.cat)]+"). All picks must be unique."; return; }
    S.picks.push({team:cur.team,cat:cat,text:text}); save();
    $("pickIn").value=""; render();
    $("pickIn").focus();
  }
  $("undoBtn").onclick=function(){ if(!S.picks.length) return; S.picks.pop(); save(); $("pickErr").textContent=""; $("pickIn").value=""; render(); };

  // ---- render
  function render(){
    var has=!!S;
    $("draw").classList.toggle("hidden",!has);
    $("live").classList.toggle("hidden",!(has&&S.order&&S.assigned));
    if(!has) return;
    var locked=S.picks.length>0;
    $("orderBtn").disabled=locked; $("celebBtn").disabled=locked||!S.order;
    var ol=$("orderList");
    if(S.order){ ol.innerHTML=S.order.map(function(t){ return '<li><span><b>'+esc(S.teams[t].name)+'</b>'+(S.assigned?'<span class="cel">'+esc(S.assigned[t])+'</span>':'')+'</span></li>' }).join(""); }
    else ol.innerHTML='<li><span class="empty">Not drawn yet</span></li>';
    var pool=poolOf();
    $("poolInfo").textContent=pool.length+" unique celebrities from "+S.teams.length+" teams."+(S.assigned?" Assigned in the list at left.":"");
    if(!(S.order&&S.assigned)) return;

    var seq=slots(), cur=current(), clock=$("clock");
    if(cur){
      clock.className="clock";
      clock.innerHTML='<div class="meta">Round '+(cur.round+1)+' of 7, pick '+(S.picks.length+1)+' of '+seq.length+'</div><div class="who">'+esc(S.teams[cur.team].name)+' is on the clock</div>';
      $("pickPanel").classList.remove("hidden"); refreshForm();
    } else {
      clock.className="clock done"; clock.innerHTML='<div class="who">Draft complete</div><div class="meta">All '+seq.length+' picks are in. Copy them to the spreadsheet below.</div>';
      $("pickPanel").classList.add("hidden");
    }
    // board
    var h='<table><thead><tr><th></th>'+S.order.map(function(t,i){return '<th>'+(i+1)+'. '+esc(S.teams[t].name)+'</th>'}).join("")+'</tr></thead><tbody>';
    for(var r=0;r<7;r++){
      h+='<tr><td class="rd">R'+(r+1)+'</td>';
      S.order.forEach(function(t){
        var idx=seq.findIndex(function(s){return s.round===r&&s.team===t});
        var p=S.picks[idx];
        var cls=p?"filled":(idx===S.picks.length?"now":"");
        h+='<td class="'+cls+'">'+(p?'<span class="cn">'+esc(SHORT[CATS.indexOf(p.cat)])+'</span>'+esc(p.text):(idx===S.picks.length?'<span class="cn">On the clock</span>':'<span class="tm">'+(idx+1)+'</span>'))+'</td>';
      });
      h+='</tr>';
    }
    $("board").innerHTML=h+'</tbody></table>';
  }

  // ---- export
  function flash(m){ $("copyMsg").textContent=m; setTimeout(function(){ if($("copyMsg").textContent===m) $("copyMsg").textContent="" },4000); }
  function copy(text,msg){
    function fallback(){ var ta=document.createElement("textarea"); ta.value=text; document.body.appendChild(ta); ta.select(); try{document.execCommand("copy");flash(msg)}catch(e){flash("Copy failed. Use the backup download instead.")} document.body.removeChild(ta); }
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function(){flash(msg)},fallback); else fallback();
  }
  $("copyOrder").onclick=function(){
    var rows=S.teams.map(function(t,i){ var pos=S.order.indexOf(i)+1; return pos+"\t"+(S.assigned[i]||"") });
    copy(rows.join("\n"),"Copied "+rows.length+" rows. Paste at Entries G2.");
  };
  $("copyPicks").onclick=function(){
    var rows=[];
    S.teams.forEach(function(t,i){ CATS.forEach(function(c){ var p=S.picks.filter(function(x){return x.team===i&&x.cat===c})[0]; rows.push(p?p.text.replace(/[\t\r\n]+/g," "):""); }) });
    copy(rows.join("\n"),"Copied "+rows.length+" rows. Paste at Picks C2.");
  };
  $("dlBackup").onclick=function(){
    var blob=new Blob([JSON.stringify(S,null,2)],{type:"application/json"}), a=document.createElement("a");
    a.href=URL.createObjectURL(blob); a.download="pcfl-draft-backup.json"; document.body.appendChild(a); a.click(); a.remove();
  };
  $("resetBtn").onclick=function(){ if(confirm("Erase the teams, draw and every pick? This cannot be undone.")){ clearSaved(); location.reload(); } };

  // ---- boot
  var saved=load();
  if(saved && saved.teams){
    $("resumeBox").classList.remove("hidden");
    $("resumeBtn").onclick=function(){ S=saved; $("resumeBox").classList.add("hidden"); $("noOwn").checked=!!S.noOwn;
      $("teamsIn").value=S.teams.map(function(t){return t.name+"\t"+t.celebs.join(", ")}).join("\n"); render(); };
    $("discardBtn").onclick=function(){ clearSaved(); $("resumeBox").classList.add("hidden"); };
  }
})();
