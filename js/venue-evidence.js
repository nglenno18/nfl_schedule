import {hagemeister,bellevue} from "./packers-ballparks.js";
import {reviewedPhotos} from "./period-photos.js";

// Only separately reviewed embeds. The archive's period-media links and site
// articles are references, never permission to fetch their lead images.
// See docs/stadium-history.md and docs/history-review-5.md.
const photos={
  "original-city-stadium":{
    year:1948, file:"f/f1/City_Stadium_%28NBY_2272%29.jpg", caption:"1948 · Postcard",
    alt:"Green Bay’s original City Stadium beside East High School, seen from above.",
    byline:"Curt Teich · Newberry Library",
    credit:"Curt Teich Postcard Archives, The Newberry Library, NBY 2272. Public domain in the United States per Wikimedia Commons."
  },
  "milwaukee-county-stadium":{
    year:1960, file:"a/af/Milwaukee_Braves_at_Milwaukee_County_Stadium_1960.jpg", caption:"Braves · Sep 1960",
    alternate:"7/71/Milwaukee_Braves_at_Milwaukee_County_Stadium_1960-2.jpg",
    alt:"Milwaukee County Stadium during a Braves baseball game.",
    byline:"R. Jahnke’s grandfather · CC BY 2.0",
    credit:"Photograph by Robert Jahnke’s grandfather, via Robert Jahnke and Wikimedia Commons.",
    license:["CC BY 2.0","https://creativecommons.org/licenses/by/2.0/"]
  },
  "wrigley-field":{
    year:1950, file:"1/1b/Wrigley_Field,_Chicago.jpg", caption:"Postcard · c. 1950",
    alt:"Vintage postcard of Wrigley Field in Chicago.", byline:"Curt Teich & Company",
    credit:"Curt Teich & Company. Public domain.", thumb:true
  },
  "griffith-stadium":{
    year:1925, file:"5/50/Griffith_Stadium_during_1925_World_Series.jpg", caption:"World Series · 1925",
    alt:"Griffith Stadium in Washington during the 1925 World Series.", byline:"Library of Congress",
    credit:"Library of Congress, LC-DIG-npcc-27288, photographer unknown. Public domain.", thumb:true
  },
  "lambeau-field":{
    year:2003, exactSeason:true, file:"7/78/LambeaufieldGreenbay.jpg", caption:"December 2003",
    alt:"Lambeau Field in Green Bay in December 2003.", byline:"Schreibkraft · CC BY-SA 3.0",
    credit:"Schreibkraft, via Wikimedia Commons.", license:["CC BY-SA 3.0","https://creativecommons.org/licenses/by-sa/3.0/"]
  }
};

// A window is a cataloged issue range, never a tolerance around a single
// photo. Named games only match their saved ID, including January finals.
const bySite=new Map(Object.entries(photos).map(([id,image])=>[id,[image]]));
for(const photo of reviewedPhotos){
  if(!bySite.has(photo.id))bySite.set(photo.id,[]);
  bySite.get(photo.id).push(photo);
}

// Prefer the selected game. Keep its venue view reachable alongside the
// program, with the more precise season ahead of a broad postcard range.
export function periodViews(id,year,a,b,gameId){
  const list=bySite.get(id)??[];
  if(a!=null&&(year<a||year>b)){
    return list.filter(p=>!p.gameId&&!p.exactSeason&&p.year<=b&&(p.endYear??p.year)>=a).slice(0,1);
  }
  const matches=list.filter(p=>p.year<=year&&year<=(p.endYear??p.year));
  const events=matches.filter(p=>p.gameId&&p.gameId===gameId);
  const season=matches.filter(p=>!p.gameId&&!p.endYear);
  const venue=season.length?season:matches.filter(p=>!p.gameId);
  return [...events,...venue];
}

export function periodPhoto(...args){
  return periodViews(...args)[0];
}

// Display-only references must never increase verified period coverage.
// Rank by the photo's own year (or earliest dated estimate), not by the
// last season of a structural interval. Keep the original caption and date.
export function displayViews(id,year,a,b,gameId){
  const views=periodViews(id,year,a,b,gameId);
  if(!Number.isInteger(year)||views.some(p=>p.kind!=="program"))return views;
  const target=a==null?year:Math.max(a,Math.min(year,b));
  // The registry retains one ID across the Soldier Field rebuild. The Bears
  // played elsewhere in 2002. A January playoff still uses its season year.
  if(id==="soldier-field"&&target===2002)return views;
  // The 1937 aerial predates a roof and a field relocation. Even as a
  // reference it must stay with that single configuration.
  if(id==="state-fair-park"&&target!==1937)return views;
  // Use dated source links instead of substituting a later bowl or
  // crossing the 1970 and 1974–76 County Stadium alterations.
  if(id==="lambeau-field"&&(target<1995||target===2001||target===2002))return views;
  if(id==="milwaukee-county-stadium"&&(target===1953||target>=1970&&target<1977))return views;
  const candidates=(bySite.get(id)??[]).filter(p=>!p.gameId&&!p.kind&&
    (id!=="soldier-field"||(p.year<2002)===(target<2002)));
  const [nearest]=candidates.sort((x,y)=>Math.abs(x.year-target)-Math.abs(y.year-target)||x.year-y.year);
  if(nearest)views.push({...nearest,reference:true,caption:"Reference · "+nearest.caption});
  return views;
}

const packers="https://www.packers.com/news/";
const milwaukee=packers+"part-ii-from-state-fair-park-to-county-stadium";
const earlier=packers+"letters-to-lee-remmel-2452860";
const citySeats=packers+"lambeaus-return-to-green-bay-was-money-in-the-bank";
const rename=packers+"yes-lambeau-field-was-dedicated-in-1965";
const ballparks=packers+"tale-of-two-hagemeister-ballparks-13197116";
const lumber=packers+"when-did-packers-start-wearing-face-guards-here-s-a-detailed-history";
const brewery=packers+"why-no-championship-trophies-from-1929-31-in-packers-hall-of-fame-18988690";
const labels={
  [brewery]:"Across the East River",
  [ballparks]:"Hagemeister photographs",[lumber]:"Lumber and locations",
  [milwaukee]:"Milwaukee history",[earlier]:"Earlier account",
  [citySeats]:"1960 seating",[rename]:"1965 name change",
  [packers+"happy-70th-season-lambeau-field-july-16-2026"]:"Stadium history",
  [packers+"lambeau-field-started-with-a-chain-link-fence-around-it-18566151"]:"Expansions"
};
const extra={
  "research-hagemeisterpark":{sources:[ballparks,lumber],parkYears:hagemeister,
    note:"In 1923, workers dismantled the grandstand to make way for East High School and reused its lumber at Bellevue Park.",
    capacity:[1921,1922].map(year=>({year,seats:3600,configuration:"football, approximate"}))},
  "research-bellevueparkstadium":{sources:[packers+"letters-to-lee-remmel-2459862",lumber,brewery],parkYears:bellevue,
    note:"Builders used lumber from Hagemeister Park to build Bellevue Park near the Acme Packing plant in 1923."},
  "original-city-stadium":{location:"East High",sources:[packers+"packers-plaques-unveiled-at-green-bay-east-high-2472730"]},
  "research-borchertfield":{sources:[earlier]},
  "state-fair-park":{sources:[milwaukee],capacity:[{year:1939,seats:24700,configuration:"football, including temporary seating"}]},
  "milwaukee-county-stadium":{sources:[milwaukee],
    note:"The Packers split home games between Milwaukee and Green Bay. Club accounts disagree on the football seating at opening."},
  "lambeau-field":{sources:[citySeats,rename],
    capacity:[{year:1960,seats:32154,configuration:"football"}],
    note:"The City Stadium that opened in 1957 became Lambeau Field in 1965."}
};

// Fetch once on stadium selection or game disclosure. A failed request
// leaves the local summary usable and lets the next opening retry.
let facilityRequest;
export function facilityEvidence(){
  return facilityRequest??=fetch(new URL("../data/history/facility-evidence.json",import.meta.url))
    .then(async response=>{
      if(!response.ok)throw Error("Venue register unavailable");
      const data=await response.json();
      if(data.schema!==1||!data.facilities)throw Error("Invalid venue register");
      return data.facilities;
    }).catch(()=>{facilityRequest=null;return null;});
}

export function venueRecord(site,opened,register){
  const row=register?.[site.id];
  const record=Array.isArray(row?.capacity)&&Array.isArray(row.sources)?row:null;
  const details=extra[site.id];
  const sources=new Set([...(details?.sources??[]),...(record?.sources??[]),site.source]);
  const capacity=[...(details?.capacity??[]),...(record?.capacity??[])]
    .filter(c=>c?.configuration?.startsWith("football")&&Number.isInteger(c.year)&&c.seats>0);
  return {...record,capacity,labels,parkYears:details?.parkYears,location:details?.location,opened:record?.opened??site.opened??opened,
    note:[details?.note,record?.note].filter(Boolean).join(" "),
    sources:[...sources].filter(href=>href?.startsWith("https://"))};
}
