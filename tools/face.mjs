// Original 25 x 21 portrait. Each row describes the left half through the centre.
import {writeFileSync} from 'node:fs'
import {crc32,deflateSync} from 'node:zlib'
const colors={'.':'00000000',o:'ffaadfff',k:'170e22ff',h:'30203fff',m:'533762ff',l:'946b9dff',f:'ffe6f5ff',s:'edb0d5ff',b:'ff8bbaff',p:'ff3299ff',w:'fffaffff'}
const rows=[
 '.....oo......',
 '....oppo..ooo',
 '..oopwppoohhh',
 '.ohhoppoohmmm',
 '.omhkpkhmmlhl',
 '.ohkkohllllmm',
 '.ohkohmmhhhhh',
 'ohhkohhhhmhmh',
 'omkkohhkhhkhh',
 'ohkkohkshsfkh',
 'ohhkkhskffffk',
 'ohmkhfkkkkfff',
 'ohkkhffkwpfff',
 'ohkkksfkppfff',
 '.ohkkffkpwfff',
 '.ohkksfbbbfff',
 '..okkksfffffk',
 '..okkokssffff',
 '...oo..okssff',
 '.........ookk',
 '...........oo'
]
const width=25
const pixelRows=rows.map(row=>{
 if(row.length!==13)throw Error(row)
 const line=row+[...row.slice(0,-1)].reverse().join('')
 return Buffer.from('00'+[...line].map(k=>colors[k]).join(''),'hex')
})
const u=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(name,data){
 const b=Buffer.concat([Buffer.from(name),data])
 return Buffer.concat([u(data.length),b,u(crc32(b))])
}
writeFileSync(new URL('../docs/nocturne/face.png',import.meta.url),Buffer.concat([
 Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u(width),u(rows.length),Buffer.from([8,6,0,0,0])])),
 chunk('IDAT',deflateSync(Buffer.concat(pixelRows))),chunk('IEND',Buffer.alloc(0))
]))
