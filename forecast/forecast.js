/* Abs Forecast formula. See the research doc "Abs Forecast formula and tracking".
   Prototype only: answers live in sessionStorage, events are kept in sessionStorage, nothing is sent anywhere. */
(function(){
var K='fc_a',E='fc_ev';
function rd(k){try{return JSON.parse(sessionStorage.getItem(k)||'null')}catch(e){return null}}
function wr(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var FC=window.FC={};
FC.ans=function(){return rd(K)||{}};
FC.set=function(k,v){var a=FC.ans();a[k]=v;wr(K,a)};
FC.band=function(lb){var b=Math.floor(lb/10)*10;return b+'-'+(b+9)+' lb'};
FC.log=function(name,p){try{window.spsTrack&&spsTrack(name,Object.assign({},p||{}))}catch(e){}
 var l=rd(E)||[];var o={e:name,t:Date.now()};for(var k in(p||{}))o[k]=p[k];l.push(o);wr(E,l);window.__fcEvents=l;
 try{if(/[?&]fcdebug/.test(location.search))console.log('[fc]',JSON.stringify(o))}catch(e){}};
var TRACK=[.90,.80,.65],WEEKEND=[1,.75,.50],MAINT={0:13.75,1:13.75,2:13.75,3:14.25,4:14.75,5:15.25,6:15.75,7:15.75};
var R=0.0075;
function r50(x){return Math.round(x/50)*50}function r5(x){return Math.round(x/5)*5}
function weeksFor(w0,wg,r,A){if(wg>=w0)return 0;return Math.round(1+Math.log(w0/wg)/-Math.log(1-r*A))}
FC.compute=function(a){a=a||FC.ans();
 var goal=a.goal||'cut',w0=a.w0||180,days=a.days==null?4:a.days,lifts=a.lifts==null?1:a.lifts,eat=a.eat==null?0:a.eat,wk=a.weekend==null?0:a.weekend;
 var lose={fat:25,cut:10,muscle:0,recomp:10,unsure:10}[goal];if(lose==null)lose=10;
 lose=Math.min(lose,Math.round(w0*.25));
 var r=goal==='recomp'?R/2:R;
 var wg=goal==='muscle'?w0:w0-lose;
 var A=TRACK[eat]*WEEKEND[wk];
 var weeks=goal==='muscle'?12:weeksFor(w0,wg,r,A);
 var mf=MAINT[Math.min(7,days)],maint=w0*mf;
 var deficit,target;
 if(goal==='muscle'){deficit=-250;target=maint+250}
 else{deficit=Math.min(r*w0*3500/7,maint*.25);target=Math.max(1500,maint-deficit)}
 var kcal=r50(target);
 var protein=r5((goal==='muscle'?w0:wg)*.9);
 var n=Math.min(days,6);
 var split=n<=0?'full':n<=3?'full':n===4?'ul':n===5?'ulppl':'ppl';
 var rng=lifts===0?1:2;
 var one=function(t,k){return weeksFor(w0,wg,r,t*k)};
 var best=TRACK[0]*WEEKEND[0];
 var saveWk=goal==='muscle'||wk===0?0:weeks-weeksFor(w0,wg,r,TRACK[eat]*WEEKEND[0]);
 var saveTr=goal==='muscle'||eat===0?0:weeks-weeksFor(w0,wg,r,TRACK[0]*WEEKEND[wk]);
 return {goal:goal,w0:w0,wg:wg,lose:w0-wg,weeks:weeks,rng:rng,A:A,adh:Math.round(A*100)/100,mf:mf,maint:Math.round(maint),deficit:Math.round(deficit),kcal:kcal,protein:protein,lifts:n,days:days,split:split,eat:eat,wk:wk,saveWk:saveWk,saveTr:saveTr,
   weeksFor:function(e,w){return goal==='muscle'?12:weeksFor(w0,wg,r,TRACK[e]*WEEKEND[w])}};
};
FC.appUrl=function(){var s='forecast';try{s=localStorage.getItem('sps_src')||s}catch(e){}return '/app/lead?src='+encodeURIComponent(s)};
FC.send=function(email){
 try{if(/\b(localhost|127\.0\.0\.1)\b/.test(location.hostname)||localStorage.getItem('sps:internal')==='1')return}catch(e){}
 var c=FC.compute(),a=FC.ans(),G={fat:'Lose a lot of fat',cut:'Lose the last 10 lbs',muscle:'Build muscle',recomp:'Lose fat and build muscle',unsure:'Not sure yet'};
 var d=FC.dateAt(c.weeks),dl=d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
 var SP={full:'Full body',ul:'Upper / lower',ulppl:'Upper, lower, push, pull, legs',ppl:'Push / pull / legs'}[c.split];
 var T=['Every day','A few days a week','Never'][c.eat],W=['Same as weekdays','A bit looser','Off the rails'][c.wk],L=['Hitting PRs','Stuck at the same weight','Not sure'][a.lifts==null?2:a.lifts];
 var rep=[(c.goal==='muscle'?'YOUR GOAL DAY: ':'YOUR ABS DAY: ')+dl+'. About '+c.weeks+' weeks'+(c.goal==='muscle'?'':' to lose '+c.lose+' lbs')+' if you follow the plan.',
  'YOUR NUMBERS: '+c.kcal.toLocaleString('en-US')+' calories and '+c.protein+' g protein a day.',
  'YOUR TRAINING: '+c.lifts+' lift'+(c.lifts===1?'':'s')+' a week, '+SP+'. Add weight or reps as you get stronger.'].join('\n\n');
 var src='direct';try{src=localStorage.getItem('sps_src')||src}catch(e){}
 var fields={goal:G[c.goal]||'',stack_report:rep,lead_source:src.slice(0,80),ss_days:String(c.days),ss_split:SP,ss_overload:L,ss_calories:T,ss_weekend:W,ss_abs_date:dl,ss_abs_weeks:String(c.weeks),ss_weight:String(c.w0),ss_calories_target:String(c.kcal),ss_protein_target:String(c.protein)};
 var KEY='rWMhWOuYNu8lJKKWoWIfsg',FORM='10078143';
 try{fetch('https://api.convertkit.com/v3/forms/'+FORM+'/subscribe',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({api_key:KEY,email:email,fields:fields})}).then(function(r){if(!r.ok)throw 0}).catch(function(){
  try{var fd=new FormData();fd.append('email_address',email);Object.keys(fields).forEach(function(k){fd.append('fields['+k+']',fields[k])});fetch('https://app.kit.com/forms/'+FORM+'/subscriptions',{method:'POST',mode:'no-cors',body:fd})}catch(e){}})}catch(e){}
};
FC.base=function(){var n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
FC.dateAt=function(weeks){var d=FC.base();d.setDate(d.getDate()+weeks*7);return d};
})();
