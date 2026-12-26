import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Water } from "three/addons/objects/Water.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const $ = id => document.getElementById(id);
const fishData = [
["Mas","Cyprinus carpio","#d7a34c","Umum",0.4,4.5,"Pagi,Siang"],["Nila","Oreochromis niloticus","#82999a","Umum",0.2,1.8,"Siang"],["Lele","Clarias batrachus","#55483b","Umum",0.3,3.2,"Malam"],["Gurame","Osphronemus goramy","#a18a68","Sedang",0.5,5,"Siang"],["Mujair","Oreochromis mossambicus","#8a8072","Umum",0.2,1.5,"Siang"],["Bawal","Colossoma macropomum","#b9a5a0","Sedang",0.5,8,"Pagi"],["Kakap Merah","Lutjanus campechanus","#c85a4c","Sedang",1,12,"Siang"],["Kerapu","Epinephelus fuscoguttatus","#81935f","Langka",1,18,"Siang"],["Tongkol","Euthynnus affinis","#4d788b","Sedang",1,8,"Siang"],["Tenggiri","Scomberomorus commerson","#71989a","Sedang",2,15,"Pagi"],["Bandeng","Chanos chanos","#bac7c0","Umum",0.3,4,"Pagi"],["Patin","Pangasianodon hypophthalmus","#b2a8a0","Umum",0.5,12,"Malam"],["Gabus","Channa striata","#65734b","Sedang",0.4,5,"Malam"],["Tawes","Barbonymus gonionotus","#b3a17a","Umum",0.2,2,"Pagi"],["Mahi-mahi","Coryphaena hippurus","#42a68b","Langka",2,25,"Siang"],["Marlin","Istiophorus platypterus","#527e91","Langka",20,100,"Siang"],["Tuna Sirip Kuning","Thunnus albacares","#4b8c9b","Langka",10,80,"Siang"],["Cakalang","Katsuwonus pelamis","#527d89","Sedang",1,12,"Pagi"],["Hiu","Carcharhinus spp.","#7d9297","Langka",15,90,"Malam"],["Pari","Dasyatis spp.","#8b8077","Langka",2,35,"Malam"],["Arwana","Scleropages formosus","#c58a47","Langka",1,8,"Pagi"],["Sidat","Anguilla bicolor","#6d584b","Sedang",0.3,4,"Malam"],["Belut","Monopterus albus","#887052","Umum",0.1,1.2,"Malam"],["Kembung","Rastrelliger kanagurta","#78969b","Umum",0.1,0.8,"Pagi"],["Teri","Stolephorus spp.","#b9c8c6","Umum",0.01,0.08,"Siang"]
].map((a,id)=>({id,name:a[0],latin:a[1],color:a[2],rarity:a[3],min:a[4],max:a[5],active:a[6].split(",")}));
const rarityPrice={Umum:8,Sedang:24,Langka:90};
const saveData=JSON.parse(localStorage.getItem("nusantaraFishingSave")||"{}");
const state={money:saveData.money??100,caught:saveData.caught??[],discovered:saveData.discovered??[],xp:saveData.xp??0,level:saveData.level??1,records:saveData.records??[],stamina:100,phase:"idle",weather:0,time:.42,paused:false,fish:null,tension:0,castTimer:0,hookWindow:0,bait:0,rod:0,questDone:saveData.questDone??false,questDay:saveData.questDay??new Date().toISOString().slice(0,10),questProgress:saveData.questProgress??0,bestWeight:saveData.bestWeight??0,line:saveData.line??0,rod:saveData.rod??0,bait:saveData.bait??0,
 zone:saveData.zone??"Danau",weeklyProgress:saveData.weeklyProgress??0,weeklyDone:saveData.weeklyDone??false,
 totalSold:saveData.totalSold??0,streak:saveData.streak??0};
const todayKey=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
const weekKey=()=>{const d=new Date();const one=new Date(d.getFullYear(),0,1);return `${d.getFullYear()}-${Math.ceil((((d-one)/86400000)+one.getDay()+1)/7)}`;};
if(saveData.weekKey!==weekKey()){state.weeklyProgress=0;state.weeklyDone=false;}
if(state.questDay!==todayKey()){state.questDay=todayKey();state.questProgress=0;state.questDone=false;}
const weatherNames=["Cerah","Senja","Malam"];
const timeNames=["Pagi","Siang","Malam"];
const qualities=["Low","Medium","High"];
const qcfg={Low:{ratio:1,shadow:512,segments:80,fish:10,particles:45},Medium:{ratio:1.2,shadow:1024,segments:128,fish:18,particles:70},High:{ratio:2,shadow:2048,segments:256,fish:25,particles:150}};
let quality="Medium",hudAccumulator=0,scene,camera,renderer,controls,composer,bloomPass,water,waterPositions,clock,fishPool=[],particlePool=[],bobber,rodTip,sun,fillLight,sky,waterTime=0,frameCount=0,fpsStart=performance.now(),fps=60,fpsSamples=[],toastTimer,audioContext,showcaseFish=null,showcaseClock=0,cameraShake=0;
function persist(){localStorage.setItem("nusantaraFishingSave",JSON.stringify({money:state.money,caught:state.caught,discovered:state.discovered,xp:state.xp,level:state.level,records:state.records,questDone:state.questDone,questDay:state.questDay,questProgress:state.questProgress,bestWeight:state.bestWeight,line:state.line,rod:state.rod,bait:state.bait,zone:state.zone,
 weeklyProgress:state.weeklyProgress,weeklyDone:state.weeklyDone,weekKey:weekKey(),totalSold:state.totalSold,streak:state.streak}));}
function notify(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2300);}
function sound(kind){try{audioContext??=new (window.AudioContext||window.webkitAudioContext)();const o=audioContext.createOscillator(),g=audioContext.createGain(),t=audioContext.currentTime;o.connect(g);g.connect(audioContext.destination);o.type=kind==="reel"?"sawtooth":"sine";o.frequency.setValueAtTime(kind==="splash"?240:kind==="catch"?540:kind==="wind"?90:170,t);o.frequency.exponentialRampToValueAtTime(kind==="splash"?65:kind==="catch"?900:220,t+.25);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(kind==="ambient"?.012:.055,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.32);o.start(t);o.stop(t+.34);}catch(e){}}
function fallbackTexture(kind,size=512){
 const c=document.createElement("canvas");c.width=c.height=size;const ctx=c.getContext("2d"),im=ctx.createImageData(size,size);
 const base={sand:[178,151,111],rock:[91,100,97],wood:[105,67,39],fish:[160,174,167],water:[128,185,198]}[kind]||[120,160,170];
 for(let i=0;i<im.data.length;i+=4){const n=(Math.random()-.5)*34;im.data[i]=base[0]+n;im.data[i+1]=base[1]+n;im.data[i+2]=base[2]+n;im.data[i+3]=255;}ctx.putImageData(im,0,0);
 if(kind==="wood")for(let i=0;i<60;i++){ctx.strokeStyle="rgba(30,17,9,.25)";ctx.lineWidth=1+Math.random()*4;ctx.beginPath();ctx.moveTo(0,Math.random()*size);ctx.bezierCurveTo(size*.3,Math.random()*size,size*.7,Math.random()*size,size,Math.random()*size);ctx.stroke();}
 if(kind==="sand"||kind==="rock")for(let i=0;i<900;i++){ctx.fillStyle="rgba(35,30,20,.16)";ctx.beginPath();ctx.arc(Math.random()*size,Math.random()*size,Math.random()*2.4,0,Math.PI*2);ctx.fill();}
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;return tex;
}
function loadTex(file,kind){return new Promise(resolve=>new THREE.TextureLoader().load("./textures/"+file,t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(16,renderer?.capabilities?.getMaxAnisotropy?.()||1);resolve(t);},undefined,()=>resolve(fallbackTexture(kind))));}
function wave(x,z,t){return Math.sin(x*.12+t*1.2)*.16+Math.sin(z*.17-t)*.12+Math.sin((x+z)*.07+t*.7)*.18+Math.sin(x*.035+z*.08-t*.45)*.1;}
async function init(){
 try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});}catch(e){$("loading").hidden=true;$("webglError").hidden=false;return;}
 const cfg=qcfg[quality];renderer.setPixelRatio(Math.min(devicePixelRatio,cfg.ratio));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMappingExposure=1.12;renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=quality==="High";renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.outputColorSpace=THREE.SRGBColorSpace;document.body.appendChild(renderer.domElement);
 
 scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x9bcbd0,.0019);
 camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,700);camera.position.set(0,13,27);
 if(quality==="High"){composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.28,.55,.82);composer.addPass(bloomPass);}
 controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1,0);controls.enableDamping=true;controls.minDistance=8;controls.maxDistance=45;controls.maxPolarAngle=Math.PI*.48;
 scene.add(new THREE.HemisphereLight(0xc9edff,0x4d4935,1.45));
 sun=new THREE.DirectionalLight(0xffe3bd,2.2);sun.position.set(-25,35,12);sun.castShadow=true;sun.shadow.mapSize.set(cfg.shadow,cfg.shadow);sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;scene.add(sun);
 fillLight=new THREE.DirectionalLight(0x62c5df,.7);fillLight.position.set(20,8,-20);scene.add(fillLight);const rim=new THREE.PointLight(0x7adfff,1.2,70);rim.position.set(0,10,-25);scene.add(rim);
 sky=new THREE.Mesh(new THREE.SphereGeometry(420,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{top:{value:new THREE.Color(0x286b91)},bottom:{value:new THREE.Color(0xc8d9ce)}},vertexShader:"varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec3 v;uniform vec3 top;uniform vec3 bottom;void main(){float h=max(v.y,0.);gl_FragColor=vec4(mix(bottom,top,pow(h,.65)),1.);}"}));scene.add(sky);
 $("loadStatus").textContent="Memuat tekstur permukaan...";
 const [sandTex,rockTex,woodTex,fishTex,normalTex]=await Promise.all([loadTex("sand_albedo.jpg","sand"),loadTex("rock_albedo.jpg","rock"),loadTex("wood_albedo.jpg","wood"),loadTex("fish_scale.jpg","fish"),loadTex("water_normal.jpg","water")]);
 sandTex.repeat.set(18,18);rockTex.repeat.set(3,3);woodTex.repeat.set(1,2);fishTex.repeat.set(2,1);normalTex.repeat.set(11,11);normalTex.colorSpace=THREE.NoColorSpace;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({map:sandTex,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-5;ground.receiveShadow=true;scene.add(ground);
 for(let i=0;i<42;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.5+Math.random()*1.8,1),new THREE.MeshStandardMaterial({map:rockTex,roughness:.92}));rock.position.set((Math.random()-.5)*130,-4.45,(Math.random()-.5)*130);rock.scale.y=.4+Math.random()*.6;rock.castShadow=true;rock.receiveShadow=true;scene.add(rock);}
 makeDock(woodTex);makePalms(woodTex);makeWater(normalTex);makeFishPool(fishTex);makeBobber();makeParticles();
 clock=new THREE.Clock();$("loading").hidden=true;$("app").hidden=false;updateHud();wireUI();animate();
 if(!localStorage.getItem("nusantaraTutorial")){notify("Selamat datang! CAST, tunggu strike, lalu REEL.");localStorage.setItem("nusantaraTutorial","1");}
}
function makeDock(tex){const mat=new THREE.MeshStandardMaterial({map:tex,roughness:.82}),g=new THREE.Group();for(let i=0;i<13;i++){const plank=new THREE.Mesh(new THREE.BoxGeometry(1.1,.28,13),mat);plank.position.set((i-6)*1.15,0,13);plank.castShadow=true;plank.receiveShadow=true;g.add(plank);}for(let z=7;z<=19;z+=4)for(const x of [-6.8,6.8]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.22,.28,4,8),mat);post.position.set(x,-1,z);g.add(post);}scene.add(g);const rod=new THREE.Group();rod.position.set(0,1.1,5);scene.add(rod);const stick=new THREE.Mesh(new THREE.CylinderGeometry(.035,.09,5,8),new THREE.MeshStandardMaterial({color:0x50331e,roughness:.5}));stick.rotation.x=-.22;stick.position.set(.2,1.8,-1);rod.add(stick);rodTip=new THREE.Vector3(.2,4.25,3.8);}
function makePalms(tex){const mat=new THREE.MeshStandardMaterial({map:tex,roughness:.9});for(const [x,z] of [[-18,-9],[18,-14],[-28,12],[27,8]]){const g=new THREE.Group(),tr=new THREE.Mesh(new THREE.CylinderGeometry(.25,.42,8,9),mat);tr.position.y=3.8;tr.rotation.z=.12;g.add(tr);for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.25,6,5),new THREE.MeshStandardMaterial({color:0x286b3f,roughness:.9}));leaf.position.set(Math.cos(i)*2.2,7.5,Math.sin(i)*2.2);leaf.rotation.z=-Math.cos(i)*.9;leaf.rotation.x=Math.sin(i)*.7;g.add(leaf);}g.position.set(x,-.2,z);scene.add(g);}}
function makeWater(normalTex){
 const geo=new THREE.PlaneGeometry(260,260,1,1);
 water=new Water(geo,{textureWidth:innerWidth<700?256:512,textureHeight:innerWidth<700?256:512,waterNormals:normalTex,sunDirection:new THREE.Vector3(-.5,1,.4).normalize(),sunColor:0xffffff,waterColor:0x3b91a8,distortionScale:3.4,fog:true});
 water.rotation.x=-Math.PI/2;water.position.y=.015;scene.add(water);
}

function fishModel(tex,color){const group=new THREE.Group(),mat=new THREE.MeshPhysicalMaterial({color, map:tex,roughness:.38,metalness:.12,clearcoat:.45}),body=new THREE.Mesh(new THREE.SphereGeometry(1,qcfg[quality].segments/4,Math.max(16,Math.round(qcfg[quality].segments/5))),mat);body.scale.set(.95,.42,.28);group.add(body);const tail=new THREE.Mesh(new THREE.ConeGeometry(.34,.8,6),mat);tail.rotation.z=Math.PI/2;tail.position.x=-1.05;group.add(tail);const fin=new THREE.Mesh(new THREE.ConeGeometry(.15,.5,5),mat);fin.position.set(-.1,.4,0);fin.rotation.z=Math.PI;group.add(fin);return {group,tail};}
function makeFishPool(tex){for(let i=0;i<qcfg[quality].fish;i++){const sp=fishData[i%fishData.length],obj=fishModel(tex,sp.color);obj.group.position.set((Math.random()-.5)*80,-1.5-Math.random()*2,(Math.random()-.5)*80);obj.group.scale.setScalar(.35+Math.random()*.35);scene.add(obj.group);fishPool.push({...obj,angle:Math.random()*6.28,radius:5+Math.random()*13,speed:.25+Math.random()*.45,center:new THREE.Vector3(obj.group.position.x,0,obj.group.position.z),phase:Math.random()*6,target:new THREE.Vector3((Math.random()-.5)*90,-1.8,(Math.random()-.5)*90),turnTimer:1+Math.random()*4,velocity:new THREE.Vector3(),wander:Math.random()*.6+.2});}}
function makeBobber(){bobber=new THREE.Group();const ball=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),new THREE.MeshStandardMaterial({color:0xff5c35,roughness:.25}));ball.position.y=.2;bobber.add(ball);const tip=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.35,8),new THREE.MeshStandardMaterial({color:0xf8f2d9}));tip.position.y=.48;bobber.add(tip);bobber.visible=false;scene.add(bobber);}
function makeParticles(){for(let i=0;i<qcfg[quality].particles;i++){const mesh=new THREE.Mesh(new THREE.SphereGeometry(.045,6,5),new THREE.MeshBasicMaterial({color:0xb7edf1,transparent:true,opacity:.65}));mesh.visible=false;scene.add(mesh);particlePool.push({mesh,life:0,velocity:new THREE.Vector3()});}}
function burst(pos,n=16){let used=0;for(const p of particlePool){if(p.life<=0&&used<n){p.life=.55+Math.random()*.65;p.mesh.visible=true;p.mesh.position.copy(pos);p.velocity.set((Math.random()-.5)*2,1+Math.random()*2,(Math.random()-.5)*2);used++;}}}
function updateParticles(dt){for(const p of particlePool)if(p.life>0){p.life-=dt;p.mesh.position.addScaledVector(p.velocity,dt);p.velocity.y-=3*dt;p.mesh.material.opacity=Math.max(0,p.life);if(p.life<=0)p.mesh.visible=false;}}
function activePeriod(){return state.time<.34?"Pagi":state.time<.68?"Siang":"Malam";}
function chooseFish(){
 const zones={Danau:[0,1,2,3,4,5,6,7,12,13,20,22],Sungai:[0,2,3,11,12,13,21,22,23,24],Laut:[5,6,7,8,9,14,15,16,17,18,19,23,24]};
 let pool=fishData.filter(f=>zones[state.zone].includes(f.id)&&f.active.includes(activePeriod()));if(!pool.length)pool=fishData;let weights=pool.map(f=>(f.rarity==="Umum"?6:f.rarity==="Sedang"?2:state.weather===2?1.1:.45)*(baitBoost&&f.rarity==="Langka"?2.8:1));let r=Math.random()*weights.reduce((a,b)=>a+b,0);for(let i=0;i<pool.length;i++){r-=weights[i];if(r<=0)return pool[i];}return pool[0];}
function cast(){if(state.phase!=="idle"||state.paused)return;if(state.stamina<8){notify("Stamina kurang. Istirahat dahulu.");return;}state.phase="waiting";state.fish=chooseFish();if(state.bait>0){state.bait--;notify("Umpan premium digunakan · peluang ikan langka meningkat!");persist();}bobber.visible=true;const wind=(Math.random()-.5)*(state.weather===1?7:3);bobber.position.set(3+Math.random()*3+wind,.05,-10-Math.random()*10);burst(bobber.position,22);sound("splash");$("message").textContent="Umpan mengapung... tunggu tarikan ikan."; $("castBtn").disabled=true;$("reelBtn").disabled=false;state.hookWindow=0;state.castTimer=3.2+Math.random()*4.2;}
function reel(){
 if(state.phase==="hooked"){state.phase="reeling";state.tension=.25;state.fishProgress=0;notify("Kail menancap! Atur ritme tarikan dan jaga senar.");}
 else if(state.phase==="reeling"){
  if(state.stamina<=2){finishFishing(false);notify("Stamina habis, ikan berhasil lepas.");return;}
  state.stamina=Math.max(0,state.stamina-(5.5-Math.min(2,state.rod*.35)));
  const strength=state.fish?.rarity==="Langka"?1.25:state.fish?.rarity==="Sedang"?1:.78;
  state.tension+=((Math.random()*.18)+.06)*strength/(1+state.line*.16);
  if(state.tension>1.12){finishFishing(false);notify("Senar putus! Beri jeda di antara tarikan.");return;}
  state.tension=Math.max(.08,state.tension-.08);
  state.fishProgress=(state.fishProgress??0)+(.13+Math.random()*.045)*(1+state.rod*.08);
  sound("reel");$("message").textContent=`Tarik ikan · Progres ${Math.round(state.fishProgress*100)}% · Tegangan ${Math.round(state.tension*100)}%`;
  if(state.fishProgress>=1)finishFishing(true);
 }else if(state.phase==="waiting"){state.phase="idle";bobber.visible=false;$("message").textContent="Belum ada sambaran. Coba lempar lagi.";resetButtons();}
 updateHud();
}
function finishFishing(success){const f=state.fish;if(success&&f){const weight=f.min+Math.random()*(f.max-f.min),record={name:f.name,weight:+weight.toFixed(2),weather:weatherNames[state.weather],time:activePeriod(),date:new Date().toLocaleString("id-ID")};state.caught.push(f.id);if(!state.discovered.includes(f.id))state.discovered.push(f.id);state.records.unshift(record);state.records=state.records.slice(0,30);state.xp+=Math.max(8,Math.round(weight*2));if(state.xp>=100){state.xp-=100;state.level++;notify("Naik level! Level "+state.level);}state.lastCatch=record;state.questProgress=Math.min(1,(state.questProgress||0)+1);state.weeklyProgress=(state.weeklyProgress||0)+1;state.bestWeight=Math.max(state.bestWeight||0,weight);
 const reward=Math.round(rarityPrice[f.rarity]*(1+state.rod*.08)+(weight*.7));state.money+=reward;
 $("message").textContent=`Tertangkap: ${f.name} · ${weight.toFixed(2)} kg`;burst(bobber.position,45);sound("catch");cameraShake=.65;
 showCatchDisplay(f,weight,reward);
 if(state.caught.length>=25)notify("Pencapaian: Kolektor Nusantara!");}else{$("message").textContent="Ikan lolos. Coba lagi!";}state.phase="idle";state.fish=null;state.fishProgress=0;state.tension=0;bobber.visible=false;state.stamina=Math.max(10,state.stamina);resetButtons();persist();updateHud();}

function showCatchDisplay(f,weight,reward){
 const banner=$("catchBanner");banner.hidden=false;
 $("catchDetails").innerHTML=`<b>${f.name}</b><span>${f.latin} · ${f.rarity}</span><strong>${weight.toFixed(2)} kg</strong><em>+${reward} koin</em>`;
 if(showcaseFish){scene.remove(showcaseFish);showcaseFish=null;}
 const model=fishModel(null,f.color);showcaseFish=model.group;showcaseFish.scale.setScalar(1.65);
 showcaseFish.position.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(7));
 showcaseFish.position.y+=.3;showcaseFish.rotation.y=Math.PI/2;scene.add(showcaseFish);showcaseClock=0;
 $("catchClose").onclick=()=>{banner.hidden=true;if(showcaseFish){scene.remove(showcaseFish);showcaseFish=null;}};
 notify(`${f.name} tertangkap! +${reward} koin`);
}
function showAreas(){
 const areas=[["Danau","Air tenang · Mas, Nila, Gurame, Arwana"],["Sungai","Arus deras · Patin, Gabus, Sidat"],["Laut","Perairan luas · Tuna, Marlin, Kakap, Hiu"]];
 openModal("Pilih Area Memancing",areas.map(([n,d])=>`<div class="shopRow"><span><b>${n}</b><small>${d}</small></span><button data-zone="${n}">${state.zone===n?"DIPILIH":"MASUK"}</button></div>`).join("")+`<p>Area berbeda mengubah peluang spesies yang bisa terpancing. Area Laut membuka peluang ikan besar.</p>`);
 $("modalContent").querySelectorAll("[data-zone]").forEach(b=>b.onclick=()=>{state.zone=b.dataset.zone;persist();updateHud();notify("Area aktif: "+state.zone);$("modal").hidden=true;});
}
\nfunction resetButtons(){$("castBtn").disabled=false;$("reelBtn").disabled=true;}
function updateHud(){$("level").textContent=state.level;$("money").textContent=state.money;$("caughtCount").textContent=state.caught.length;$("stamina").value=state.stamina;$("xp").value=state.xp;$("environment").textContent=weatherNames[state.weather]+" · "+activePeriod()+" · "+state.zone;}
function openModal(title,html){$("modalTitle").textContent=title;$("modalContent").innerHTML=html;$("modal").hidden=false;}
function showCollection(){const rows=fishData.map(f=>{const count=state.discovered.includes(f.id)?1:0;const file=String(f.id+1).padStart(2,"0")+"-"+f.name.toLowerCase().replaceAll(" ","-")+".jpg";return `<article class="fishCard"><img src="./fish/${file}" alt="${f.name}" loading="lazy"><div class="fishInfo"><b>${f.name}</b><small>${f.latin}</small><small>${f.min}–${f.max} kg · ${f.rarity}</small></div><span class="fishCount">${count?count+"x":"🔒"}</span></article>`;}).join("");openModal("Buku Ikan · "+new Set(state.caught).size+"/25 spesies",`<div class="collectionHero"><img src="./textures/lake-paradise.jpg" alt="Danau Nusantara"><span>ENSIKLOPEDIA IKAN NUSANTARA</span></div><div class="fishGrid">${rows}</div><p>Riwayat terakhir: ${state.records.slice(0,5).map(r=>`${r.name} (${r.weight} kg)`).join(" · ")||"Belum ada tangkapan"}.</p>`);}
function showShop(){
 const items=[["Umpan premium",35,()=>{state.bait++;notify("Umpan premium dibeli.");}],
 ["Joran karbon",120+state.rod*80,()=>{state.rod++;notify("Joran naik level "+state.rod);}],
 ["Senar kuat",90+state.line*60,()=>{state.line++;notify("Senar diperkuat.");}],
 ["Tas ikan",150,()=>{state.bag=(state.bag||0)+1;notify("Kapasitas penyimpanan bertambah.");}],
 ["Umpan langka",100,()=>{state.bait+=3;notify("3 umpan langka ditambahkan.");}]];
 openModal("Toko Peralatan",items.map(([name,cost],i)=>`<div class="shopRow"><span>${name}<small>Harga: ${cost} koin</small></span><button data-buy="${i}">BELI</button></div>`).join("")+
 `<div class="shopRow"><span>Jual hasil tangkapan<br><small>Jual seluruh hasil tangkapan, spesies tetap tercatat di buku koleksi.</small></span><button id="sellBtn">JUAL</button></div>
 <p>Saldo: ${state.money} koin · Joran Lv.${state.rod} · Senar Lv.${state.line} · Umpan ${state.bait}</p>`);
 $("modalContent").querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>{const i=+b.dataset.buy,cost=[35,120+state.rod*80,90+state.line*60,150,100][i];if(state.money<cost){notify("Koin tidak cukup. Jual ikan atau selesaikan misi.");return;}state.money-=cost;items[i][2]();persist();updateHud();showShop();});
 $("sellBtn").onclick=()=>{let value=0;for(const id of state.caught){const f=fishData[id];value+=rarityPrice[f.rarity];}if(!state.caught.length){notify("Belum ada ikan untuk dijual.");return;}state.money+=value;state.totalSold=(state.totalSold||0)+state.caught.length;state.caught=[];persist();updateHud();notify("Ikan dijual: +"+value+" koin");showShop();};
}
function showQuest(){
 const weekKey=()=>{const d=new Date();const one=new Date(d.getFullYear(),0,1);return `${d.getFullYear()}-${Math.ceil((((d-one)/86400000)+one.getDay()+1)/7)}`;};
if(saveData.weekKey!==weekKey()){state.weeklyProgress=0;state.weeklyDone=false;}
if(state.questDay!==todayKey()){state.questDay=todayKey();state.questProgress=0;state.questDone=false;persist();}
 const progress=Math.min(1,state.questProgress||0);
 const badges=[["Pemancing Pemula",state.records.length>=1,"Tangkap ikan pertama"],["Pemburu Spesies",state.discovered.length>=10,"Temukan 10 spesies berbeda"],["Kolektor Nusantara",state.discovered.length>=25,"Temukan seluruh 25 spesies"],["Ikan Raksasa",(state.bestWeight||0)>=20,"Tangkap ikan dengan bobot 20 kg atau lebih"]];
 const board=[...state.records].sort((a,b)=>b.weight-a.weight).slice(0,5);
 openModal("Misi & Pencapaian",`<h3>🎯 Misi Harian</h3><p>Tangkap 1 ikan apa saja hari ini untuk memperoleh 25 koin.</p><p><b>Progress: ${progress}/1</b></p><progress max="1" value="${progress}" style="width:100%;height:12px"></progress><button id="claimQuest" ${state.questDone||progress<1?"disabled":""}>${state.questDone?"HADIAH SUDAH DIKLAIM":"KLAIM 25 KOIN"}</button><h3>🗓️ Misi Mingguan</h3><p>Tangkap 10 ikan minggu ini untuk hadiah 250 koin.</p><p><b>Progress: ${Math.min(10,state.weeklyProgress||0)}/10</b></p><progress max="10" value="${Math.min(10,state.weeklyProgress||0)}" style="width:100%;height:12px"></progress><button id="claimWeekly" ${state.weeklyDone||(state.weeklyProgress||0)<10?"disabled":""}>${state.weeklyDone?"HADIAH SUDAH DIKLAIM":"KLAIM 250 KOIN"}</button><h3>🏅 Pencapaian</h3>${badges.map(([n,ok,d])=>`<div class="fishRow"><span>${ok?"🏅":"🔒"} ${n}<small>${d}</small></span><b>${ok?"SELESAI":"BELUM"}</b></div>`).join("")}<h3>🏆 Leaderboard Lokal · 5 tangkapan terberat</h3>${board.map((r,i)=>`<div class="fishRow"><span>#${i+1} ${r.name}<small>${r.date}</small></span><b>${r.weight} kg</b></div>`).join("")||"<p>Belum ada catatan tangkapan.</p>"}`);
 const wb=$("claimWeekly");wb?.addEventListener("click",()=>{if(!state.weeklyDone&&(state.weeklyProgress||0)>=10){state.money+=250;state.weeklyDone=true;persist();updateHud();notify("Misi mingguan selesai! +250 koin");showQuest();}});
 const b=$("claimQuest");b?.addEventListener("click",()=>{if(!state.questDone&&progress>=1){state.money+=25;state.questDone=true;persist();updateHud();notify("Misi selesai! +25 koin");showQuest();}});
}
function wireUI(){$("castBtn").onclick=cast;$("reelBtn").onclick=reel;$("collectionBtn").onclick=showCollection;$("shopBtn").onclick=showShop;$("questBtn").onclick=showQuest;$("zoneBtn").onclick=showAreas;$("closeModal").onclick=()=>$("modal").hidden=true;$("weatherBtn").onclick=()=>{state.weather=(state.weather+1)%3;applyWeather();updateHud();};$("timeBtn").onclick=()=>{state.time=(state.time+.34)%1;updateHud();notify("Waktu: "+activePeriod());};$("qualityBtn").onclick=()=>{quality=qualities[(qualities.indexOf(quality)+1)%3];$("qualityBtn").textContent="⚙️ "+quality;renderer.setPixelRatio(Math.min(devicePixelRatio,qcfg[quality].ratio));renderer.shadowMap.enabled=quality==="High";sun.shadow.mapSize.set(qcfg[quality].shadow,qcfg[quality].shadow);if(quality==="High"&&!composer){composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.28,.55,.82);composer.addPass(bloomPass);}if(quality!=="High"&&composer){composer.dispose();composer=null;bloomPass=null;}notify("Kualitas visual: "+quality+". Refleksi air dan efek disesuaikan.");};$("photoBtn").onclick=()=>{renderer.render(scene,camera);const a=document.createElement("a");a.download="nusantara-fishing.png";a.href=renderer.domElement.toDataURL("image/png");a.click();notify("Foto disimpan.");};$("pauseBtn").onclick=()=>{state.paused=!state.paused;$("message").textContent=state.paused?"Game dijeda. Tekan Ⅱ untuk lanjut.":"Game dilanjutkan.";};renderer.domElement.addEventListener("pointerdown",()=>{if(audioContext?.state==="suspended")audioContext.resume();},{once:true});}
function applyWeather(){const configs=[{fog:0x8ebbc0,density:.0028,sun:2.2,fill:.7,top:0x286b91,bottom:0xc8d9ce},{fog:0xb47b69,density:.0035,sun:1.25,fill:.45,top:0x653e5b,bottom:0xe5a47a},{fog:0x142b43,density:.0045,sun:.35,fill:.25,top:0x071b39,bottom:0x314b64}][state.weather];scene.fog.color.setHex(configs.fog);scene.fog.density=configs.density*.78;sun.intensity=configs.sun;fillLight.intensity=configs.fill;sky.material.uniforms.top.value.setHex(configs.top);sky.material.uniforms.bottom.value.setHex(configs.bottom);$("weatherBtn").textContent=["☀️ Cuaca","🌇 Senja","🌙 Malam"][state.weather];}
function adaptiveQuality(dt){
 fpsSamples.push(1/Math.max(dt,.001));if(fpsSamples.length>90)fpsSamples.shift();if(fpsSamples.length<90)return;
 fps=fpsSamples.reduce((a,b)=>a+b,0)/fpsSamples.length;const mobile=innerWidth<700;
 if(fps<29&&quality!=="Low"){
  quality="Low";renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;
  if(composer){composer.dispose();composer=null;bloomPass=null;}
  $("qualityBtn").textContent="⚙️ Auto Low";fpsSamples=[];
 }else if(fps>52&&quality==="Low"){
  quality="Medium";renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.15:1.5));renderer.shadowMap.enabled=false;
  $("qualityBtn").textContent="⚙️ Auto Medium";fpsSamples=[];
 }else if(fps>57&&quality==="Medium"&&!mobile){
  quality="High";renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;
  if(!composer){composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.22,.45,.86);composer.addPass(bloomPass);}
  $("qualityBtn").textContent="⚙️ Auto High";fpsSamples=[];
 }
}
function updateFishAI(f,dt){
 f.turnTimer-=dt;
 const nearBobber=bobber.visible&&f.group.position.distanceTo(bobber.position)<12;
 if(!nearBobber) f.fleeing=false;
 if(f.turnTimer<=0||(nearBobber&&!f.fleeing)){
  f.turnTimer=nearBobber?3.2:2+Math.random()*5;
  if(nearBobber){
   const away=f.group.position.clone().sub(bobber.position);away.y=0;
   if(away.lengthSq()<.01)away.set(1,0,0);
   away.normalize().multiplyScalar(22);f.target.copy(f.group.position).add(away);f.fleeing=true;
  }else f.target.set((Math.random()-.5)*92,-1.8,(Math.random()-.5)*92);
 }
 if(Math.abs(f.group.position.x)>48)f.target.x=-Math.sign(f.group.position.x)*35;
 if(Math.abs(f.group.position.z)>48)f.target.z=-Math.sign(f.group.position.z)*35;
 const desired=f.target.clone().sub(f.group.position);desired.y=0;
 if(desired.length()>1){
  desired.normalize().multiplyScalar(f.speed*(f.fleeing?2.6:1));
  f.velocity.lerp(desired,Math.min(1,dt*(f.fleeing?2.6:1.05)));
  f.group.position.addScaledVector(f.velocity,dt*3);
  f.group.rotation.y=Math.atan2(f.velocity.x,f.velocity.z);
 }
 f.group.position.y=-1.8+Math.sin(waterTime*1.7+f.phase)*.16;
 f.tail.rotation.z=Math.sin(waterTime*8+f.phase)*.32;
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(!state.paused){waterTime+=dt;
 if(showcaseFish){showcaseClock+=dt;showcaseFish.rotation.y+=dt*.9;showcaseFish.rotation.z=Math.sin(showcaseClock*2.8)*.08;showcaseFish.position.y=camera.position.y+.25+Math.abs(Math.sin(showcaseClock*3.2))*.42;}
 if(cameraShake>0){cameraShake=Math.max(0,cameraShake-dt);camera.position.x+=(Math.random()-.5)*cameraShake*.12;camera.position.y+=(Math.random()-.5)*cameraShake*.08;}
 if(water.material.uniforms.time)water.material.uniforms.time.value+=dt;for(const f of fishPool)updateFishAI(f,dt);if(bobber.visible){bobber.position.y=.05+Math.sin(waterTime*2.8)*.06;if(state.phase==="waiting"){state.castTimer-=dt;if(state.castTimer<=0){state.phase="hooked";state.hookWindow=1.7;$("message").textContent="STRIKE! Tekan REEL sekarang!";notify("Pelampung bergerak!");sound("splash");burst(bobber.position,15);}}else if(state.phase==="hooked"){state.hookWindow-=dt;if(state.hookWindow<=0){state.phase="waiting";$("message").textContent="Terlambat! Ikan lepas dari kail.";resetButtons();state.phase="idle";bobber.visible=false;}}}else state.stamina=Math.min(100,state.stamina+dt*3.5);updateParticles(dt);state.time=(state.time+dt*.00075)%1;hudAccumulator+=dt;if(hudAccumulator>=.25){updateHud();hudAccumulator=0;}}controls.update();if(composer&&quality==="High")composer.render();else renderer.render(scene,camera);adaptiveQuality(dt);}
addEventListener("resize",()=>{if(!camera||!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,qcfg[quality].ratio));composer?.setSize(innerWidth,innerHeight);bloomPass?.setSize(innerWidth,innerHeight);});
init().catch(err=>{console.error(err);$("loading").hidden=true;$("webglError").hidden=false;});
