// Use only the reviewed photo catalog and explicit building identities.
// A game photograph requires an exact season, building and event ID.
// In particular Buffalo's 2026 building is not the 1973 Highmark Stadium.
import {modernPhotos} from "./modern-venue-photos.js";
const ids={
  "Hard Rock Stadium":"hard-rock-stadium","Gillette Stadium":"gillette-stadium",
  "MetLife Stadium":"metlife-stadium","M&T Bank Stadium":"m&t-bank-stadium",
  "Paycor Stadium":"paycor-stadium","Huntington Bank Field":"huntington-bank-field",
  "Acrisure Stadium":"acrisure-stadium","NRG Stadium":"nrg-stadium",
  "Lucas Oil Stadium":"lucas-oil-stadium","EverBank Stadium":"everbank-stadium",
  "Nissan Stadium":"nissan-stadium","Empower Field at Mile High":"empower-field-at-mile-high",
  "GEHA Field at Arrowhead Stadium":"geha-field-at-arrowhead-stadium",
  "Allegiant Stadium":"allegiant-stadium","SoFi Stadium":"sofi-stadium",
  "AT&T Stadium":"at&t-stadium","Lincoln Financial Field":"lincoln-financial-field",
  "Northwest Stadium":"northwest-stadium","Soldier Field":"soldier-field","Ford Field":"ford-field",
  "Lambeau Field":"lambeau-field","U.S. Bank Stadium":"u.s.-bank-stadium",
  "Mercedes-Benz Stadium":"mercedes-benz-stadium","Bank of America Stadium":"bank-of-america-stadium",
  "Caesars Superdome":"caesars-superdome","Raymond James Stadium":"raymond-james-stadium",
  "State Farm Stadium":"state-farm-stadium","Levi's Stadium":"levi's-stadium","Lumen Field":"lumen-field",
  "Tottenham Hotspur Stadium":"tottenham-stadium","Wembley Stadium":"wembley-stadium",
  "Allianz Arena":"allianz-arena","Allianz Arena (FC Bayern Munich Stadium)":"allianz-arena",
  "Estadio Banorte":"azteca-stadium","Estadio Azteca":"azteca-stadium",
  "Melbourne Cricket Ground":"melbourne-cricket-ground","Maracanã Stadium":"maracana-stadium",
  "Stade de France":"stade-de-france","Santiago Bernabéu":"santiago-bernabeu",
  "Croke Park":"croke-park","Arena Corinthians":"arena-corinthians",
  "Deutsche Bank Park":"deutsche-bank-park","Olympiastadion":"olympiastadion-berlin"
};
export async function modernVenuePhoto(name,season,opened=0,gameId,exactOnly=false){
  if(!Number.isInteger(season)||season<2023||season>2026)return;
  const id=name==="Highmark Stadium"?season<2026?"orchard-park-1973":"orchard-park-2026":ids[name];
  if(!id || (exactOnly && !gameId))return;
  // The archive's exactSeason flag also guards its timeline. Limit the
  // new exact-year rule to modern records so earlier references stay intact.
  const exact=modernPhotos.filter(p=>p.id===id && p.exactSeason && p.year===season && p.year>=opened);
  const event=gameId && exact.find(p=>p.gameId===gameId);
  if(event)return event;
  const reference=exact.find(p=>!p.gameId && (!gameId || p.eligibleGames?.includes(gameId)));
  if(reference || exactOnly)return reference;
  // Lazy load the older reference catalog only when no exact view applies.
  const {reviewedPhotos}=await import("./period-photos.js");
  return [...reviewedPhotos,...modernPhotos.filter(p=>!p.exactSeason)].filter(p=>p.id===id &&
    !p.archiveOnly && !p.gameId && p.kind!=="program" && p.year>=opened && p.year<=season)
    .sort((a,b)=>b.year-a.year)[0];
}

function element(tag,cls,text){
  const e=document.createElement(tag);
  e.className=cls;
  if(text)e.textContent=text;
  return e;
}
function picture(photo,cls){
  const img=element("img",cls);
  img.alt=photo.alt;
  img.loading="lazy";
  img.referrerPolicy="no-referrer";
  img.title=(photo.gameId?"Game photo":"Stadium reference")+" · "+photo.caption+" · "+photo.byline;
  img.src=photo.previewUrl??"https://upload.wikimedia.org/wikipedia/commons/"+
    (photo.thumb?"thumb/"+photo.file+"/960px-"+photo.file.split("/").pop():photo.file);
  return img;
}
function figure(photo,compact){
  const view=element("figure","modern-venue-photo"+(compact?" compact":""));
  const image=picture(photo,"");
  const caption=element("figcaption","",image.title+" · Display cropped to fit. ");
  const link=element("a","","Image source ↗");
  link.href=photo.sourcePage??"https://commons.wikimedia.org/wiki/File:"+photo.file.split("/").pop();
  link.target="_blank";
  link.rel="noopener noreferrer";
  caption.append(link);
  if(photo.license){
    const license=element("a","",photo.license[0]);
    license.href=photo.license[1];license.target="_blank";license.rel="noopener noreferrer";
    caption.append(" · ",license);
  }
  image.onerror=()=>view.remove();
  view.append(image,caption);
  return view;
}

// Keep an unobtrusive collapsed thumbnail and an attributed larger view.
// Missing or failed photos reserve no space, and disconnected cards cannot
// be repopulated by a slower request from the previous game.
export async function attachModernVenuePhoto(container,name,season,{opened=0,summary,after=summary,compact=false,gameId,exactOnly=false}={}){
  try{
    const photo=await modernVenuePhoto(name,season,opened,gameId,exactOnly);
    if(!photo||!container.isConnected)return;
    if(summary){
      const img=picture(photo,"modern-venue-thumb");
      img.onerror=()=>img.remove();
      summary.prepend(img);
    }
    const view=figure(photo,compact);
    if(after?.parentElement===container)after.after(view);
    else container.append(view);
  }catch{/* The venue details still work if the photo register is unavailable. */}
}
