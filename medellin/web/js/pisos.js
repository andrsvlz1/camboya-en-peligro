// Superficies construidas por encima del terreno: andenes, losas y peldaños. Una cuadrícula guarda su altura para caminar sobre ellas.
import {altura} from './terreno.js'
const P=.25,N=4200,MED=525,G=new Float32Array(N*N).fill(-1e3)
export function pisoAlto(x,z){const i=(x+MED)/P|0,j=(z+MED)/P|0;return i<0||j<0||i>=N||j>=N?-1e3:G[j*N+i]}
export const sueloVisible=(x,z)=>Math.max(altura(x,z),pisoAlto(x,z))
// cuadrilátero convexo con una altura por esquina: [x,y,z] x4
export function marcar(Q){
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [x,,z] of Q){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
 for(let j=Math.max(0,Math.floor((z0+MED)/P));j<=Math.min(N-1,(z1+MED)/P);j++)for(let i=Math.max(0,Math.floor((x0+MED)/P));i<=Math.min(N-1,(x1+MED)/P);i++){
  const x=(i+.5)*P-MED,z=(j+.5)*P-MED;for(const [a,b,c] of [[0,1,2],[0,2,3]]){const A=Q[a],B=Q[b],C=Q[c],d=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]);if(Math.abs(d)<1e-6)continue;const u=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/d,v=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/d,w=1-u-v;if(u<-.25||v<-.25||w<-.25)continue;const y=u*A[1]+v*B[1]+w*C[1],o=j*N+i;if(y>G[o])G[o]=y;break}}
}
