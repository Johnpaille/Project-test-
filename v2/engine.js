// Mythic Brawl V2 engine, shared by every level page (classic script so the game still runs from file://).
// Same game ideas as V1, rendered in 3D with toon shading + outlines, isometric camera. Hero: Quaternius UAL mannequin (CC0, models/ual1.js).
// Usage, in a level page module: const E=await MBEngine({THREE,GLTFLoader,SkeletonUtils,OutlineEffect}); build the level with E.*; E.start({...}).
window.MBEngine=async function({THREE,GLTFLoader,SkeletonUtils,OutlineEffect}){
document.head.insertAdjacentHTML('beforeend','<style>'+"\n  html,body{margin:0;height:100%;overflow:hidden;background:#1a2350;font-family:system-ui,sans-serif;color:#fff;user-select:none}\n  canvas{display:block}\n  #hud{position:fixed;left:16px;top:12px;width:260px;pointer-events:none;text-shadow:0 1px 2px #000}\n  #hud b{font-size:18px;letter-spacing:1px;color:#9df}\n  .bar{height:12px;background:#300;border:2px solid #000;margin-top:4px}.bar i{display:block;height:100%;background:#3d3;transition:width .1s}\n  #en{height:7px}#en i{background:#58a}\n  #wave{position:fixed;right:16px;top:12px;text-align:right;font-weight:bold;text-shadow:0 1px 2px #000}\n  #msg{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;pointer-events:none;text-shadow:0 2px 4px #000}\n  #msg h1{margin:0;font-size:clamp(28px,6vw,56px);color:#ffe14d}\n  #help{position:fixed;left:0;right:0;bottom:8px;text-align:center;font-size:12px;color:#ccd;text-shadow:0 1px 2px #000;pointer-events:none;padding:0 16px}\n  #back{position:fixed;right:16px;bottom:8px;color:#aab;font-size:12px}\n  #touch{position:fixed;inset:0;pointer-events:none;display:none;-webkit-user-select:none;-webkit-touch-callout:none}\n  #touch div{pointer-events:auto;touch-action:none;position:absolute;border-radius:50%;background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.35);\n    color:rgba(255,255,255,.85);font:bold 11px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;width:58px;height:58px}\n  #touch div:active{background:rgba(255,255,255,.3)}\n  body.touch #help,body.touch #back{display:none}\n  #load{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font-size:18px;background:#0a0820}\n"+'</style>');
document.body.insertAdjacentHTML('afterbegin','<div id="fade" style="position:fixed;inset:0;background:#000;opacity:0;pointer-events:none"></div><div id="bars" style="position:fixed;inset:0;pointer-events:none;display:none;border-top:11vh solid #000;border-bottom:11vh solid #000"></div>'+
  '<div id="say" style="position:fixed;left:50%;bottom:13vh;transform:translateX(-50%);width:min(720px,92vw);text-align:center;font-size:clamp(15px,2.4vw,20px);text-shadow:0 2px 4px #000;pointer-events:none"></div>'+
  '<div id="skip" style="position:fixed;right:16px;bottom:3vh;font-size:12px;color:#889;display:none">J / Entrée / toucher : passer</div>');
document.head.insertAdjacentHTML('beforeend','<style>body.cine #hud,body.cine #wave,body.cine #help,body.cine #back,body.cine #touch,body.cine #boss{display:none!important}body.cine #skip,body.cine #bars{display:block!important}</style>');
document.body.insertAdjacentHTML('afterbegin',"<div id=\"hud\"><b>THUNDERSTRUCK</b> <span id=\"pow\" style=\"color:#3ef0ff;font-weight:bold\"></span><div class=\"bar\" id=\"hp\"><i style=\"width:100%\"></i></div><div class=\"bar\" id=\"en\"><i style=\"width:0\"></i></div><div class=\"bar\" id=\"pw\" style=\"height:6px;display:none\"><i style=\"width:0\"></i></div></div>\n<div id=\"boss\" style=\"position:fixed;left:50%;top:12px;width:min(320px,60vw);transform:translateX(-50%);display:none;text-align:center;text-shadow:0 1px 2px #000\"><b style=\"letter-spacing:2px\"></b><div class=\"bar\"><i style=\"width:100%\"></i></div></div><div id=\"wave\"></div><div id=\"msg\"></div>\n<div id=\"help\">ZQSD/flèches : bouger (2× : sprint) · J : frapper (maintenir : coup chargé) · K/Espace : sauter · L : tempête · M : poings chargés (maintenir : rayon, vide la barre bleue) · H maintenu : charger l'énergie (pleine + 1 s : power-up) · G : invisible · F/Maj : garde (+direction : téléport) · contre un robot : saisie (J, J+dir, K, G) · manette OK · Échap : pause · P : musique · O : bruitages</div>\n<div id=\"touch\"><!-- shown on first touch; each button holds the keyboard key of BIND -->\n  <div id=\"stick\" style=\"left:18px;bottom:18px;width:130px;height:130px\">◀ ▲ ▼ ▶</div>\n  <div data-k=\"j\" style=\"right:84px;bottom:16px;width:66px;height:66px\">FRAPPE</div>\n  <div data-k=\"k\" style=\"right:14px;bottom:66px\">SAUT</div>\n  <div data-k=\"f\" style=\"right:160px;bottom:16px\">GARDE</div>\n  <div data-k=\"l\" style=\"right:160px;bottom:88px\">TEMPÊTE</div>\n  <div data-k=\"m\" style=\"right:88px;bottom:94px\">POINGS</div>\n  <div data-k=\"h\" style=\"right:14px;bottom:138px\">CHARGE</div>\n  <div data-k=\"g\" style=\"right:88px;bottom:166px\">INVISIBLE</div>\n  <div data-k=\"escape\" style=\"right:16px;top:40px;width:60px;height:30px;border-radius:8px\">MENU</div>\n</div>\n<a id=\"back\" href=\"../index.html\">← Menu</a>\n");
// V2 prototype: same game ideas as V1 (x = right, z = depth, y = up), rendered in 3D with toon shading + outlines, isometric camera.

let L,ZONES; // current level, set by start()
const DT=1/60,VIEW=6.6;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- renderer, camera, lights ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const outline=new OutlineEffect(renderer,{defaultThickness:.006,defaultColor:[0,0,0]});
const scene=new THREE.Scene();scene.background=new THREE.Color('#25306a');scene.fog=new THREE.Fog('#25306a',60,110);
const cam=new THREE.OrthographicCamera(-1,1,1,-1,-100,300),pcam=new THREE.PerspectiveCamera(55,1,.1,300);const CAM_OFF=new THREE.Vector3(18,15,18);
// portrait: zoom out to keep the width
function resize(){const a=innerWidth/innerHeight,v=VIEW*Math.max(1,.9/a);Object.assign(cam,{left:-v*a,right:v*a,top:v,bottom:-v});cam.updateProjectionMatrix();pcam.aspect=a;pcam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
addEventListener('resize',resize);resize();
const hemi=new THREE.HemisphereLight('#c8d4ff','#3a3050',1.1);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff4dd',2.2);sun.position.set(8,20,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:60});scene.add(sun,sun.target);

// toon shading: 3 flat light bands
const grad=new THREE.DataTexture(new Uint8Array([90,90,90,255,175,175,175,255,255,255,255,255]),3,1);grad.minFilter=grad.magFilter=THREE.NearestFilter;grad.needsUpdate=true;
const toon=(color,o={})=>new THREE.MeshToonMaterial({color,gradientMap:grad,...o});

/* ---------- level frame: u runs to the right of the screen, w toward the camera. LV is turned 45° so its local x = u, local z = w ---------- */
const S2=Math.SQRT2,toUW=(x,z)=>[(x-z)/S2,(x+z)/S2],fromUW=(u,w)=>[(u+w)/S2,(w-u)/S2],WD=5.2;
const LV=new THREE.Group();LV.rotation.y=Math.PI/4;scene.add(LV);
const noInk=m=>(m.userData.outlineParameters={visible:false},m);
const glowM=c=>noInk(new THREE.MeshBasicMaterial({color:c}));
const fieldM=(c,o)=>noInk(new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
const lb=(w,h,d,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;LV.add(m);return m};
const lc=(r,h,mat,x,y,z,o={})=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(o.r2??r,r,h,o.seg||24,1,!!o.open),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=!o.noShadow;LV.add(m);return m};

/* ---------- characters ---------- */
const loader=new GLTFLoader();
const ual=await new Promise((ok,ko)=>loader.parse(Uint8Array.from(atob(window.UAL1),c=>c.charCodeAt(0)).buffer,'',ok,ko));
/* ---------- Universal Base Characters (models/ubc.js, optional): textured body on the UE skeleton. A hidden UAL rig plays our clips and the body copies
   its bone rotations every frame (rest-pose offsets, world space). Body bones are renamed to the UAL names, so bone()/dress()/gear work unchanged ---------- */
const ubc=window.UBC_M?await new Promise((ok,ko)=>loader.parse(Uint8Array.from(atob(window.UBC_M),c=>c.charCodeAt(0)).buffer,'',ok,ko)):null;
const ubcHairs={};for(const [k,b] of Object.entries(window.UBC_HAIRS||{}))ubcHairs[k]=await new Promise((ok,ko)=>loader.parse(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer,'',ok,ko));
let ubcHairMap;ubc?.scene.traverse(o=>{if(o.material?.name==='MI_Hair_1')ubcHairMap=o.material.map});
const UBC_MAP={pelvis:'hips',spine_01:'spine001',spine_02:'spine002',spine_03:'spine003',neck_01:'neck',Head:'head'};
for(const [s,S] of [['l','L'],['r','R']]){for(const [a,b] of [['clavicle','shoulder'],['upperarm','upper_arm'],['lowerarm','forearm'],['hand','hand'],['thigh','thigh'],['calf','shin'],['foot','foot'],['ball','toe']])UBC_MAP[a+'_'+s]=b+S;
  for(const f of ['index','middle','pinky','ring'])for(const i of [1,2,3])UBC_MAP[f+'_0'+i+'_'+s]='f_'+f+'0'+i+S;for(const i of [1,2,3])UBC_MAP['thumb_0'+i+'_'+s]='thumb0'+i+S}
function makeUBC(h,D,colorOf){const root=SkeletonUtils.clone(ubc.scene),mats=[];root.traverse(o=>{if(o.isBone&&UBC_MAP[o.name])o.name='DEF-'+UBC_MAP[o.name];
    if(o.isMesh){o.castShadow=true;o.frustumCulled=false;o.material=toon(colorOf?colorOf(o.material.name):'#ffffff',{map:o.material.map});mats.push(o.material)}});
  root.updateMatrixWorld(true);const s0=h/root.getObjectByName('DEF-head').getWorldPosition(V3()).y;root.scale.setScalar(s0);scene.add(root);
  D=D||makeRig(ual,h/HEADY,()=>'#ffffff');const d0=D.root.scale.x;D.root.position.set(0,0,0);D.root.rotation.set(0,0,0);D.root.traverse(o=>{if(o.isMesh)o.visible=false});
  for(const a of Object.values(D.acts))a.stop();root.updateMatrixWorld(true);D.root.updateMatrixWorld(true);
  const Q=()=>new THREE.Quaternion(),pairs=[];root.traverse(b=>{const s=b.isBone&&b.name.startsWith('DEF-')&&D.bone(b.name);if(s)pairs.push({d:b,s,off:s.getWorldQuaternion(Q()).invert().multiply(b.getWorldQuaternion(Q()))})});
  const hd=root.getObjectByName('DEF-hips'),hs=D.bone('DEF-hips'),k=hd.getWorldPosition(V3()).y/hs.getWorldPosition(V3()).y,q=Q(),qp=Q(),v=V3();
  const sync=()=>{D.root.position.copy(root.position);D.root.quaternion.copy(root.quaternion);D.root.scale.setScalar(d0*root.scale.x/s0);D.root.updateMatrixWorld(true);
    hs.getWorldPosition(v).sub(D.root.position).multiplyScalar(k).add(root.position);hd.parent.updateWorldMatrix(true,false);hd.position.copy(hd.parent.worldToLocal(v));
    for(const p of pairs){p.s.getWorldQuaternion(q).multiply(p.off);p.d.parent.getWorldQuaternion(qp);p.d.quaternion.copy(qp.invert().multiply(q))}};
  return {root,mats,acts:D.acts,cur:null,drv:D,ubc:1,bone:n=>root.getObjectByName(n),mixer:{update(dt){D.mixer.update(dt);sync()}}}}
document.getElementById('load').remove();
// humans use the textured UBC body when models/ubc.js is loaded; makeRig keeps the plain mannequin (robots, Indigo, the hidden driver)
function makeChar(gltf,scale,colorOf){return gltf===ual&&ubc?makeUBC(scale*HEADY,null,colorOf):makeRig(gltf,scale,colorOf)}
function makeRig(gltf,scale,colorOf){
  const root=SkeletonUtils.clone(gltf.scene),mats=[];root.scale.setScalar(scale);
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;const m=toon(colorOf(o.material.name,o.material.color));m.skinning=true;o.material=m;mats.push(m)}});
  scene.add(root);const mixer=new THREE.AnimationMixer(root),acts={};for(const c of gltf.animations)acts[c.name]=mixer.clipAction(c);
  return{root,mixer,acts,mats,cur:null,bone:n=>root.getObjectByName(n)};
}
function play(ch,name,{once=false,fade=.12,speed=1}={}){const a=ch.acts[name];if(!a||(ch.cur===a&&!once))return;
  a.reset();a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,Infinity);a.clampWhenFinished=once;a.timeScale=speed;a.fadeIn(fade).play();
  if(ch.cur&&ch.cur!==a)ch.cur.fadeOut(fade);ch.cur=a}
function flash(ch,col){for(const m of ch.mats)m.emissive.set(col)}

// hero: Thunderstruck, "Tempête" costume (black suit, cyan joints, chest bolt, visor). Bone names lose their dots in three.js.
const CYAN='#3ef0ff';ual.scene.updateMatrixWorld(true);
const HEADY=ual.scene.getObjectByName('DEF-head').getWorldPosition(new THREE.Vector3()).y,H=makeRig(ual,2.05/HEADY,n=>n==='M_Joints'?CYAN:'#1b1d2a');
function thunderGear(visor){const fwd=new THREE.Vector3(0,0,1),k=2.05/HEADY;H.root.updateMatrixWorld(true);const wp=n=>H.bone(n).getWorldPosition(new THREE.Vector3());
  const stick=(mesh,b,pos)=>{mesh.position.copy(pos);mesh.lookAt(pos.clone().add(fwd));mesh.castShadow=true;scene.add(mesh);H.bone(b).attach(mesh)};
  const sh=new THREE.Shape([[0,.11],[-.05,0],[0,0],[-.03,-.11],[.06,.02],[.01,.02],[.04,.11]].map(p=>new THREE.Vector2(...p)));
  stick(new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:false}).scale(k,k,k),toon(CYAN,{emissive:CYAN,emissiveIntensity:.35})),'DEF-spine003',wp('DEF-spine003').addScaledVector(fwd,.13*k).add(new THREE.Vector3(0,.02*k,0)));
  if(visor)stick(new THREE.Mesh(new THREE.BoxGeometry(.2*k,.05*k,.06*k),toon('#0e1a22')),'DEF-head',wp('DEF-head').addScaledVector(fwd,.1*k).add(new THREE.Vector3(0,.09*k,0)))}
thunderGear(1);
// clip per state; attack clips are time-scaled to fit the combo timings
const ANIM={idle:'Idle_Loop',walk:'Jog_Fwd_Loop',jump:'Jump_Loop',cast:'Spell_Simple_Shoot',hit:'Hit_Chest',dead:'Death01',atk:['Punch_Jab','Punch_Cross','Sword_Attack'],
  guard:'Spell_Simple_Idle_Loop',charge:'Crouch_Idle_Loop',hold:'Punch_Enter',catk:'Spell_Simple_Shoot',dash:'Sprint_Loop',datk:'Punch_Cross',air:'Punch_Jab',grab:'Push_Loop',knee:'Punch_Jab',throw:'Sword_Attack'};
const P={lives:3,deadT:0,x:-18,z:0,y:0,vy:0,face:0,hp:100,en:0,state:'idle',st:0,combo:0,buf:false,inv:0,hits:new Set(),pow:0,invis:0,zap:0,held:null,grabCd:0,ja:0,at:99,jvx:0,jvz:0,hold:0,ch:0,pf:0,tapK:null,tapT:-99};
[P.x,P.z]=fromUW(3,0);P.face=Math.PI*.75;H.root.position.set(P.x,0,P.z);play(H,ANIM.idle);

const robots=[];
/* ---------- street gang kit (levels 1-2) ---------- */
// street gang: v thug (hoodie), p punk (mohawk, fast), b brute (bulked, heavy). Mannequin repainted per vertex like Hawkees.
const SKIN='#e0ac7e',V3=()=>new THREE.Vector3(),pick=a=>a[Math.random()*a.length|0];
function dress(R,L){const m=R.root;m.updateMatrixWorld(true);const meshes=[];m.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)});
  const hipsY=m.getObjectByName('DEF-hips').getWorldPosition(V3()).y,H0=m.getObjectByName('DEF-head').getWorldPosition(V3()).y/1.6*1.8,c=new THREE.Color(),v=V3(),head=new THREE.Box3();R.mats.length=0;
  const U=R.ubc,J=L.joints?['upper_arm','forearm','hand','thigh','shin','foot'].flatMap(b=>['L','R'].map(sd=>m.getObjectByName('DEF-'+b+sd).getWorldPosition(V3()))):[],JR=(H0*.032)**2;
  for(const mesh of meshes){const geo=mesh.geometry=mesh.geometry.clone(),si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight,bones=mesh.skeleton.bones,n=geo.attributes.position.count,col=new Float32Array(n*3);
    const uv=geo.attributes.uv;for(let i=0;i<n;i++){let b=0,w=-1,sk=0;for(let k=0;k<4;k++){const ww=sw.getComponent(i,k);if(ww>w){w=ww;b=si.getComponent(i,k)}}
      const name=bones[b].name;mesh.getVertexPosition(i,v);v.applyMatrix4(mesh.matrixWorld);let t;
      if(L.gloves&&/-(hand|f_|thumb)/.test(name))t=L.gloves;
      else if(/-(head|neck|hand|f_|thumb)/.test(name)){t=L.skin||(U?'#ffffff':SKIN);sk=1;if(name==='DEF-head')head.expandByPoint(v)}
      else if(/foot|toe|heel/i.test(name)||(/shin/i.test(name)&&v.y<H0*.14))t=L.boots;
      else if(/thigh|shin/i.test(name)||(/hips/i.test(name)&&v.y<hipsY+H0*.03))t=L.pants;
      else if(/spine|hips|breast|pelvis/i.test(name)&&v.z>0&&Math.abs(v.x)<H0*.05)t=L.tee;
      else t=L.jacket;
      if(!sk&&J.some(p=>p.distanceToSquared(v)<JR))t=L.joints;
      c.set(t);if(sk&&L.skinK)c.multiplyScalar(L.skinK); // lighter than the skin texture
      if(U&&!sk&&uv){uv.setXY(i,.1,.39);c.multiplyScalar(1.5)} // textured body: clothes sample a flat grey texel (x1.5 brings it back to the colour)
      col.set([c.r,c.g,c.b],i*3)}
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));mesh.material=toon('#ffffff',{vertexColors:true,map:mesh.material.map||null});R.mats.push(mesh.material)}
  const hs=head.getSize(V3()),hc=head.getCenter(V3()),hb=m.getObjectByName('DEF-head'),stick=o=>{scene.add(o);hb.attach(o)};
  if(L.hair&&U)for(const st of (L.hairStyle||'parted').split('+')){const h=ubcHairs[st]?.scene.getObjectByProperty('isMesh',true).clone();if(!h)continue;h.material=toon(L.hair,{map:ubcHairMap});h.castShadow=true;m.add(h);hb.attach(h);R.mats.push(h.material)} // real hairstyles ('buzzed+long'), modelled in the rest pose
  else if(L.hair){const h=new THREE.Mesh(new THREE.SphereGeometry(.5,18,12,0,Math.PI*2,0,Math.PI*.55),toon(L.hair));h.scale.set(hs.x*1.12,hs.y*.9,hs.z*1.15);h.position.set(hc.x,hc.y+hs.y*.08,hc.z-hs.z*.06);h.rotation.x=-.25;stick(h)}
  if(L.mohawk){const k=new THREE.Mesh(new THREE.BoxGeometry(hs.x*.18,hs.y*.45,hs.z*1.05),toon(L.mohawk));k.position.set(hc.x,hc.y+hs.y*.55,hc.z-hs.z*.05);stick(k)}}
// bulk build: push bind-pose vertices away from their bone axis (inverse of Phantom's slim); call after dress (geometry already cloned)
const BULK=[[/spine|hips/,1],[/shoulder/,1.4],[/upper_arm|forearm/,1.05],[/thigh|shin/,1]];
function bulk(R,f){R.root.traverse(mesh=>{if(!mesh.isSkinnedMesh)return;const geo=mesh.geometry,si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight,bones=mesh.skeleton.bones,inv=mesh.matrixWorld.clone().invert(),pos=geo.attributes.position,v=V3(),d=V3(),q=V3();
  const ax=bones.map(b=>{const wk=BULK.find(([r])=>r.test(b.name))?.[1],c=b.children.find(o=>o.isBone),a=b.getWorldPosition(V3()).applyMatrix4(inv);return {k:wk?1+(f-1)/wk:1,a,d:c?c.getWorldPosition(V3()).applyMatrix4(inv).sub(a):V3()}});
  for(let i=0;i<pos.count;i++){let b=0,w=-1;for(let k=0;k<4;k++){const ww=sw.getComponent(i,k);if(ww>w){w=ww;b=si.getComponent(i,k)}}const A=ax[b];if(A.k===1)continue;
    v.fromBufferAttribute(pos,i);const L2=A.d.lengthSq(),t=L2?Math.min(1,Math.max(0,d.subVectors(v,A.a).dot(A.d)/L2)):0;q.copy(A.a).addScaledVector(A.d,t);v.sub(q).multiplyScalar(A.k).add(q);pos.setXYZ(i,v.x,v.y,v.z)}
  geo.computeVertexNormals()})}
const GANG={v:{look:()=>({jacket:pick(['#5a5f6a','#3d5a3a','#6a3a3a']),tee:'#2a2a30',pants:'#34405a',boots:'#e8e8e8',hair:'#22252c'}),hp:40},
  p:{look:()=>({jacket:'#1c1c22',tee:'#c8203a',pants:'#2a2a3a',boots:'#111111',mohawk:pick(['#ff2fa0','#ffd23a'])}),hp:32,spd:3.3,dmg:6},
  b:{look:()=>({jacket:'#d8d2c4',tee:'#d8d2c4',pants:'#4a5236',boots:'#2a2018'}),hp:110,spd:1.9,dmg:15,heavy:1,bulk:1.4,h:2.15}};
const RA={Walking:'Jog_Fwd_Loop',Idle:'Idle_Loop',Punch:'Punch_Cross',Death:'Death01',Dance:'Dance_Loop',Hit:'Hit_Chest'}; // generic action names -> UAL clips
function spawnGang(x,z,kind='v'){const K=GANG[kind],R=makeChar(ual,(K.h||1.85)/HEADY,()=>'#ffffff');dress(R,K.look());if(K.bulk)bulk(R,K.bulk);
  for(const [a,c] of Object.entries(RA))R.acts[a]=R.acts[c];
  const r={ch:R,x,z,face:0,hp:K.hp,state:'walk',st:0,cd:rand(40,90),kx:0,kz:0,spd:K.spd,dmg:K.dmg,heavy:K.heavy,gun:K.gun};R.root.position.set(x,0,z);play(R,'Walking');K.make?.(r);robots.push(r);return r}
// Deadeye: sharpshooter of The Beast's gang. Returns the character and the crossbow tip (for the laser sight and bolts).
const DEADEYE={jacket:'#4a4f58',tee:'#2a2a2a',pants:'#5a3a1a',boots:'#2a1a10',hair:'#111111',hairStyle:'buzzed',skin:'#5a3a2a'};
function makeDeadeye(){const R=makeChar(ual,1.95/HEADY,()=>'#ffffff');dress(R,DEADEYE);R.root.updateMatrixWorld(true);
  const hand=R.bone('DEF-handR'),p=hand.getWorldPosition(V3()),dir=p.clone().sub(R.bone('DEF-forearmR').getWorldPosition(V3())).normalize();
  const bow=new THREE.Group(),stock=new THREE.Mesh(new THREE.BoxGeometry(.06,.07,.5),toon('#5a3a1a')),limb=new THREE.Mesh(new THREE.BoxGeometry(.55,.04,.05),toon('#9aa4b4')),tip=new THREE.Object3D();
  stock.position.z=.12;limb.position.z=.34;tip.position.z=.38;bow.add(stock,limb,tip);bow.position.copy(p);bow.lookAt(p.clone().add(dir));scene.add(bow);hand.attach(bow);
  return {ch:R,tip}}
const laserSight=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(),V3()]),new THREE.LineBasicMaterial({color:'#ff2020'}));laserSight.visible=false;scene.add(laserSight);
function aimLaser(from,to){laserSight.visible=!!from;if(from)laserSight.geometry.setFromPoints([from,to])} // aimLaser() hides it
// gods: Ares (bronze skin, gold armour, fire sword) and Zeus (white robes and beard). A glowing blade in the right hand, along the forearm.
function handBlade(R,len,col,s='R'){R.root.updateMatrixWorld(true);const hand=R.bone('DEF-hand'+s),p=hand.getWorldPosition(V3()),dir=p.clone().sub(R.bone('DEF-forearm'+s).getWorldPosition(V3())).normalize(),
  b=new THREE.Mesh(new THREE.BoxGeometry(.08,.1,len),glowM(col));b.geometry.translate(0,0,len/2+.05);b.position.copy(p);b.lookAt(p.clone().add(dir));scene.add(b);hand.attach(b);return b}
// katana in the s hand: blade continues the forearm, tilted forward (hangs low and forward at rest, thrusts on punches)
function katana(R,s){R.root.updateMatrixWorld(true);const hand=R.bone('DEF-hand'+s),p=hand.getWorldPosition(V3()),k=new THREE.Group(),
    steel=toon('#f2f4fa',{emissive:'#4a4466'}),dark=toon('#1a1420'),add=(g,m,z)=>{const o=new THREE.Mesh(g,m);o.position.z=z;o.castShadow=true;k.add(o);return o};
  add(new THREE.CylinderGeometry(.024,.024,.3,8).rotateX(Math.PI/2),dark,-.05);                       // wrapped grip
  add(new THREE.CylinderGeometry(.075,.075,.018,14).rotateX(Math.PI/2),toon('#9a8450'),.11);            // tsuba
  add(new THREE.BoxGeometry(.035,.1,.9).translate(0,0,.45),steel,.12);                  // blade
  add(new THREE.BoxGeometry(.04,.02,.88).translate(0,.055,.44),glowM('#c8a8ff'),.12); // violet glint on the edge
  add(new THREE.ConeGeometry(.05,.16,4).rotateX(Math.PI/2).scale(.7,1,1),steel,1.1);  // kissaki
  const dir=p.clone().sub(R.bone('DEF-forearm'+s).getWorldPosition(V3())).normalize();k.position.copy(p);k.lookAt(p.clone().add(dir).add(V3().set(0,0,.6)));scene.add(k);hand.attach(k);return k}
// Ares hero gear: sword in the right hand, hoplon on the left forearm (as the boss), flaming greatsword shown in the Fureur form
function aresGear(R){R.root.updateMatrixWorld(true);const gold=toon('#c99a20');
  const mk=(len,w,mat)=>{const k=new THREE.Group(),b=new THREE.Mesh(new THREE.BoxGeometry(w,.03,len).translate(0,0,len/2+.2),mat),g=new THREE.Mesh(new THREE.BoxGeometry(w*3.4,.05,.06),gold),h=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.22,8).rotateX(Math.PI/2),toon('#3a2414'));
    g.position.z=.18;h.position.z=.06;k.add(b,g,h);k.traverse(o=>o.castShadow=true);const hand=R.bone('DEF-handR'),p=hand.getWorldPosition(V3()),dir=p.clone().sub(R.bone('DEF-forearmR').getWorldPosition(V3())).normalize();
    k.position.copy(p);k.lookAt(p.clone().add(dir).add(V3().set(0,0,.5)));scene.add(k);hand.attach(k);return k};
  R.sword=mk(1.05,.1,toon('#dfe6ee',{emissive:'#2a3240'}));R.great=mk(1.7,.17,glowM('#ff6a20'));R.great.visible=false;
  const sh=new THREE.Group();sh.add(new THREE.Mesh(new THREE.CylinderGeometry(.4,.4,.05,24),toon('#b07a2a')),new THREE.Mesh(new THREE.TorusGeometry(.4,.03,6,24).rotateX(Math.PI/2),gold),new THREE.Mesh(new THREE.TorusGeometry(.17,.035,6,20).rotateX(Math.PI/2),toon('#8a1414')));
  sh.children[2].position.y=.04;R.shield=stick(R,'DEF-forearmL',sh,boneAt(R,'DEF-forearmL').lerp(boneAt(R,'DEF-handL'),.55).add(V3().set(0,.11,0)))}
// sniper rifle in the right hand, along the forearm (an arm-mounted long gun: aims wherever the punch goes)
function rifle(R){R.root.updateMatrixWorld(true);const hand=R.bone('DEF-handR'),p=hand.getWorldPosition(V3()),k=new THREE.Group(),dk=toon('#2a2c30'),wood=toon('#4a3020'),
    add=(g,m,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(0,y,z);o.castShadow=true;k.add(o);return o};
  add(new THREE.BoxGeometry(.07,.13,.34),wood,-.02,-.12);                                            // stock
  add(new THREE.BoxGeometry(.08,.11,.5),dk,0,.25);                                                    // receiver
  add(new THREE.CylinderGeometry(.024,.028,.75,8).rotateX(Math.PI/2),dk,.02,.87);                     // barrel
  add(new THREE.CylinderGeometry(.038,.038,.32,10).rotateX(Math.PI/2),toon('#111214'),.11,.22);       // scope
  R.muzzle=add(new THREE.BoxGeometry(.03,.03,.03),glowM('#ff2020'),-.04,1.2);                                 // laser emitter
  const dir=p.clone().sub(R.bone('DEF-forearmR').getWorldPosition(V3())).normalize();k.position.copy(p);k.lookAt(p.clone().add(dir).add(V3().set(0,0,.4)));scene.add(k);hand.attach(k);return k}
// gear kit: meshes stuck on bones in the bind pose. Call right after makeChar/dress/bulk, before any animation (the character faces +z, its left is +x).
const UPY=new THREE.Vector3(0,1,0),boneAt=(R,n)=>{R.root.updateMatrixWorld(true);return R.bone(n).getWorldPosition(V3())};
function stick(R,n,m,pos){m.position.copy(pos);m.castShadow=true;scene.add(m);R.bone(n).attach(m);return m}
function part(R,n,geo,mat,off=[0,0,0],rot){const m=new THREE.Mesh(geo,mat);if(rot)m.rotation.set(...rot);const p=boneAt(R,n).add(V3().set(...off));if(n==='DEF-head')p.y+=R.root.scale.x*.085;return stick(R,n,m,p)} // head offsets are from the skull centre (the bone sits at its base)
// a tapered tube from bone a to bone b (armour sleeve, bracer, fur), stuck on a; k0/k1 trim its start/end along the segment
function seg(R,a,b,r0,r1,mat,k0=0,k1=1){const p=boneAt(R,a),d=boneAt(R,b).sub(p),L=d.length()*(k1-k0),g=new THREE.CylinderGeometry(r1,r0,L,10);g.translate(0,L/2,0);
  const m=new THREE.Mesh(g,mat);m.quaternion.setFromUnitVectors(UPY,d.clone().normalize());return stick(R,a,m,p.addScaledVector(d,k0))}
const steel=()=>toon('#8e9aae',{emissive:'#121822'}),both=m=>(m.side=THREE.DoubleSide,m);
// Ares: full steel plate, Corinthian helmet with red crest, red cape, real sword (fire in phase 2: R.ignite()), round bronze shield
function makeAres(){const R=makeChar(ual,2.4/HEADY,()=>'#ffffff');dress(R,{jacket:'#3a4250',tee:'#4a5262',skin:'#3a4250',pants:'#3a4250',boots:'#2a3038'});bulk(R,1.3);
  const st=steel(),dk=toon('#5a6474'),gold=toon('#c99a20'),red=toon('#8a1414');
  part(R,'DEF-head',new THREE.SphereGeometry(.16,16,12),st,[0,.04,0]).scale.set(1,1.15,1.15);                       // helmet bowl
  part(R,'DEF-head',new THREE.BoxGeometry(.24,.2,.05),st,[0,-.06,.15]);part(R,'DEF-head',new THREE.BoxGeometry(.26,.03,.3),gold,[0,.02,.0]);                                              // face guard
  for(const s of [-1,1])part(R,'DEF-head',new THREE.BoxGeometry(.07,.025,.02),glowM('#ff3a1a'),[s*.05,.0,.18]);      // eyes in the slit
  part(R,'DEF-head',new THREE.BoxGeometry(.08,.24,.46),red,[0,.25,-.04]);                                               // crest
  part(R,'DEF-head',new THREE.BoxGeometry(.05,.3,.08),red,[0,.12,-.3]);                                               // crest tail
  for(const s of [-1,1]){part(R,'DEF-upper_arm'+(s>0?'L':'R'),new THREE.SphereGeometry(.14,12,8,0,Math.PI*2,0,Math.PI*.55),st,[s*.04,.03,0]).scale.set(1.2,.75,1.1); // pauldrons
    seg(R,'DEF-upper_arm'+(s>0?'L':'R'),'DEF-forearm'+(s>0?'L':'R'),.1,.09,dk,.25,1);seg(R,'DEF-forearm'+(s>0?'L':'R'),'DEF-hand'+(s>0?'L':'R'),.1,.085,st,.1,1); // arm plates, bracers
    part(R,'DEF-hand'+(s>0?'L':'R'),new THREE.SphereGeometry(.085,10,8),st);                                         // gauntlet
    seg(R,'DEF-thigh'+(s>0?'L':'R'),'DEF-shin'+(s>0?'L':'R'),.14,.12,dk,.35,1);seg(R,'DEF-shin'+(s>0?'L':'R'),'DEF-foot'+(s>0?'L':'R'),.12,.1,st,0,.95)} // cuisses, greaves
  part(R,'DEF-spine002',new THREE.BoxGeometry(.62,.55,.16),st,[0,.12,.2]);                                            // breastplate
  part(R,'DEF-spine002',new THREE.BoxGeometry(.6,.55,.12),st,[0,.12,-.2]);                                            // backplate
  part(R,'DEF-spine002',new THREE.BoxGeometry(.64,.06,.4),gold,[0,-.15,0]);                                           // belt
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2;part(R,'DEF-hips',new THREE.BoxGeometry(.11,.34,.03),i%2?red:dk,[Math.sin(a)*.27,-.18,Math.cos(a)*.24],[.15*Math.cos(a),a,0])} // pteruges
  const cape=part(R,'DEF-spine003',new THREE.PlaneGeometry(.75,1.5),both(toon('#6a0c0c')),[0,-.65,-.27]);cape.rotation.x=.08;
  // sword along the forearm, out of the right fist
  const hand=R.bone('DEF-handR'),p=boneAt(R,'DEF-handR'),dir=p.clone().sub(boneAt(R,'DEF-forearmR')).normalize(),sw=new THREE.Group();
  const blade=new THREE.Mesh(new THREE.BoxGeometry(.1,.03,1.15),toon('#dfe6ee',{emissive:'#2a3240'}));blade.position.z=.78;
  sw.add(blade,new THREE.Mesh(new THREE.BoxGeometry(.34,.05,.06),gold),new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.22,8).rotateX(Math.PI/2),toon('#3a2414')));
  sw.children[1].position.z=.2;sw.children[2].position.z=.08;sw.position.copy(p);sw.lookAt(p.clone().add(dir));scene.add(sw);hand.attach(sw);sw.traverse(o=>o.castShadow=true);
  R.blade=blade;R.ignite=()=>{blade.material=glowM('#ff6a20')};
  // hoplon strapped flat on the back of the left forearm (faces up in the bind pose, forward in guard)
  const sh=new THREE.Group(),disc=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.06,24),toon('#b07a2a'));
  sh.add(disc,new THREE.Mesh(new THREE.TorusGeometry(.48,.035,6,24).rotateX(Math.PI/2),gold),new THREE.Mesh(new THREE.TorusGeometry(.2,.04,6,20).rotateX(Math.PI/2),red));
  sh.children[2].position.y=.04;stick(R,'DEF-forearmL',sh,boneAt(R,'DEF-forearmL').lerp(boneAt(R,'DEF-handL'),.55).add(V3().set(0,.13,0)));
  return R}
// Zeus: old and powerful, no weapon. Bare torso, toga sash, bald crown with long white hair, big beard, laurel, gold bracers; R.bolt = glow in the right fist (shown when casting)
const ZEUS_LOOK={jacket:'#e6bc9c',tee:'#e6bc9c',skin:'#e6bc9c',pants:'#f2eee6',boots:'#c99a20'};
function makeZeus(){const R=makeChar(ual,2.5/HEADY,()=>'#ffffff');dress(R,ZEUS_LOOK);bulk(R,1.28);return zeusGear(R)}
function zeusGear(R){ // beard, long hair, laurel, toga, bracers, crackling R.post (shared by the boss and the playable Zeus)
  const wh=toon('#f4f4f4'),gold=toon('#d4a82a'),toga=both(toon('#f2eee6'));
  part(R,'DEF-head',new THREE.SphereGeometry(.19,16,12,0,Math.PI*2,0,Math.PI*.55),wh,[0,.01,-.03],[-.35,0,0]);       // hair on the crown, forehead left bare
  part(R,'DEF-head',new THREE.BoxGeometry(.36,.62,.13),wh,[0,-.28,-.14],[.12,0,0]);                                 // long hair down the back
  for(const s of [-1,1])part(R,'DEF-head',new THREE.BoxGeometry(.08,.52,.16),wh,[s*.2,-.2,.02],[0,0,s*.1]);     // locks over the shoulders
  part(R,'DEF-head',new THREE.SphereGeometry(.15,12,10),wh,[0,-.22,.09]).scale.set(1.05,1.7,.75);                    // full beard
  for(const s of [-1,1])part(R,'DEF-head',new THREE.BoxGeometry(.13,.045,.05),wh,[s*.07,-.07,.165],[0,0,s*.3]);    // moustache
  for(const s of [-1,1]){part(R,'DEF-head',new THREE.BoxGeometry(.12,.045,.05),wh,[s*.065,.06,.17],[0,0,-s*.25]);     // heavy brows
    part(R,'DEF-head',new THREE.BoxGeometry(.05,.02,.02),glowM('#fff7b0'),[s*.06,.025,.185]);                          // glowing eyes
    seg(R,'DEF-forearm'+(s>0?'L':'R'),'DEF-hand'+(s>0?'L':'R'),.085,.08,gold,.55,.95)}                                // gold bracers
  part(R,'DEF-head',new THREE.TorusGeometry(.18,.035,6,20),toon('#d4a82a'),[0,.1,0],[Math.PI/2+.15,0,0]);            // laurel
  part(R,'DEF-spine002',new THREE.BoxGeometry(.2,1,.05),toga,[.05,.1,.21],[0,0,.65]);                                  // sash over the left shoulder
  part(R,'DEF-spine002',new THREE.BoxGeometry(.2,1,.05),toga,[.05,.1,-.19],[0,0,-.65]);
  part(R,'DEF-hips',new THREE.CylinderGeometry(.32,.5,1,14,1,true),toga,[0,-.42,0]);                                 // robe skirt
  R.bolt=part(R,'DEF-handR',new THREE.SphereGeometry(.13,10,8),glowM('#fff7b0'));
  // static crackling around him: a spark every ~14 frames, more in phase 2 (r.p2), a storm when enraged (r.enr) with strikes to the floor
  const gm={},arc=(a,b,col,w,life)=>{const pts=[];for(let i=0;i<=8;i++){const k=i/8,j=i&&i<8?.18:0;pts.push(a.clone().lerp(b,k).add(V3().set(rand(-j,j),rand(-j,j),rand(-j,j))))} // thick glowing arc (bolt() is a 1px line)
    const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),16,w,4),gm[col]||=glowM(col));m.userData={life,max:life};scene.add(m);fx.push(m)};
  let t=0;R.post=r=>{if(!R.root.parent||!R.root.visible||r&&r.hp<=0)return;t++;const lv=r&&r.enr?2:r&&r.p2?1:0;if(t%[14,7,3][lv])return;
    const p=R.root.position,a=rand(0,6.28),y=p.y+rand(.6,2.7),R1=rand(.9,1.4+lv*.5),b=a+rand(-1.2,1.2),col=lv>1?'#ffe060':'#fff7b0';
    arc(V3().set(p.x+Math.cos(a)*.35,y,p.z+Math.sin(a)*.35),V3().set(p.x+Math.cos(b)*R1,y+rand(-.9,.9),p.z+Math.sin(b)*R1),col,.025+lv*.01,.14);
    if(lv>1&&t%12===0)arc(V3().set(p.x,p.y+2.6,p.z),V3().set(p.x+rand(-2.5,2.5),0,p.z+rand(-2.5,2.5)),col,.05,.18)};
  return R}
// Indigo: see-through mist creature. Legs sink into a swirling cloud, wisps rise off him (R.post runs each frame after the mixer)
let puffT;const puffTex=()=>puffT||(puffT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})());
function makeIndigo(){const R=makeRig(ual,2.6/HEADY,n=>n==='M_Joints'?'#b0a4ff':'#2c2878');for(const m of R.mats){m.transparent=true;m.opacity=.55;m.depthWrite=false}
  const pm=c=>noInk(new THREE.SpriteMaterial({map:puffTex(),color:c,transparent:true,opacity:.4,depthWrite:false})),k0=R.root.scale.x,
    cloud=[...Array(12)].map((_,i)=>{const s=new THREE.Sprite(pm(i%2?'#7a6cff':'#3a2c9a'));scene.add(s);return s}),wm=pm('#9a8cff');let t=0;
  R.post=()=>{t+=DT;const p=R.root.position,k=R.root.scale.x/k0,on=!!R.root.parent&&R.root.visible;
    cloud.forEach((s,i)=>{const a=t*(i%2?.9:-.7)+i*.52,h=(i%4)*.3;s.visible=on;s.position.set(p.x+Math.cos(a)*.45*k,(.5+h+Math.sin(t*2+i)*.08)*k,p.z+Math.sin(a)*.45*k);s.scale.setScalar((1.1-h*.4+.25*Math.sin(t*1.7+i))*k)});
    if(on&&(t*60|0)%2===0){const s=new THREE.Sprite(wm);s.position.set(p.x+rand(-.4,.4)*k,rand(.3,2.8)*k,p.z+rand(-.4,.4)*k);s.userData={v:new THREE.Vector3(rand(-.3,.3),rand(.6,1.3),rand(-.3,.3)),ng:1,life:1.2,max:1.2};scene.add(s);fx.push(s)}};
  return R}
// The Beast, phase 2 werewolf: swapped in for the man at the roar. Hunched (R.post runs after each mixer update), long arms, wolf skull with open jaws, mane, tail, claws
function makeWerewolf(){const R=makeChar(ual,2.9/HEADY,()=>'#ffffff');dress(R,{jacket:'#5a4a3e',tee:'#a8987e',skin:'#5a4a3e',pants:'#2e3242',boots:'#3a2e26'});bulk(R,1.7);
  const K=1.5,hp=(geo,mat,off,rot)=>part(R,'DEF-head',geo.scale(K,K,K),mat,off.map(v=>v*K),rot),fur=toon('#4a3c32'),lt=toon('#8a7a64'),ivory=toon('#ece4d2'),dark=toon('#111111'),eye=glowM('#ff2020');
  hp(new THREE.CylinderGeometry(.07,.13,.36,8).rotateX(Math.PI/2),fur,[0,-.02,.27]);                  // muzzle
  hp(new THREE.BoxGeometry(.09,.07,.07),dark,[0,.03,.45]);                                              // nose
  hp(new THREE.BoxGeometry(.15,.05,.3),lt,[0,-.15,.22],[.35,0,0]);                                      // open lower jaw
  hp(new THREE.BoxGeometry(.13,.05,.24),toon('#5a0a0a'),[0,-.1,.22]);                                   // mouth
  hp(new THREE.BoxGeometry(.32,.06,.09),fur,[0,.1,.15]);                                                // brow ridge
  for(const s of [-1,1]){hp(new THREE.ConeGeometry(.025,.1,4),ivory,[s*.05,-.1,.38],[Math.PI,0,0]);  // fangs
    hp(new THREE.ConeGeometry(.022,.08,4),ivory,[s*.05,-.15,.3]);
    hp(new THREE.BoxGeometry(.08,.03,.03),eye,[s*.08,.06,.18],[0,0,s*.3]);                               // red eyes
    hp(new THREE.ConeGeometry(.07,.28,4),fur,[s*.12,.24,-.04],[-.2,0,-s*.35]);                          // ears
    const sd=s>0?'L':'R',f=boneAt(R,'DEF-forearm'+sd),h=boneAt(R,'DEF-hand'+sd),d=h.clone().sub(f).normalize();
    seg(R,'DEF-forearm'+sd,'DEF-hand'+sd,.1,.07,fur,.2,.9);                                                             // furry forearms
    for(const j of [-1,0,1]){const c=new THREE.Mesh(new THREE.ConeGeometry(.035,.32,4),ivory);c.quaternion.setFromUnitVectors(UPY,d);stick(R,'DEF-hand'+sd,c,h.clone().addScaledVector(d,.24).add(V3().set(0,-.02,j*.06)))} // claws
    for(const j of [-1,0,1])part(R,'DEF-foot'+sd,new THREE.ConeGeometry(.03,.14,4),ivory,[j*.05,-.05,.16],[Math.PI/2,0,0])} // toe claws
  part(R,'DEF-spine003',new THREE.SphereGeometry(.22,12,8),fur,[0,.16,-.14]).scale.set(1.4,.7,.9);                  // mane
  for(let i=0;i<7;i++)part(R,'DEF-spine003',new THREE.ConeGeometry(.07,.3,5),i%2?lt:fur,[(i-3)*.08,.24,-.22],[-.7,0,-(i-3)*.18]); // mane spikes
  part(R,'DEF-hips',new THREE.ConeGeometry(.11,.8,6),fur,[0,-.2,-.45],[-2,0,0]);                                       // tail
  const B=n=>R.bone(n),bend=(b,a)=>{if(b.userData.q&&b.quaternion.equals(b.userData.q))return;b.rotation.x+=a;b.userData.q=b.quaternion.clone()}; // some clips have no track for a bone: never stack the edit on last frame's
  R.post=()=>{bend(B('DEF-spine002'),.3);bend(B('DEF-neck'),-.25);for(const s of 'LR'){B('DEF-upper_arm'+s).scale.y=1.15;B('DEF-forearm'+s).scale.y=1.1}};
  return R}
// Cerberus (primitives, faces +z): mastiff body, jointed legs with paws, 3 necks to snarling heads (mouth and eyes glow in each head's element), spiked collars, snake tail.
// API used by the levels: heads[i] (hide when it falls; a charred stump stays), legs[i].rotation.x (walk), mats (toon only, for flashes)
function makeCerberus(cols){const root=new THREE.Group(),mats=[],m=c=>{const t=toon(c);mats.push(t);return t},
    add=(geo,mat,x,y,z,p=root)=>{const o=new THREE.Mesh(geo,typeof mat==='string'?m(mat):mat);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o};
  const BODY='#2a2228',DARK='#1a1418',IV='#e8dcc4',MET='#6a6a74';
  add(new THREE.SphereGeometry(.95,14,10),BODY,0,1.95,.7).scale.set(1,.95,1.15);                                   // chest
  add(new THREE.SphereGeometry(.75,12,10),BODY,0,1.75,-.95);                                                       // hindquarters
  add(new THREE.CapsuleGeometry(.68,1.2,6,12),BODY,0,1.8,-.1).rotation.x=Math.PI/2;                                // belly
  for(let i=0;i<6;i++)add(new THREE.ConeGeometry(.09,.4,5),DARK,0,2.65-i*.1,.9-i*.38).rotation.x=-.5;                // spine ridge
  const legs=[[-.62,.95,1],[.62,.95,1],[-.55,-1.05,-1],[.55,-1.05,-1]].map(([x,z,f])=>{const g=new THREE.Group();g.position.set(x,1.6,z);root.add(g);
    add(new THREE.CylinderGeometry(.27,.19,.95,8),BODY,0,-.42,f>0?.05:-.1,g).rotation.x=f>0?-.12:.25;              // upper leg
    add(new THREE.CylinderGeometry(.17,.13,.75,8),BODY,0,-1.15,f>0?.05:-.05,g).rotation.x=f>0?.1:-.2;               // lower leg
    add(new THREE.BoxGeometry(.34,.16,.44),DARK,0,-1.52,.12,g);                                                    // paw
    for(const j of [-1,0,1])add(new THREE.ConeGeometry(.04,.16,4),IV,j*.1,-1.56,.38,g).rotation.x=Math.PI/2;      // claws
    return g});
  const UP=new THREE.Vector3(0,1,0),heads=cols.map((c,i)=>{const k=i-1,base=new THREE.Vector3(k*.5,2.3,1.25),end=new THREE.Vector3(k*.95,2.75,2.05),d=end.clone().sub(base);
    const neck=add(new THREE.CylinderGeometry(.24,.32,d.length(),10),BODY,0,0,0);neck.position.copy(base).addScaledVector(d,.5);neck.quaternion.setFromUnitVectors(UP,d.clone().normalize());
    add(new THREE.CylinderGeometry(.25,.25,.08,10),toon('#3a0806',{emissive:'#7a1a06'}),0,0,0).position.copy(end);  // charred stump, hidden inside the head while it lives
    const g=new THREE.Group();g.position.copy(end);g.rotation.y=k*.35;root.add(g);
    add(new THREE.BoxGeometry(.58,.5,.6),BODY,0,0,0,g);                                                             // skull
    add(new THREE.BoxGeometry(.4,.26,.5),BODY,0,-.06,.5,g);                                                         // snout
    add(new THREE.BoxGeometry(.17,.11,.09),DARK,0,.02,.76,g);                                                       // nose
    add(new THREE.BoxGeometry(.62,.08,.12),DARK,0,.2,.28,g);                                                        // brow ridge
    add(new THREE.BoxGeometry(.36,.09,.46),DARK,0,-.3,.42,g).rotation.x=.38;                                        // open lower jaw
    add(new THREE.BoxGeometry(.3,.12,.4),glowM(c),0,-.2,.46,g);                                                     // glowing mouth (breath)
    for(const s of [-1,1]){add(new THREE.ConeGeometry(.035,.13,4),IV,s*.13,-.22,.68,g).rotation.x=Math.PI;        // fangs
      add(new THREE.ConeGeometry(.03,.1,4),IV,s*.12,-.34,.58,g);
      add(new THREE.BoxGeometry(.11,.05,.04),glowM(c),s*.16,.11,.31,g).rotation.z=s*.3;                            // eyes
      const e=add(new THREE.ConeGeometry(.11,.32,4),DARK,s*.22,.34,-.12,g);e.rotation.set(-.4,0,-s*.3)}             // ears
    add(new THREE.TorusGeometry(.33,.07,6,16),MET,0,-.05,-.32,g);                                                   // spiked collar
    for(let a=0;a<6;a++){const t=a/6*Math.PI*2,sp=add(new THREE.ConeGeometry(.05,.18,4),'#b8b8c0',Math.cos(t)*.4,-.05+Math.sin(t)*.4,-.32,g);sp.rotation.z=t-Math.PI/2}
    return g});
  let p=new THREE.Vector3(0,1.9,-1.6);for(let i=0;i<6;i++){const r=.2-i*.025;add(new THREE.SphereGeometry(r,8,6),i%2?'#3a5a2a':'#2a4a22',p.x,p.y,p.z);p.add(V3().set(0,.16-i*.045,-.26))} // snake tail
  add(new THREE.BoxGeometry(.2,.13,.3),'#3a5a2a',p.x,p.y,p.z+.1);for(const s of [-1,1])add(new THREE.BoxGeometry(.04,.03,.03),glowM('#9aff40'),p.x+s*.07,p.y+.05,p.z+.25);
  scene.add(root);return {root,mats,acts:{},mixer:{update(){}},heads,legs}}
/* ---------- playable hero, picked in the menu (localStorage mbHero): look, effect colour, L special, power-up form. lock = progress needed (mbLevel) ---------- */
const HEROES={thunder:{name:'THUNDERSTRUCK',col:CYAN,fx:'#bff8ff',form:'⚡ POWER-UP'},
  hawkees:{name:'HAWKEES',col:'#ff8a2a',fx:'#ffb347',form:'🔥 PHÉNIX',sp:'fire',perk:'burn',hp:92,look:{jacket:'#b4b8be',tee:'#2a2a30',pants:'#4a4030',boots:'#2a1a10',hair:'#141010',hairStyle:'buzzed+long',skin:'#c8946a'}},
  phantom:{name:'PHANTOM',col:'#b48cff',fx:'#d8c4ff',form:'» HYPERVITESSE',sp:'blitz',perk:'speed',atk:1.1,hp:92,look:{jacket:'#2a2238',tee:'#3a2a58',pants:'#2a2238',boots:'#111111',hair:'#111111',hairStyle:'buzzed',skin:'#fff0ea',skinK:1.3}},
  deadeye:{name:'DEADEYE',col:'#ff3030',fx:'#ff6a6a',form:'◎ ŒIL DE LYNX',sp:'laser',perk:'zap',look:DEADEYE,lock:3},
  ares:{name:'ARÈS',col:'#ff6a20',fx:'#ffa040',form:'⚔ FUREUR',sp:'spin',perk:'dmg',atk:1.1,look:{jacket:'#c99a20',tee:'#c99a20',skin:'#a0522d',pants:'#811111',boots:'#5a3a1a',hair:'#c99a20'},blade:'#ff8a2a',lock:5},
  zeus:{name:'ZEUS',col:'#fff7b0',fx:'#fff7b0',form:'⚡ OLYMPIEN',look:ZEUS_LOOK,lock:7,h:2.4,hp:110},
  beast:{name:'THE BEAST',col:'#ff6a50',fx:'#ffb090',form:'🐺 LOUP-GAROU',sp:'beast',perk:'dmg',atk:1.1,hp:110,look:{jacket:'#b07a58',tee:'#b07a58',skin:'#b07a58',pants:'#3a3f52',boots:'#1e1a18',hair:'#1a1412'},lock:2,h:2.35},
  indigo:{name:'INDIGO',col:'#9a8cff',fx:'#c8beff',form:'✦ SURCHARGE',sp:'copy',look:{jacket:'#8a7cff',tee:'#6a5cff',skin:'#b0a4ff',pants:'#6a5cff',boots:'#4a3cc8',gloves:'#8a7cff'},lock:4},
  karnak:{name:'KARNAK',col:'#ffa020',fx:'#ffc860',form:'▣ OVERDRIVE',sp:'armor',perk:'armor',atk:1.1,hp:110,look:{jacket:'#2e3846',tee:'#3a4656',pants:'#2e3846',boots:'#1e242c',gloves:'#2e3846',skin:'#e08a2a'},lock:6},
  necrosis:{name:'NECROSIS',col:'#7cff6a',fx:'#b0ff9a',form:'☣ HYDE',sp:'hex',perk:'dmg',look:{jacket:'#1a1a1e',tee:'#3a1a3a',pants:'#1a1a1e',boots:'#0e0e10',hair:'#d8d8d0',skin:'#d8cfc0'},lock:6},
  aetos:{name:'AETOS',col:'#6ab8ff',fx:'#bfe4ff',form:'✧ FORME ASTRALE',sp:'astral',perk:'heal',atk:.6,hp:92,look:{jacket:'#2a3a6a',tee:'#e8e2d0',pants:'#2a3a6a',boots:'#5a4630',hair:'#5a3a22',hairStyle:'long',skin:'#c8946a'},lock:6}};
// gear of the 3 rebels (campaign heroes who join after the Underworld), shared by the game and the gallery
function heroGear(R,id){const st=toon('#3a4656',{emissive:'#0c1018'}),dk=toon('#1e242c');
  if(id==='karnak'){bulk(R,1.2);const fur=toon('#e08a2a'),wh=toon('#f4eee0'),blk=toon('#151515'),cy=glowM('#40d8ff');  // tiger-man in tech armour
    part(R,'DEF-head',new THREE.BoxGeometry(.16,.1,.12),wh,[0,-.07,.15]);part(R,'DEF-head',new THREE.BoxGeometry(.07,.05,.04),blk,[0,-.03,.21]); // muzzle, nose
    for(const s of [-1,1]){part(R,'DEF-head',new THREE.ConeGeometry(.06,.14,4),fur,[s*.11,.13,-.02],[0,0,-s*.3]);part(R,'DEF-head',new THREE.BoxGeometry(.06,.025,.02),glowM('#ffd040'),[s*.06,.03,.17]); // ears, amber eyes
      for(const y of [.1,.04])part(R,'DEF-head',new THREE.BoxGeometry(.02,.05,.2),blk,[s*.15,y,0])} // stripes
    part(R,'DEF-head',new THREE.BoxGeometry(.03,.08,.2),blk,[0,.15,0]);
    part(R,'DEF-spine002',new THREE.BoxGeometry(.44,.32,.1),st,[0,.02,.17]);part(R,'DEF-spine002',new THREE.BoxGeometry(.26,.035,.02),cy,[0,.08,.23]); // chest plate + light strip
    part(R,'DEF-spine002',new THREE.BoxGeometry(.44,.32,.1),st,[0,.02,-.17]);
    const pod=R.pod=part(R,'DEF-spine003',new THREE.BoxGeometry(.24,.18,.3),dk,[.25,.22,-.12]);for(let i=0;i<4;i++)part(R,'DEF-spine003',new THREE.CylinderGeometry(.03,.03,.04,8).rotateX(Math.PI/2),glowM('#ff4020'),[.19+(i%2)*.12,.18+(i>>1)*.08,.04]); // missile pod
    for(const s of [-1,1]){const sd=s>0?'L':'R';part(R,'DEF-upper_arm'+sd,new THREE.SphereGeometry(.15,12,8,0,Math.PI*2,0,Math.PI*.55),st,[s*.04,.03,0]).scale.set(1.2,.8,1.1);
      seg(R,'DEF-forearm'+sd,'DEF-hand'+sd,.11,.1,st,.1,1);part(R,'DEF-hand'+sd,new THREE.SphereGeometry(.1,10,8),dk);seg(R,'DEF-shin'+sd,'DEF-foot'+sd,.12,.1,st,0,.95)}
    R.muzzle=part(R,'DEF-forearmR',new THREE.CylinderGeometry(.05,.05,.08,10),cy,[0,-.12,0]);  // arm cannon emitter
    R.claws=[];for(const sd of 'LR'){const f=boneAt(R,'DEF-forearm'+sd),h=boneAt(R,'DEF-hand'+sd),d=h.clone().sub(f).normalize();
      for(const j of [-1,0,1]){const c=new THREE.Mesh(new THREE.ConeGeometry(.03,.36,4),glowM('#ffb040'));c.quaternion.setFromUnitVectors(UPY,d);c.visible=false;R.claws.push(stick(R,'DEF-hand'+sd,c,h.clone().addScaledVector(d,.25).add(V3().set(0,-.02,j*.06))))}}
    part(R,'DEF-hips',new THREE.ConeGeometry(.07,.8,6),fur,[0,-.15,-.42],[-2,0,0])}                          // tail
  else if(id==='necrosis'){const tox=glowM('#7cff6a');                                                     // Jekyll: dark coat, green magic; Hyde spikes shown in the form
    part(R,'DEF-hips',new THREE.CylinderGeometry(.3,.42,.9,14,1,true),both(toon('#1a1a1e')),[0,-.36,0]);    // long coat tails
    for(const s of [-1,1])part(R,'DEF-head',new THREE.BoxGeometry(.05,.02,.02),tox,[s*.06,.025,.18]);
    R.orb=part(R,'DEF-handL',new THREE.SphereGeometry(.1,10,8),tox);
    R.hyde=[];for(let i=0;i<5;i++)R.hyde.push(part(R,'DEF-spine003',new THREE.ConeGeometry(.06,.3,5),toon('#4a5a3a'),[(i-2)*.1,.2,-.2],[-.8,0,-(i-2)*.2]));
    for(const sd of 'LR')R.hyde.push(seg(R,'DEF-forearm'+sd,'DEF-hand'+sd,.13,.1,toon('#5a6a48'),.1,1));R.hyde.forEach(o=>o.visible=false)}
  else if(id==='beast'){bulk(R,1.45);const fur=toon('#4a3c32'),iv=toon('#ece4d2');R.wolf=[];const w=o=>(o.visible=false,R.wolf.push(o),o);
    w(part(R,'DEF-head',new THREE.CylinderGeometry(.06,.1,.26,8).rotateX(Math.PI/2),fur,[0,-.03,.2]));w(part(R,'DEF-head',new THREE.BoxGeometry(.07,.05,.05),toon('#111111'),[0,0,.33])); // muzzle, nose
    for(const s of [-1,1]){w(part(R,'DEF-head',new THREE.ConeGeometry(.06,.22,4),fur,[s*.1,.2,-.03],[-.2,0,-s*.35]));w(part(R,'DEF-head',new THREE.BoxGeometry(.06,.025,.02),glowM('#ff2020'),[s*.06,.05,.15]));
      const sd=s>0?'L':'R',f=boneAt(R,'DEF-forearm'+sd),h=boneAt(R,'DEF-hand'+sd),d=h.clone().sub(f).normalize();
      for(const j of [-1,0,1]){const c=new THREE.Mesh(new THREE.ConeGeometry(.03,.28,4),iv);c.quaternion.setFromUnitVectors(UPY,d);w(stick(R,'DEF-hand'+sd,c,h.clone().addScaledVector(d,.22).add(V3().set(0,-.02,j*.05))))}}
    w(part(R,'DEF-spine003',new THREE.SphereGeometry(.2,12,8),fur,[0,.14,-.12])).scale.set(1.4,.7,.9);w(part(R,'DEF-hips',new THREE.ConeGeometry(.09,.7,6),fur,[0,-.2,-.4],[-2,0,0]))}
  else if(id==='indigo'){for(const m of R.mats){m.transparent=true;m.opacity=.8}for(const s of [-1,1])part(R,'DEF-head',new THREE.BoxGeometry(.06,.025,.02),glowM('#e0d8ff'),[s*.06,.03,.17])}
  else if(id==='aetos'){const au=toon('#d4a82a');                                                            // mystic: hooded robe, eagle amulet, potion belt
    part(R,'DEF-hips',new THREE.CylinderGeometry(.3,.46,.95,14,1,true),both(toon('#2a3a6a')),[0,-.38,0]);
    part(R,'DEF-spine002',new THREE.OctahedronGeometry(.07),glowM('#9ad8ff'),[0,.12,.2]);part(R,'DEF-spine002',new THREE.TorusGeometry(.09,.015,6,16),au,[0,.12,.19]);
    part(R,'DEF-spine002',new THREE.BoxGeometry(.66,.05,.4),toon('#5a4630'),[0,-.17,0]);
    ['#ff5a3a','#7cff6a','#c86aff'].forEach((c,i)=>part(R,'DEF-spine002',new THREE.CylinderGeometry(.035,.045,.12,8),glowM(c),[-.2+i*.1,-.2,.2]))}
  return R}
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}}; // storage can be blocked (private mode)
let HID=window.MB_HERO||store('mbHero'); // MB_HERO: a page that forces its hero (Evil Run plays a boss)
if(!HEROES[HID]||!window.MB_HERO&&(HEROES[HID].lock||0)>+(store('mbLevel')||1))HID='thunder';
const HERO=HEROES[HID],HC=HERO.fx,THUNDER={jacket:'#1b1d2a',tee:'#1b1d2a',pants:'#1b1d2a',boots:'#1b1d2a',gloves:'#1b1d2a',joints:CYAN,hair:'#a07840'}; // Thunderstruck: black suit, cyan joints, short dark-blond hair
if(ubc){H.root.traverse(o=>{if(o.isMesh)o.visible=false});Object.assign(H,makeUBC(HERO.h||2.05,{...H}))} // textured body, the old rig drives it
if(HERO.look){H.root.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh)o.visible=false});dress(H,HERO.look);if(HERO.sp==='spin')aresGear(H);else if(HID==='zeus'){bulk(H,1.28);zeusGear(H);H.bolt.visible=false}else if(HERO.blade)handBlade(H,1,HERO.blade);else heroGear(H,HID)} // hide Thunderstruck's bolt and visor
else if(ubc){dress(H,THUNDER);thunderGear(0)}
play(H,ANIM.idle);
document.querySelector('#hud b').textContent=HERO.name;
const FIRE=HERO.sp==='fire',FLY_T=180,TSTOP=240; // Hawkees: fire instead of lightning, flies (3 s of hover per jump) instead of teleporting, G stops time (4 s)
const ZEUS=HID==='zeus',AEGIS_T=240,H0S=H.root.scale.x; // playable Zeus: gold lightning from the sky, thunderbolt javelin, storm cloud, lightning ride, Aegis reflects shots, grows in the Olympien form
if(ZEUS){const h=document.getElementById('help');h.innerHTML=h.innerHTML.replace('G : invisible','G : Égide (renvoie les tirs)').replace('(+direction : téléport)','(+direction : chevauchée d’éclair)').replace('poings chargés (maintenir : rayon, vide la barre bleue)','foudre (maintenir : nuage d’orage, vide la barre bleue)').replace('L : tempête','L : colère divine')}
const aegis=new THREE.Mesh(new THREE.SphereGeometry(1.5,20,14),noInk(new THREE.MeshBasicMaterial({color:'#ffe060',transparent:true,opacity:.18,depthWrite:false,blending:THREE.AdditiveBlending})));aegis.visible=false;scene.add(aegis);
const ARES=HERO.sp==='spin'; // Ares: sword and shield; in the Fureur form a flaming two-handed sword, berserker moves, can't be staggered
if(ARES){const h=document.getElementById('help');h.innerHTML=h.innerHTML.replace('G : invisible','G : cri de guerre').replace('(+direction : téléport)','(+direction : bond de guerre)').replace('poings chargés (maintenir : rayon, vide la barre bleue)','charge au bouclier (maintenir : posture de bouclier) · en Fureur : épée boomerang (maintenir : moulinets)').replace('L : tempête','L : tourbillon')}
const SNIPER=HERO.sp==='laser'; // Deadeye: sniper rifle, heavy shot, slow-mo aimed piercing shot, smoke grenade, combat roll (no lightning)
if(SNIPER){rifle(H);const h=document.getElementById('help');h.innerHTML=h.innerHTML.replace('G : invisible','G : fumigène').replace('(+direction : téléport)','(+direction : roulade)').replace('poings chargés (maintenir : rayon, vide la barre bleue)','tir lourd (maintenir : mise en joue au ralenti puis tir perforant, vide la barre bleue)').replace('L : tempête','L : tir laser')}
const BLITZ=HERO.sp==='blitz',SLOW_T=240; // Phantom: super speed and twin blades (no teleport, no invisibility); G slows the world to half speed (4 s)
if(BLITZ){for(const sd of['R','L'])katana(H,sd);const h=document.getElementById('help');h.innerHTML=h.innerHTML.replace('G : invisible','G : super vitesse').replace('(+direction : téléport)','(+direction : esquive éclair)').replace('poings chargés (maintenir : rayon','ruée tranchante (maintenir : rafale de lames').replace('L : tempête','L : blitz')}
const BEAST=HID==='beast',INDIGO=HID==='indigo',KARNAK=HID==='karnak',ARMOR_T=300,NECRO=HID==='necrosis',AETOS=HID==='aetos',REBELS=KARNAK||NECRO||AETOS||BEAST||INDIGO; // REBELS: heroes with plain coloured hit sparks (the 3 rebels and the playable bosses Beast / Indigo) // rebels: Karnak (armoured tank), Necrosis (Jekyll mage / Hyde brute), Aetos (astral double, potions)
const HELP={karnak:['G : surcharge du blindage','(+direction : bond du tigre)','salve de missiles (maintenir : champ de force','L : barrage de missiles'],
  necrosis:['G : malédiction (en Hyde : rugissement)','(+direction : pas d’ombre)','trait maudit · en Hyde : bond sauvage (maintenir : esprit maudit, en Hyde : vortex de drain','L : relève 2 morts en alliés (sinon onde ; en Hyde : séisme)'],
  beast:['G : rugissement','(+direction : bond)','charge d’épaule (en loup-garou : bond sur la cible) (maintenir : coups au sol','L : onde de choc'],
  indigo:['G : absorbe les étincelles (recharge)','(+direction : téléport copié)','pouvoir copié au hasard (maintenir : rayon','L : spécial copié au hasard'],
  aetos:['G : potion (soin si blessé, sinon explosive)','(+direction : pas astral)','fiole : flamme, acide ou poison (maintenir : double astral','L : élixir de soin']}[HID];
if(HELP){const h=document.getElementById('help');h.innerHTML=h.innerHTML.replace('G : invisible',HELP[0]).replace('(+direction : téléport)',HELP[1]).replace('poings chargés (maintenir : rayon',HELP[2]).replace('L : tempête',HELP[3])}
if(KARNAK)aegis.material.color.set('#40d8ff');
// Aetos's astral double: a see-through copy that rushes the nearest enemy while M is held (his body stays put)
const astralBody=(look=HERO.look,col='#8fd8ff',em='#2a6aff',h=2.05)=>{const t=makeChar(ual,h/HEADY,()=>'#ffffff');dress(t,look);for(const m of t.mats){m.transparent=true;m.opacity=.45;m.depthWrite=false;m.color.set(col);m.emissive.set(em);m.userData.outlineParameters={visible:false}}t.root.visible=false;play(t,ANIM.idle);return t};
const spirit=NECRO?astralBody({jacket:'#5a6a58',tee:'#5a6a58',pants:'#5a6a58',boots:'#3a4038',hair:'#f0f0e8',hairStyle:'long',skin:'#c8c8b8'},'#a8ffb0','#1a6a2a',1.85):null; // Necrosis's spirit: an old man, long white hair and beard
if(spirit){const gm=(c,o)=>{const m=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});m.userData.outlineParameters={visible:false};return m},wh=gm('#f4fff4',.75),rb=gm('#8ad890',.4);
  part(spirit,'DEF-head',new THREE.ConeGeometry(.13,.5,6).rotateX(Math.PI),wh,[0,-.28,.1]);part(spirit,'DEF-head',new THREE.BoxGeometry(.2,.03,.04),wh,[0,.06,.17]); // long beard, bushy brows
  part(spirit,'DEF-hips',new THREE.ConeGeometry(.42,1.05,10,1,true),rb,[0,-.42,0]); // robe
  part(spirit,'DEF-handL',new THREE.CylinderGeometry(.025,.025,1.7,6),gm('#c8ffc0',.6),[0,-.35,0]); // staff
  spirit.root.rotation.order='YXZ';spirit.root.rotation.x=.22} // hunched
const twin=AETOS?astralBody():null,ghosts=AETOS?[0,1,2].map(()=>({g:astralBody(),t:99})):[],pools=[];
if(FIRE){const h=document.getElementById('help');h.innerHTML=h.innerHTML.replace('G : invisible','G : arrêt du temps').replace(' (+direction : téléport)','').replace('poings chargés (maintenir : rayon','boule de feu (maintenir : lance-flammes').replace('K/Espace : sauter','K/Espace : sauter (maintenir en l’air : vol)').replace('L : tempête','L : gerbe de feu')}
// Pegasus, built from primitives facing +z; g.wings flap (rotate z), g.legs
// metro car of the Steel City elevated line, built along local x (use it inside LV); roof top at y = hgt
function metroCar(len,wid=2.6,hgt=2.6){const g=new THREE.Group(),add=(w,h,d,c,x,y,z=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),c);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m};
  add(len,hgt*.8,wid,toon('#b9c2cc'),0,hgt*.55);add(len,hgt*.05,wid*.96,toon('#8a929c'),0,hgt*.975);add(len+.02,hgt*.07,wid+.02,toon('#c0392b'),0,hgt*.33);
  for(let x=-len/2+1.2;x<len/2-1;x+=2.2)add(1.3,hgt*.22,wid+.03,glowM('#fff1c0'),x,hgt*.65);
  for(const s of [-1,1])add(2.6,hgt*.16,wid*.8,toon('#22252e'),s*len*.33,hgt*.08);
  add(.6,.08,.08,toon('#22252e'),0,hgt+.3,0).rotation.z=.7;add(.6,.08,.08,toon('#22252e'),.4,hgt+.3,0).rotation.z=-.7; // pantograph
  return g}


/* ---------- effects ---------- */
const fx=[];
function spark(x,y,z,n,col,sp=6,life=.4){const g=new THREE.SphereGeometry(.08,6,4),m=new THREE.MeshBasicMaterial({color:col});
  for(let i=0;i<n;i++){const s=new THREE.Mesh(g,m);s.position.set(x,y,z);s.userData={v:new THREE.Vector3(rand(-sp,sp),rand(0,sp),rand(-sp,sp)),life,max:life};scene.add(s);fx.push(s)}}
// player-strike link: lightning, or a flame trail for a fire hero (Hawkees)
function strike(x0,y0,z0,x1,y1,z1,col,life,quiet){if(REBELS)return spark(x1,y1,z1,5,NECRO&&P.pow>0?'#c8e0a0':HC,4,.2);if(BLITZ)return slash(x1,y1,z1);if(SNIPER)return spark(x1,y1,z1,5,'#ff5040',4,.2);if(ARES)return spark(x1,y1,z1,5,P.pow>0?'#ff6a20':'#ffe0a0',4,.2);if(ZEUS)return bolt(x1+rand(-.4,.4),10,z1,x1,y1,z1,'#ffe060',.15,quiet);if(!FIRE)return bolt(x0,y0,z0,x1,y1,z1,col,life,quiet);for(let k=0;k<=6;k++)spark(x0+(x1-x0)*k/6,y0+(y1-y0)*k/6,z0+(z1-z0)*k/6,1,k%2?'#ff8a2a':'#ffd060',1.5,.25)}
// Phantom fx: a white slash across the target, speed streaks flying backward, afterimage ghosts along a dash
function slash(x,y,z){const m=fxMesh(new THREE.BoxGeometry(1.5,.05,.05),'#f4eeff',[x,y,z],.14,V3(),.95);m.rotation.set(0,P.face,rand(-.9,.9));spark(x,y,z,3,'#b48cff',3,.2)}
const streak=p=>{const m=fxMesh(new THREE.BoxGeometry(.03,.03,rand(.5,1)),'#b48cff',[p.x+rand(-.2,.2),p.y,p.z+rand(-.2,.2)],.2,V3().set(-Math.sin(P.face)*5,0,-Math.cos(P.face)*5),.6);m.rotation.y=P.face}
function trail(x0,z0,x1,z1,col='#7a5ac0'){sfx('swing');for(let k=0;k<=5;k++)fxMesh(new THREE.CapsuleGeometry(.28,1.1,4,8),col,[x0+(x1-x0)*k/5,1,z0+(z1-z0)*k/5],.15+k*.03,V3(),.3)}
const ember=(p,r=.12)=>BLITZ?streak(p):SNIPER?spark(p.x,p.y,p.z,1,'#ff4040',1,.25):fxMesh(new THREE.SphereGeometry(rand(r*.6,r),6,4),REBELS?HC:Math.random()<.5?'#ffb347':'#ff5a10',[p.x+rand(-.15,.15),p.y,p.z+rand(-.15,.15)],rand(.25,.4),new THREE.Vector3(0,rand(1.5,3),0),.8);
function bolt(x0,y0,z0,x1,y1,z1,col='#bfe8ff',life=.18,quiet){if(!quiet)sfx('zap');const pts=[],n=10;for(let i=0;i<=n;i++){const k=i/n,j=i&&i<n?.45:0;pts.push(new THREE.Vector3(x0+(x1-x0)*k+rand(-j,j),y0+(y1-y0)*k+rand(-j,j),z0+(z1-z0)*k+rand(-j,j)))}
  const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:col}));l.userData={life,max:life};scene.add(l);fx.push(l)}
const glow=new THREE.PointLight('#9df',0,12);scene.add(glow);
// power-up aura: short cyan arcs jumping between random points of the body
const arcMat=new THREE.MeshBasicMaterial({color:HERO.col});arcMat.userData.outlineParameters={visible:false};
const AURA=['DEF-head','DEF-spine003','DEF-hips','DEF-handL','DEF-handR','DEF-shinL','DEF-shinR','DEF-upper_armL','DEF-upper_armR'].map(n=>H.bone(n));
const auraLight=new THREE.PointLight(HERO.col,0,6);scene.add(auraLight);
function aura(){if(FIRE||BLITZ||SNIPER||ARES||REBELS)return ember(AURA[Math.random()*AURA.length|0].getWorldPosition(V3()));const a=AURA[Math.random()*AURA.length|0].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(rand(-.2,.2),rand(-.2,.2),rand(-.2,.2))),pts=[a];
  for(let i=1;i<=5;i++)pts.push(a.clone().add(new THREE.Vector3(rand(-.5,.5),rand(-.5,.5),rand(-.5,.5)).multiplyScalar(i/5)));
  const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,'catmullrom',0),12,.02,4),arcMat);m.userData={life:.08,max:.08};scene.add(m);fx.push(m);
  auraLight.position.copy(a);auraLight.intensity=4}
// decal: a transparent canvas-drawn plane in the level frame (graffiti, posters, signs, floor markings). flat=true lays it on the ground
function decal(draw,w,h,u,y,wz,{flat=false,px=256}={}){const c=document.createElement('canvas');c.width=px;c.height=Math.round(px*h/w);const g=c.getContext('2d');draw(g,c.width,c.height);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),noInk(new THREE.MeshToonMaterial({map:t,gradientMap:grad,transparent:true,depthWrite:false})));
  m.position.set(u,y,wz);if(flat)m.rotation.x=-Math.PI/2;LV.add(m);return m}
/* ---------- ambience: particles drifting around the hero (rain, embers, dust, motes). streak>0 draws them as lines (rain) ---------- */
const ambients=[];
function ambient({n=200,col='#ffffff',size=3,v=[0,-1,0],area=[36,10,16],y0=0,add=true,streak=0,sway=0,op=.8}){
  const geo=new THREE.BufferGeometry(),p=new Float32Array(n*3*(streak?2:1)),seed=[];for(let i=0;i<n;i++)seed.push([rand(-.5,.5)*area[0],y0+Math.random()*area[1],rand(-.5,.5)*area[2],rand(0,6.28)]);
  geo.setAttribute('position',new THREE.BufferAttribute(p,3));
  const o=streak?new THREE.LineSegments(geo,noInk(new THREE.LineBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending})))
    :new THREE.Points(geo,noInk(new THREE.PointsMaterial({color:col,size,sizeAttenuation:false,transparent:true,opacity:op,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending})));
  o.frustumCulled=false;scene.add(o);const a={o,seed,v,area,y0,streak,sway,p};ambients.push(a);return a}
function updateAmbient(){for(const a of ambients){const [w,h,d]=a.area;for(let i=0;i<a.seed.length;i++){const s=a.seed[i];
    s[0]+=a.v[0]*DT+(a.sway?Math.sin(G.T/40+s[3])*a.sway*DT:0);s[1]+=a.v[1]*DT;s[2]+=a.v[2]*DT;
    if(s[1]<a.y0)s[1]+=h;else if(s[1]>a.y0+h)s[1]-=h;for(const [k,L2] of [[0,w],[2,d]]){if(s[k]<-L2/2)s[k]+=L2;else if(s[k]>L2/2)s[k]-=L2}
    const x=P.x+s[0],y=s[1],z=P.z+s[2],j=i*3*(a.streak?2:1);a.p[j]=x;a.p[j+1]=y;a.p[j+2]=z;
    if(a.streak){a.p[j+3]=x-a.v[0]*a.streak;a.p[j+4]=y-a.v[1]*a.streak;a.p[j+5]=z-a.v[2]*a.streak}}
  a.o.geometry.attributes.position.needsUpdate=true}}
// soft vignette over the 3D view (under the HUD)
{const v=document.createElement('div');v.style.cssText='position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.42) 100%)';document.body.insertBefore(v,document.body.firstChild.nextSibling)}
const numTex=new Map();
function dmgNum(x,y,z,n,col){const k=n+col;let t=numTex.get(k);if(!t){const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.font='bold 44px Impact,system-ui';g.textAlign='center';g.textBaseline='middle';g.lineWidth=7;g.strokeStyle='#111';g.strokeText(n,64,34);g.fillStyle=col;g.fillText(n,64,34);
    t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;numTex.set(k,t)}
  const m=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));m.renderOrder=10;m.scale.set(1.8,.9,1);m.position.set(x+rand(-.3,.3),y,z+rand(-.3,.3));m.userData={life:1,max:1,v:new THREE.Vector3(0,1.6,0),ng:1,txt:1};scene.add(m);fx.push(m)}
function updateFx(){updateAmbient();auraLight.intensity*=.8;for(let i=fx.length;i--;){const o=fx[i],u=o.userData;u.life-=DT;if(u.v){if(!u.ng)u.v.y-=15*DT;o.position.addScaledVector(u.v,DT);const k=Math.max(.01,u.life/u.max);if(u.txt)o.material.opacity=Math.min(1,k*2);else o.scale.setScalar(k)}
  if(u.life<=0){scene.remove(o);if(u.txt)o.material.dispose();else o.geometry.dispose?.();fx.splice(i,1)}}glow.intensity=Math.max(0,glow.intensity-60*DT)}

/* ---------- input: same actions as V1 (keyboard + gamepad); movement also on ZQSD/WASD ---------- */
const keys={},prev={},pad={};
const BIND={left:['arrowleft','q','a'],right:['arrowright','d'],up:['arrowup','z'],down:['arrowdown','s'],
  attack:['j','w'],jump:['k',' '],special:['l','c'],special2:['m','v'],charge:['h','b'],power:['g'],guard:['f','shift','n'],back:['escape']};
// gamepad, same layout as V1: A jump, B special, X attack, Y special 2, LB/RB charge, LT/RT guard, stick clicks power
try{const k=JSON.parse(localStorage.getItem('mbKeys')||'{}');for(const a in k)if(BIND[a]&&a!=='back')BIND[a]=k[a]}catch{} // keys remapped in the menu
if(store('mbKeys')){const K=a=>{const k=BIND[a][0];return k===' '?'Espace':k==='shift'?'Maj':k.startsWith('arrow')?'flèche':k.toUpperCase()},h=document.getElementById('help'); // help follows the remapped keys
  const M={'ZQSD/flèches':(m=>m.every(Boolean)?m.join('').toUpperCase()+'/flèches':'flèches')(['up','left','down','right'].map(a=>BIND[a].find(k=>!k.startsWith('arrow')))),'K/Espace :':K('jump')+' :','F/Maj :':K('guard')+' :','H maintenu':K('charge')+' maintenu','(J, J+dir, K, G)':'('+K('attack')+', '+K('attack')+'+dir, '+K('jump')+', '+K('power')+')','J :':K('attack')+' :','L :':K('special')+' :','M :':K('special2')+' :','G :':K('power')+' :'};
  h.innerHTML=h.innerHTML.replace(/ZQSD\/flèches|K\/Espace :|F\/Maj :|H maintenu|\(J, J\+dir, K, G\)|\b[JLMG] :/g,m=>M[m])}
const PAD={jump:[0],special:[1],attack:[2],special2:[3],charge:[4,5],guard:[6,7],power:[10,11],back:[8]};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k.startsWith('arrow')||k===' ')e.preventDefault();keys[k]=true});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
const held=a=>BIND[a].some(k=>keys[k])||!!pad[a];let pressedNow={};
function pollInput(){for(const a in BIND)pad[a]=false;
  const g=navigator.getGamepads?[...navigator.getGamepads()].find(g=>g&&g.connected):null;
  if(g){const b=i=>!!(g.buttons[i]&&g.buttons[i].pressed);for(const a in PAD)pad[a]=PAD[a].some(b);
    const ax=g.axes[0]||0,ay=g.axes[1]||0;pad.left=ax<-.4||b(14);pad.right=ax>.4||b(15);pad.up=ay<-.4||b(12);pad.down=ay>.4||b(13)}
  for(const a in BIND){const h=held(a);pressedNow[a]=h&&!prev[a];prev[a]=h}}
const pressed=a=>pressedNow[a];
// touch controls: virtual stick + buttons hold the same keys as the keyboard (double tap the stick = sprint)
{const TOUCH=document.getElementById('touch'),stick=document.getElementById('stick'),vkey=(k,on)=>{keys[k]=on};
  addEventListener('touchstart',()=>{TOUCH.style.display='block';document.body.classList.add('touch')},{once:true});
  for(const b of TOUCH.querySelectorAll('[data-k]')){const k=b.dataset.k;
    b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);vkey(k,true)});
    for(const ev of['pointerup','pointercancel'])b.addEventListener(ev,()=>vkey(k,false))}
  let sx=0,sy=0;const moveStick=e=>{const dx=e.clientX-sx,dy=e.clientY-sy,on=Math.hypot(dx,dy)>16,s=Math.round(Math.atan2(dy,dx)/(Math.PI/4)); // 8 sectors of 45 deg: drifting thumb no longer turns into a diagonal
    vkey('arrowright',on&&Math.abs(s)<=1);vkey('arrowleft',on&&Math.abs(s)>=3);vkey('arrowdown',on&&s>=1&&s<=3);vkey('arrowup',on&&s<=-1&&s>=-3)};
  stick.addEventListener('pointerdown',e=>{e.preventDefault();stick.setPointerCapture(e.pointerId);const r=stick.getBoundingClientRect();sx=r.left+r.width/2;sy=r.top+r.height/2;moveStick(e)});
  stick.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')moveStick(e)});
  for(const ev of['pointerup','pointercancel'])stick.addEventListener(ev,()=>{for(const k of['arrowleft','arrowright','arrowup','arrowdown'])vkey(k,false)});
  renderer.domElement.addEventListener('pointerdown',e=>{if(G.cine)G.cine.skip=1;else if(e.pointerType!=='mouse'&&(G.over||P.hp<=0))location.reload()})} // tap: skip cutscene / replay
// screen-relative directions for the isometric camera
const RIGHT=new THREE.Vector3(1,0,-1).normalize(),UP=new THREE.Vector3(-1,0,-1).normalize();

/* ---------- combat (ported from V1, distances in metres) ---------- */
const COMBO=[{len:16,hit:6,reach:1.9,dmg:9,kb:2},{len:16,hit:6,reach:1.9,dmg:10,kb:2},{len:26,hit:9,reach:2.3,dmg:18,kb:9}];
const CH_MIN=20,CH_FULL=60,POW_COST=25,alive=r=>r.hp>0&&!(r.ally>0);
function hitRobots(reach,dmg,kb,arc=.9){dmg*=HERO.atk||1;const fx_=Math.sin(P.face),fz=Math.cos(P.face);let n=0;
  for(const r of robots){if(!alive(r)||P.hits.has(r))continue;const dx=r.x-P.x,dz=r.z-P.z,d=Math.hypot(dx,dz);
    if(d<reach&&(d<.6||(dx*fx_+dz*fz)/d>arc*.5)){P.hits.add(r);hurtRobot(r,dmg,dx/d||fx_,dz/d||fz,kb);n++}}L.onStrike?.(reach,fx_,fz);return n}
const unflash=r=>flash(r.ch,r.boss?L.BOSS_COL[r.state]||r.base||'#000000':r.ally>0&&!r.pris?(r.undead?'#2a5a1a':'#5a1f8a'):'#000000'); // mind-controlled robots keep a violet tint, Indigo glows his telegraph
// src: 'p' player strike, 'c' player lightning (no link bolt), 'x' side damage (perks, allies): no gauge, no invisibility bonus
function hurtRobot(r,dmg,nx,nz,kb,src='p'){if(r.hp<=0)return;if(src==='c')L.onLightning?.(r);
  if(src!=='x'&&src!=='b'){if(P.invis>0){dmg*=2;setInvis(0)}if(P.pow>0){dmg*=HERO.perk==='dmg'?2:1.5;kb*=1.3;chainPerk(r,dmg);if(BLITZ&&src==='p')P.echo={r,dmg:dmg*.5,t:6}}P.en=Math.min(100,P.en+6)}
  if(src==='p'){strike(P.x,1.5,P.z,r.x,1.4,r.z,HC);if(KARNAK)dmg*=1.25;if(NECRO&&P.pow>0)P.hp=Math.min(100,P.hp+2)} // armoured fists
  if(r.weakT>G.T)dmg*=1.5;if(r.boss&&L.bossDmg)dmg*=L.bossDmg(r);r.hp-=dmg;if(kb>=1)sfx(kb>6||r.boss?'heavy':'hit');if(dmg>=.5)dmgNum(r.x,(r.boss?3:2.3),r.z,Math.round(dmg),kb>6||dmg>=20?'#ffd23a':'#ffffff');flash(r.ch,'#ffffff');r.fl=6;const big=kb>6||r.boss;spark(r.x,1.4,r.z,big?16:9,big?'#fff3a0':HC,big?8:6);glow.position.set(r.x,2,r.z);glow.intensity=big?35:20;G.shake=Math.max(G.shake,big?.3:.15);if(!r.boss)G.hs=Math.max(G.hs,big?6:kb>1?3:0); // shortcut: no hitstop on bosses (felt heavy), retune per boss later
  if(r.hp<=0){if(!r.boss)G.hs=10;G.shake=.4}
  if(r.hp<=0){if(r.boss)return L.bossDown(r);if(NECRO&&r.weakT>G.T){const m=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),glowM('#b0ff9a'));m.position.set(r.x,1.4,r.z);scene.add(m);souls.push(m)}if(P.held===r)releaseGrab();r.state='dead';r.st=0;r.ally=0;play(r.ch,'Death',{once:true});return}
  if(r.state==='grabbed'||src==='b')return; // a held robot (or a burning one) takes the hit in place
  if(r.boss){r.kx=nx*kb*.2;r.kz=nz*kb*.2;return} // Indigo shrugs hits off and keeps his attack going
  if(r.heavy)kb*=.35;r.kx=nx*kb;r.kz=nz*kb;r.state='hit';r.st=0;play(r.ch,'Hit',{once:true,speed:1.5})}
function chainPerk(r,dmg){const o=nearestRobot(r.x,r.z,7,r);if(o){strike(r.x,1.4,r.z,o.x,1.4,o.z,'#bfe8ff',.2);hurtRobot(o,dmg*.5,0,0,1,'x')}}
function nearestRobot(x,z,max,not){let best=null,bd=max;for(const r of robots)if(r!==not&&alive(r)&&r.state!=='grabbed'){const d=Math.hypot(r.x-x,r.z-z);if(d<bd){bd=d;best=r}}return best}
function hurtPlayer(dmg,nx,nz,src){if(P.inv>0||P.hp<=0)return;
  if(ZEUS&&G.aegis>0){sfx('parry');spark(P.x,1.3,P.z,6,'#ffe060');if(src&&src.hp>0){bolt(P.x,1.6,P.z,src.x,1.4,src.z,'#ffe060',.2);hurtRobot(src,10,0,0,4,'c')}return} // Aegis: nothing gets through, melee attackers are struck back
  if(ARES&&P.state==='beam'&&!(P.pow>0)&&src&&(src.x-P.x)*Math.sin(P.face)+(src.z-P.z)*Math.cos(P.face)>0){sfx('parry');spark(P.x+Math.sin(P.face)*.7,1.3,P.z+Math.cos(P.face)*.7,8,'#ffe0a0');
    if(src.hp>0&&Math.hypot(src.x-P.x,src.z-P.z)<2.6)hurtRobot(src,12,Math.sin(P.face),Math.cos(P.face),8,'c');return} // shield stance: frontal hits blocked, close attackers countered
  if(P.state==='guard'&&src&&(src.x-P.x)*Math.sin(P.face)+(src.z-P.z)*Math.cos(P.face)>0){ // guarding, hit from the front
    if(P.st<=10){sfx('parry');P.en=Math.min(100,P.en+10);src.stun=70;src.state='walk';src.kx=-nx*4;src.kz=-nz*4;shield.material.color.set('#ffffff');glow.position.set(P.x,1.5,P.z);glow.intensity=30;G.shake=.15;return} // parry
    P.hp=Math.max(1,P.hp-dmg*.2);P.kx=nx*2;P.kz=nz*2;spark(P.x+Math.sin(P.face)*.7,1.3,P.z+Math.cos(P.face)*.7,4,'#fff');return}
  if(AETOS&&P.pow>0){P.pow=Math.max(1,P.pow-30);P.inv=20;spark(P.x,1.3,P.z,8,HC,4,.3);return} // astral form: hits pass through, each one costs half a second of the form
  if(KARNAK&&P.state==='beam'){P.en=Math.max(0,P.en-dmg*.8);sfx('parry');spark(P.x,1.3,P.z,8,'#40d8ff',4,.3);return} // force field: blocks everything, drains the gauge
  if(KARNAK&&(G.armor>0||P.pow>0)){dmg*=G.armor>0?.3:.5;spark(P.x,1.3,P.z,6,'#40d8ff',4,.25)} // armour overcharge / Overdrive
  if(P.invis>0)setInvis(0);if(P.held)releaseGrab();
  P.hp-=dmg*100/(HERO.hp||100);sfx('hurt');P.inv=40;const tank=(ARES||NECRO||BEAST)&&P.pow>0||KARNAK&&G.armor>0,kk=tank?0:5;P.kx=nx*kk;P.kz=nz*kk;flash(H,'#ff2222');G.shake=.25;if(src&&!src.boss)G.hs=Math.max(G.hs,4);spark(P.x,1.4,P.z,10,'#f55');
  if(P.hp<=0){sfx('ko');P.state='dead';P.deadT=G.T;P.lives--;showLives();play(H,ANIM.dead,{once:true});msg(P.lives>0?'K.O.':'GAME OVER',P.lives>0?'Vies restantes : '+P.lives+' · J ou Entrée pour repartir':'Entrée pour recommencer le niveau')}else if(P.state!=='cast'&&!tank){P.state='hit';P.st=0;play(H,ANIM.hit,{once:true,speed:1.5})}}
// special 1 (L): lightning from the sky on every robot around
function revive(){pressedNow.attack=false;Object.assign(P,{hp:100,inv:120,state:'idle',st:0,kx:0,kz:0});flash(H,'#000000');play(H,ANIM.idle);msg('');sfx('power');glow.position.set(P.x,1.5,P.z);glow.intensity=40;spark(P.x,1,P.z,20,HC,6)}
const livesEl=document.createElement('span');livesEl.style.cssText='color:#ff5a6a;margin-left:6px;letter-spacing:2px';document.querySelector('#hud b').after(livesEl);
function showLives(){livesEl.textContent='❤'.repeat(Math.max(0,P.lives))}showLives();
function storm(){if(P.en<50)return;P.en-=50;P.state='cast';P.st=0;play(H,ANIM.cast,{once:true,speed:1.4});glow.position.set(P.x,4,P.z);glow.intensity=40;G.shake=.3;
  for(const r of robots)if(alive(r)&&Math.hypot(r.x-P.x,r.z-P.z)<(ZEUS?22:10)){bolt(r.x+rand(-1,1),14,r.z+rand(-1,1),r.x,0,r.z,'#fff7b0',.3);bolt(r.x,14,r.z,r.x,0,r.z,'#9df',.3);hurtRobot(r,28,Math.sign(r.x-P.x)||1,0,3,'c')}
  for(let i=0;i<4;i++){const x=P.x+rand(-9,9),z=P.z+rand(-6,6);bolt(x,14,z,x,0,z,'#fff7b0',.25)}}
// special (L), per hero: storm (Thunderstruck, Zeus), fire fan (Hawkees), shadow strike (Phantom), piercing laser (Deadeye), blade whirl (Ares)
function special(){if(!HERO.sp)return storm();if(P.en<50)return;P.en-=50;P.state='cast';P.st=0;play(H,ANIM.cast,{once:true,speed:1.4});glow.position.set(P.x,1.5,P.z);glow.intensity=35;G.shake=.25;sfx('power');
  if(HERO.sp==='fire')for(let k=-2;k<=2;k++)shootZap(14,P.face+k*.18);
  else if(HERO.sp==='armor'){const o=podPos();robots.filter(r=>alive(r)&&Math.hypot(r.x-P.x,r.z-P.z)<10).slice(0,6).forEach((r,i)=>{for(let j=0;j<2;j++)rockets.push({r,t:-i*4-j*2,p:o.clone(),v:V3().set(rand(-3,3),9,rand(-3,3)),m:null})})} // homing rocket barrage
  else if(HERO.sp==='hex'&&P.pow>0)slam(); // Hyde: ground pound
  else if(HERO.sp==='hex'&&raise()){}
  else if(HERO.sp==='beast'){G.shake=.5;sfx('heavy');for(let i=0;i<24;i++){const a=i/24*6.28;spark(P.x+Math.sin(a)*4,.2,P.z+Math.cos(a)*4,2,'#c8a070',5,.45)} // shockwave
    for(const r of robots)if(alive(r)&&Math.hypot(r.x-P.x,r.z-P.z)<5)hurtRobot(r,26,Math.sign(r.x-P.x)||1,Math.sign(r.z-P.z),10,'c')}
  else if(HERO.sp==='astral'){P.hp=Math.min(100,P.hp+35);spark(P.x,1.4,P.z,24,'#7cff6a',4,.6);spark(P.x,2.2,P.z,10,'#ffffff',2,.5)} // healing elixir
  else if(HERO.sp==='blitz'){let x=P.x,z=P.z;const hit=[];for(let n=0;n<5;n++){let b=null,bd=9;for(const r of robots)if(alive(r)&&!hit.includes(r)){const d=Math.hypot(r.x-x,r.z-z);if(d<bd){bd=d;b=r}}if(!b)break;hit.push(b);trail(x,z,b.x,b.z);x=b.x;z=b.z;slash(b.x,1.3,b.z);hurtRobot(b,22,0,0,6,'c')}
    if(hit.length){const a=Math.atan2(x-P.x,z-P.z);P.x=x-Math.sin(a)*1.2;P.z=z-Math.cos(a)*1.2;P.face=a;P.inv=Math.max(P.inv,30)}}
  else{const fx_=Math.sin(P.face),fz=Math.cos(P.face),R=HERO.sp==='laser'?14:NECRO?4.5:3.2;if(HERO.sp==='laser'){const m=fxMesh(new THREE.BoxGeometry(.09,.09,R),'#ff3030',[P.x+fx_*R/2,1.4,P.z+fz*R/2],.25,V3(),.9);m.rotation.y=P.face;sfx('zap')}else for(let i=0;i<10;i++){const a=i/10*Math.PI*2;spark(P.x+Math.sin(a)*2,1,P.z+Math.cos(a)*2,3,HC,4)}
    for(const r of robots)if(alive(r)){const dx=r.x-P.x,dz=r.z-P.z,t=dx*fx_+dz*fz;if(HERO.sp==='laser'?t>0&&t<R&&Math.abs(dx*fz-dz*fx_)<.9:Math.hypot(dx,dz)<R)hurtRobot(r,24,Math.sign(dx)||1,Math.sign(dz),HERO.sp==='laser'?5:10,'c')}}}
// special 2 (M): charged fists for 6 s, every combo hit fires a lightning shot
const MHOLD=12,BEAM_DRAIN=.35; // frames before a press counts as a hold; gauge per frame (full bar = ~4.8 s of beam)
function zapFists(){if(P.en<50)return;P.en-=50;P.zap=360;P.fists=1;P.state='cast';P.st=0;play(H,ANIM.cast,{once:true,speed:1.4});glow.position.set(P.x,2,P.z);glow.intensity=30}
function blitzDash(){if(P.en<50)return;P.en-=50;const fx_=Math.sin(P.face),fz=Math.cos(P.face),x0=P.x,z0=P.z;P.x+=fx_*7;P.z+=fz*7;keep(P);trail(x0,z0,P.x,P.z);const len=Math.hypot(P.x-x0,P.z-z0);
  for(const r of robots)if(alive(r)){const dx=r.x-x0,dz=r.z-z0,t=dx*fx_+dz*fz;if(t>-.3&&t<len+.5&&Math.abs(dx*fz-dz*fx_)<1.3){slash(r.x,1.3,r.z);hurtRobot(r,22,fx_,fz,6,'c')}}
  P.inv=Math.max(P.inv,20);P.state='cast';P.st=18;play(H,ANIM.datk,{once:true,speed:1.6});G.shake=.25}
function shot(dmg,pierce,kb){const h=H.muzzle.getWorldPosition(V3()),fx_=Math.sin(P.face),fz=Math.cos(P.face),R=16;let end=R;const hits=[];
  for(const r of robots)if(alive(r)){const dx=r.x-h.x,dz=r.z-h.z,t=dx*fx_+dz*fz;if(t>0&&t<R&&Math.abs(dx*fz-dz*fx_)<.8)hits.push([t,r])}
  hits.sort((a,b)=>a[0]-b[0]);const hit=pierce?hits:hits.slice(0,1);if(!pierce&&hit.length)end=hit[0][0];
  const m=fxMesh(new THREE.BoxGeometry(.05,.05,end),'#fff4d0',[h.x+fx_*end/2,h.y,h.z+fz*end/2],.12,V3(),.9);m.rotation.y=P.face;
  spark(h.x,h.y,h.z,6,'#ffd060',4,.15);sfx('heavy');G.shake=Math.max(G.shake,.2);glow.position.copy(h);glow.intensity=30;
  for(const [,r] of hit){spark(r.x,1.4,r.z,8,'#ff4040',5,.3);hurtRobot(r,dmg,fx_,fz,kb,'c')}P.kx=-fx_*4;P.kz=-fz*4}
function shieldCharge(){if(P.en<50)return;P.en-=50;P.state='rush';P.st=0;P.hits.clear();play(H,ANIM.dash);sfx('swing');P.inv=Math.max(P.inv,16)}
function throwSword(){if(P.en<50||G.boomer)return;P.en-=50;const m=new THREE.Mesh(new THREE.BoxGeometry(.17,.05,1.7),glowM('#ff6a20'));m.position.set(P.x,1.3,P.z);scene.add(m);
  G.boomer={m,vx:Math.sin(P.face)*16,vz:Math.cos(P.face)*16,t:0,hits:new Set()};P.state='cast';P.st=14;play(H,ANIM.cast,{once:true,speed:1.6});sfx('swing')}
function raiseAegis(){if(P.en<50||G.aegis>0)return;P.en-=50;G.aegis=AEGIS_T;sfx('power');glow.position.set(P.x,1.5,P.z);glow.intensity=35}
function warCry(){if(P.en<50)return;P.en-=50;P.state='cast';P.st=0;play(H,ANIM.cast,{once:true,speed:1.2});sfx('power');G.shake=.45;glow.position.set(P.x,2,P.z);glow.intensity=40;
  for(let i=0;i<20;i++){const a=i/20*6.28;spark(P.x+Math.sin(a)*2,1.2,P.z+Math.cos(a)*2,2,'#ff3a1a',6,.4)}
  for(const r of robots)if(alive(r)&&Math.hypot(r.x-P.x,r.z-P.z)<7){r.weakT=G.T+300;if(!r.boss)r.stun=Math.max(r.stun||0,90)}} // fear: nearby enemies freeze 1.5 s and take +50% for 5 s
function warLeap(dir){if(KARNAK){sfx('power');spark(P.x,.2,P.z,16,'#ffa040',5,.35)}jump(dir.lengthSq()?dir:V3().set(Math.sin(P.face),0,Math.cos(P.face)),4.5);P.vy=13;P.slam=1;P.inv=Math.max(P.inv,20)}
function slam(){G.shake=.4;sfx('heavy');for(let i=0;i<16;i++){const a=i/16*6.28;spark(P.x+Math.sin(a)*1.5,.2,P.z+Math.cos(a)*1.5,2,'#ff8a2a',4,.35)}
  for(const r of robots)if(alive(r)&&Math.hypot(r.x-P.x,r.z-P.z)<3.2)hurtRobot(r,16,Math.sign(r.x-P.x)||1,Math.sign(r.z-P.z),10,'c')}
function missiles(){if(P.en<50)return;P.en-=50;P.state='cast';P.st=14;play(H,ANIM.cast,{once:true,speed:1.6});sfx('power');
  for(const k of [-1,0,1]){shootZap(8,P.face+k*.2);const p=proj[proj.length-1],g=rocket();g.position.copy(p.m.position);g.position.y=1.6;g.rotation.y=p.m.rotation.y;scene.remove(p.m);scene.add(g);p.m=g;p.life=45;p.boom=1;p.rk=1}}
function curseBolt(){if(P.en<50)return;P.en-=50;P.state='cast';P.st=0;play(H,ANIM.cast,{once:true,speed:1.4});sfx('zap');shootZap(18);const p=proj[proj.length-1];p.m.material=glowM('#7cff6a');p.m.scale.set(1.6,1.6,3);p.curse=1}
// Hyde, hold M: a wide vortex around Necrosis pulls enemies in and drains them (heals Necrosis)
function vortex(h,fx_,fz){const st=P.st,c=V3().set(P.x,0,P.z),tg=robots.filter(r=>alive(r)&&Math.hypot(r.x-c.x,r.z-c.z)<4).slice(0,4);
  glow.position.copy(h);glow.intensity=18+rand(0,8);if(st%14===0)sfx('zap');
  for(let k=0;k<5;k++){const a=st*.2+k*1.257,R_=k%2?2.2:3.6,x=c.x+Math.sin(a)*R_,z=c.z+Math.cos(a)*R_;fxMesh(new THREE.SphereGeometry(.09,6,4),k%2?'#7cff6a':'#1a2a1a',[x,.6+k*.35,z],.5,V3().set(Math.cos(a)*4-Math.sin(a)*3,0,-Math.sin(a)*4-Math.cos(a)*3),.85)} // spiralling in
  for(const r of robots)if(alive(r)&&!r.boss){const dx=c.x-r.x,dz=c.z-r.z,d=Math.hypot(dx,dz);if(d<6&&d>1.2){r.x+=dx/d*1.6*DT;r.z+=dz/d*1.6*DT;keep(r)}} // pull toward the eye
  if(st%4===0&&tg.length){const o=tg[st/4%tg.length|0],d=V3().copy(h).sub(V3().set(o.x,1.2,o.z)),l=.35+d.length()*.06;fxMesh(new THREE.SphereGeometry(.08,6,4),'#b0ff9a',[o.x,1.2,o.z],l,d.divideScalar(l),.9)} // drained life flies to the hand
  if(st%4===0)for(const r of tg){hurtRobot(r,4.5,0,0,0,'x');P.hp=Math.min(100,P.hp+.3);if(r.hp>0&&!r.boss)r.stun=Math.max(r.stun||0,8)}}
// Jekyll, hold M: his spirit, a ghostly old man, floats to the nearest enemy and hexes it (curse + damage, no drain)
function spiritCurse(){const S=spirit,sp=S.root.position,st=P.st;if(!S.root.visible){S.root.visible=true;sp.set(P.x,.3,P.z);spark(P.x,1.4,P.z,12,'#a8ffb0',4,.4)}
  const t=nearestRobot(P.x,P.z,10);sp.y=.3+Math.sin(st*.1)*.1;
  if(t){const dx=t.x-sp.x,dz=t.z-sp.z,d=Math.hypot(dx,dz);S.root.rotation.y=Math.atan2(dx,dz);
    if(d>2){sp.x+=dx/d*9*DT;sp.z+=dz/d*9*DT;play(S,ANIM.idle)}
    else{if(st%30===0){play(S,ANIM.cast,{once:true,speed:1.2});sfx('zap')}
      if(st%2===0){const o=V3().set(sp.x,1.5,sp.z),v=V3().set(t.x,1.4,t.z).sub(o).multiplyScalar(1/.3);fxMesh(new THREE.SphereGeometry(rand(.06,.12),6,4),st%4?'#7cff6a':'#2a3a2a',[o.x+rand(-.1,.1),o.y+rand(-.1,.1),o.z],.3,v,.85)} // hex wisps
      if(st%12===0){t.weakT=G.T+300;hurtRobot(t,3,0,0,0,'b')}}}
  else{const tx=P.x-Math.sin(P.face)*.8+Math.cos(P.face)*.7,tz=P.z-Math.cos(P.face)*.8-Math.sin(P.face)*.7;sp.x+=(tx-sp.x)*.15;sp.z+=(tz-sp.z)*.15;S.root.rotation.y=P.face;play(S,ANIM.idle)}} // no target: hovers at his shoulder
function raise(){const c=robots.filter(r=>r.state==='dead'&&!r.boss&&r.st<140&&Math.hypot(r.x-P.x,r.z-P.z)<10).slice(0,2);
  for(const r of c){Object.assign(r,{hp:30,state:'walk',st:0,ally:600,undead:1,stun:0,blow:null});r.ch.root.position.y=0;play(r.ch,'Idle');unflash(r);bolt(P.x,1.6,P.z,r.x,1.2,r.z,'#7cff6a',.3);spark(r.x,.3,r.z,20,'#7cff6a',4,.6)}
  return c.length}
function hex(){if(P.en<50)return;if(P.pow>0)return warCry();P.en-=50;P.state='cast';P.st=0;play(H,ANIM.cast,{once:true,speed:1.2});sfx('power');G.shake=.25; // curse: enemies around slowed 0.75 s and take +50% for 5 s
  for(let i=0;i<20;i++){const a=i/20*6.28;spark(P.x+Math.sin(a)*3,.3,P.z+Math.cos(a)*3,2,'#7cff6a',3,.5)}
  for(const r of robots)if(alive(r)&&Math.hypot(r.x-P.x,r.z-P.z)<7){r.weakT=G.T+300;spark(r.x,1.6,r.z,5,'#7cff6a',2,.4);if(!r.boss)r.stun=Math.max(r.stun||0,45)}}
function spear(){if(P.en<50)return;P.en-=50;P.state='cast';P.st=0;play(H,ANIM.cast,{once:true,speed:1.4});sfx('zap');shootZap(24);const p=proj[proj.length-1];p.m.material=glowM('#9ad8ff');p.m.scale.set(1.1,1.1,6);p.vx*=1.3;p.vz*=1.3}
const FLASK=[['#ff7a1a',5,0],['#9aff3a',4,0],['#b05aff',3,20]]; // flame, acid, poison (dmg per tick, poison also staggers)
function flask(){if(P.en<50)return;P.en-=50;P.state='cast';P.st=0;play(H,ANIM.cast,{once:true,speed:1.4});sfx('swing');
  const [col,dmg,stun]=pick(FLASK),x=P.x+Math.sin(P.face)*3.5,z=P.z+Math.cos(P.face)*3.5;spark(x,.6,z,16,col,5,.4);
  pools.push({x,z,col,dmg,stun,t:180});fxMesh(new THREE.CircleGeometry(2,24).rotateX(-Math.PI/2),col,[x,.04,z],3,V3(),.5)}
function astralStrike(){const o=ghosts.reduce((a,b)=>b.t>a.t?b:a),g=o.g;o.t=0;o.hits=new Set();o.vx=Math.sin(P.face)*15;o.vz=Math.cos(P.face)*15;
  g.root.visible=true;g.root.position.set(P.x,0,P.z);g.root.rotation.y=P.face;play(g,ANIM.atk[P.combo],{once:true,fade:.05});sfx('zap')}
function potion(){if(P.en<50)return;P.en-=50;P.state='cast';P.st=0;play(H,ANIM.cast,{once:true,speed:1.4});
  if(P.hp<60){P.hp=Math.min(100,P.hp+30);sfx('power');spark(P.x,1.4,P.z,16,'#7cff6a',3,.5);return} // hurt: drinks a healing potion
  sfx('swing');shootZap(10);const p=proj[proj.length-1];p.m.material=glowM('#c86aff');p.m.scale.set(2,2,2);p.vx*=.6;p.vz*=.6;p.life=50;p.boom=1}
function pounce(){if(P.en<50)return;P.en-=50;const t=nearestRobot(P.x,P.z,10),d=t?V3().set(t.x-P.x,0,t.z-P.z).normalize():V3().set(Math.sin(P.face),0,Math.cos(P.face));P.face=Math.atan2(d.x,d.z);warLeap(d)}
// Indigo: every power is borrowed from another hero at random; in the Surcharge form two fire at once for one cost
const COPY=[fireball,blitzDash,javelin,missiles,spear,curseBolt,shieldCharge,throwSword];
function copyPower(){const e=P.en;pick(COPY)();if(P.pow>0&&P.en<e){P.en=e;pick(COPY)()}}
function copySpecial(){HERO.sp=pick(['','fire','blitz','laser','armor','astral']);special();HERO.sp='copy'}
function absorb(){if(P.abs>G.T)return;P.abs=G.T+300;sfx('power');for(const r of robots)if(alive(r)&&Math.hypot(r.x-P.x,r.z-P.z)<6){bolt(r.x,1.4,r.z,P.x,1.4,P.z,'#9a8cff',.25,1);P.en=Math.min(100,P.en+15);if(!r.boss)r.stun=Math.max(r.stun||0,30)}} // drains divine sparks, 5 s cooldown
function armorUp(){if(P.en<50||G.armor>0)return;P.en-=50;G.armor=ARMOR_T;sfx('power');G.shake=.2;glow.position.set(P.x,1.5,P.z);glow.intensity=30}
function heavyShot(){if(P.en<50)return;P.en-=50;shot(34,false,10);P.state='cast';P.st=14;play(H,ANIM.cast,{once:true,speed:1.6})}
// G for Deadeye: smoke grenade 5 m ahead, enemies inside are blinded (stunned) for 5 s, bosses ignore it
function smoke(){if(P.en<50||G.smoke)return;P.en-=50;G.smoke={x:P.x+Math.sin(P.face)*5,z:P.z+Math.cos(P.face)*5,t:300};sfx('heavy');G.shake=.15}
function javelin(){if(P.en<50)return;P.en-=50;P.state='cast';P.st=0;play(H,ANIM.cast,{once:true,speed:1.4});sfx('zap');shootZap(26);
  const p=proj[proj.length-1];p.m.material=glowM('#ffe060');p.m.scale.set(1.3,1.3,6);p.vx*=1.2;p.vz*=1.2;p.life=60;p.boom=1}
function fireball(){if(P.en<50)return;P.en-=50;P.state='cast';P.st=0;play(H,ANIM.cast,{once:true,speed:1.4});sfx('power');shootZap(22);
  const p=proj[proj.length-1];p.m.material=fireM;p.m.scale.setScalar(2.4);p.vx*=.7;p.vz*=.7;p.life=75;p.boom=1}
function explode(x,z,skip){spark(x,1.2,z,24,ZEUS?'#ffe060':'#ff6a20',7,.5);spark(x,1.2,z,12,ZEUS?'#ffffff':'#ffe14d',4,.4);if(ZEUS){bolt(x,12,z,x,0,z,'#ffe060',.3);bolt(x+.4,12,z,x,0,z,'#ffffff',.2,1)}glow.position.set(x,1.5,z);glow.intensity=45;G.shake=Math.max(G.shake,.3);sfx('heavy');
  for(const o of robots)if(alive(o)&&o!==skip&&Math.hypot(o.x-x,o.z-z)<2.6)hurtRobot(o,12,Math.sign(o.x-x)||1,Math.sign(o.z-z),6,'c')}
// flame particle: fresh geometry each (fxMesh disposes it)
const flame=(x,y,z,a,v,c)=>fxMesh(new THREE.SphereGeometry(rand(.18,.32),6,4),c,[x,y,z],rand(.3,.45),new THREE.Vector3(Math.sin(a)*v,rand(.3,1.5),Math.cos(a)*v),.75);
const proj=[],zapGeo=new THREE.SphereGeometry(.16,8,6),zapMat=new THREE.MeshBasicMaterial({color:HC});zapMat.userData.outlineParameters={visible:false};const fireM=glowM('#ff7a1a');
let RK;const rocket=()=>{RK=RK||{b:new THREE.CylinderGeometry(.07,.07,.5,8).rotateX(Math.PI/2),n:new THREE.ConeGeometry(.07,.18,8).rotateX(Math.PI/2).translate(0,0,.34),f:new THREE.BoxGeometry(.02,.2,.12).translate(0,0,-.19),e:new THREE.SphereGeometry(.08,6,4).translate(0,0,-.27),w:toon('#d8dce0'),r:toon('#d02a20'),g:glowM('#ffb040')};
  const g=new THREE.Group();g.add(new THREE.Mesh(RK.b,RK.w),new THREE.Mesh(RK.n,RK.r),new THREE.Mesh(RK.e,RK.g));for(const k of [0,1]){const f=new THREE.Mesh(RK.f,RK.r);f.rotation.z=k*Math.PI/2;g.add(f)}g.scale.setScalar(1.4);return g};
const souls=[],rockets=[],podPos=()=>H.pod?H.pod.getWorldPosition(V3()):V3().set(P.x,2.2,P.z);
function shootZap(dmg,a=P.face){const m=new THREE.Mesh(zapGeo,zapMat);m.scale.set(1,1,2.5);const fx_=Math.sin(a),fz=Math.cos(a);
  m.position.set(P.x+fx_*.8,1.4,P.z+fz*.8);m.rotation.y=a;scene.add(m);proj.push({m,vx:fx_*16,vz:fz*16,life:50,dmg})}
function updateProj(){for(let i=proj.length;i--;){const p=proj[i],m=p.m;m.position.x+=p.vx*DT;m.position.z+=p.vz*DT;
  const r=robots.find(r=>alive(r)&&Math.hypot(r.x-m.position.x,r.z-m.position.z)<.9);
  if(p.rk)spark(m.position.x-p.vx*.03,m.position.y,m.position.z-p.vz*.03,1,G.T%2?'#b8b8b8':'#ffa040',1,.35); // rocket exhaust
  else if(p.boom&&G.T%2===0)spark(m.position.x,1.4,m.position.z,1,ZEUS?'#fff7b0':'#ffb347',2,.25);
  if(r&&p.curse){r.weakT=G.T+300;spark(r.x,1.6,r.z,8,'#7cff6a',3,.4)}
  if(r)hurtRobot(r,p.dmg,Math.sign(p.vx)||0,Math.sign(p.vz)||0,p.src?.5:4,p.src||'c');
  if(r||--p.life<=0){if(p.boom)explode(m.position.x,m.position.z,r);scene.remove(m);proj.splice(i,1)}}}
// beam core: white centre + two coloured additive sheaths, length 1 along +z (scaled to the beam length)
const sight=new THREE.Line(new THREE.BufferGeometry(),noInk(new THREE.LineBasicMaterial({color:'#ff2020'})));sight.visible=false;scene.add(sight); // Deadeye's own aim line (aimLaser belongs to the Deadeye boss)
const beamCore=new THREE.Group();{const g=new THREE.CylinderGeometry(1,1,1,10,1,true).rotateX(Math.PI/2);
  for(const [r,c,o] of [[.06,'#ffffff',1],[.16,HC,.45],[.3,HC,.18]]){const m=new THREE.Mesh(g,noInk(new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false})));m.scale.set(r,r,1);beamCore.add(m)}}
beamCore.visible=false;scene.add(beamCore);
// fire power-up aura (super-saiyan style): two flickering additive shells + flame tongues licking upward, follows the hero
const fireAura=new THREE.Group();{const add=(geo,c,o)=>{const m=new THREE.Mesh(geo,noInk(new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false})));fireAura.add(m);return m};
  add(new THREE.SphereGeometry(1,16,12),'#ffd23a',.1).scale.set(.55,1.2,.55);add(new THREE.SphereGeometry(1,16,12),'#ff6a10',.12).scale.set(.75,1.4,.75);
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2,m=add(new THREE.ConeGeometry(.2,1.3,6).translate(0,.65,0),i%2?'#ff8a2a':'#ffd23a',.45);m.position.set(Math.sin(a)*.45,.3+(i%4)*.35,Math.cos(a)*.45);m.rotation.set(Math.cos(a)*.3,0,-Math.sin(a)*.3)}
  fireAura.children.forEach(m=>m.position.y+=m.geometry.type==='SphereGeometry'?1.1:0)}
fireAura.visible=false;scene.add(fireAura);
// charged fists: each combo hit is a real lightning strike on the nearest enemy in front
function zapStrike(dmg){const h=H.bone('DEF-handR').getWorldPosition(V3()),fx_=Math.sin(P.face),fz=Math.cos(P.face);let best=null,bd=6;
  for(const r of robots)if(alive(r)){const dx=r.x-P.x,dz=r.z-P.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*fx_+dz*fz)/d>.5){bd=d;best=r}}
  if(!best)return bolt(h.x,h.y,h.z,h.x+fx_*3,h.y,h.z+fz*3,HC,.12);
  bolt(h.x,h.y,h.z,best.x,1.4,best.z,HC,.15);bolt(h.x,h.y,h.z,best.x,1.2,best.z,'#ffffff',.1,1);hurtRobot(best,dmg*1.2,fx_,fz,4,'c')}
// charged attack (hold J): chain lightning, jumps to neighbours and paralyses them
function chainLightning(f){const fx_=Math.sin(P.face),fz=Math.cos(P.face),hand=H.bone('DEF-handR').getWorldPosition(new THREE.Vector3());
  let src=null,best=4+(f>1?2:0);for(const r of robots)if(alive(r)){const dx=r.x-P.x,dz=r.z-P.z,d=Math.hypot(dx,dz);if(dx*fx_+dz*fz>-.5&&d<best){best=d;src=r}}
  G.shake=f>1?.3:.2;glow.position.copy(hand);glow.intensity=30;
  if(!src)return strike(hand.x,hand.y,hand.z,hand.x+fx_*3,hand.y,hand.z+fz*3,HC,.2);
  const chain=[];let cur=src;while(cur&&chain.length<(f>1?4:3)){chain.push(cur);let nx=null,nb=9;for(const o of robots)if(alive(o)&&!chain.includes(o)){const d=Math.hypot(o.x-cur.x,o.z-cur.z);if(d<nb){nb=d;nx=o}}cur=nx}
  let p0=hand;for(const r of chain){const p1=new THREE.Vector3(r.x,1.4,r.z);strike(p0.x,p0.y,p0.z,p1.x,p1.y,p1.z,HC,.3);p0=p1;hurtRobot(r,14*f,0,0,1,'c');if(r.hp>0)r.stun=110*f|0}}
// G: invisibility (¼ gauge), robots lose track; the next strike does double damage
function setInvis(on){P.invis=on?180:0;H.root.traverse(o=>{if(o.isMesh){const m=o.material;m.transparent=!!on;m.opacity=on?.3:1;m.userData.outlineParameters={visible:!on}}})}
function speedUp(){if(P.en<50||G.slow>0)return;P.en-=50;G.slow=SLOW_T;sfx('power');G.shake=.2;glow.position.set(P.x,2,P.z);glow.intensity=30;renderer.domElement.style.filter='saturate(.55) contrast(1.15)'}
function timeStop(){if(P.en<50||G.stop>0)return;P.en-=50;G.stop=TSTOP;sfx('power');G.shake=.3;glow.position.set(P.x,2,P.z);glow.intensity=40;renderer.domElement.style.filter='grayscale(.85) contrast(1.1)'}
function power(){if(P.en<POW_COST)return;P.en-=POW_COST;setInvis(1);glow.position.set(P.x,1.5,P.z);glow.intensity=20}
function sidestep(dir){const fx_=dir.lengthSq()?dir.x:Math.sin(P.face),fz=dir.lengthSq()?dir.z:Math.cos(P.face),x0=P.x,z0=P.z;const d=BLITZ?4.5:3.5;P.x+=fx_*d;P.z+=fz*d;keep(P);if(BLITZ)trail(x0,z0,P.x,P.z);else{const c=REBELS?HC:'#9a8a7a';spark(x0,.3,z0,8,c,3,.3);spark(P.x,.3,P.z,6,c,3,.3);sfx('swing')}P.inv=Math.max(P.inv,15);P.state='idle';P.st=0}
function teleport(dir){if(BLITZ||SNIPER||NECRO||AETOS)return sidestep(dir);if(ARES||KARNAK||BEAST)return warLeap(dir);const fx_=dir.lengthSq()?dir.x:Math.sin(P.face),fz=dir.lengthSq()?dir.z:Math.cos(P.face);let best=null,bd=12;
  for(const r of robots){if(!alive(r))continue;const dx=r.x-P.x,dz=r.z-P.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*fx_+dz*fz)/d>.3){bd=d;best=r}}
  const x0=P.x,z0=P.z;if(best){const d=Math.hypot(best.x-P.x,best.z-P.z);P.x=best.x+(best.x-P.x)/d*1.6;P.z=best.z+(best.z-P.z)/d*1.6;P.face=Math.atan2(best.x-P.x,best.z-P.z)}
  else{P.x+=fx_*5;P.z+=fz*5}P.inv=Math.max(P.inv,12);P.state='idle';P.st=0;
  if(ZEUS)bolt(x0,1.2,z0,P.x,1.2,P.z,'#ffffff',.2,1);for(const [x,z] of[[x0,z0],[P.x,P.z]]){bolt(x,12,z,x,0,z,ZEUS?'#ffe060':'#9df',.2);spark(x,1,z,10,ZEUS?'#fff7b0':'#bfe8ff')}glow.position.set(P.x,2,P.z);glow.intensity=25}
// grabs: walk into a robot; J knee (3rd knocks down), J+direction throw, K vault over, G mind control
function tryGrab(dir){for(const r of robots){if(!alive(r)||r.boss||!['walk','hit'].includes(r.state))continue;const dx=r.x-P.x,dz=r.z-P.z,d=Math.hypot(dx,dz);
  if(d<1.3&&(dx*dir.x+dz*dir.z)/d>.7){Object.assign(P,{state:'grab',st:0,held:r,knees:0,kn:0,face:Math.atan2(dx,dz)});Object.assign(r,{state:'grabbed',st:0,kx:0,kz:0});return true}}}
function releaseGrab(){const r=P.held;P.held=null;P.grabCd=30;if(P.state==='grab')P.state='idle';if(r&&r.state==='grabbed'){r.state='walk';r.cd=15}}
function updateGrab(dir){const r=P.held;if(P.kn>0)P.kn--;
  if(!r||r.state!=='grabbed'||P.st>110)return releaseGrab(); // the robot breaks free
  if(pressed('jump')){releaseGrab();r.stun=40;jump(new THREE.Vector3(Math.sin(P.face),0,Math.cos(P.face)),5);return}
  if(pressed('power')&&P.en>=POW_COST)return mindControl(r);
  if(!pressed('attack'))return;
  if(dir.lengthSq()){P.held=null;P.grabCd=30;P.state='throw';P.st=0;P.face=Math.atan2(dir.x,dir.z);r.state='walk';hurtRobot(r,BEAST?24:12,dir.x,dir.z,12);play(H,ANIM.throw,{once:true,speed:1.6});G.shake=.25;return}
  P.knees++;P.kn=10;play(H,ANIM.knee,{once:true,speed:2});
  if(P.knees>=3){P.held=null;P.grabCd=30;P.state='idle';r.state='walk';hurtRobot(r,5,Math.sin(P.face),Math.cos(P.face),8)}else hurtRobot(r,5,0,0,0)}
function mindControl(r){P.en-=POW_COST;P.held=null;P.grabCd=30;P.state='cast';P.st=0;play(H,ANIM.cast,{once:true,speed:1.4});
  Object.assign(r,{state:'walk',ally:480,cd:20,st:0});unflash(r);bolt(P.x,1.8,P.z,r.x,1.8,r.z,'#c6f',.3);glow.position.set(r.x,2,r.z);glow.intensity=20}
function jump(dir,boost=0){sfx('jump');Object.assign(P,{state:'jump',st:0,vy:11,y:.01,ja:0,at:99,jvx:dir.x*boost,jvz:dir.z*boost})}
function startAtk(i){P.combo=i;sfx('swing');if(document.body.classList.contains('touch')){const r=nearestRobot(P.x,P.z,2.6);if(r)P.face=Math.atan2(r.x-P.x,r.z-P.z)} // touch: no precise aiming, snap to the nearest enemy
  P.state='atk';P.st=0;P.hits.clear();P.buf=false;P.hold=0;playAtk()}
// power-up form (hold H at full gauge for 1 s): aura, harder hits that chain, static zaps
const POW_T=600; // power-up form length (frames), also the HUD gauge's full width
function startForm(){sfx('power');Object.assign(P,{pow:POW_T,en:0,state:'idle',st:0,inv:Math.max(P.inv,40)});G.shake=.4;glow.position.set(P.x,2,P.z);glow.intensity=50}
function handArc(name){if(FIRE||BLITZ||SNIPER||ARES||REBELS)return ember(H.bone(name).getWorldPosition(V3()),.09);const a=H.bone(name).getWorldPosition(new THREE.Vector3()),pts=[a];for(let i=1;i<=3;i++)pts.push(a.clone().add(new THREE.Vector3(rand(-.25,.25),rand(-.25,.25),rand(-.25,.25))));
  const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,'catmullrom',0),8,.015,4),arcMat);m.userData={life:.06,max:.06};scene.add(m);fx.push(m)}
const shield=new THREE.Mesh(new THREE.CircleGeometry(.75,28),new THREE.MeshBasicMaterial({color:CYAN,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false}));
shield.material.userData.outlineParameters={visible:false};shield.visible=false;scene.add(shield);

/* ---------- update ---------- */
// shared mutable state (levels read and write it through G)
const G={armor:0,aegis:0,smoke:null,stop:0,slow:0,frz:false,shake:0,hs:0,over:false,T:0,zone:0,cleared:-1,fighting:false,msgT:0},UB=[0,0];
// keep a body inside the open part of the level (the locked zone during a fight)
function keep(o){if(L?.keep)return L.keep(o);let [u,w]=toUW(o.x,o.z);const wd=L?.WD??WD;u=clamp(u,UB[0],UB[1]);w=clamp(w,-wd,wd);[o.x,o.z]=fromUW(u,w)}
const msgEl=document.getElementById('msg');function msg(h,s=''){msgEl.innerHTML=h?`<h1>${h}</h1><div>${s}</div>`:''}
function updatePlayer(){G.T++;
  if(P.inv>0&&--P.inv===0)flash(H,'#000000');if(P.inv===30)flash(H,'#000000');
  if(P.state==='dead'){if(!(P.lives>0)&&(pressed('attack')||keys.enter))location.reload();return}
  const dx=(held('right')?1:0)-(held('left')?1:0),dz=(held('down')?1:0)-(held('up')?1:0);
  let dir;if(POV.on&&!G.cine){if(!dx&&!dz)POV.latch=null;else if(POV.latch===null)POV.latch=POV.yaw;const y=POV.latch??POV.yaw,f=V3().set(Math.sin(y),0,Math.cos(y));dir=V3().set(-f.z,0,f.x).multiplyScalar(dx).addScaledVector(f,-dz)}
  else dir=new THREE.Vector3().addScaledVector(RIGHT,dx).addScaledVector(UP,-dz);if(dir.lengthSq())dir.normalize();
  const spd=P.pow>0?(HERO.perk==='speed'?8.5:7.2):6,face=()=>{if(dir.lengthSq())P.face=Math.atan2(dir.x,dir.z)};
  P.st++;if(P.grabCd>0)P.grabCd--;if(P.y===0)P.fuel=FLY_T;if(P.invis>0&&--P.invis===0)setInvis(0);
  if(P.kx){P.x+=P.kx*DT;P.z+=P.kz*DT;P.kx*=.85;P.kz*=.85;if(Math.abs(P.kx)+Math.abs(P.kz)<.05)P.kx=P.kz=0}
  if(P.y>0||P.vy){P.vy-=30*DT;P.x+=P.jvx*DT;P.z+=P.jvz*DT;P.y=Math.max(0,P.y+P.vy*DT);if(P.y===0&&P.vy<0){P.vy=0;P.jvx=P.jvz=0;if(P.state==='jump')P.state='idle';if(P.slam){P.slam=0;slam()}}}
  // M: a tap (released before MHOLD frames) charges the fists as before; held, it fires the beam, draining the blue gauge
  P.mTap=0;if(pressed('special2'))P.mT=1;else if(P.mT){if(held('special2'))P.mT++;else{P.mTap=P.mT<MHOLD;P.mT=0}}
  const beamOn=P.mT>=MHOLD&&P.en>=10;
  const S=P.state;
  if(S==='idle'||S==='walk'){
    if(P.en>=50&&pressed('special'))return INDIGO?copySpecial():special();
    if(beamOn){P.state='beam';P.st=0;return}
    if(P.en>=50&&P.mTap)return FIRE?fireball():BLITZ?blitzDash():SNIPER?heavyShot():ARES?(P.pow>0?throwSword():shieldCharge()):ZEUS?javelin():BEAST?(P.pow>0?pounce():shieldCharge()):INDIGO?copyPower():KARNAK?missiles():NECRO?(P.pow>0?pounce():curseBolt()):AETOS?flask():zapFists();
    if(pressed('power'))return FIRE?timeStop():BLITZ?speedUp():SNIPER?smoke():ARES?warCry():ZEUS?raiseAegis():BEAST?warCry():INDIGO?absorb():KARNAK?armorUp():NECRO?hex():AETOS?potion():power();
    if(pressed('guard')){if(dir.lengthSq()&&!FIRE)return teleport(dir);P.state='guard';P.st=0;shield.material.color.set('#ffffff');return}
    if(held('charge')){P.state='power';P.st=0;P.pf=0;return}
    if(pressed('jump'))return jump(dir);
    if(pressed('attack'))return startAtk(0);
    for(const k of['left','right','up','down'])if(pressed(k)){if(P.tapK===k&&G.T-P.tapT<14){P.state='dash';P.st=0;return}P.tapK=k;P.tapT=G.T} // double tap: sprint
    if(dir.lengthSq()){P.x+=dir.x*spd*DT;P.z+=dir.z*spd*DT;face();P.state='walk';if(!(P.grabCd>0)&&tryGrab(dir))return}else P.state='idle';
  }else if(S==='dash'){
    if(!dir.lengthSq()){P.state='idle';return}
    if(pressed('attack')){P.state='datk';P.st=0;P.hits.clear();play(H,ANIM.datk,{once:true,speed:1.3});return}
    if(pressed('jump'))return jump(dir,6);
    if(pressed('guard')&&!FIRE)return teleport(dir);
    face();P.x+=dir.x*11*DT;P.z+=dir.z*11*DT;
  }else if(S==='datk'){ // dash attack: flying strike that sends robots far
    if(P.st<12){const v=(12-P.st*.6);P.x+=Math.sin(P.face)*v*DT;P.z+=Math.cos(P.face)*v*DT;hitRobots(2.2,12,10)}
    if(P.st>=22)P.state='idle';
  }else if(S==='jump'){
    const fly=FIRE&&held('jump')&&P.fuel>0;if(fly){P.fuel--;P.vy=(3.2-P.y)*4;if(P.st%3===0)spark(P.x,P.y+.3,P.z,1,'#ff8a2a',1.5,.3)}
    if(dir.lengthSq()){P.x+=dir.x*(fly?7:5)*DT;P.z+=dir.z*(fly?7:5)*DT;face()}
    P.at++;if(pressed('attack')&&P.at>12&&P.ja<3){P.at=0;P.ja++;P.hits.clear();play(H,ANIM.air,{once:true,fade:.05,speed:1.8})} // up to 3 air attacks per jump
    if(P.at>=3&&P.at<10)hitRobots(2,10,5);
  }else if(S==='atk'){const a=COMBO[P.combo];if(pressed('attack'))P.buf=true;P.hold=held('attack')?P.hold+1:0;
    if(P.combo===0&&P.hold>=12&&P.st>=a.hit+3){P.state='hold';P.st=0;P.ch=0;play(H,ANIM.hold,{once:true});return} // held past the first jab: charge up
    if(P.combo===2&&P.st>=a.hit+3&&pressed('jump'))return jump(dir);
    if(P.st<a.hit)P.x+=Math.sin(P.face)*2.5*DT,P.z+=Math.cos(P.face)*2.5*DT;
    if(AETOS&&P.pow>0&&P.st===a.hit)astralStrike();
    if(P.zap>0){if(P.st===a.hit)P.fists?zapStrike(a.dmg):shootZap(a.dmg)}else if(P.st>=a.hit&&P.st<a.hit+3)hitRobots(a.reach,a.dmg,a.kb);
    if(P.st>=a.len){if(P.buf&&P.combo<2)startAtk(P.combo+1);else{P.state='idle';P.buf=false}}
  }else if(S==='hold'){face();
    if(!held('attack')){if(P.ch>=CH_MIN){P.state='catk';P.st=0;P.full=P.ch>=CH_FULL;play(H,ANIM.catk,{once:true,speed:1.6})}else P.state='idle';return}
    if(++P.ch===CH_FULL){glow.position.copy(H.bone('DEF-handR').getWorldPosition(new THREE.Vector3()));glow.intensity=25;G.shake=.1}
    if(P.ch%Math.max(2,8-(P.ch/10|0))===0)handArc('DEF-handR');
  }else if(S==='catk'){if(P.st===6)chainLightning(P.full?1.5:1);if(P.st>=26)P.state='idle';}
  else if(S==='beam'){face(); // hold M: continuous lightning while held, draining the blue gauge, rooted (aim only), damage every 4 frames
    P.en=Math.max(0,P.en-(KARNAK?BEAM_DRAIN/5:BEAM_DRAIN));if(P.en<=0||!held('special2')){P.state='idle';if(SNIPER){shot(20+Math.min(P.st,90)/90*40,true,12);P.state='cast';P.st=14}}else{const A=H.acts[ANIM.atk[1]];if(ZEUS||AETOS||KARNAK)play(H,AETOS?ANIM.charge:ANIM.guard);else if(!BLITZ&&!(ARES&&P.pow>0)&&H.cur!==A){play(H,ANIM.atk[1],{once:true,fade:.08});A.time=.3;A.paused=true} // right arm held out (cross punch at full extension)
      const h=H.bone('DEF-handR').getWorldPosition(V3()),fx_=Math.sin(P.face),fz=Math.cos(P.face),R=FIRE?4.2:7;
      if(FIRE){for(let k=0;k<4;k++)flame(h.x,h.y,h.z,P.face+rand(-.5,.5),rand(8,11),['#ffe14d','#ff8a2a','#ff3a10'][k%3]); // cone: shorter, ~30° half-angle
        G.shake=Math.max(G.shake,.04);if(P.st%12===0)sfx('swing');glow.position.copy(h);glow.intensity=25+rand(0,15);
        if(P.st%4===0)for(const r of robots)if(alive(r)){const dx=r.x-h.x,dz=r.z-h.z,t=dx*fx_+dz*fz;if(t>-.3&&t<R&&Math.abs(dx*fz-dz*fx_)<.4+t*.6)hurtRobot(r,P.pow>0?4.5:3,fx_,fz,.5,'x')}}
      else if(BLITZ){if(P.st%5===1){play(H,ANIM.atk[(P.st/5|0)%3],{once:true,fade:.03,speed:2.6});sfx('swing')} // flurry: chained strikes at full speed, rooted
        if(P.st%2===0){const t=rand(.6,2.2),l=rand(-.9,.9);slash(P.x+fx_*t+fz*l,rand(.8,1.8),P.z+fz*t-fx_*l)}
        if(P.st%3===0)for(const r of robots)if(alive(r)){const dx=r.x-P.x,dz=r.z-P.z,t=dx*fx_+dz*fz;if(t>-.3&&t<2.6&&Math.abs(dx*fz-dz*fx_)<1.4){hurtRobot(r,P.pow>0?3:2,fx_,fz,.3,'x');if(r.hp>0&&!r.boss)r.stun=Math.max(r.stun||0,8)}}}
      else if(SNIPER){G.slow=Math.max(G.slow,2);const k=Math.min(P.st,90)/90; // aiming: world at half speed, sight brightens as the shot charges (full in 1.5 s)
        const mz=H.muzzle.getWorldPosition(V3());sight.visible=true;sight.geometry.setFromPoints([mz,V3().set(mz.x+fx_*16,mz.y,mz.z+fz*16)]);sight.material.color.setHSL(0,1,.35+k*.3);glow.position.copy(h);glow.intensity=8+k*25;
        if(P.st===90){sfx('power');spark(h.x,h.y,h.z,8,'#ff4040',3,.3)}}
      else if(ARES){if(P.pow>0){if(P.st%6===1){play(H,ANIM.atk[2],{once:true,fade:.03,speed:2.2});sfx('swing')}P.x+=fx_*3*DT;P.z+=fz*3*DT;keep(P); // Fureur moulinets: whirling swings, advancing
          if(P.st%3===0){const a=rand(0,6.3);spark(P.x+Math.sin(a)*1.8,1.2,P.z+Math.cos(a)*1.8,2,'#ff6a20',2,.25)}
          if(P.st%6===0)for(const r of robots)if(alive(r)&&Math.hypot(r.x-P.x,r.z-P.z)<2.4)hurtRobot(r,9,Math.sign(r.x-P.x)||1,Math.sign(r.z-P.z),4,'x')}
        else if(P.st%10===0)spark(P.x+fx_*.7,1.3,P.z+fz*.7,2,'#ffe0a0',1,.2)}
      else if(BEAST){if(P.st%24===12){play(H,ANIM.atk[2],{once:true,speed:2});slam()}}
      else if(KARNAK){} // force field: see hurtPlayer
      else if(AETOS){const T=twin,tp=T.root.position;if(!T.root.visible){T.root.visible=true;tp.set(P.x,0,P.z);spark(P.x,1.4,P.z,12,HC,4,.4)} // astral double fights alone
        const t=nearestRobot(tp.x,tp.z,10);if(P.st%3===0)fxMesh(new THREE.SphereGeometry(.12,6,4),HC,[tp.x+rand(-.3,.3),rand(.5,2),tp.z+rand(-.3,.3)],.4,V3().set(0,1,0),.6);
        if(t){const dx=t.x-tp.x,dz=t.z-tp.z,d=Math.hypot(dx,dz);T.root.rotation.y=Math.atan2(dx,dz);
          if(d>1.3){tp.x+=dx/d*12*DT;tp.z+=dz/d*12*DT;play(T,ANIM.dash)}else if(P.st%24===0){play(T,ANIM.atk[(P.st/24|0)%3],{once:true,speed:1.8});sfx('swing');spark(t.x,1.4,t.z,6,HC,4,.25);hurtRobot(t,P.pow>0?12:8,0,0,0,'b')}} /* 'b': no stagger, the enemy keeps fighting */
        else play(T,ANIM.idle)}
      else if(NECRO){if(P.pow>0)vortex(h,fx_,fz);else spiritCurse()}
      else if(ZEUS){if(P.st%3===0)fxMesh(new THREE.SphereGeometry(rand(.7,1.2),8,6),'#3a3a48',[P.x+rand(-3,3),5.5+rand(-.4,.4),P.z+rand(-2,2)],rand(.7,1),V3().set(rand(-.5,.5),0,0),.55); // storm cloud
        if(P.st%10===0){const t=robots.filter(r=>alive(r)&&Math.hypot(r.x-P.x,r.z-P.z)<8),r=t[Math.random()*t.length|0];G.shake=Math.max(G.shake,.12);
          if(r){bolt(r.x+rand(-.5,.5),5.5,r.z,r.x,0,r.z,'#ffe060',.2);hurtRobot(r,P.pow>0?12:8,0,0,2,'x');if(r.hp>0&&!r.boss)r.stun=Math.max(r.stun||0,12)}else{const x=P.x+rand(-5,5),z=P.z+rand(-3,3);bolt(x,5.5,z,x,0,z,'#ffe060',.15)}}}else{
      const ex=h.x+fx_*R,ez=h.z+fz*R;for(let k=0;k<3;k++)bolt(h.x,h.y,h.z,ex,h.y+rand(-.3,.3),ez,k?HC:'#ffffff',.05,1); // dense strands around a solid pulsing core
      beamCore.visible=true;beamCore.position.set((h.x+ex)/2,h.y,(h.z+ez)/2);beamCore.rotation.set(0,P.face,0);const w=1+Math.sin(P.st*.9)*.25+rand(-.1,.1);beamCore.scale.set(w,w,R);
      if(P.st%2===0){spark(h.x,h.y,h.z,2,'#ffffff',3,.15);spark(ex,h.y,ez,3,HC,5,.25)}G.shake=Math.max(G.shake,.06);
      if(P.st%12===0)sfx('zap');glow.position.copy(h);glow.intensity=30+rand(0,15);
      if(P.st%4===0)for(const r of robots)if(alive(r)){const dx=r.x-h.x,dz=r.z-h.z,t=dx*fx_+dz*fz;if(t>-.3&&t<R&&Math.abs(dx*fz-dz*fx_)<1){hurtRobot(r,P.pow>0?4.5:3,fx_,fz,.5,'x');if(NECRO)P.hp=Math.min(100,P.hp+.3);if(r.hp>0&&!r.boss)r.stun=Math.max(r.stun||0,8)}}}}} // Necrosis: life drain
  else if(S==='rush'){const fx_=Math.sin(P.face),fz=Math.cos(P.face);P.x+=fx_*28*DT;P.z+=fz*28*DT;if(P.st%2===0)spark(P.x,.3,P.z,2,'#c8b080',2,.25); // shield charge: 7 m in 15 frames, bowls over everything once
    for(const r of robots)if(alive(r)&&!P.hits.has(r)){const dx=r.x-P.x,dz=r.z-P.z;if(Math.hypot(dx,dz)<1.5&&dx*fx_+dz*fz>-.2){P.hits.add(r);hurtRobot(r,14,fx_,fz,12,'c')}}if(P.st>=15)P.state='idle'}
  else if(S==='guard'){
    if(!held('guard'))P.state='idle';
    else if(!FIRE&&dir.lengthSq()&&['left','right','up','down'].some(pressed))teleport(dir);
    else if(P.st===11)shield.material.color.set(CYAN); // end of the parry window
  }else if(S==='power'){ // hold H: fill the gauge, keep holding at full for the power-up
    if(!held('charge')){P.state='idle';return}
    if(P.en>=50&&pressed('special'))return INDIGO?copySpecial():special();
    if(beamOn){P.state='beam';P.st=0;return}
    if(P.en>=50&&P.mTap)return FIRE?fireball():BLITZ?blitzDash():SNIPER?heavyShot():ARES?(P.pow>0?throwSword():shieldCharge()):ZEUS?javelin():BEAST?(P.pow>0?pounce():shieldCharge()):INDIGO?copyPower():KARNAK?missiles():NECRO?(P.pow>0?pounce():curseBolt()):AETOS?flask():zapFists();
    const was=P.en;P.en=Math.min(100,P.en+.4);
    if(was<100&&P.en>=100){G.shake=.15;glow.position.set(P.x,1.5,P.z);glow.intensity=30}
    if(P.en>=100&&!(P.pow>0)&&++P.pf>=60)return startForm();
    if(P.st%5===0)aura();
  }else if(S==='grab')updateGrab(dir);
  else if(S==='throw'&&P.st>=16)P.state='idle';
  else if(S==='cast'&&P.st>30)P.state=beamOn?'beam':'idle';
  else if(S==='hit'&&P.st>18)P.state='idle';
  if(P.state!=='beam'){beamCore.visible=false;sight.visible=false;if(twin?.root.visible){twin.root.visible=false;spark(twin.root.position.x,1.4,twin.root.position.z,10,HC,4,.3)}if(spirit?.root.visible){spirit.root.visible=false;spark(spirit.root.position.x,1.4,spirit.root.position.z,10,'#a8ffb0',4,.3)}}
  keep(P);if(P.state!=='beam')P.en=Math.min(100,P.en+3*DT); // slow passive refill of the blue gauge (not while beaming)
  if(P.echo&&--P.echo.t<=0){const e=P.echo;P.echo=null;if(alive(e.r)){slash(e.r.x,1.3,e.r.z);hurtRobot(e.r,e.dmg,0,0,1,'x')}}
  if(BLITZ&&G.slow>0&&G.T%2===0)aura();
  for(const o of ghosts)if(o.t<30){const g=o.g,p=g.root.position;o.t++;p.x+=o.vx*DT;p.z+=o.vz*DT;for(const m of g.mats)m.opacity=.5*(1-o.t/30);if(o.t>=30)g.root.visible=false;
    for(const r of robots)if(alive(r)&&!o.hits.has(r)&&Math.hypot(r.x-p.x,r.z-p.z)<1.3){o.hits.add(r);spark(r.x,1.3,r.z,8,HC,5,.3);hurtRobot(r,14,Math.sin(P.face),Math.cos(P.face),4,'x')}}
  for(let i=pools.length;i--;){const q=pools[i];if(--q.t<=0){pools.splice(i,1);continue}if(G.T%6===0)spark(q.x+rand(-1.6,1.6),.2,q.z+rand(-1.6,1.6),1,q.col,1.5,.5);
    if(q.t%15===0)for(const r of robots)if(alive(r)&&Math.hypot(r.x-q.x,r.z-q.z)<2){hurtRobot(r,q.dmg,0,0,0,'x');if(q.stun&&!r.boss)r.stun=Math.max(r.stun||0,q.stun)}}
  for(let i=souls.length;i--;){const m=souls[i],d=V3().set(P.x,1.4,P.z).sub(m.position),l=d.length();m.position.addScaledVector(d,Math.min(1,10*DT/l));m.position.y+=Math.sin(G.T*.3+i)*.02;if(G.T%3===0)spark(m.position.x,m.position.y,m.position.z,1,'#7cff6a',1,.3);
    if(l<.6){P.hp=Math.min(100,P.hp+6);P.en=Math.min(100,P.en+10);spark(P.x,1.4,P.z,10,'#b0ff9a',3,.4);sfx('zap');scene.remove(m);souls.splice(i,1)}}
  for(let i=rockets.length;i--;){const k=rockets[i];if(++k.t<0)continue;if(!k.m){k.m=rocket();scene.add(k.m);sfx('swing')}
    if(k.t>10&&alive(k.r))k.v.lerp(V3().set(k.r.x,1.2,k.r.z).sub(k.p).normalize().multiplyScalar(20),.12);
    k.p.addScaledVector(k.v,DT);k.m.position.copy(k.p);k.m.lookAt(V3().copy(k.p).add(k.v));spark(k.p.x,k.p.y,k.p.z,1,k.t%2?'#b8b8b8':'#ffa040',1,.35);
    const hit=alive(k.r)&&Math.hypot(k.r.x-k.p.x,k.r.z-k.p.z)<.8&&k.p.y<2.4;
    if(hit||k.t>110||k.p.y<0){if(hit)hurtRobot(k.r,12,Math.sign(k.r.x-P.x)||1,0,3,'c');spark(k.p.x,Math.max(.3,k.p.y),k.p.z,14,'#ff6a20',5,.35);G.shake=Math.max(G.shake,.2);sfx('heavy');scene.remove(k.m);rockets.splice(i,1)}}
  if(G.boomer){const b=G.boomer,m=b.m;b.t++;if(b.t===30)b.hits.clear(); // thrown greatsword: flies out 0.5 s, then homes back to Ares
    if(b.t>30){const dx=P.x-m.position.x,dz=P.z-m.position.z,d=Math.hypot(dx,dz)||1;b.vx=dx/d*18;b.vz=dz/d*18;if(d<1||b.t>150){scene.remove(m);G.boomer=null}}
    if(G.boomer){m.position.x+=b.vx*DT;m.position.z+=b.vz*DT;m.rotation.y+=.6;if(b.t%2===0)spark(m.position.x,1.3,m.position.z,1,'#ff8a2a',2,.25);
      for(const r of robots)if(alive(r)&&!b.hits.has(r)&&Math.hypot(r.x-m.position.x,r.z-m.position.z)<1.3){b.hits.add(r);hurtRobot(r,18,Math.sign(b.vx)||1,Math.sign(b.vz),6,'c')}}}
  if(ARES){const f=P.pow>0;H.sword.visible=H.shield.visible=!f;H.great.visible=f&&!G.boomer}
  if(ZEUS){const f=P.pow>0;H.root.scale.setScalar(H0S*(f?1.25:1));if(G.aegis>0)G.aegis--;aegis.visible=G.aegis>0;aegis.position.set(P.x,1.3+P.y,P.z);aegis.material.opacity=.14+Math.sin(G.T*.3)*.05;
    if(f&&P.pow%15===0)for(const r of robots)if(alive(r)&&Math.hypot(r.x-P.x,r.z-P.z)<4.5){bolt(P.x,2.2,P.z,r.x,1.4,r.z,'#ffe060',.15,1);hurtRobot(r,7,0,0,1,'x')}}
  if(KARNAK){const f=P.pow>0;H.claws.forEach(c=>c.visible=f);if(P.slam&&P.y>.05)for(const sd of 'LR'){const b=H.bone('DEF-foot'+sd).getWorldPosition(V3());spark(b.x,b.y-.1,b.z,2,G.T%2?'#ffd060':'#ff5020',2,.25);if(G.T%3===0)spark(b.x,b.y-.3,b.z,1,'#8a8a8a',1,.5)}/* jetpack boots */if(G.armor>0)G.armor--;aegis.visible=G.armor>0||P.state==='beam';aegis.position.set(P.x,1.3+P.y,P.z);aegis.material.opacity=.12+Math.sin(G.T*.3)*.04}
  if(NECRO){const f=P.pow>0;if(f&&G.T%40===0&&P.hp>15)P.hp--;H.root.scale.setScalar(H0S*(f?1.3:1));if(f!==!!H.hy){H.hy=f;for(const m of H.mats)m.color.set(f?'#9ab088':'#ffffff');H.hyde.forEach(o=>o.visible=f);H.orb.visible=!f;G.shake=.3;spark(P.x,1.4,P.z,20,'#7cff6a',5,.5)}} // Hyde: bigger, sickly skin, spikes
  if(BEAST){const f=P.pow>0;H.root.scale.setScalar(H0S*(f?1.25:1));if(f!==!!H.hy){H.hy=f;for(const m of H.mats)m.color.set(f?'#8a7060':'#ffffff');H.wolf.forEach(o=>o.visible=f);G.shake=.35;spark(P.x,1.6,P.z,30,'#4a3a30',7,.6);sfx('power')}} // werewolf: bigger, fur, wolf head, claws
  if(AETOS){const f=P.pow>0;if(f!==!!H.ast){H.ast=f;H.root.traverse(o=>{if(o.isMesh){o.material.transparent=f;o.material.opacity=f?.5:1}})}} // astral form: see-through
  if(G.smoke){const m=G.smoke;if(--m.t<=0)G.smoke=null;else{if(m.t%4===0)fxMesh(new THREE.SphereGeometry(rand(.6,1.1),8,6),'#8a8a90',[m.x+rand(-2.5,2.5),rand(.3,1.8),m.z+rand(-2.5,2.5)],rand(.8,1.2),V3().set(0,.3,0),.35);
    for(const r of robots)if(alive(r)&&!r.boss&&Math.hypot(r.x-m.x,r.z-m.z)<3)r.stun=Math.max(r.stun||0,10)}}
  if(P.pow>0){P.pow--;if(P.pow%3===0)aura();
    if(HERO.perk==='burn'){if(P.pow%4===0){const a=rand(0,6.3);spark(P.x+Math.sin(a)*2.5,.4,P.z+Math.cos(a)*2.5,2,'#ff6a20',2,.4)}
      if(P.pow%15===0)for(const r of robots)if(alive(r)&&Math.hypot(r.x-P.x,r.z-P.z)<3.2){spark(r.x,1.2,r.z,4,'#ff6a20',3,.35);hurtRobot(r,3,0,0,0,'b')}}
    else if(HERO.perk==='heal'){if(P.pow%20===0)P.hp=Math.min(100,P.hp+1)}else if(HERO.perk==='zap')P.zap=Math.max(P.zap,2);
    else if(!HERO.perk&&!ZEUS&&P.pow%40===0){const r=nearestRobot(P.x,P.z,10);if(r){bolt(P.x,1.6,P.z,r.x,1.4,r.z,HC,.2);hurtRobot(r,6,0,0,1,'x')}}} // form perk: static zaps by default
  if(P.zap>0){--P.zap;if(P.fists){if(P.zap%3===0){const h=H.bone(P.zap%6?'DEF-handL':'DEF-handR').getWorldPosition(V3());bolt(h.x,h.y,h.z,h.x+rand(-.6,.6),h.y+rand(-.4,.6),h.z+rand(-.6,.6),HC,.08,1)}}else if(P.zap%6===0)handArc(P.zap%12?'DEF-handL':'DEF-handR')}else P.fists=0;
  document.getElementById('pow').textContent=[P.pow>0&&HERO.form+' '+Math.ceil(P.pow/60)+' s',P.invis>0&&'INVISIBLE',G.stop>0&&'⏸ TEMPS FIGÉ '+Math.ceil(G.stop/60)+' s',BLITZ&&G.slow>0&&'» SUPER VITESSE '+Math.ceil(G.slow/60)+' s',G.aegis>0&&'◈ ÉGIDE '+Math.ceil(G.aegis/60)+' s',G.armor>0&&'▣ BLINDAGE '+Math.ceil(G.armor/60)+' s',G.smoke&&'☁ FUMIGÈNE '+Math.ceil(G.smoke.t/60)+' s',P.zap>0&&!(P.pow>0&&HERO.perk==='zap')&&'POINGS CHARGÉS',P.state==='power'&&P.en>=100&&!(P.pow>0)&&'transformation…'].filter(Boolean).join(' · ');
  const LOOP={idle:ANIM.idle,walk:ANIM.walk,guard:ANIM.guard,power:ANIM.charge,dash:ANIM.dash};
  if(LOOP[P.state])play(H,LOOP[P.state]);else if(P.state==='jump'&&P.at>=14)play(H,ANIM.jump);else if(P.state==='grab'&&!P.kn)play(H,ANIM.grab);
}
function playAtk(){const a=COMBO[P.combo],c=H.acts[ANIM.atk[P.combo]];play(H,ANIM.atk[P.combo],{once:true,fade:.06,speed:clamp(c.getClip().duration/(a.len*DT*1.4),.8,2.5)})}
function updateRobots(){
  for(const r of robots){const R=r.ch;r.st++;if(r.fl>0&&--r.fl===0)unflash(r);
    if(r.state==='dead'){if(r.blow){r.x+=r.blow[0]*7*DT;r.z+=r.blow[1]*7*DT;R.root.position.y+=(r.blow[2]-r.st*.25)*DT}else if(r.st>70)R.root.position.y-=DT*1.5;continue}
    if(r.boss){if(!r.enr&&r.hp>0&&r.hp<r.max*.3){r.enr=1;msg('⚠ '+L.bossName+' ENRAGÉ !');sfx('power');G.shake=.4;flash(r.ch,'#ff2020');r.fl=20}
      L.bossAI(r);if(r.enr&&r.hp>0&&G.T%3===0)L.bossAI(r);continue}
    if(r.sleep){if(r.state==='hit'||Math.hypot(P.x-r.x,P.z-r.z)<r.sleep)r.sleep=0;else{play(R,'Idle');continue}} // placed enemies wait until the hero comes near (or they get hit)
    if(r.state==='grabbed'){r.x=P.x+Math.sin(P.face)*1.1;r.z=P.z+Math.cos(P.face)*1.1;r.face=P.face+Math.PI;play(R,'Idle');continue}
    if(r.kx||r.kz){r.x+=r.kx*DT;r.z+=r.kz*DT;r.kx*=.88;r.kz*=.88;if(Math.abs(r.kx)+Math.abs(r.kz)<.1)r.kx=r.kz=0}
    if(Math.abs(r.kx)+Math.abs(r.kz)>4&&L.onKnock?.(r))continue; // knocked into something deadly (SkyCell lasers)
    if(r.state==='hit'){if(r.st>20){r.state='walk';play(R,'Walking')}continue}
    if(r.stun>0){r.stun--;play(R,'Idle');if(r.stun%15===0)strike(r.x-.3,1.8,r.z,r.x+.3,.6,r.z,'#bff8ff',.1);continue}
    if(r.ally>0&&--r.ally===0){r.hp=0;r.state='dead';r.st=0;unflash(r);play(R,'Death',{once:true});continue} // control wears off: it collapses
    if(r.ai&&!(r.ally>0)&&r.ai(r))continue; // scripted behaviour (training dummies); true = skip the default AI
    // targets: controlled robots hunt the others; the rest hunt the player, or wander while he is invisible
    const tgt=r.ally>0?nearestRobot(r.x,r.z,L.explore?12:40,r):null,lost=!tgt&&P.invis>0;
    if(lost&&(!r.wx||r.st%120===0)){r.wx=r.x+rand(-5,5);r.wz=r.z+rand(-4,4)}
    if(r.ally>0&&!tgt){const pd=Math.hypot(P.x-r.x,P.z-r.z);if((L.explore||r.stay)&&pd>3){r.face=Math.atan2(P.x-r.x,P.z-r.z);r.x+=(P.x-r.x)/pd*4*DT;r.z+=(P.z-r.z)/pd*4*DT;play(R,'Walking');keep(r)}else play(R,r.pris&&!r.stay?'Dance':'Idle');continue} // companions (stay) follow the hero; freed prisoners dance
    const tx=tgt?tgt.x:lost?r.wx:P.x,tz=tgt?tgt.z:lost?r.wz:P.z,dx=tx-r.x,dz=tz-r.z,d=Math.hypot(dx,dz)||1;
    if(r.gun&&!tgt&&!lost&&P.hp>0){r.face=Math.atan2(dx,dz); // gunner: keeps 4.5-8 m away and fires slow bolts
      if(r.state==='shoot'){if(r.st===14)eshot(r.x,r.z,dx/d,dz/d,'#ff3040',10,6);if(r.st>45){r.state='walk';r.cd=rand(80,140)}}
      else{r.cd--;const k=d<4.5?-1:d>8?1:0;if(k){r.x+=dx/d*k*2.2*DT;r.z+=dz/d*k*2.2*DT;play(R,'Walking')}else play(R,'Idle');
        if(r.cd<=0&&d<11){r.state='shoot';r.st=0;play(R,'Punch',{once:true})}}
      keep(r);continue}
    if(r.state==='punch'){if(r.st===22&&d<2.2){if(tgt)hurtRobot(tgt,8,dx/d,dz/d,4,'x');else if(!lost&&P.y<1)hurtPlayer(r.dmg||8,dx/d,dz/d,r)}if(r.st>50){r.state='walk';r.cd=rand(50,100);play(R,'Walking')}continue}
    r.face=Math.atan2(dx,dz);r.cd--;
    if(P.hp<=0&&!tgt){play(R,'Dance');continue}
    if(d>1.8){const v=lost?1.2:r.spd||2.6;r.x+=dx/d*v*DT;r.z+=dz/d*v*DT;play(R,'Walking')}else{play(R,'Idle');if(!lost&&r.cd<=0){r.state='punch';r.st=0;play(R,'Punch',{once:true})}}
    for(const o of robots)if(o!==r&&o.hp>0&&o.state!=='grabbed'){const ox=r.x-o.x,oz=r.z-o.z,od=Math.hypot(ox,oz);if(od<1.4&&od>0){r.x+=ox/od*.03;r.z+=oz/od*.03}}
    keep(r)}
  for(let i=robots.length;i--;)if(robots[i].state==='dead'&&robots[i].st>160){scene.remove(robots[i].ch.root);robots.splice(i,1)}
}
function updateWaves(){if(G.msgT>0&&--G.msgT===0&&!G.over)msg('');if(L.explore)return; // exploration levels run their own progression
  if(G.over||P.hp<=0)return;
  if(G.fighting){if(robots.some(alive))return;G.fighting=false;G.cleared=G.zone;msg('ZONE SÉCURISÉE','→');G.msgT=90}
  else{const n=G.cleared+1,N=ZONES[n];{if(N&&!N.seen&&toUW(P.x,P.z)[0]>N.u0+4){G.zone=n;N.seen=1;msg(N.name,N.hint);G.msgT=150;
      for(let i=robots.length;i--;)if(robots[i].pris&&!robots[i].stay){scene.remove(robots[i].ch.root);robots.splice(i,1)}
      document.getElementById('wave').textContent='ZONE '+(n+1)+'/'+ZONES.length;
      G.fighting=true;if(N.boss)L.spawnBoss(...fromUW(N.u0+14,0));else for(const [u,w,k] of N.wave)L.spawn(...fromUW(N.u0+u,w),k)}}}
  const Z=ZONES[G.zone];if(G.fighting){UB[0]=Z.u0+.6;UB[1]=Z.u1-.6}else{UB[0]=ZONES[0].u0+.6;UB[1]=ZONES[Math.min(G.cleared+1,ZONES.length-1)].u1-.6}
  for(const g of L.gates)g.beams.visible=G.fighting?(g.u===Z.u0||g.u===Z.u1):g.u===ZONES[G.cleared+1]?.u1}
/* ---------- enemy shots ---------- */
// short-lived mesh effect (no gravity)
function fxMesh(geo,col,o,life,v,op=.8){const m=new THREE.Mesh(geo,noInk(new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide})));
  m.position.set(...o);m.userData={life,max:life,ng:1,v};scene.add(m);fx.push(m);return m}
function kill(r){if(P.held===r)releaseGrab();r.hp=0;r.state='dead';r.st=0;r.ally=0;play(r.ch,'Death',{once:true})}

const eproj=[];
function eshot(x,z,nx,nz,col,spd,dmg,s=.18){const m=new THREE.Mesh(new THREE.SphereGeometry(s,10,8),glowM(col));m.position.set(x+nx*.7,1.3,z+nz*.7);scene.add(m);eproj.push({m,vx:nx*spd,vz:nz*spd,life:150,dmg})}
function updateEproj(){for(let i=eproj.length;i--;){const p=eproj[i],m=p.m;m.position.x+=p.vx*DT;m.position.z+=p.vz*DT;
  const hit=P.hp>0&&P.y<1.5&&Math.hypot(P.x-m.position.x,P.z-m.position.z)<.7,v=Math.hypot(p.vx,p.vz);
  if(hit&&ZEUS&&G.aegis>0){shootZap(p.dmg*1.5,Math.atan2(-p.vx,-p.vz));spark(m.position.x,1.3,m.position.z,6,'#ffe060');scene.remove(m);eproj.splice(i,1);continue} // Aegis reflects the shot
  if(hit)hurtPlayer(p.dmg,p.vx/v,p.vz/v,{x:m.position.x-p.vx*.05,z:m.position.z-p.vz*.05}); // src = where it came from, so the guard can block it
  if(hit||--p.life<=0){scene.remove(m);eproj.splice(i,1)}}}


function step(){
  if(G.hs>0&&!G.paused&&!G.cine){G.hs--;return} // hitstop: freeze a few frames on impact, input edges stay pending
  pollInput();if(pressed('back')&&!G.cine)setPause(!G.paused);if(G.paused)return;
  if(G.over&&!G.cine&&keys.enter)location.reload();
  if(P.hp<=0&&P.lives>0&&!G.cine&&G.T-P.deadT>40&&(pressed('attack')||keys.enter))revive();
  if(L.bossMusic&&robots.some(r=>r.boss&&r.hp>0))music(L.bossMusic2&&robots.some(r=>r.boss&&r.p2)?L.bossMusic2:L.bossMusic); // optional 2nd-phase theme
  if(G.cine)updateCine();else{if(L.player){G.T++;L.player()}else updatePlayer();G.frz=G.stop>0||G.slow>0&&G.T%2===1;if(G.slow>0&&--G.slow===0)renderer.domElement.style.filter='';if(G.stop>0){if(--G.stop===0)renderer.domElement.style.filter=''}else if(!G.frz)updateRobots();updateWaves()}L.update(performance.now());updateFx();updateProj();if(!G.frz)updateEproj();
  {const B=robots.find(r=>r.boss),el=document.getElementById('boss');el.style.display=B&&B.hp>0?'block':'none';if(B)el.querySelector('i').style.width=Math.max(0,B.hp/B.max*100)+'%'}
  shield.visible=P.state==='guard';shield.position.set(P.x+Math.sin(P.face)*.7,1.2,P.z+Math.cos(P.face)*.7);shield.rotation.y=P.face;
  H.mixer.update(DT);if(twin?.root.visible)twin.mixer.update(DT);if(spirit?.root.visible)spirit.mixer.update(DT);for(const o of ghosts)if(o.g.root.visible)o.g.mixer.update(DT);if(ZEUS&&H.post)H.post({hp:1,p2:1,enr:P.pow>0});if(!(G.stop>0))for(const r of robots){r.ch.mixer.update(G.slow>0?DT/2:DT);if(r.ch.post)r.ch.post(r)}
  H.root.position.set(P.x,P.y,P.z);
  fireAura.visible=FIRE&&P.pow>0;if(fireAura.visible){fireAura.position.copy(H.root.position);fireAura.rotation.y+=.05;fireAura.children.forEach((m,i)=>{if(i<2)m.material.opacity=(i?.1:.08)+rand(0,.06);else m.scale.set(1,rand(.8,2),1)});auraLight.position.set(P.x,1.5+P.y,P.z);auraLight.intensity=8+rand(0,4)}H.root.rotation.y=P.face;H.root.visible=!(P.inv>0&&P.inv<30&&(P.inv>>2)%2);
  for(const r of robots){r.ch.root.position.x=r.x;r.ch.root.position.z=r.z;r.ch.root.rotation.y=r.face}
  document.querySelector('#hp i').style.width=Math.max(0,P.hp)+'%';const en=document.querySelector('#en i');en.style.width=P.en+'%';en.style.background=P.en>=50?'#9df':'#58a';
  const pw=document.getElementById('pw');pw.style.display=P.pow>0?'block':'none';if(P.pow>0){pw.firstChild.style.width=P.pow/POW_T*100+'%';pw.firstChild.style.background=HERO.col}
}
/* ---------- cutscenes: {len, u(t) run each frame, end() cleanup, camU camera position}; the level script moves P, H and its actors ---------- */
const sayEl=document.getElementById('say'),fadeEl=document.getElementById('fade');
function say(who='',text='',col='#ffe14d',raw){if(who==='THUNDERSTRUCK'&&!raw){who=HERO.name;col=HERO.col} // cutscene lines are written for Thunderstruck, spoken by the picked hero
  sayEl.innerHTML=text?(who?'<b style="color:'+col+'">'+who+'</b><br>':'<i>')+text+(who?'':'</i>'):''}
const fade=v=>{fadeEl.style.opacity=clamp(v,0,1)};
function startCine(c){G.cine={t:0,...c};document.body.classList.add('cine')}
function endCine(){const c=G.cine;G.cine=null;say();fade(0);msg('');c.end?.();document.body.classList.remove('cine')}
function updateCine(){const c=G.cine;if(c.t>20&&(c.skip||pressed('attack')||pressed('jump')||keys.enter))return endCine();c.u(++c.t);if(c.t>=c.len)endCine()}
/* ---------- music: tiny WebAudio step sequencer in 16th notes. song={bpm,root (midi),bass,lead,arp,pad,k,s,h,t}: notes are space-separated semitones from root or '.', pad chords '0/3/7', drums 'x'/'.' (t = low tom/timpani).
   timbres: bw/lw/aw/pw waves, bc/lc/pc cutoffs, lv lead volume, ll lead length (steps), pd pad length (steps); echo:1 = delay on lead+arp, rev 0..1 = reverb send ---------- */
let AC=null,MG=null,RS=null,ES=null,ED=null,song=null,stepN=0,nextT=0,muted=false,NOISE=null;try{muted=localStorage.getItem('mbMute')==='1'}catch(_){}
const toks=s=>!s?['.']:s.includes(' ')?s.trim().split(/\s+/):[...s];
function voice(type,midi,t,dur,vol,cut,att=0,fx=0){const o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type=type;o.frequency.value=440*2**((midi-69)/12);f.frequency.value=cut;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+att+.005);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(f).connect(g).connect(MG);if(fx&1)g.connect(ES);if(fx&2)g.connect(RS);o.start(t);o.stop(t+dur+.02)}
function hitDrum(k,t){if(k==='t'){const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(48,t+.3);g.gain.setValueAtTime(.7,t);g.gain.exponentialRampToValueAtTime(.001,t+.45);o.connect(g).connect(MG);g.connect(RS);o.start(t);o.stop(t+.46);return}
  if(k==='k'){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(40,t+.12);g.gain.setValueAtTime(.8,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g).connect(MG);o.start(t);o.stop(t+.16);return}
  const n=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),d=k==='s'?.12:.04;n.buffer=NOISE;f.type='highpass';f.frequency.value=k==='s'?1500:7000;g.gain.setValueAtTime(k==='s'?.3:.1,t);g.gain.exponentialRampToValueAtTime(.001,t+d);n.connect(f).connect(g).connect(MG);if(k==='s')g.connect(RS);n.start(t);n.stop(t+d)}
function music(s){if(s===song)return;song=s;if(s&&!s.t)s.t={bass:toks(s.bass),lead:toks(s.lead),arp:toks(s.arp),pad:toks(s.pad),k:toks(s.k),s:toks(s.s),h:toks(s.h),t:toks(s.t)};stepN=0;if(AC)nextT=AC.currentTime+.05}
setInterval(()=>{if(!AC||!song||AC.state!=='running')return;const S=song,sp=60/S.bpm/4,T=S.t,fx=S.echo?3:2;RS.gain.value=S.rev||.12;ED.delayTime.value=sp*3;
  while(nextT<AC.currentTime+.12){const at=(a)=>a[stepN%a.length],b=at(T.bass),l=at(T.lead),a=at(T.arp),p=at(T.pad);
    if(b!=='.')voice(S.bw||'sawtooth',S.root+ +b,nextT,sp*1.6,.22,S.bc||700);if(l!=='.')voice(S.lw||'square',S.root+ +l,nextT,sp*(S.ll||2.2),S.lv||.07,S.lc||2400,0,fx);
    if(a!=='.')voice(S.aw||'triangle',S.root+ +a,nextT,sp*.9,.05,3000,0,fx);
    if(p!=='.')for(const n of p.split('/'))for(const d of [-.08,.08])voice(S.pw||'sawtooth',S.root+ +n+d,nextT,sp*(S.pd||16),.03,S.pc||1100,sp*3,2); // detuned pair per note, slow attack
    for(const k of ['k','s','h','t'])if(at(T[k])==='x')hitDrum(k,nextT);nextT+=sp;stepN++}},25);
// browsers only allow audio after a user gesture
const unlock=()=>{if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();MG.gain.value=muted?0:.45;MG.connect(AC.destination);
  {const n=AC.sampleRate*2.2|0,ir=AC.createBuffer(2,n,AC.sampleRate);for(const c of [0,1]){const d=ir.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3}
   const cv=AC.createConvolver();cv.buffer=ir;RS=AC.createGain();RS.connect(cv).connect(MG); // reverb send
   ES=AC.createGain();ES.gain.value=.3;ED=AC.createDelay(1);const fb=AC.createGain();fb.gain.value=.35;ES.connect(ED).connect(fb).connect(ED);ED.connect(MG)} // echo send
  NOISE=AC.createBuffer(1,AC.sampleRate*.2,AC.sampleRate);const c=NOISE.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1;nextT=AC.currentTime+.05}catch(_){}}else if(AC.state==='suspended')AC.resume()};
addEventListener('keydown',unlock);addEventListener('pointerdown',unlock);
let SG=null;const lastSfx={};
function tone(type,f0,f1,dur,vol){const t0=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t0+dur);
  g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.001,t0+dur);o.connect(g).connect(SG);o.start(t0);o.stop(t0+dur+.02)}
function noise(dur,freq,vol,type='lowpass'){const t0=AC.currentTime,n=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();n.buffer=NOISE;n.loop=true;f.type=type;f.frequency.value=freq;
  g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.001,t0+dur);n.connect(f).connect(g).connect(SG);n.start(t0);n.stop(t0+dur)}
const SFX={swing:()=>noise(.08,2500,.08,'bandpass'),hit:()=>{noise(.1,900,.25);tone('square',160,50,.1,.1)},heavy:()=>{noise(.2,600,.35);tone('square',120,30,.2,.15)},
  hurt:()=>{noise(.15,700,.3);tone('square',220,60,.15,.12)},jump:()=>tone('square',220,440,.12,.05),zap:()=>{tone('sawtooth',900,80,.35,.1);noise(.35,4000,.15,'highpass')},
  parry:()=>tone('square',880,1320,.12,.08),power:()=>tone('square',440,880,.3,.08),ko:()=>tone('triangle',300,40,.5,.18),pickup:()=>tone('square',523,1046,.15,.07),pause:()=>tone('square',660,660,.08,.07)};
let sfxOff=false;try{sfxOff=localStorage.getItem('mbSfxMute')==='1'}catch(_){}
function sfx(k){if(sfxOff||!AC||AC.state!=='running')return;if(!SG){SG=AC.createGain();SG.gain.value=.25;SG.connect(AC.destination)}const t=performance.now();if(t-(lastSfx[k]||0)<45)return;lastSfx[k]=t;SFX[k]()}
const muteBtn=document.createElement('button');muteBtn.id='mute';muteBtn.title='Musique (P)';muteBtn.setAttribute('aria-label','Couper ou remettre la musique');
muteBtn.style.cssText='position:fixed;right:16px;top:40px;z-index:5;background:#0008;color:#fff;border:1px solid #556;border-radius:6px;font-size:15px;padding:2px 8px;cursor:pointer';
const setMute=m=>{muted=m;muteBtn.textContent=m?'♪ off':'♪';if(MG)MG.gain.value=m?0:.45;try{localStorage.setItem('mbMute',m?'1':'0')}catch(_){}};setMute(muted);document.body.appendChild(muteBtn);
// sound effects on/off (O), next to the music button
const sfxBtn=document.createElement('button');sfxBtn.title='Bruitages (O)';sfxBtn.setAttribute('aria-label','Couper ou remettre les bruitages');sfxBtn.style.cssText=muteBtn.style.cssText+';right:116px';
const setSfx=m=>{sfxOff=m;sfxBtn.textContent=m?'🔇':'🔊';try{localStorage.setItem('mbSfxMute',m?'1':'0')}catch(_){}};setSfx(sfxOff);document.body.appendChild(sfxBtn);
sfxBtn.addEventListener('pointerdown',e=>e.stopPropagation());sfxBtn.addEventListener('click',()=>{unlock();setSfx(!sfxOff)});addEventListener('keydown',e=>{if(e.key.toLowerCase()==='o')setSfx(!sfxOff)});
muteBtn.addEventListener('pointerdown',e=>e.stopPropagation());muteBtn.addEventListener('click',()=>{unlock();setMute(!muted)});addEventListener('keydown',e=>{if(e.key.toLowerCase()==='p')setMute(!muted)});
const pauseEl=document.createElement('div');pauseEl.id='pause';pauseEl.setAttribute('role','dialog');pauseEl.setAttribute('aria-label','Pause');
pauseEl.style.cssText='position:fixed;inset:0;z-index:20;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#0a0820cc;font-family:system-ui,sans-serif';
pauseEl.innerHTML='<h1 style="margin:0;font-size:48px;letter-spacing:6px;color:#ffe14d">PAUSE</h1><button data-a="go">Reprendre (Échap)</button><button data-a="menu">Retour au menu</button>';
for(const b of pauseEl.querySelectorAll('button')){b.style.cssText='min-width:220px;padding:12px;font-size:17px;border-radius:10px;border:2px solid #556;background:#1d1838;color:#fff;cursor:pointer';
  b.addEventListener('click',()=>b.dataset.a==='go'?setPause(false):location.href='../index.html')}
document.body.appendChild(pauseEl);
const pauseBtn=document.createElement('button');pauseBtn.textContent='⏸';pauseBtn.title='Pause (Échap)';pauseBtn.setAttribute('aria-label','Pause');pauseBtn.style.cssText=muteBtn.style.cssText+';right:70px';
pauseBtn.addEventListener('pointerdown',e=>e.stopPropagation());pauseBtn.addEventListener('click',()=>{if(!G.cine)setPause(!G.paused)});document.body.appendChild(pauseBtn);
function setPause(p){G.paused=p;pauseEl.style.display=p?'flex':'none';if(p){sfx('pause');pauseEl.querySelector('button').focus()}else last=performance.now();if(AC)p?AC.suspend():AC.resume()}
let acc=0,last=performance.now();
const POV={on:store('mbPov')==='1',yaw:0,latch:null};
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='x'&&!e.repeat&&!G.cine){POV.on=!POV.on;POV.yaw=P.face;store('mbPov',POV.on?'1':'0')}});
document.getElementById('help')?.insertAdjacentText('beforeend',' · X : vue épaule');
function placePov(){if(POV.latch!==null)POV.yaw+=(((P.face-POV.yaw)%6.2832+9.4248)%6.2832-3.1416)*.05; // swings behind the hero while he moves
  const f=V3().set(Math.sin(POV.yaw),0,Math.cos(POV.yaw)),r=V3().set(-f.z,0,f.x);
  pcam.position.set(P.x,3.4+P.y,P.z).addScaledVector(f,-4.2).addScaledVector(r,.7);if(G.shake>0){pcam.position.x+=rand(-G.shake,G.shake)*.5;pcam.position.y+=rand(-G.shake,G.shake)*.5;G.shake=Math.max(0,G.shake-DT)}
  pcam.lookAt(P.x+f.x*4,1.5+P.y*.5,P.z+f.z*4);sun.position.set(P.x+8,20,P.z+6);sun.target.position.set(P.x,0,P.z)}
const view=()=>POV.on&&!G.cine?pcam:cam;
function placeCam(){if(POV.on&&!G.cine)return placePov();const [tx,tz]=fromUW(G.cine?.camU??toUW(P.x,P.z)[0],G.cine?.camW??(L?.explore?toUW(P.x,P.z)[1]:-1.4)),tgt=new THREE.Vector3(tx,G.cine?.camY??1.4,tz); // beat em up camera: follows along the level, fixed depth
  cam.position.copy(tgt).add(L?.camOff??CAM_OFF);if(G.shake>0){cam.position.x+=rand(-G.shake,G.shake);cam.position.y+=rand(-G.shake,G.shake);G.shake=Math.max(0,G.shake-DT)}
  cam.lookAt(tgt);sun.position.set(P.x+8,20,P.z+6);sun.target.position.set(P.x,0,P.z)}
function frame(now){acc+=Math.min(.1,(now-last)/1000);last=now;while(acc>=DT){step();acc-=DT}placeCam();outline.render(scene,view());requestAnimationFrame(frame)}
// level: {ZONES, gates, WD? (half width of the walkable strip), spawn(x,z,kind), spawnBoss(x,z), bossAI(r), bossDown(r), BOSS_COL, update(t), bossName, bossColor:[label,bar]}
// optional: camOff (world camera offset, e.g. a lower side view), music / bossMusic (see music()), intro cutscene (see startCine); hooks bossDmg(r) damage factor, onLightning(r), onStrike(reach,fx,fz), onKnock(r) -> true if it killed r
function start(level){L=level;{const n={rue:1,metro:2,index:3,temple:4,enfers:5,olympe:6}[location.pathname.split('/').pop().replace('.html','')||'index'];if(n>+(store('mbLevel')||1))store('mbLevel',n)}music(L.music);if(L.intro)startCine(L.intro);ZONES=L.ZONES;UB[0]=ZONES[0].u0+.6;UB[1]=ZONES[0].u1-.6;
  const b=document.querySelector('#boss b');b.textContent=L.bossName;b.style.color=L.bossColor[0];document.querySelector('#boss i').style.background=L.bossColor[1];
  requestAnimationFrame(frame);window.__v2={P,H,robots,step,G,ZONES,fromUW,toUW,render:()=>{placeCam();outline.render(scene,view())},cam,L,POV}} // test hook
return {DT,rand,clamp,renderer,scene,hemi,sun,toon,S2,toUW,fromUW,WD,LV,noInk,glowM,fieldM,lb,lc,ual,HEADY,makeChar,play,flash,CYAN,P,H,robots,fx,spark,bolt,glow,fxMesh,kill,
  hurtRobot,hurtPlayer,releaseGrab,alive,nearestRobot,unflash,keep,msg,pressed,G,UB,eshot,eproj,start,aura,handArc,say,fade,startCine,dress,bulk,spawnGang,metroCar,V3,SKIN,makeDeadeye,aimLaser,GANG,makeAres,makeZeus,makeWerewolf,makeCerberus,makeIndigo,makeUBC,makeRig,THUNDER,HEROES,handBlade,katana,rifle,aresGear,zeusGear,heroGear,held,sfx,ambient,decal,HERO,HID,store};
};
