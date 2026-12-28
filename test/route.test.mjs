import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepare} from '../scripts/prepare.mjs'
const example=JSON.parse(readFileSync(new URL('../assets/example.json',import.meta.url)))
test('only flights add mileage, totals match the route',()=>{
 const r=prepare({...example,airMiles:12345})
 assert.equal(r.flightsTotal,9)
 assert.equal(r.cityCount,9)
 assert.deepEqual(r.featured,['CDG','LIS'])
 assert.equal(Math.round(r.miles.at(-1)),12345)
 for(const l of r.flights){
  assert.equal(r.miles[l.i]===r.miles[l.i+1],l.road)
  if(l.i)assert.equal(l.start,r.flights[l.i-1].end)
 }
})
test('flags a missing transfer and impossible coordinates',()=>{
 assert.throws(()=>prepare({...example,legs:[example.legs[0],example.legs[2]]}),/missing connection/)
 const bad=structuredClone(example)
 bad.places.LIS.lat=-222
 assert.throws(()=>prepare(bad),/coordinates/)
})
test('a new route has no stale stops, counts or timing',()=>{
 const r=prepare({...example,legs:[{from:'AMS',to:'FCO',seconds:2}]})
 assert.equal(r.flightsTotal,1)
 assert.equal(r.cityCount,2)
 assert.deepEqual(r.featured,[])
 assert.equal(r.flights[0].beats*60/r.tempo,2)
 assert.deepEqual(Object.keys(r.cities),['AMS','FCO'])
})
test('all breaks appear together with the cities and dates',()=>{
 const legs=[
  {from:'LIS',to:'CDG',date:'May 2'},
  {from:'BRU',to:'FCO',date:'May 6'},
  {from:'AMS',to:'LIS',date:'May 10'}
 ]
 assert.throws(()=>prepare({...example,legs}),/Paris \(May 2\) to Brussels \(May 6\)[\s\S]*Rome \(May 6\) to Amsterdam \(May 10\)/)
})
test('a confirmed train connects flights without adding air miles',()=>{
 const legs=[{from:'LIS',to:'CDG'},{from:'CDG',to:'BRU',mode:'transfer',transport:'By train'},{from:'BRU',to:'FCO'}]
 const r=prepare({...example,legs})
 assert.equal(r.flightsTotal,2)
 assert.equal(r.miles[1],r.miles[2])
 assert.equal(r.flights[1].transport,'By train')
 delete legs[1].transport
 assert.throws(()=>prepare({...example,legs}),/specify transport/)
})
