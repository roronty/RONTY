// Regenerate the window trim with node tools/trim.mjs (Node 22+).
import {writeFileSync} from 'node:fs'
import {deflateSync,crc32} from 'node:zlib'

const word=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(name,data){
 const body=Buffer.concat([Buffer.from(name),data])
 return Buffer.concat([word(data.length),body,word(crc32(body))])
}
let bayer=[[0]]
for(let n=1;n<=4;n*=2){
 const prev=bayer
 bayer=Array.from({length:2*n},(_,y)=>Array.from({length:2*n},(_,x)=>
  4*prev[y%n][x%n]+[[0,2],[3,1]][Math.floor(y/n)][Math.floor(x/n)]))
}
function trim(name,width,colors,stops,tilt){
 const pixels=Buffer.alloc((width+1)*8)
 for(let y=0;y<8;y++)for(let x=0;x<width;x++){
  const t=Math.max(0,Math.min(100,100*(x+tilt*(y-3.5))/(width-1)))
  const i=stops.findIndex(stop=>t<=stop)
  const fraction=i?(t-stops[i-1])/(stops[i]-stops[i-1]):1
  pixels[y*(width+1)+x+1]=fraction*64>bayer[y][x%8]+.5?i:i-1
 }
 writeFileSync(new URL('../docs/nocturne/'+name+'.png',import.meta.url),Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([word(width),word(8),Buffer.from([8,3,0,0,0])])),
  chunk('PLTE',Buffer.from(colors.join(''),'hex')),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))
 ]))
}
const pink=['79205e','be307e','ed559b','ff8dc4','ef59a4','a62370']
for(const [name,width] of [['small',160],['medium',360],['wide',560]]){
 trim('glaze-'+name,width,pink,[0,43,61,68,76,100],.35)
 trim('title-'+name,width,['441334','ac296d','cb3380','ac296d','441334'],[0,32,50,68,100],0)
}
