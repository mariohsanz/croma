import {detectPitch,noteInfo} from './pitch.js';
const $=id=>document.getElementById(id);const en=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'],es=['Do','Do♯','Re','Re♯','Mi','Fa','Fa♯','Sol','Sol♯','La','La♯','Si'];
const defaults=[['Standard','E2 A2 D3 G3 B3 E4'],['Drop D','D2 A2 D3 G3 B3 E4'],['Drop C','C2 G2 C3 F3 A3 D4'],['DADGAD','D2 A2 D3 G3 A3 D4'],['Open D','D2 A2 D3 F♯3 A3 D4'],['Open G','D2 G2 D3 G3 B3 D4'],['Open E','E2 B2 E3 G♯3 B3 E4'],['Open C','C2 G2 C3 G3 C4 E4'],['Half Step Down','E♭2 A♭2 D♭3 G♭3 B♭3 E♭4'],['D Standard','D2 G2 C3 F3 A3 D4'],['Bass Standard','E1 A1 D2 G2']];
function load(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
let prefs=load('croma-prefs',{a4:440,notation:'en',sensitivity:0.009}),custom=load('croma-custom',[]);let ctx,stream,analyser,frame=0,running=false,starting=false,history=[],last=0,lastValid=0,data=null,pendingOctave=null, smooth=0, noiseFloor=0.00015, held=false;
const ns='http://www.w3.org/2000/svg';for(let i=-10;i<=10;i++){let ang=i*Math.PI/25;let line=document.createElementNS(ns,'line');let r=i%5===0?102:110;for(const [k,v] of Object.entries({x1:160+120*Math.sin(ang),y1:153-120*Math.cos(ang),x2:160+r*Math.sin(ang),y2:153-r*Math.cos(ang),stroke:i===0?'#b9ef86':'#727b72','stroke-width':i%5===0?2:1}))line.setAttribute(k,v);$('ticks').append(line);if(i%5===0){let t=document.createElementNS(ns,'text');t.setAttribute('x',160+137*Math.sin(ang));t.setAttribute('y',157-137*Math.cos(ang));t.setAttribute('text-anchor','middle');t.setAttribute('fill',i===0?'#b9ef86':'#90988f');t.setAttribute('font-size','11');t.textContent=i>0?'+'+i*5:i*5;$('ticks').append(t)}}
function reset(){history=[];pendingOctave=null;smooth=0;held=false;$('needle').style.opacity='0';$('note').textContent='—';$('hz').textContent='— Hz';$('cents').textContent='— cents';$('cents').classList.remove('tuned');$('needle').style.transform='rotate(0deg)';$('needle').setAttribute('fill','currentColor');}
function show(f){held=false;$('needle').style.opacity='1';const n=noteInfo(f,prefs.a4);$('note').textContent=(prefs.notation==='es'?es:en)[n.index]+n.octave;$('hz').textContent=f.toFixed(2)+' Hz';let cents=Math.round(n.cents);$('cents').textContent=(cents>0?'+':'')+cents+' cents';const ok=Math.abs(n.cents)<=3;$('cents').classList.toggle('tuned',ok);$('needle').setAttribute('fill',ok?'#b9ef86':'currentColor');$('needle').style.transform=`rotate(${n.cents*1.44}deg)`;$('status').textContent=ok?'Afinado':n.cents<0?'Sube la frecuencia':'Baja la frecuencia';}
function loop(now){
 if(!running)return;frame=requestAnimationFrame(loop);if(now-last<25)return;last=now;
 analyser.getFloatTimeDomainData(data);
 let mean=0,power=0;for(const x of data){mean+=x;power+=x*x;}mean/=data.length;
 const rms=Math.sqrt(Math.max(0,power/data.length-mean*mean));
 // Lower gate while a note is decaying; YIN rejects nonperiodic noise.
 const base=Math.max(0.00025,prefs.sensitivity*0.16);
 const tracking=smooth>0&&now-lastValid<350;
 const gate=Math.max(base*(tracking?0.25:1),noiseFloor*(tracking?1.5:2.5));
 const result=rms>=gate?detectPitch(data,ctx.sampleRate,tracking?0.24:0.18):null;
 if(result){
  const f=result.frequency, jump=smooth?1200*Math.log2(f/smooth):0;
  if(tracking&&Math.abs(Math.abs(jump)-1200)<75){
   if(!pendingOctave||Math.abs(1200*Math.log2(f/pendingOctave))>50){pendingOctave=f;return;}
  }
  pendingOctave=null;
  // Small changes pass through with mild smoothing; new notes react immediately.
  smooth=!tracking||Math.abs(jump)>55?f: smooth*Math.pow(f/smooth,0.65);
  show(smooth);lastValid=now;
 }else{
  pendingOctave=null;
  if(!tracking)noiseFloor=0.98*noiseFloor+0.02*Math.min(rms,base);
  if(smooth&&now-lastValid>180&&!held){
   held=true;$('needle').style.opacity='0.35';$('cents').classList.remove('tuned');$('needle').setAttribute('fill','currentColor');$('status').textContent='Última lectura · vuelve a tocar';
  }
  if(smooth&&now-lastValid>2200){reset();$('status').textContent='Escuchando… toca una nota';}
 }
}
async function stop(){running=false;cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop());if(ctx&&ctx.state!=='closed')await ctx.close().catch(()=>{});ctx=null;stream=null;reset();$('mic').textContent='Activar micrófono';$('status').textContent='Micrófono desactivado';}
async function start(){if(starting)return;if(running){await stop();return;}starting=true;$('mic').disabled=true;try{if(!navigator.mediaDevices?.getUserMedia)throw Error('Abre la aplicación desde HTTPS o localhost.');const Audio=window.AudioContext||window.webkitAudioContext;ctx=new Audio();await ctx.resume();stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});await ctx.resume();analyser=ctx.createAnalyser();analyser.fftSize=4096;data=new Float32Array(analyser.fftSize);ctx.createMediaStreamSource(stream).connect(analyser);running=true;noiseFloor=0.00015;last=0;lastValid=performance.now();$('mic').textContent='Desactivar micrófono';$('status').textContent='Escuchando… toca una nota';frame=requestAnimationFrame(loop);}catch(e){await stop();$('status').textContent=e.name==='NotAllowedError'?'Permite el acceso al micrófono en los ajustes de Safari.':e.message||'No se pudo acceder al micrófono.';}finally{starting=false;$('mic').disabled=false;}}
$('mic').onclick=start;function tab(lib){$('tuner').hidden=lib;$('library').hidden=!lib;$('tabT').classList.toggle('active',!lib);$('tabL').classList.toggle('active',lib);if(lib&&running)stop();} $('tabT').onclick=()=>tab(false);$('tabL').onclick=()=>tab(true);
function render(){const q=$('search').value.toLowerCase();$('tunings').replaceChildren();[...defaults,...custom].forEach(([name,notes],i)=>{if(!`${name} ${notes}`.toLowerCase().includes(q))return;let row=document.createElement('div');row.className='tuning';let left=document.createElement('div'),title=document.createElement('strong'),sub=document.createElement('div');title.textContent=name;sub.className='notes';sub.textContent=notes;left.append(title,sub);row.append(left);if(i>=defaults.length){let b=document.createElement('button');b.textContent='×';b.setAttribute('aria-label','Eliminar '+name);b.onclick=()=>{custom.splice(i-defaults.length,1);save('croma-custom',custom);render()};row.append(b)}$('tunings').append(row)});}
$('search').oninput=render;$('add').onclick=()=>$('custom').showModal();$('cancel').onclick=()=>$('custom').close();$('customForm').onsubmit=e=>{e.preventDefault();custom.push([$('customName').value.trim(),$('customNotes').value.trim()]);save('croma-custom',custom);$('customForm').reset();$('custom').close();render()};
function applyPrefs(){$('reference').textContent=(prefs.notation==='es'?'La4':'A4')+' = '+prefs.a4+' Hz';save('croma-prefs',prefs)}$('settings').onclick=()=>{$('a4').value=prefs.a4;$('notation').value=prefs.notation;$('sensitivity').value=String(prefs.sensitivity);$('prefs').showModal()};$('prefs').addEventListener('close',()=>{prefs={a4:Math.min(466,Math.max(415,Number($('a4').value)||440)),notation:$('notation').value,sensitivity:Number($('sensitivity').value)};applyPrefs()});applyPrefs();render();document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)stop()});if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn);
