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
