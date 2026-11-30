// Fictional sample data, only loaded with ?demo=1 for previewing the layout.
(function(){
  var cats=["That's So Random!","Celebrity Canoodling","I've Got That (Box Office) Mojo","Music to My Ears","Awardz Szn","Sports!","Wildcard"];
  var teams=[["Sample Team One","A. Player & B. Player",3],["Sample Team Two","C. Player",2],["Sample Team Three","D. Player & E. Player",2],["Sample Team Four","F. Player",0]];
  var sample={"That's So Random!":"Sample Celebrity announces a podcast","Celebrity Canoodling":"Sample Star A and Sample Star B get engaged","I've Got That (Box Office) Mojo":"Sample Movie Title","Music to My Ears":"Sample Artist","Awardz Szn":"Sample Film: Best Picture","Sports!":"Sample Team wins the championship","Wildcard":"Sample prediction"};
  var picks=[];
  teams.forEach(function(t,i){ cats.forEach(function(c,k){ var hit=k<t[2]; picks.push({Team:t[0],Category:c,"Pick / Prediction":sample[c]+" ("+(i+1)+")",Status:hit?"Hit":(k===6&&i===3?"Miss":"Pending"),Points:hit?1:0,Source:""}); }); });
  window.PCFL_DEMO={standings:teams.map(function(t,i){return {Place:["1","2","2","4"][i],Team:t[0],Players:t[1],Points:String(t[2]),Remaining:String(7-t[2]-(i===3?1:0))}}),picks:picks};
})();
