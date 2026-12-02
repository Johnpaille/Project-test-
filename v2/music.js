// Mythic Brawl V2 music: WebAudio step sequencer + every level's songs. Classic script, shared by engine.js and jukebox.html.
/* ---------- music: tiny WebAudio step sequencer in 16th notes. song={bpm,root (midi),bass,lead,arp,pad,k,s,h,t}: notes are space-separated semitones from root or '.', pad chords '0/3/7', drums 'x'/'.' (t = low tom/timpani).
   timbres: bw/lw/aw/pw waves, bc/lc/pc cutoffs, lv lead volume, ll lead length (steps), pd pad length (steps); echo:1 = delay on lead+arp, rev 0..1 = reverb send ---------- */
window.MBMusic=(()=>{let AC=null,MG=null,RS=null,ES=null,ED=null,song=null,stepN=0,nextT=0,NOISE=null,EL=null; // EL: <audio> of a song with a file
// song.file: an audio file looped instead of the sequencer, through MG so mute works; if it fails to load the sequencer takes over
const playFile=()=>{if(!AC||EL||!song||!song.file||song.fail)return;const s=song,e=EL=new Audio();e.loop=true;AC.createMediaElementSource(e).connect(MG);const fail=()=>{s.fail=1;if(EL===e)EL=null;nextT=AC.currentTime+.05};e.onerror=fail;
  fetch(s.file).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{e.src=URL.createObjectURL(b);if(EL===e)e.play().catch(()=>{})},fail)}; // whole file as a blob: seekable (so it loops) even on servers without range requests
const toks=s=>!s?['.']:s.includes(' ')?s.trim().split(/\s+/):[...s];
function voice(type,midi,t,dur,vol,cut,att=0,fx=0){const o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type=type;o.frequency.value=440*2**((midi-69)/12);f.frequency.value=cut;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+att+.005);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(f).connect(g).connect(MG);if(fx&1)g.connect(ES);if(fx&2)g.connect(RS);o.start(t);o.stop(t+dur+.02)}
function hitDrum(k,t){if(k==='t'){const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(48,t+.3);g.gain.setValueAtTime(.7,t);g.gain.exponentialRampToValueAtTime(.001,t+.45);o.connect(g).connect(MG);g.connect(RS);o.start(t);o.stop(t+.46);return}
  if(k==='k'){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(40,t+.12);g.gain.setValueAtTime(.8,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g).connect(MG);o.start(t);o.stop(t+.16);return}
  const n=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),d=k==='s'?.12:.04;n.buffer=NOISE;f.type='highpass';f.frequency.value=k==='s'?1500:7000;g.gain.setValueAtTime(k==='s'?.3:.1,t);g.gain.exponentialRampToValueAtTime(.001,t+d);n.connect(f).connect(g).connect(MG);if(k==='s')g.connect(RS);n.start(t);n.stop(t+d)}
function music(s){if(s===song)return;song=s;if(s&&!s._)s._={bass:toks(s.bass),lead:toks(s.lead),arp:toks(s.arp),pad:toks(s.pad),k:toks(s.k),s:toks(s.s),h:toks(s.h),t:toks(s.t)};stepN=0;if(AC)nextT=AC.currentTime+.05;if(EL){EL.pause();EL=null}playFile()}
setInterval(()=>{if(!AC||!song||AC.state!=='running'||song.file&&!song.fail)return;const S=song,sp=60/S.bpm/4,T=S._,fx=S.echo?3:2;RS.gain.value=S.rev||.12;ED.delayTime.value=sp*3;
  while(nextT<AC.currentTime+.12){const at=(a)=>a[stepN%a.length],b=at(T.bass),l=at(T.lead),a=at(T.arp),p=at(T.pad);
    if(b!=='.')voice(S.bw||'sawtooth',S.root+ +b,nextT,sp*1.6,.22,S.bc||700);if(l!=='.')voice(S.lw||'square',S.root+ +l,nextT,sp*(S.ll||2.2),S.lv||.07,S.lc||2400,0,fx);
    if(a!=='.')voice(S.aw||'triangle',S.root+ +a,nextT,sp*.9,.05,3000,0,fx);
    if(p!=='.')for(const n of p.split('/'))for(const d of [-.08,.08])voice(S.pw||'sawtooth',S.root+ +n+d,nextT,sp*(S.pd||16),.03,S.pc||1100,sp*3,2); // detuned pair per note, slow attack
    for(const k of ['k','s','h','t'])if(at(T[k])==='x')hitDrum(k,nextT);nextT+=sp;stepN++}},25);
// browsers only allow audio after a user gesture
unlock=()=>{if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();MG.gain.value=.45;MG.connect(AC.destination);
  {const n=AC.sampleRate*2.2|0,ir=AC.createBuffer(2,n,AC.sampleRate);for(const c of [0,1]){const d=ir.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3}
   const cv=AC.createConvolver();cv.buffer=ir;RS=AC.createGain();RS.connect(cv).connect(MG); // reverb send
   ES=AC.createGain();ES.gain.value=.3;ED=AC.createDelay(1);const fb=AC.createGain();fb.gain.value=.35;ES.connect(ED).connect(fb).connect(ED);ED.connect(MG)} // echo send
  NOISE=AC.createBuffer(1,AC.sampleRate*.2,AC.sampleRate);const c=NOISE.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1;nextT=AC.currentTime+.05}catch(_){}}else if(AC.state==='suspended')AC.resume();playFile();if(EL&&EL.paused)EL.play().catch(()=>{})};

return {music,unlock,get EL(){return EL},get AC(){return AC},get MG(){return MG},get NOISE(){return NOISE}}})();
// songs per page: s = [level theme, boss theme(, boss phase 2)], names for the jukebox
window.MB_SONGS=(()=>{const P_=(C,n=16)=>C.map(c=>c.join('/')+' .'.repeat(n-1)).join(' '),A_=(C,o,p)=>C.map(c=>p.map(i=>i==='.'?'.':c[i%3]+o+12*(i/3|0)).join(' ')).join(' '),
    B_=(C,p)=>C.map(([r])=>p.map(x=>x==='.'?'.':r+x).join(' ')).join(' '),M_=s=>s.trim().split(/\s+/).map(t=>{const[n,l]=t.split(':');return [n,...Array(+(l||1)-1).fill('.')].join(' ')}).join(' '),
    PULSE=[0,'.',12,'.',0,'.',12,'.',0,'.',12,'.',0,'.',12,'.'],DRIVE=[0,0,12,0,0,0,12,0,0,0,12,0,0,12,0,12],X16=[0,1,2,3,0,1,2,3,0,1,2,3,0,1,2,3],X8=[0,1,2,1,0,1,2,1,0,1,2,1,0,1,2,1];
  return {
  rue:{name:'Niveau 1 · Rue de nuit',boss:'The Beast',s:(()=>{// synthwave: octave-pulse bass, retro pad, 16th arpeggio, big reverbed snare; boss The Beast: darker, four-on-the-floor, saturated lead
  const C=[[0,3,7],[-4,0,3],[3,7,10],[-2,2,5]],C2=[[0,3,7],[1,5,8],[0,3,7],[-2,1,5]];
  return[{bpm:100,root:45,bc:500,bass:B_(C,PULSE),pad:P_(C),pc:1400,arp:A_(C,24,X16),lw:'sawtooth',lc:1800,ll:3,echo:1,rev:.35,
    lead:M_('24:3 27:3 31:2 29:2 27:2 24:4  20:2 24:2 27:4 26:2 24:2 22:4  27:3 31:3 34:2 31:2 29:2 27:4  26:3 29:3 26:2 22:2 24:6'),
    k:'x.......x.......',s:'....x.......x...',h:'..x...x...x...x.'},
   {bpm:120,root:45,bc:800,bass:B_(C2,DRIVE),pad:P_(C2),pc:900,lw:'sawtooth',lc:3500,lv:.09,rev:.25,
    lead:M_('24:2 24:2 27:2 24:2 29:2 27:2 24:2 22:2  25:2 25:2 29:2 25:2 32:2 29:2 25:2 24:2  24:2 24:2 27:2 24:2 29:2 27:2 24:2 22:2  22:2 22:2 25:2 22:2 29:2 27:2 25:2 22:2'),
    k:'x...x...x...x...',s:'....x.......x...',h:'xxxxxxxxxxxxxxxx'}]})()},
  metro:{name:'Niveau 2 · Toit du métro',boss:'Deadeye',s:(()=>{// darksynth chase: 16th driving bass, square arpeggio, tight hats; boss Deadeye: faster, gritty bass, siren lead
  const C=[[0,3,7],[-4,0,3],[-2,2,5],[-5,-2,2]];
  return[{bpm:140,root:40,bc:900,bass:B_(C,DRIVE),aw:'square',arp:A_(C,24,[0,1,2,1,0,1,2,4,0,1,2,1,0,1,2,5]),pad:P_(C),pc:800,lw:'sawtooth',lc:2000,ll:3,rev:.2,
    lead:M_('24:4 22:2 24:2 27:4 26:2 24:2  20:4 19:2 20:2 24:6 .:2  22:4 21:2 22:2 26:4 24:2 22:2  19:4 17:2 19:2 22:8'),
    k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.'},
   {bpm:152,root:40,bc:1400,bass:B_(C,DRIVE),aw:'square',arp:A_(C,24,X16),lw:'square',lc:1500,ll:8,lv:.05,rev:.2,
    lead:M_('31:8 30:8 31:8 30:8 31:8 30:8 31:8 30:8'),k:'x.x.x...x.x.x...',s:'....x.......x.x.',h:'x.xxx.xxx.xxx.xx'}]})()},
  index:{name:'Niveau 3 · SkyCell',boss:'Indigo',s:(()=>{// industrial / cyber: square bass, cold pad, sine bleeps with echo, metallic hats and toms; boss Indigo: rising alarm, driving kick
  const C=[[0,3,7],[-4,0,3],[-2,2,5],[-5,-1,2]];
  return[{bpm:118,root:38,bw:'square',bc:450,bass:B_(C,[0,'.','.',0,'.','.',0,'.',12,'.','.',0,'.',0,'.','.']),aw:'sine',arp:A_(C,36,[0,'.','.',2,'.','.',1,'.',4,'.','.','.',2,'.','.','.']),
    pad:P_(C),pw:'triangle',pc:800,echo:1,rev:.3,k:'x..x..x.x..x..x.',s:'....x.......x...',h:'xxx.xxx.xxx.xxx.',t:'..........x...x.'},
   {bpm:132,root:38,bc:700,bass:B_(C,DRIVE),lw:'sawtooth',lc:2000,ll:4,lv:.05,rev:.25,lead:M_('31:4 24:4 '.repeat(8)),
    k:'x.x.x.x.x.x.x.x.',s:'....x.......x...',h:'xxxxxxxxxxxxxxxx',t:'x.....x.....x.x.'}]})()},
  temple:{name:'Niveau 4 · Temple en ruines',boss:'Arès',s:(()=>{// mystical (hijaz on D): drone pad, low drum, triangle flute, sine bells with echo; boss Ares: war drums, choir pad, brass
  const C2=[[0,3,7],[1,5,8],[0,3,7],[-2,1,5]];
  return[{bpm:96,root:38,bw:'triangle',bc:600,bass:M_('0:3 0:3 7:2 0:3 0:3 1:2 '.repeat(3)+'0:3 0:3 7:2 5:3 4:3 1:2'),pad:P_([[0,7],[0,7],[1,8],[0,7]]),pc:600,
    lw:'triangle',lc:3000,ll:4,lv:.08,echo:1,rev:.4,aw:'sine',arp:M_('.:6 36:2 .:6 40:2 '.repeat(4)),
    lead:M_('24:4 25:2 28:2 29:6 28:2  25:4 24:4 .:8  31:4 32:2 31:2 29:4 28:2 25:2  24:12 .:4'),k:'x...............',h:'....x.......x..x',t:'x.....x...x.....'},
   {bpm:124,root:38,bc:700,bass:M_('0:2 0:2 0:2 1:2 0:2 0:2 7:2 5:2 '.repeat(4)),pad:P_(C2),pc:900,lw:'sawtooth',lc:1600,ll:3,lv:.08,rev:.35,
    lead:M_('24:4 25:4 28:6 .:2  29:4 28:4 25:6 .:2  24:4 25:4 28:4 31:4  32:4 31:4 28:8'),k:'x.......x.......',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.',t:'x..x..x.x..x..x.'}]})()},
  enfers:{name:'Niveau 5 · Les Enfers',boss:'Cerbère',s:(()=>{// dark: low drone bass, dissonant organ, heartbeat kick, sparse echoed lead; boss Cerberus: tribal toms, rumbling organ
  return[{bpm:84,root:36,bc:300,bass:M_('0:8 0:8 0:8 1:8 0:8 0:8 -2:8 -1:8'),pad:P_([[0,3,6],[0,1,7]],32),pw:'square',pc:700,pd:32,lw:'triangle',lc:1500,ll:6,echo:1,rev:.5,
    lead:M_('.:4 24:3 25:5 .:4  22:8 .:8  .:4 27:3 25:3 24:2 22:4  .:16'),k:'x..x............'},
   {bpm:120,root:36,bc:700,bass:M_('0:2 0:2 12:2 0:2 1:2 0:2 12:2 0:2 '.repeat(2)+'-2:2 -2:2 10:2 -2:2 -1:2 -1:2 11:2 -1:2 '.repeat(2)),pad:P_([[0,3,6],[1,4,7],[0,3,6],[-1,2,6]]),pw:'square',pc:900,
    lw:'sawtooth',lc:1800,rev:.3,lead:M_('24:2 24:2 25:4 24:2 22:2 21:4  24:2 24:2 27:4 25:2 24:2 22:4  24:2 24:2 25:4 24:2 22:2 21:4  22:4 21:4 18:8'),
    k:'x.......x..x....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.',t:'x.x..x.xx.x..x.x'}]})()},
  olympe:{name:'Niveau 6 · L’Olympe',boss:'Zeus',s:(()=>{// heroic (F major): march snare, string pad, brass lead; boss Zeus: epic minor, choir pad, timpani, brass; phase 2 (Roi de l'Olympe): faster, a semitone up
  const C=[[0,4,7],[5,9,12],[2,5,9],[7,11,14]],Z=[[0,3,7],[-4,0,3],[-2,2,5],[-5,-1,2]],
    boss={bpm:136,root:41,bc:700,bass:B_(Z,DRIVE),pad:P_(Z),pc:1000,lw:'sawtooth',lc:2000,ll:3,lv:.09,rev:.45,
    lead:M_('24:4 27:4 31:6 .:2  32:4 31:4 27:6 .:2  29:4 31:4 34:4 31:4  35:4 34:4 31:8'),k:'x...x...x...x...',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.',t:'x...x...x..xx...'};
  return[{bpm:112,root:41,bc:600,bass:B_(C,[0,'.','.',0,'.','.',0,'.',7,'.','.',7,'.',0,'.','.']),pad:P_(C),pc:1600,arp:A_(C,24,X8),lw:'sawtooth',lc:1800,ll:3,lv:.08,rev:.3,
    lead:M_('24:4 28:2 31:2 36:6 35:2  33:4 29:2 33:2 36:8  29:4 26:2 29:2 33:4 31:2 29:2  31:6 28:2 31:8'),k:'x.......x.......',s:'....x.....x.x...',h:'x.x.x.x.x.x.x.x.'},
   boss,{...boss,bpm:148,root:42,arp:A_(Z,24,X16),h:'xxxxxxxxxxxxxxxx',s:'....x.......x.xx',t:'x.x.x...x.x.xx..'}]})()},
  evil:{name:'Evil Run',boss:'Phantom',s:(()=>{// evil synthwave: level 1 turned minor with stutters and cut-outs; boss Phantom: fast running lead over 16th bass
  const C=[[0,3,7],[-4,0,3],[-2,2,5],[-5,-2,2]];
  return[{bpm:104,root:40,bc:600,bass:B_(C,[0,'.',12,'.',0,0,0,'.',0,'.',12,'.','.','.',0,12]),pad:P_(C),pc:900,lw:'square',lc:2200,echo:1,rev:.3,
    lead:M_('24:3 27:3 30:2 .:2 30 30 29:2 27:2  20:4 .:2 20 20 24:4 22:4  22:3 26:3 29:2 .:2 29 29 28:2 26:2  19:6 .:2 19 19 .:2 17:4'),
    k:'x.......x.x.....',s:'....x.......x...',h:'x.x.x.xxx.x.x.x.'},
   {bpm:132,root:40,bc:1000,bass:B_(C,DRIVE),pad:P_(C),pc:900,lw:'sawtooth',lc:2600,lv:.08,rev:.25,
    lead:M_('24:2 27:2 31:2 34:2 33:2 31:2 27:2 30:2  20:2 24:2 27:2 31:2 30:2 27:2 24:2 22:2  22:2 26:2 29:2 33:2 31:2 29:2 26:2 24:2  19:2 22:2 26:2 29:2 28:8'),
    k:'x...x...x...x...',s:'....x.......x...',h:'xxxxxxxxxxxxxxxx'}]})()}}})();
// chosen CC0 tracks (OpenGameArt, picked in the jukebox): [level, boss(, boss phase 2)] per page, in v2/audio
{const F={rue:['rue.ogg','rue-boss.ogg'],metro:['metro.mp3','metro-boss.ogg'],index:['index.mp3','index-boss.ogg'],temple:['temple.ogg','temple-boss.mp3'],enfers:['enfers.mp3','enfers-boss.ogg'],
  olympe:['olympe.mp3','olympe-boss.ogg','olympe-boss2.ogg'],evil:['evil.mp3','evil-boss.mp3']};for(const k in F)F[k].forEach((f,i)=>MB_SONGS[k].s[i].file='audio/'+f)}
