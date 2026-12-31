const test=require('node:test'),assert=require('node:assert/strict')
const {analyze,layout,mapPixels}=require('../electron/mapping.cjs')
const fixture=(extra=[],fr=true)=>{
 const names=['A','Z','Q','W',...extra]
 const keys=[[],[],fr?[0,1]:[2,3],fr?[2]:[0],fr?[3]:[1],[]]
 return {type:5,leds:names.map(name=>({name})),zones:[{ledsCount:names.length,matrix:{keys}}]}
}
test('AZERTY letters and punctuation',()=>{
 const d=fixture(['M','Comma','Semicolon'])
 assert.equal(analyze(d).report.lang,'fr')
 assert.deepEqual(layout(d,'smart'),[[2,1],[2,2],[3,1],[4,2],[3,10],[4,8],[4,9]])
})
test('US labels, independent keypad operators and enter',()=>{
 const d=fixture(['Key: Num 5','KP +','Keypad Enter','Num Lock','Numpad .','NUM /','KP -','NUM *'],false)
 assert.deepEqual(analyze(d).report,{lang:'us',recommended:true,pad:8,recognized:12})
 assert.deepEqual(layout(d,'smart').slice(4),[[3,14],[2,20],[4,17],[1,17],[5,12],[1,18],[1,20],[1,19]])
})
test('ambiguous matrix or incomplete names suppress auto selection',()=>{
 const d=fixture();d.zones=[]
 assert.equal(analyze(d).report.recommended,false)
 assert.equal(analyze(fixture(['?','?','?'])).report.recommended,false)
 const e=fixture();e.zones[0].matrix.keys[4]=[];e.zones[0].matrix.keys[2].push(3)
 assert.equal(analyze(e).report.recommended,false)
})
test('duplicated keypad names are not trusted',()=>{
 assert.equal(analyze(fixture(['Num 5','KP 5'])).report.pad,0)
})
test('patch overrides do not contaminate cached coordinates',()=>{
 const d=fixture(),grid=Array.from({length:6},(_,r)=>Array.from({length:22},(_,c)=>[r,c,0]))
 assert.equal(mapPixels(d,grid,{mode:'smart',patch:{0:[1,3]}})[0].red,1)
 assert.equal(mapPixels(d,grid,{mode:'smart'})[0].red,2)
})
