// RONTY • Nocturne. Original, independent pixel sprites. Run node tools/pixel-art.mjs.
import {writeFileSync} from 'node:fs'
import {deflateSync,crc32} from 'node:zlib'
const colors=['00000000','100818','250f2c','472046','6e315f','ac4d89','ed74b8','ffb3da','ffebff','ff398f','b01665','6d144a','ff86cf','bd91cf','765788','433251','291c35','e4d3f5','ffffff','f255ab']
colors.push('1d101f','2f162f','4b2343','713459','a85789','da8bb5','f4d4eb','48102f','ce2874','ffaad0','eebcd8','fcdfed','d3b8e0','a587b5','43304c')
const palette=Buffer.from(colors.join('').replace('00000000','000000'),'hex')
let W,H,P,seed=221
function rand(n){seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
function begin(w,h){W=w;H=h;P=new Uint8Array(w*h)}
const u=n=>{let a=Buffer.alloc(4);a.writeUInt32BE(n);return a}
function chunk(tag,b){const d=Buffer.concat([Buffer.from(tag),b]);return Buffer.concat([u(b.length),d,u(crc32(d))])}
function save(name){
 const b=Buffer.alloc((W+1)*H)
 for(let y=0;y<H;y++)b.set(P.subarray(y*W,(y+1)*W),y*(W+1)+1)
 writeFileSync(new URL('../docs/nocturne/'+name+'.png',import.meta.url),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u(W),u(H),Buffer.from([8,3,0,0,0])])),chunk('PLTE',P.some(i=>i>=20)?palette:palette.subarray(0,60)),chunk('tRNS',Buffer.from([0])),chunk('IDAT',deflateSync(b)),chunk('IEND',Buffer.alloc(0))]))
}
function pt(x,y,k){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<W&&y<H)P[x+W*y]=k}
function get(x,y){return x>=0&&y>=0&&x<W&&y<H?P[x+W*y]:0}
function rect(x,y,w,h,k){for(let i=0;i<w;i++)for(let j=0;j<h;j++)pt(x+i,y+j,k)}
function line(x,y,X,Y,k){let d=Math.max(Math.abs(X-x),Math.abs(Y-y),1);for(let i=0;i<=d;i++)pt(x+i*(X-x)/d,y+i*(Y-y)/d,k)}
function stroke(k,...a){for(let i=2;i<a.length;i+=2)line(a[i-2],a[i-1],a[i],a[i+1],k)}
function oval(x,y,w,h,k){for(let j=-h;j<=h;j++){let d=Math.floor(w*Math.sqrt(1-j*j/(h*h)));line(x-d,y+j,x+d,y+j,k)}}
function poly(k,...a){
 let ys=a.filter((v,i)=>i%2)
 for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
  let cuts=[]
  for(let i=0;i<a.length;i+=2){let j=(i+2)%a.length
   if((a[i+1]>y)!=(a[j+1]>y))cuts.push(a[i]+(a[j]-a[i])*(y-a[i+1])/(a[j+1]-a[i+1]))}
  cuts.sort((a,b)=>a-b)
  for(let i=0;i<cuts.length;i+=2)line(Math.round(cuts[i]),y,Math.round(cuts[i+1]),y,k)
 }
 stroke(k,...a,a[0],a[1])
}
function border(k){let b=P.slice();for(let i=0;i<b.length;i++)if(b[i]){let x=i%W,y=i/W|0;for(let [a,c] of [[1,0],[0,1],[-1,0],[0,-1]])if(!get(x+a,y+c))pt(x+a,y+c,k)}}
function mirror(){for(let y=0;y<H;y++)for(let x=0;x<W/2;x++)pt(W-1-x,y,get(x,y))}
function sparkle(x,y,r=3,k=7){line(x-r+1,y,x+r-1,y,k);line(x,y-r,x,y+r,k);if(r>3)rect(x-1,y-1,3,3,k);pt(x,y,18)}
function heart(x,y,n=1){
 const a=['  aa  aa  ',' a77aa77a ','a78c99cca9','a8c99999ba','a6999999ba',' a99999ba ','  a999ba  ','   a6ba   ','    aa    ']
 a.forEach((r,i)=>[...r].forEach((c,j)=>{if(c!=' ')rect(x+n*j,y+n*i,n,n,parseInt(c,16))}))
}
function frame(x,y,w,h,r,k){for(let j=0;j<h;j++){const d=Math.max(0,r-j,j-h+1+r);line(x+d,y+j,x+w-1-d,y+j,k)}}
begin(17,17);sparkle(8,8,7,6);sparkle(8,8,4);save('star')
begin(14,13);heart(2,2);border(8);border(1);save('heart')
begin(104,104)
for(let y=2;y<102;y++)for(let x=2;x<102;x++){
 const r=Math.hypot(x-51.5,y-51.5)
 if(r>50)continue
 const p=Math.sin(x*.21+y*.11)+Math.sin(y*.36+Math.cos(x*.31))+Math.sin(x*.48-y*.3)+Math.sin(x*.11-y*.17)+rand(9)*.32
 pt(x,y,r>49?8:r>46+rand(3)?7:p<-.65?5:p<1.3?19:p<3.7?6:p<5?12:7)
}
for(let i=0;i<100;i++){
 let x=rand(100),y=rand(100)
 if(Math.hypot(x-52,y-52)>43)continue
 let r=1+rand(4);oval(x,y,r,r,12);oval(x,y-1,r-1,r-1||1,rand(3)?19:6)
}
for(let i=0;i<520;i++){let x=rand(104),y=rand(104);if(get(x,y))pt(x,y,rand(4)?7:8)}
sparkle(21,38,4);sparkle(49,17,3);save('moon')
begin(72,72);oval(35,35,31,31,6);oval(35,34,29,29,7);oval(44,28,28,28,0)
for(let i=0;i<180;i++){let x=rand(72),y=rand(72);if(get(x,y))pt(x,y,rand(2)?12:8)}
save('crescent')
begin(169,83)
function spire(x,b,w,h,k){
 let y=b-h,m=y+Math.round(h*.48)
 rect(x-w,m,2*w+1,b-m,k)
 rect(x-w,m,Math.ceil(w/2),b-m,k+1)
 poly(k,x,y,x-w-1,m,x+w+1,m)
 line(x,y,x-w-1,m,k+1)
 rect(x-w-1,m,w*2+3,2,k);line(x-w,m+2,x+w,m+2,k+1)
 if(w>=4){line(x,y-7,x,y+2,2);line(x-1,y-4,x+1,y-4,2);pt(x,y-7,7)}
 for(let a=m+4;a<b-2;a+=6)for(let c=x-w+1;c<x+w;c+=3){
  let v=rand(7);rect(c,a,1,rand(2)+2,v<2?5:v==2?7:k-1||2)
 }
}
for(let i=0;i<80;i++){let x=rand(154)+8;spire(x,79,1+rand(3),Math.round((18+rand(29))*Math.sin(x/169*Math.PI)+4),3)}
for(let [x,w,h] of [[92,7,59],[57,3,51],[129,5,46],[48,4,44],[74,6,69],[106,4,55],[112,2,60],[33,3,39],[25,2,31],[118,7,44],[145,2,31],[136,2,37]])spire(x,77,w,h,2)
for(let i=0;i<56;i++)spire(6+rand(157),79,rand(4)+1,7+rand(24),1)
for(let x=0;x<W;x++)rect(x,72+rand(9),1,15,1)
save('castle')
begin(135,40)
for(let t=0;t<3;t++)for(let i=0;i<50;i++){
 let x=8+rand(119),y=Math.round(30+5*t-12*Math.sin(x*.084)**2)+rand(10),r=rand(9)+4
 for(let j=0;j<r;j++)oval(x,y+j,Math.round(r*1.4),r,[6-t,5-t,4-t][Math.min(2,j)])
}
for(let x=0;x<W;x++)for(let y=1;y<H;y++)if(get(x,y)&&rand(6)==0)pt(x,y,Math.min(7,get(x,y)+1))
save('cloud')
begin(48,122)
for(let i=0;i<118;i++){
 let x=Math.round(24+13*Math.cos(i*.096))
 rect(x-2,i,4,1,2);pt(x-1,i,5);pt(x+1,i,4)
 if(i%8==0){let s=i%16?1:-1;poly(4,x,i,x+8*s,i-6,x,i+3);line(x,i,x+8*s,i-6,5)}
 if(i%22==11){let s=x<24?1:-1;poly(3,x,i,x+5*s,i+1,x+13*s,i+10,x+4*s,i+8);line(x,i,x+12*s,i+9,5)}
}
save('thorn')
begin(100,42)
for(let i=0;i<=21;i++){
 const x=i*4.4+3,y=Math.round(34-29*((x-50)/49)**2)
 const d=Math.sign(50-x)
 stroke(5,x-3,y-2*d,x-2,y-2-2*d,x+2,y-2+2*d,x+3,y+2*d,x+2,y+2+2*d,x-2,y+2-2*d,x-3,y-2*d)
 line(x-1,y-2-d,x,y-2,13)
}
save('chain')
begin(22,45);stroke(5,11,2,11,41);rect(10,8,3,31,7);rect(3,16,17,3,7);rect(9,15,5,5,5);sparkle(11,17,3);for(let [x,y] of [[11,7],[11,40],[3,17],[19,17]])sparkle(x,y,3,6);border(2);save('cross')
begin(49,44)
poly(10,22,18,12,27,5,40,11,37,16,42,23,21)
poly(9,21,18,9,36,14,33,16,37)
poly(11,24,16,9,4,4,4,1,16,4,27,22,21)
poly(19,23,16,8,5,3,11,5,23,16,20,7,13)
stroke(7,3,14,5,7,8,6,18,13)
stroke(6,20,19,11,18,6,15)
mirror();frame(19,13,11,10,2,11);frame(20,14,9,7,2,19);sparkle(23,15,2);border(1);save('ribbon')
begin(37,35);oval(18,15,15,13,13);frame(12,23,13,8,2,13);oval(18,13,14,11,17)
for(let x of [11,25])oval(x,16,5,5,1)
rect(17,21,3,3,2);for(let x of [14,18,22])rect(x,27,2,5,2);border(1);save('skull')
begin(101,42)
// Four layers of flared feathers on each side of the clasp.
poly(4,3,3,19,5,31,11,40,23,39,31,22,30,14,23,17,23,7,14,13,14)
for(const [x,y,dy] of [[19,25,6],[12,19,9],[7,12,12],[2,2,15]]){
 poly(13,x,y,x+10,y+2,28,y+dy-8,36,y+dy,28,y+dy-1,x+5,y+5)
 poly(7,x,y,x+9,y+1,26,y+dy-8,33,y+dy-1,22,y+dy-6,x+5,y+4)
 stroke(8,x,y,x+9,y+1,22,y+dy-10,29,y+dy-5)
 line(x+1,y+1,x+9,y+3,8)
}
stroke(5,37,21,28,24,22,20,23,16,27,15,29,18,26,19)
stroke(8,37,20,29,23,23,20,24,16,27,16,28,18)
stroke(6,39,26,32,29,28,33,22,34,17,32)
stroke(7,35,18,30,13,28,9,29,5,31,7)
mirror()
for(let [x,y,s] of [[50,5,4],[50,36,4],[50,20,7]])sparkle(x,y,s)
poly(2,50,36,31,18,31,11,37,5,45,5,50,9,55,5,63,5,69,11,69,18)
heart(36,7,3)
stroke(8,35,18,35,12,40,8,45,8,50,13,55,8,61,8,65,12,65,18,50,33,35,18)
sparkle(41,14,3,8);border(2);save('wings')
// Desktop icons have a double keyline for contrast on the night sky.
function icon(name){border(1);border(7);border(1);save(name)}
begin(43,35)
rect(8,16,27,15,7);rect(9,17,24,13,17);rect(30,7,4,11,5)
poly(5,4,18,21,4,38,18,34,20,21,10,8,20)
stroke(9,4,18,21,4,38,18);stroke(7,7,17,21,6,35,17)
poly(7,9,19,21,10,33,19,33,29,9,29);rect(17,20,8,11,3)
rect(11,21,4,5,5);rect(27,21,4,5,5);pt(23,26,7);heart(17,10);icon('home')
begin(43,35);frame(5,8,33,22,2,7);rect(6,10,31,18,17);rect(8,12,12,14,4)
oval(14,17,3,3,7);oval(14,24,5,3,7);for(let y of [14,17,20,23])rect(23,y,y==23?7:11,2,4)
frame(16,5,10,6,1,4);rect(17,6,8,4,6);icon('profile')
function doll(x,y,hair,shade,eyes){
 for(let d of [-1,1]){
  oval(x+8*d,y+4,3,6,shade);oval(x+8*d,y+3,2,5,hair)
  rect(x+2*d-1,y+11,3,4,shade);rect(x+2*d,y+12,1,2,7)
 }
 poly(shade,x,y+4,x-6,y+12,x+6,y+12);line(x-5,y+11,x+5,y+11,7)
 oval(x,y,7,7,shade);oval(x,y-1,7,6,hair);oval(x,y+2,5,4,17)
 for(let d of [-1,1]){rect(x+3*d-1,y+1,2,3,eyes);pt(x+3*d-1,y+1,1);pt(x+d*4,y+4,6)
  poly(hair,x,y-6,x+6*d,y-3,x+5*d,y+1,x+2*d,y-2,x+d,y+1,x,y-1)
  rect(x+d*6-1,y-6,3,4,19)}
 line(x-3,y-5,x,y-5,7);sparkle(x,y+8,2,9)
}
begin(50,35);doll(14,14,15,1,4);doll(35,14,6,4,3);icon('characters')
begin(43,35);frame(5,6,33,24,1,7);rect(6,12,31,17,3);rect(7,8,29,2,5);rect(32,8,3,2,8)
for(let k of [0,1]){stroke(7,15,16+k,11,20+k,15,24+k);stroke(7,27,16+k,31,20+k,27,24+k);line(23+k,15,19+k,25,7)}icon('prompts')
// Open journal with a split feather and a ribbon bookmark
begin(65,51)
frame(5,16,50,29,1,10);frame(6,16,48,27,1,4)
for(let x=8;x<30;x++){
 const y=13+Math.round(((x-16)/7)**2)
 rect(x,y,1,27,25);rect(x,y,1,24,x<11||x>26?12:30)
 pt(x,y+25,31);pt(x,y,8)
 for(let i=5;i<=20;i+=3)if(x>=12&&x<=(i===20?19:25))pt(x,y+i,(i+x)%7===0?25:5)
}
for(let y=12;y<44;y++)for(let x=8;x<30;x++)pt(60-x,y,get(x,y))
line(30,17,30,43,3);stroke(28,21,36,21,46,23,44,24,46,24,36);rect(22,37,2,7,9)
poly(3,33,38,39,27,40,20,49,10,60,4,58,13,53,20,45,27,40,28)
poly(19,39,29,42,19,49,12,59,5,56,15,47,24)
stroke(7,41,24,45,16,52,10,58,6)
stroke(11,34,37,44,22,56,9);line(34,36,44,21,7)
for(let i=0;i<4;i++)line(44+i*3,27-i*4,48+i*3,22-i*4,3)
sparkle(14,15,3,8);icon('story')
// Three overlapping instant prints, heart tack and a tiny mountain reflection
begin(62,48)
poly(7,4,15,35,8,42,35,10,42);poly(3,6,16,34,10,39,32,11,39)
poly(6,23,5,55,10,50,40,17,34);poly(3,25,7,53,11,48,36,20,32)
rect(12,7,37,35,2);rect(13,8,35,33,7);rect(14,8,33,2,31)
rect(15,10,31,26,3);rect(16,11,29,24,22);rect(16,20,29,15,4)
oval(36,19,4,4,7);sparkle(21,16,2,8);pt(30,14,7);pt(41,13,7)
poly(24,16,29,26,19,33,26,37,23,44,29,44,34,16,34)
poly(6,16,29,26,19,23,25,21,25,20,27)
poly(5,16,33,26,25,35,31,40,27,44,31,44,34,16,34)
line(16,33,44,33,23);line(31,33,38,33,12);line(34,34,37,34,7)
line(14,40,46,40,8);heart(48,6);sparkle(17,10,3,8);sparkle(42,37,2,8);icon('gallery')
begin(38,31);frame(4,6,14,9,1,6);frame(4,9,29,17,1,6);frame(5,13,27,12,1,7);line(6,14,30,14,8);icon('folder')
begin(29,32);poly(6,9,10,23,5,23,21,21,21,21,11,11,14,11,24,9,24);oval(7,25,4,3,7);oval(19,22,4,3,7);line(10,10,22,6,8);icon('music')
begin(53,43);oval(23,36,22,4,5);oval(23,35,22,3,7);oval(42,21,8,8,7);oval(42,21,5,6,0)
poly(13,4,12,41,12,34,29,29,34,16,34,10,29);oval(22,14,18,4,7);oval(22,14,16,3,3)
stroke(8,6,16,11,27,16,31,25,31);heart(17,20);border(2);save('tea')
begin(144,78)
for(let [pad,r,c] of [[3,11,1],[4,11,7],[5,11,5],[6,10,2],[7,10,6],[8,9,1]])frame(pad,pad,144-2*pad,78-2*pad,r,c)
for(let x=13;x<72;x+=4){pt(x,5,8);pt(x,72,8)}
for(let y=17;y<61;y+=5){pt(5,y,8);sparkle(11,y,1,4)}
for(let y of [10,67]){
 oval(11,y,6,6,4);oval(11,y,5,5,7);oval(11,y,4,4,2);sparkle(11,y,4,6)
}
for(let i=0;i<50;i++){let x=14+rand(52),y=10+rand(57);pt(x,y,rand(5)+2)}
mirror();save('clock')
begin(88,88)
for(let y=0;y<H;y++)for(let x=0;x<W;x++)pt(x,y,Math.round(1+Math.pow(y/91,2)*6+rand(6)/9))
for(let i=0;i<125;i++)pt(rand(88),rand(65),rand(5)+4)
for(let x=0;x<88;x++){
 let y=70+Math.round(Math.sin(x*.14)*6+rand(8))
 rect(x,y,1,88-y,3)
}
save('sky')
// A lace-collared, twin-tailed night librarian
begin(91,91)
for(let i=0;i<48;i++){
 const x=Math.round(21-i*.21+4*Math.sin(i*.15)),d=Math.round(5+3*Math.cos(i*.13))
 rect(x-d,i+18,d*2+1,1,14);rect(x-d+1,i+18,d,1,17);pt(x+2,i+18,13)
}
stroke(13,17,64,23,59,23,54,19,52,17,54)
rect(37,69,6,16,13);rect(37,78,6,7,3);frame(34,83,9,4,1,2);line(35,84,38,84,7)
poly(2,45,43,34,46,26,56,32,61,38,57,23,71,37,76,45,73)
for(let i=0;i<5;i++){let x=25+i*4;oval(x,71+i%2,3,2,17);oval(x,69+i%2,3,2,4)}
stroke(6,45,56,37,56,30,65,43,68);line(38,58,34,64,5)
oval(31,57,4,4,17);oval(30,60,3,2,7)
oval(45,27,23,22,14);oval(45,27,22,20,17);oval(45,32,18,14,8)
for(let i=0;i<5;i++){
 let x=25+i*5,y=27+(i%3)
 poly(13,x+5,10,x+9,17,x+5,y,x-2,y+1)
 poly(17,x+6,11,x+7,16,x+4,y-2,x,y)
 rect(x+3,17,3,2,8)
}
poly(14,25,14,29,22,27,37,30,46,24,43,22,34)
stroke(17,24,17,25,36,27,42)
oval(36,34,4,6,3);oval(36,35,3,4,9);rect(32,30,9,2,1);line(31,29,34,30,1);rect(34,32,3,3,18);rect(36,37,2,1,7);line(29,39,33,39,12)
for(let i=0;i<6;i++){let x=25+4*i,y=Math.round(6+(5-i)**2*.4);oval(x,y,4,4,14);oval(x,y-1,3,3,8);pt(x,y,6)}
poly(1,25,16,12,8,14,21,20,21,15,33,21,30,24,24,31,22,30,12)
stroke(5,14,11,23,17,29,14);line(16,31,22,22,5);sparkle(23,19,4,9)
mirror();stroke(5,43,41,45,42,47,41);heart(40,47);border(1);border(6);save('mascot')
// Nine-slice trims, with transparent corners and ornamental metalwork
function trim(name,n,k,inner,c=6){
 begin(n,n)
 for(let [inset,tint] of [[2,2],[3,7],[4,5],[5,2],[7,c],[8,3],[9,inner]])frame(inset,inset,n-2*inset,n-2*inset,k-inset/2|0,tint)
 for(let side of [1,-1])for(let end of [1,-1]){
  for(let i=0;i<2;i++){
   let a=side>0?0:n-1,b=end>0?0:n-1
   const S=(t,...arr)=>stroke(t,...arr.map((v,j)=>j%2?b+end*v:a+side*v))
   S(7,2,13,1,10,5,6,9,10,7,12,6,10)
   S(6,13,2,10,1,6,5,10,9,12,7,10,6)
   sparkle(a+side*6,b+end*6,3,8)
  }
 }
 save(name)
}
trim('portrait',100,17,0)
trim('dialogue',68,11,2)
trim('paper',132,15,2,5)
trim('locket',90,13,0)
begin(114,28)
for(let i=0;i<5;i++)frame(i,i,114-2*i,28-2*i,13-i,[2,7,5,11,10][i])
for(let y=6;y<=19;y++)line(14,y,98,y,y<8?19:10)
sparkle(8,13,3);sparkle(105,13,3)
oval(21,13,8,8,7);oval(24,11,7,7,10);sparkle(26,10,2)
save('plaque')
begin(111,19)
for(let i=0;i<4;i++)sparkle(7+i*11,9,i%2?2:4,6)
line(9,9,55,9,5);mirror();heart(50,5);save('divider')
begin(25,59);poly(11,3,1,21,1,21,57,12,48,3,57);rect(5,2,15,43,10)
for(let x of [5,19])rect(x,2,1,47,7);sparkle(12,34,5,7);save('bookmark')
begin(50,42);for(let x of [14,25,36]){oval(x,20,8,14,14);oval(x,20,6,12,17)}
poly(2,8,15,24,2,42,15,41,33,34,39,34,22,27,14,25,22,15,16,11,35,7,32)
stroke(13,8,29,9,16,22,5,30,10,40,16);stroke(5,11,26,12,17,24,8,33,14)
for(let i of [3,4,5])line(i+17,13,i+13,17,13)
border(7);save('locks')
begin(46,46);poly(3,11,5,18,2,23,8,28,2,35,5,39,15,34,18,31,15,29,20,43,37,29,42,14,42,3,37,16,20,12,15,8,18,5,15)
for(let i=0;i<8;i++)oval(7+i*4,36+Math.round(4*Math.sin(i*.44)),3,2,17)
stroke(7,18,4,22,11,28,5);line(14,22,32,22,6)
for(let i=0;i<5;i++)line(17+3*i,24,8+i*7,35,5)
heart(18,14);border(7);save('dress')
// Reading desk. Dithered ramps for velvet, metal, ivory and pink wax.
const [coal,plum,iris,mauve,orchid,petal,snow,wine,ruby,blush,shell,cream,platinum,lavender,shadow]=Array.from({length:15},(_,i)=>20+i)
const velvet=[1,coal,plum,iris,mauve,orchid,petal,snow]
const silver=[2,shadow,14,lavender,13,platinum,17,8]
const wax=[2,wine,10,ruby,19,12,blush,8]
const paper=[3,4,mauve,orchid,petal,shell,cream,8]
const metal=[coal,iris,5,petal,8,7,5,plum]
function shade(ramp,value,x,y){
 const d=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5][(x&3)+4*(y&3)]/16
 return ramp[Math.max(0,Math.min(7,Math.floor(value+d+rand(9)/18-.25)))]
}
function sphere(x,y,w,h,ramp,light=0){
 for(let j=-h;j<=h;j++)for(let i=-w;i<=w;i++){
  const u=i/w,v=j/h,t=u*u+v*v
  if(t<=1)pt(x+i,y+j,shade(ramp,light+2.5+2.5*Math.sqrt(1-t)-v*1.7-u*.77,i,j))
 }
}
function foil(x,y,w,h){
 for(let i=0;i<h;i++)for(let j=0;j<w;j++)pt(x+j,y+i,metal[Math.floor(j/w*8)])
}
function flourish(x,y,k){
 for(let d of [-1,1]){
  stroke(k,x+d,y,x+4*d,y-2,x+6*d,y,x+5*d,y+2,x+4*d,y+1)
  line(x+6*d,y,x+9*d,y-1,k)
 }
 sparkle(x,y,3,petal)
}
seed=2319
// Bound leather covers in oblique perspective.
for(let variant=0;variant<3;variant++){
 begin(138,37)
 let leather=variant===0?velvet:variant===1?wax:silver
 const lift=variant===1?.1:0
 for(let y=2;y<=34;y++){
  const top=y<9,dx=top?Math.round((9-y)*2):0
  for(let x=5;x<117;x++){
   let t=top?1.6+(.26*(y-2)):2.3+.73*Math.sin((y-7)*.19)
   if(y===9||y===32)t=4.2
   if(y===10||y===33)t=1.1
   if(x<10)t-=Math.abs(x-8)*.28
   pt(x+dx,y,shade(leather,t+lift+(rand(12)==0?.6:0),x,y))
  }
 }
 poly(2,79,9,132,2,132,28,115,35,79,34)
 for(let y=0;y<21;y++){
  const length=45+rand(6)
  for(let x=0;x<length;x++){
   let v=5+Math.sin(y*1.7)*.75-(x<4?1.9:0)-(y<2||y>18?1:0)+rand(4)*.22
   pt(80+x,11+y-Math.round(x*.13),shade(paper,v,x,y))
  }
  if(rand(3)==0){let x=rand(27)+4;line(80+x,11+y-Math.round(x*.13),95+x,9+y-Math.round(x*.13),orchid)}
 }
 stroke(petal,5,8,20,2,132,2,115,9,6,9);stroke(5,79,33,116,34,132,28,132,29,116,35,78,35)
 line(79,10,124,4,blush);line(80,32,127,26,4)
 for(let x of [12,20,64,72]){
  rect(x-1,10,6,22,coal);foil(x,10,4,22)
  for(let y of [13,16,27,30])line(x,y,x+3,y,iris)
  line(x,8,x+14,3,5);line(x+1,8,x+15,3,7)
 }
 for(let y of [12,29])for(let i=25;i<63;i++)pt(i,y,i%4?4:6)
 if(variant===0)flourish(44,21,5)
 else for(let x=29;x<=57;x+=4)rect(x,18+rand(3),2,2+rand(4),variant===1?7:13)
 for(let x of [8,76])sparkle(x,12,2)
 border(1);save(['book','folio','grimoire'][variant])
}
for(let n=0;n<3;n++){
 begin(22,65)
 const ramp=[velvet,silver,wax][n]
 for(let y=2;y<63;y++)for(let x=2;x<20;x++){
  let value=1.5+Math.sin(x*.15)*1.4+Math.cos(x*.9)*.45+(x==3?1.5:0)
  pt(x,y,shade(ramp,value,x,y))
 }
 for(let y of [3,9,14,51,56,61]){
  line(2,y+1,19,y+1,2);line(3,y,18,y,orchid);line(4,y,9,y,7);pt(10,y,8)
 }
 rect(6,21,10,21,coal)
 for(let y of [22,40])line(7,y,14,y,5)
 if(n==0)sparkle(10,31,5,7)
 else for(let i=0;i<4;i++)line(8,25+i*4,12,25+i*4,13)
 border(1);save(['spine','codex','volume'][n])
}
// Sleeping familiar with curled tail, tucked paws and shaded tufts.
begin(105,47)
sphere(41,24,35,17,silver,1)
sphere(30,27,24,13,silver,.6)
for(let i=0;i<4;i++)stroke(13,28+7*i,11,32+7*i,15,31+7*i,18)
sphere(64,36,16,6,silver,1.25)
for(let side of [-1,1]){
 const x=76+side*16
 poly(13,x,21,x+side*3,3,x-side*11,15)
 poly(17,x,20,x+side*2,4,x-side*10,15)
 poly(6,x-side,17,x+side,7,x-side*7,15)
 stroke(8,x+side,4,x-side*9,13)
}
sphere(76,25,21,14,silver,1.9)
for(let i=0;i<3;i++)poly(13,70+i*5,12,72+i*5,16,73+i*5,12)
for(let side of [-1,1]){
 const x=76+side*10
 stroke(1,x-4,23,x-2,25,x+2,25,x+4,23);line(x-2,26,x+2,26,plum)
 line(x-2,28,x+2,28,12)
 for(let i=0;i<3;i++)line(x+side*(i-2)*2,29,x+side*(i-2)*2+1,28,6)
 for(let i=0;i<2;i++)line(x+side*5,28+i*2,x+side*14,27+i*5,lavender)
 sphere(x-4,38,8,4,silver,2)
 for(let a of [-2,2])line(x-4+a,40,x-4+a,42,13)
}
stroke(plum,72,31,74,32,76,30,78,32,80,31);line(75,29,77,29,10)
for(let i=0;i<32;i++){
 let x=Math.round(19-10*Math.cos(i*.105)),y=Math.round(26+11*Math.sin(i*.105)+i*.31)
 if(i>15){x=i+4;y=41-Math.round((i-15)*.34)}
 oval(x,y,6,5,lavender);oval(x,y-1,5,4,platinum)
}
for(let x of [20,25,30])line(x,36,x+3,42,13)
sphere(37,36,7,5,silver,1.4)
border(2);save('cat')
// A rose assembled from overlapping spiralling petals.
function rose(){
 sphere(26,26,21,21,wax,-1)
 for(let ring=0;ring<4;ring++){
  let radius=18-ring*5
  for(let i=0;i<6;i++){
   let a=i*Math.PI/3+ring*.59,u=Math.cos(a),v=Math.sin(a)
   let w=radius*.47+2,h=radius*.25+2
   for(let j=-Math.ceil(w);j<w;j++)for(let k=-Math.ceil(w);k<w;k++){
    let xx=k*u+j*v,yy=-k*v+j*u
    if(xx*xx/(h*h)+yy*yy/(w*w)>1)continue
    const light=2.6+xx/h*2.6-yy/w*.8-.45*v
    pt(26+radius*u+k,26+radius*v+j,shade(wax,light,k,j))
   }
  }
 }
 stroke(7,22,25,25,22,29,24,28,28,25,28,25,26)
}
begin(53,53);rose();border(2);save('rose')
begin(95,50)
for(let i=0;i<5;i++){
 let x=6+i*13,y=36-i*5
 poly(3,x,y,x+4,y-10,x+17,y-14,x+23,y-19,x+20,y-5,x+14,y,x,y)
 stroke(5,x,y,x+7,y-2,x+18,y-11,x+22,y-16)
 for(let k=0;k<4;k++)line(x+5+3*k,y-2-2*k,x+7+3*k,y-7-2*k,4)
}
stroke(4,2,46,49,27,71,29,89,36);stroke(5,43,31,62,33,81,43);border(1);save('sprig')
// Celestial globe with brass intersecting meridians.
begin(85,106)
function orbit(rx,ry,angle,start=0,end=2){
 const c=Math.cos(angle),s=Math.sin(angle)
 for(let i=start*Math.PI;i<=end*Math.PI;i+=.013){
  const x=42+c*rx*Math.cos(i)-s*ry*Math.sin(i),y=41+s*rx*Math.cos(i)+c*ry*Math.sin(i)
  pt(x,y+2,2);pt(x,y+1,5);pt(x,y,Math.cos(i*4+angle)>.3?8:7)
 }
}
for(let i=0;i<5;i++)oval(42,100-i*2,21-i*3,3,[3,5,7,4,13][i])
foil(39,69,8,24)
for(const y of [74,81,90]){oval(42,y,7,3,3);oval(42,y-1,7,2,7);oval(42,y-2,5,1,5)}
line(35,3,49,79,5);line(36,3,50,79,7);sparkle(35,5,4)
orbit(32,32,0);orbit(31,11,1.3);orbit(15,32,.56)
orbit(40,10,-.21,1,2)
sphere(42,41,10,10,wax,0);sparkle(39,36,3)
orbit(39,10,-.21,0,1);orbit(40,11,-.21,0,1)
sparkle(18,19,3);sparkle(72,50,4);sparkle(29,93,3)
border(1);save('armillary')
// Stationery, sealing wax, cut glass and a notched feather.
begin(90,52)
for(let y=3;y<49;y++)for(let x=3;x<87;x++){
 const light=y<33-Math.abs(45-x)*.68?6.1:y>43-Math.abs(45-x)*.64?5.5:4.5
 pt(x,y,shade(paper,light-y*.018+rand(8)*.15,x,y))
}
stroke(4,3,47,45,17,86,47);stroke(8,4,48,45,18,85,48)
poly(7,4,4,85,4,45,35)
for(let y=3;y<34;y++)for(let x=5;x<86;x++)if(y<34-Math.abs(x-45)*.75)pt(x,y,shade(paper,7-y*.045,x,y))
stroke(5,4,6,45,36,85,6);stroke(8,3,3,45,33,86,3)
sphere(45,29,11,10,wax,-1);oval(45,28,8,7,10);heart(40,24);sparkle(39,23,2)
border(3);save('letter')
begin(39,42)
frame(3,16,33,23,4,14);frame(5,17,29,20,4,3);frame(8,19,23,17,2,1)
for(let x of [6,32]){line(x,19,x,34,7);line(x+1,19,x+1,28,5)}
line(8,38,30,38,7);foil(11,5,17,12)
for(let y of [6,10,14]){oval(19,y,11,3,4);oval(19,y-1,11,2,7);oval(19,y-2,9,1,1)}
sparkle(7,20,3);sparkle(28,35,2);heart(14,23);border(1);save('ink')
begin(41,80)
for(let i=1;i<59;i++){
 let x=36-i*.42-Math.sin(i*.07)*2
 let w=Math.sin(i/60*Math.PI)**.8
 for(let j=-13;j<=10;j++){
  if(j<-13*w||j>9*w)continue
  let y=i+3-Math.round(Math.abs(j)*.8)
  if([10,22,23,40,52].includes(i)&&Math.abs(j)>2)continue
  pt(x+j,y,shade(paper,6.3-Math.abs(j)*.18+(j<0?-.5:0)+(i%4==0?-1:0),i,j))
 }
}
stroke(3,3,77,19,44,34,9);stroke(8,2,77,18,44,33,9);border(2);save('quill')
