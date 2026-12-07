// Mede a orientação dos primitivos de um GLB: volume com sinal, raio médio e normal·saída. Casco certo: volume < 0 e normal·saída ≈ −1.
//   node orientacao-glb.cjs arquivo.glb [outro.glb …]
const fs=require('fs');
for (const f of process.argv.slice(2)) {
  const b=fs.readFileSync(f); const n=b.readUInt32LE(12); const j=JSON.parse(b.slice(20,20+n).toString()); const bin=b.slice(20+n+8);
  const acc=(i)=>{const a=j.accessors[i]; const v=j.bufferViews[a.bufferView]; const off=(v.byteOffset||0)+(a.byteOffset||0); const comp={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType]; const k={SCALAR:1,VEC3:3,VEC2:2,VEC4:4}[a.type]; return new comp(bin.buffer, bin.byteOffset+off, a.count*k);};
  for (const m of j.meshes) for (const p of m.primitives) {
    const P=acc(p.attributes.POSITION); const I=p.indices!=null?acc(p.indices):null; const N=acc(p.attributes.NORMAL); let vol=0, r=0, nd=0; const nt=I?I.length/3:P.length/9;
    let cx=0,cy=0,cz=0; for(let i=0;i<P.length;i+=3){cx+=P[i];cy+=P[i+1];cz+=P[i+2];} const c=P.length/3; cx/=c;cy/=c;cz/=c;
    for(let t=0;t<nt;t++){const ix=[0,1,2].map(q=>I?I[t*3+q]:t*3+q); const [a,bb,cc]=ix.map(i=>[P[i*3],P[i*3+1],P[i*3+2]]); vol+=(a[0]*(bb[1]*cc[2]-bb[2]*cc[1])-a[1]*(bb[0]*cc[2]-bb[2]*cc[0])+a[2]*(bb[0]*cc[1]-bb[1]*cc[0]))/6;}
    for(let i=0;i<P.length/3;i++){const dx=P[i*3]-cx,dy=P[i*3+1]-cy,dz=P[i*3+2]-cz; const L=Math.hypot(dx,dy,dz)||1; r+=L; nd+=(N[i*3]*dx+N[i*3+1]*dy+N[i*3+2]*dz)/L;}
    console.log(f.padEnd(24), (j.materials[p.material]?.name||'').padEnd(22), 'vol', vol.toFixed(4), 'raio', (r/(P.length/3)).toFixed(3), 'normal·saída', (nd/(P.length/3)).toFixed(2));
  }
}
