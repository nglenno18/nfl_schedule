import assert from "node:assert/strict";
import {clusterFrame, routeGroups} from "../js/stadium-route.js";

const pins=(...points)=>points.map(point=>({point}));
for(const [w,h] of [[272,242],[366,315],[1100,425]]){
  for(const points of [pins([12,12],[12.8,12.1]),pins([5,3],[5,3.08]),pins([6,8],[6.25,8.2],[6.34,8.05])]){
    const {cx,cy,scale}=clusterFrame(points,w,h,1);
    assert.ok(scale<1);
    const groups=routeGroups(points,cx-w*scale/2,cy-h*scale/2,scale);
    assert.ok(groups.length>=2);
    for(const {x,y} of groups){
      assert.ok(x>=22&&x<=w-22&&y>=22&&y<=h-45);
      assert.ok(!(x<162&&y<98)&&!(x>w-75&&y<166));
    }
  }
  assert.equal(clusterFrame(pins([5,5],[5,5]),w,h,1),null);
  assert.equal(clusterFrame(pins([5,5],[5.001,5]),w,h,.0015),null);
}
console.log("Cluster fit, safe margins and inseparable locations passed");
