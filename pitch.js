// YIN: difference function, cumulative mean normalized difference, interpolation.
export function detectPitch(samples, sampleRate, threshold=0.15){
 const minTau=Math.max(2,Math.floor(sampleRate/1500)), maxTau=Math.min(Math.floor(sampleRate/45),Math.floor(samples.length/2)-1), size=samples.length-maxTau;
 if(maxTau<=minTau)return null;
 const d=new Float64Array(maxTau+1);let sum=0;
 for(let t=1;t<=maxTau;t++){let diff=0;for(let j=0;j<size;j++){const v=samples[j]-samples[j+t];diff+=v*v;}sum+=diff;d[t]=sum?diff*t/sum:1;}
 let t=minTau;while(t<maxTau){if(d[t]<threshold){while(t+1<=maxTau&&d[t+1]<d[t])t++;break;}t++;}
 if(t>=maxTau||d[t]>=threshold)return null;
 const a=d[t-1],b=d[t],c=d[t+1],den=a-2*b+c;const period=t+(den?0.5*(a-c)/den:0);
 return {frequency:sampleRate/period,confidence:1-b};
}
export function noteInfo(f,a4=440){const n=69+12*Math.log2(f/a4),m=Math.round(n);return {midi:m,octave:Math.floor(m/12)-1,index:((m%12)+12)%12,cents:100*(n-m)};}
