(function(){
"use strict";
var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* NDIS journey points — Tim: edit titles/details here.
   Only confirmed facts used: Director role, team of 8 (incl. 2 accessibility
   specialists), my NDIS app to a 100-person pilot. */
var POINTS = [
  {x:400,  y:480, title:"Transformation",
   detail:"Director of Experience Design at the NDIA."},
  {x:850,  y:350, title:"Building the team",
   detail:"Built a team of 8 — UX designers, researchers and accessibility specialists."},
  {x:1300, y:470, title:"Accessibility first",
   detail:"2 accessibility specialists in the team, designing for everyone."},
  {x:1750, y:300, title:"my NDIS app",
   detail:"Brought the my NDIS app into existence, through to a 100-person pilot."}
];

var stage=document.getElementById("stage"), story=document.querySelector(".story"),
    doormat=document.getElementById("doormat"), phone=document.getElementById("phone"),
    journey=document.getElementById("journey"), path=document.getElementById("journeyPath"),
    workHead=document.getElementById("workHead"), tagline=document.getElementById("tagline"),
    categories=document.getElementById("categories"), controls=document.getElementById("journeyControls"),
    info=document.getElementById("phoneInfo"), infoTitle=document.getElementById("infoTitle"),
    infoDetail=document.getElementById("infoDetail"), infoCount=document.getElementById("infoCount"),
    hint=document.getElementById("scrollHint"),
    prev=document.getElementById("prevBtn"), next=document.getElementById("nextBtn"),
    notch=phone.querySelector(".phone-notch"), dot=phone.querySelector(".phone-dot"),
    tiles=phone.querySelector(".phone-tiles");

var pathLen = path.getTotalLength();
path.style.strokeDasharray = pathLen;
path.style.strokeDashoffset = pathLen;

var selected = 0, progress = 0, buttons = [];

POINTS.forEach(function(p,i){
  var b=document.createElement("button");
  b.type="button"; b.className="point";
  b.style.left=p.x+"px"; b.style.top=p.y+"px";
  b.setAttribute("aria-label", p.title+". "+p.detail);
  b.innerHTML='<span class="point-label">'+p.title+"</span>";
  b.addEventListener("click",function(){select(i,true);});
  b.addEventListener("mouseenter",function(){ /* hover only previews label via CSS */ });
  journey.appendChild(b); buttons.push(b);
});

function scale(){
  return Math.max(0.5, Math.min(1, stage.clientWidth/1500));
}

/* Arc-length of each point along the blue path (points sit on the path;
   find the nearest sampled length so we can travel the curve itself). */
var pointLengths = POINTS.map(function(p){
  var best=0, bestD=Infinity, steps=2400;
  for(var i=0;i<=steps;i++){
    var len=pathLen*i/steps, q=path.getPointAtLength(len);
    var d=(q.x-p.x)*(q.x-p.x)+(q.y-p.y)*(q.y-p.y);
    if(d<bestD){bestD=d;best=len;}
  }
  return best;
});
var currentLen = pointLengths[0], panAnim = null, currentRot = null;

/* Camera pivot: heading-up, like Google Maps / climbing a hill.
   Sample the path tangent either side of where we are, then rotate the
   whole line+circles group around the phone centre against that slope,
   so the ground rolls under you as you climb and descend. Partial
   (0.75x, clamped) so it tilts without ever flipping or disorienting. */
function targetRotation(len){
  var ahead = path.getPointAtLength(Math.min(pathLen, len+70));
  var behind = path.getPointAtLength(Math.max(0, len-70));
  var tangent = Math.atan2(ahead.y-behind.y, ahead.x-behind.x)*180/Math.PI;
  return Math.max(-28, Math.min(28, -tangent*0.75));
}

function applyPan(len, snap, holdRot){
  /* Put the path point at this arc-length in the phone centre, then
     rotate around that centre (rotate first in the transform list =
     outermost, so the centre point stays exactly centre-phone).
     As len travels the curve, the line undulates and pivots past the
     centre — walking along the path, not sliding in a straight line.
     holdRot: pitch stays exactly as it is — no levelling back out
     when the transition stops (dots sit on flat plateaus, so following
     the tangent to the end would level the line at every stop). */
  var s=scale(), q=path.getPointAtLength(len);
  var target = targetRotation(len);
  if(snap || currentRot===null || reduced) currentRot = target;
  else if(!holdRot) currentRot += (target-currentRot)*0.06; /* low-pass: smooth pivot, no jitter */
  journey.style.transition = "none";
  journey.style.transform =
    "rotate("+currentRot+"deg) translate("+(-q.x*s)+"px,"+(-q.y*s)+"px) scale("+s+")";
  /* counter-rotate labels so text stays level/readable while world tilts */
  journey.style.setProperty("--counter-rot", (-currentRot)+"deg");
  currentLen = len;
}
function pan(animate){
  var target = pointLengths[selected];
  if(panAnim){ cancelAnimationFrame(panAnim); panAnim=null; }
  if(!animate || reduced || currentLen===target){
    /* keep the pitch we stopped at; only snap tilt on first paint */
    if(reduced || currentRot===null) applyPan(target,true);
    else applyPan(target,false,true);
    return;
  }
  var from = currentLen, dist = Math.abs(target-from);
  /* slower walk along path, clamped so short hops still read as travel */
  var duration = Math.max(1400, Math.min(3200, dist*2.4));
  var start = null;
  function frame(now){
    if(start===null) start=now;
    var t = Math.min(1,(now-start)/duration);
    /* easeInOutCubic: gentle leave/arrive, steady walking pace mid-path */
    var e = t<0.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
    /* pivot while travelling; freeze pitch for the final approach so
       the tilt you arrive with is the tilt that stays at the dot */
    applyPan(from+(target-from)*e,false,t>0.75);
    if(t<1){ panAnim=requestAnimationFrame(frame); }
    else { panAnim=null; applyPan(target,false,true); }
  }
  panAnim=requestAnimationFrame(frame);
}
function select(i, animate){
  selected = Math.max(0, Math.min(POINTS.length-1, i));
  buttons.forEach(function(b,j){
    if(j===selected) b.setAttribute("aria-current","true");
    else b.removeAttribute("aria-current");
  });
  infoTitle.textContent = POINTS[selected].title;
  infoDetail.textContent = POINTS[selected].detail;
  infoCount.textContent = (selected+1)+" / "+POINTS.length;
  prev.disabled = selected===0;
  next.disabled = selected===POINTS.length-1;
  pan(animate);
}
prev.addEventListener("click",function(){select(selected-1,true);});
next.addEventListener("click",function(){select(selected+1,true);});
document.addEventListener("keydown",function(e){
  if(progress < 0.6) return;
  if(e.key==="ArrowRight"){ select(selected+1,true); e.preventDefault(); }
  if(e.key==="ArrowLeft"){ select(selected-1,true); e.preventDefault(); }
});

function clamp(v){return Math.max(0,Math.min(1,v));}
function phase(p,a,b){return clamp((p-a)/(b-a));}
function ease(t){return t*t*(3-2*t);}

function render(){
  var rect = story.getBoundingClientRect();
  var total = story.offsetHeight - window.innerHeight;
  progress = reduced ? 1 : clamp(-rect.top/total);

  /* Phase A: yellow box grows into phone, doormat fades */
  var a = ease(phase(progress,0,0.45));
  var pw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--phone-w"));
  /* resolve phone size in px from a probe via phone's CSS vars fallback */
  var phoneW = Math.min(330, window.innerWidth*0.8);
  var phoneH = Math.min(600, window.innerHeight*0.72);
  if(window.innerWidth<=820){ phoneW=Math.min(300,window.innerWidth*0.78); phoneH=Math.min(540,window.innerHeight*0.64); }
  phone.style.width  = (74  + (phoneW-74)*a)+"px";
  phone.style.height = (118 + (phoneH-118)*a)+"px";
  phone.style.borderRadius = (12 + 26*a)+"px";
  doormat.style.opacity = 1-phase(progress,0.05,0.35);
  doormat.style.transform = "translate(-50%,-50%) scale("+(1+0.12*a)+")";
  hint.style.opacity = 1-phase(progress,0,0.15);

  /* Phase B: work UI in, blue line draws in to phone centre, phone details */
  var b = phase(progress,0.35,0.7);
  workHead.style.opacity=b; tagline.style.opacity=b;
  categories.style.opacity=b; controls.style.opacity=b; info.style.opacity=b;
  notch.style.opacity=b; dot.style.opacity=b; tiles.style.opacity=b*0.9;
  /* draw line so its leading end reaches the selected point (phone centre) */
  var draw = ease(phase(progress,0.35,0.75));
  path.style.strokeDashoffset = pathLen*(1-draw);
  journey.style.opacity = phase(progress,0.3,0.5);
  buttons.forEach(function(btn){ btn.tabIndex = progress>0.6 ? 0 : -1; });
}
var ticking=false;
window.addEventListener("scroll",function(){
  if(!ticking){ ticking=true; requestAnimationFrame(function(){render();ticking=false;}); }
},{passive:true});
window.addEventListener("resize",function(){render();pan(false);});

select(0,false);
render();
/* Screenshot / deep-link helpers: ?final=1 jumps to phone section, ?point=n selects */
var q=new URLSearchParams(location.search);
if(q.has("point")) select(parseInt(q.get("point"),10)||0,false);
if(q.has("final")){
  window.scrollTo(0, story.offsetHeight-window.innerHeight);
  render(); pan(false);
}
})();
