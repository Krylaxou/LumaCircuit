const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os')
const {protectManagedDetectors,M55}=require('../electron/detector-safety.cjs')
async function fixture(t){const dir=await fs.mkdtemp(path.join(os.tmpdir(),'luma-detectors-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));return {dir,file:path.join(dir,'OpenRGB.json')}}
test('new managed config explicitly prevents M55 discovery',async t=>{
 const {dir,file}=await fixture(t);await protectManagedDetectors(dir)
 assert.deepEqual(JSON.parse(await fs.readFile(file,'utf8')),{Detectors:{detectors:{[M55]:false}}})
})
test('preserves other Corsair models, other settings and existing disabled devices',async t=>{
 const {dir,file}=await fixture(t),state={Detectors:{hid_safe_mode:true,detectors:{[M55]:true,'Corsair Harpoon RGB':true,'Another device':false}},other:{keep:42}}
 await fs.writeFile(file,JSON.stringify(state));await protectManagedDetectors(dir);state.Detectors.detectors[M55]=false
 assert.deepEqual(JSON.parse(await fs.readFile(file,'utf8')),state)
 const after=await fs.readFile(file,'utf8');await protectManagedDetectors(dir);assert.equal(await fs.readFile(file,'utf8'),after)
})
test('malformed/non-object detector settings stop the start path without overwriting',async t=>{
 const {dir,file}=await fixture(t)
 for(const value of ['not json','[]','{"Detectors":{"detectors":[]}}']){
  await fs.writeFile(file,value);await assert.rejects(protectManagedDetectors(dir),/settings/);assert.equal(await fs.readFile(file,'utf8'),value)
 }
})
test('refuse symbolic-link config without changing target',async t=>{
 const {dir,file}=await fixture(t),target=path.join(dir,'other.json')
 await fs.writeFile(target,'{}');await fs.symlink(target,file);await assert.rejects(protectManagedDetectors(dir),/settings/);assert.equal(await fs.readFile(target,'utf8'),'{}')
})
