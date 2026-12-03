// YIN with decimation, DC-independent difference and parabolic interpolation.
export function detectPitch(samples, sampleRate, threshold=0.12){
 const stride=sampleRate>=32000?2:1, rate=sampleRate/stride;
 const x=new Float32Array(Math.floor(samples.length/stride));
 for(let i=0;i<x.length;i++){let s=0;for(let j=0;j<stride;j++)s+=samples[i*stride+j];x[i]=s/stride;}
 const minTau=Math.max(2,Math.floor(rate/2000)), maxTau=Math.min(Math.ceil(rate/25)+1,Math.floor(x.length/2)-1), size=x.length-maxTau;
 if(maxTau<=minTau+1)return null;
 const d=new Float64Array(maxTau+1);d[0]=1;let sum=0;
 for(let t=1;t<=maxTau;t++){
  let diff=0;for(let j=0;j<size;j++){const v=x[j]-x[j+t];diff+=v*v;}
  sum+=diff;d[t]=sum>1e-20?diff*t/sum:1;
  if(t>minTau && d[t-1]<threshold && d[t-1]<=d[t-2] && d[t]>=d[t-1]){
   const k=t-1,a=d[k-1],b=d[k],c=d[k+1],den=a-2*b+c;
   const period=k+(den>0?Math.max(-0.5,Math.min(0.5,0.5*(a-c)/den)):0);
   const frequency=rate/period;
   if(frequency>=25 && frequency<=2000)return {frequency,confidence:1-b};
  }
 }
 return null;
}
export function noteInfo(f,a4=440){const n=69+12*Math.log2(f/a4),m=Math.round(n);return {midi:m,octave:Math.floor(m/12)-1,index:((m%12)+12)%12,cents:100*(n-m)};}
