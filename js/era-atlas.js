// Map decoration in screen pixels. Reuse a single symbol for all pins so
// moving the map never redraws the artwork or changes a geographic anchor.
const ns="http://www.w3.org/2000/svg";
const stadium=`
  <g id="atlas-stadium" shape-rendering="crispEdges">
    <path fill="#071328" d="M-12-2h2v-2h3v-5h1v4h5v-6h1v6h6v-4h1v5h3v2h2v8h-2v2h-4v1H-6V8h-4V6h-2Z"/>
    <path fill="#efcf84" d="M-6-9h3v2h-3ZM0-11h4v2H0ZM7-9h3v2H7Z"/>
    <path fill="#818491" d="M-11-1h22v6h-2v2H5v1H-5V7h-4V5h-2Z"/>
    <path fill="#fff" d="M-11-1h2v-2h4v-1H5v1h4v2h2v3H9v2H6v1H-6V4h-3V2h-2Z"/>
    <path fill="#182f50" d="M-9-1h3v-1H6v1h3v2H7v2H-7V1h-2Z"/>
    <path fill="#587e5a" d="M-5 0H5v4H-5Z"/>
    <path fill="#cfe3bf" d="M-4 1h1v3h-1ZM0 1h1v3H0ZM3 1h1v3H3Z"/>
    <path fill="#263248" d="M-9 4h1v3h-1Zm4 1h1v3h-1Zm3 0h1v3h-1Zm3 0h1v3H1Zm3 0h1v3H4Zm4-1h1v3H8Z"/>
  </g>`;
const jewel=`
  <linearGradient id="atlas-rim" x2="0" y2="1">
    <stop stop-color="#fff"/><stop offset=".55" stop-color="#cdd3dd"/>
    <stop offset=".84" stop-color="#6c7285"/><stop offset="1" stop-color="#fff"/>
  </linearGradient>
  <radialGradient id="atlas-glass" cx=".34" cy=".21" r=".79">
    <stop stop-color="#fff"/><stop offset=".22" stop-color="#fff" stop-opacity=".25"/>
    <stop offset=".45" stop-color="#fff" stop-opacity="0"/>
    <stop offset="1" stop-color="#000624" stop-opacity=".75"/>
  </radialGradient>
  <g id="atlas-jewel">
    <circle r="10" fill="url(#atlas-rim)" stroke="#333a4a"/>
    <circle r="7.6" fill="currentColor" stroke="#fff"/>
    <circle r="7.5" fill="url(#atlas-glass)"/>
  </g>`;

export function styleAtlas(panel,svg,y){
  const decade=panel.dataset.era;
  const old=svg.querySelector(".era-art");
  if(old?.dataset.era!==decade)old?.remove();
  if(decade!=="1990"&&decade!=="2000")return;
  const title=panel.querySelector(".atlas-year");
  title.textContent="Stadium Map";
  const date=document.createElement("span");
  date.textContent=" • "+y;
  title.append(date);
  if(old?.dataset.era!==decade){
    const art=document.createElementNS(ns,"defs");
    art.setAttribute("class","era-art");
    art.dataset.era=decade;
    art.innerHTML=decade==="1990"?stadium:jewel;
    svg.append(art);
  }
}

export function eraMarker(svg,selected){
  const decade=svg?.closest?.(".season-map")?.dataset.era;
  if(decade!=="1990"&&decade!=="2000")return null;
  const marker=document.createElementNS(ns,"use");
  marker.setAttribute("href",decade==="1990"?"#atlas-stadium":"#atlas-jewel");
  marker.setAttribute("class","league-symbol era-marker"+(selected?" chosen":""));
  marker.setAttribute("pointer-events","none");
  marker.setAttribute("aria-hidden","true");
  return marker;
}
