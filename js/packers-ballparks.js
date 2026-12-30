// The first two seasons predate Green Bay's league membership. They belong
// inside the Hagemeister story, never in the game registry or route.
export const hagemeister=[
  {year:1919,last:1919,label:"1919",title:"Open field",
    text:"The Packers played their first season on an open field. There was no fence and nowhere to sit."},
  {year:1920,last:1920,label:"1920",title:"Wooden bleachers",
    text:"A new fence let the team charge admission. By late October, the bleachers held about 1,500 fans. Workers took the park apart in December.",
    photo:"https://static.wixstatic.com/media/9213bc_7a0e9dff632d47bcbfa3bcd000125dc6~mv2.jpg",
    caption:"Likely 1920 · Council Meats sign and open bleachers",
    credit:"Neville Public Museum of Brown County"},
  {year:1921,last:1922,label:"1921–22",title:"The covered grandstand",
    text:"In spring 1921, builders reused the lumber on the same site. A covered grandstand and more bleachers brought capacity to about 3,600 for Green Bay’s first league season.",
    photo:"https://static.wixstatic.com/media/9213bc_82bdc5ed8cd64e308a9fab73d0ceed54~mv2.jpg",
    caption:"1921 or 1922 · Roof above the Canned Meats sign",
    credit:"Neville Public Museum of Brown County"}
];
export const bellevue=[
  {year:1923,last:1924,label:"1923–24",title:"Beside the brewery",
    text:"Across the East River from the old field, the Packers played next to the Hagemeister Brewery for two seasons. In 1925 they moved to City Stadium.",
    photo:"https://commons.wikimedia.org/wiki/File:Bellevue_Park_1923_1924.png",
    caption:"1923 or 1924 · Spectators by the Bellevue sign",
    credit:"Unknown photographer · Wikimedia Commons"}
];

// Source-only photos. Keep the pictured year visible. A period is a
// browsing boundary, never a claim that a source depicts the selected game.
const guide="https://library.sfo2.cdn.digitaloceanspaces.com/publications/football/yearbooks/FGBAYMG-2013-green-bay-packers-media-guide.pdf#page=";
const whs="https://www.wisconsinhistory.org/record/image/";
const flickr="https://www.flickr.com/photos/";
const paper="https://www.packershistory.net/_files/ugd/9213bc_";
const archive={
  "original-city-stadium":[
    [1925,1929,"Late 1920s · East High",guide+586,"Packers media guide"],
    [1930,1947,"1946 · City Stadium aerial",guide+586,"Packers media guide"],
    [1949,1956,"1952 · City Stadium aerial",whs+"W013SO0","Green Bay Press-Gazette"]
  ],
  "research-borchertfield":[
    [1933,1933,"1933 · Sideline and crowd",paper+"c686c6f05d0b4e7abdf5fc4884347d0a.pdf#page=3","Packers History · lower photo"]
  ],
  "state-fair-park":[
    [1934,1934,"1934 · View across the field",paper+"680449027b1c4f84a44106829d7615a6.pdf#page=5","Packers History"],
    [1935,1935,"1935 · Field and spectators",paper+"66dd487416174f3d843612d96a4b47b4.pdf#page=3","Green Bay Press-Gazette"],
    [1936,1936,"1936 · Sideline",paper+"c844dd55fbea49d4852605cd9577fa8f.pdf#page=14","Green Bay Press-Gazette"],
    [1938,1938,"1938 · Goalposts and bleachers",paper+"f19fbc0b515145daaf6609c7ca35be7d.pdf#page=5","Packers History"],
    [1939,1939,"1939 · Championship seating","https://www.packers.com/news/part-ii-from-state-fair-park-to-county-stadium","Milwaukee Journal"],
    [1940,1945,"1941 · Football stands",guide+586,"Packers media guide"],
    [1946,1951,"1948 · Race-day grandstand",whs+"W013O5Y","Wisconsin Historical Society"]
  ],
  "Marquette_Stadium":[
    [1952,1952,"1952 · Field-level view",paper+"3d87e62fd3a34bafa9c33e407753eb40.pdf#page=7","AP Wirephoto"]
  ],
  "milwaukee-county-stadium":[
    [1953,1953,"1953 · Opening day","https://www.milwaukeemag.com/an-opening-day-for-the-ages/","Milwaukee County Historical Society"],
    [1954,1959,"1958 · Upper deck",whs+"W01252H","Arthur M. Vinje"],
    [1961,1969,"1964 · Bleachers",whs+"W0137GF","Milwaukee Journal"],
    [1970,1973,"1970 · Snow in the stands","https://bloximages.chicago2.vip.townnews.com/madison.com/content/tncms/assets/v3/editorial/d/98/d9851f7e-ae33-53a5-ad6a-a5aa961fad4e/5e843efedba81.pdf.pdf#page=1","AP Wirephoto"],
    [1974,1974,"1974 · County Stadium gallery","https://richzimmermann.com/component/k2/item/1020-milwaukee-county-stadium-1974","Rich Zimmermann"],
    [1975,1975,"1975 · Baseball opener","https://www.mlb.com/brewers/history/timeline-1970s","Paul Shane / AP"],
    [1976,1976,"1976 · Brewers dugout","https://pixels.com/featured/mickey-mantle-and-hank-aaron-ronald-c-modra-sports-imagery.html","Ronald C. Modra"],
    [1977,1987,"1978 · Behind home plate",whs+"W013LGU","Wisconsin Historical Society"],
    [1989,1992,"1992 · August exterior","https://www.charliesballparks.com/st/WI-Milwaukee-County.htm","Charles O’Reilly"],
    [1993,1994,"1994 · Football aerial",guide+586,"Packers media guide"]
  ],
  "lambeau-field":[
    [1957,1960,"1957 · Dedication aerial","https://www.packers.com/news/lambeau-field-turns-60-19466022","Green Bay Packers"],
    [1961,1962,"1961 · Clearing hay from the field",whs+"W012TK0","International Harvester"],
    [1963,1963,"1963 · Lombardi’s stadium office","https://www.packershistory.net/1963packers#:~:text=Coach%20Vince%20Lombardi%20sits%20at%20his%20desk","Green Bay Press-Gazette"],
    [1964,1964,"1964 yearbook · North-end office","https://packerville.blogspot.com/2007/10/lombardi-in-office.html","Packerville"],
    [1965,1969,"1965 · Completed bowl",guide+581,"Packers media guide"],
    [1970,1984,"1974 · Expanded seating",guide+581,"Packers media guide"],
    [1985,1989,"1985 · Suites",guide+581,"Packers media guide"],
    [1990,1992,"1991 · Stadium tour","https://packerville.blogspot.com/2011/10/lambeau-field-in-1991.html","Packerville"],
    [1993,1994,"1994 · Band and stands",whs+"W0133BM","Wisconsin Historical Society"],
    [1995,2000,"2000 · Before reconstruction",guide+581,"Packers media guide"],
    [2001,2002,"2002 · Reconstruction","https://www.packers.com/news/lambeau-construction-tour-2476904","Green Bay Packers"],
    [2004,2004,"2004 · Giants visit panorama","https://commons.wikimedia.org/wiki/File:Lambeau_Field_panorama.jpg","Lordmontu"],
    [2005,2005,"2005 · End zone",flickr+"35213408@N04/4514701320/","Rtousi"],
    [2006,2006,"2006 · Scoreboard",flickr+"showstoppa/212132195/","dfilippini"],
    [2008,2008,"2008 · North end zone",flickr+"gophertopher/3153314384/","Gopher Topher"],
    [2014,2014,"2014 · Harlan Plaza","https://www.packers.com/news/ten-new-features-at-lambeau-field-for-the-2014-season-13720743","Green Bay Packers"],
    [2018,2018,"2018 · Stadium gallery","https://www.packers.com/photos/photos-best-of-lambeau-field-2018-weeks-1-6","Green Bay Packers"],
    [2021,2021,"2021 · First snowfall","https://www.packers.com/photos/lambeau-field-experiences-first-snowfall-packers-vs-seahawks-2021","Green Bay Packers"],
    [2022,2022,"2022 · First snowfall","https://www.packers.com/photos/weather-report-lambeau-field-experiences-first-snowfall-of-2022-season","Evan Siegle / Packers"],
    [2023,2023,"2023 · Snowy exterior",flickr+"125066290@N06/53361385545/","Nate Nickell"]
  ]
};

export function parkSource(id,year){
  return archive[id]?.find(([from,to])=>from<=year&&year<=to);
}

// 2023 uses the modern schedule. Keep its reference within the reviewed
// Lambeau events in docs/batch-10/modern-audit.json.
const lambeau2023=new Set(["NO","DET","MIN","LAR","LAC","KC","TB","CHI"].map(away=>"2023-REG-"+away+"-GB"));
export function modernParkSource(name,season,gameId){
  if(name==="Lambeau Field"&&season===2023&&lambeau2023.has(gameId))return parkSource("lambeau-field",season);
}

export function parkArchive([,,caption,href,credit]){
  const archive=document.createElement("div");
  archive.className="park-archive";
  const link=document.createElement("a");
  Object.assign(link,{href,target:"_blank",rel:"noopener noreferrer",textContent:caption+" ↗"});
  const byline=document.createElement("small");
  byline.textContent=credit;
  archive.append(link,byline);
  return archive;
}
