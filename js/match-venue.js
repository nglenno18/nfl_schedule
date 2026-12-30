import {modernParkSource,parkArchive} from "./packers-ballparks.js";
import {loadFacts} from "./data.js";
import {factCard,stadiumSummary} from "./facts.js";
import {allStadiums,stadiumOf} from "./stadiums.js";
import {attachModernVenuePhoto} from "./modern-venue-media.js";

let sites;
async function pastSites(supplement) {
  async function read(path) {
    const response=await fetch(import.meta.resolve?.(path)??new URL(path,import.meta.url));
    if(!response.ok)throw Error(path);
    return response.json();
  }
  const [registry,extra]=await Promise.all([
    read("../data/history/sites.json"),read("../data/history/venue-facts.json").catch(()=>({}))
  ]);
  supplement(registry.sites,extra);
  return registry.sites;
}

// Retain modern photo eligibility by event. Only use a current facts card
// when the same building was open that season (especially Orchard Park).
export function matchVenue(league,g,{exactOnly=false}={}) {
  const name=g.type==="POST" ? g.venue?.name : stadiumOf(league,g);
  const block=document.createElement("div");
  block.className="modern-game-media sf-picked";
  if(!name || name==="Venue unavailable") {
    block.classList.add("muted");
    block.textContent=g.seasonStatus==="projected"?"Stadium TBD":"Venue unavailable";
    return block;
  }
  const current=[...allStadiums(league).values()].find(r=>r.name===name);
  const details=document.createElement("details");
  details.className="venue-toggle sf-toggle titled";
  const summary=stadiumSummary({name,description:g.venue?.city??current?.city});
  details.append(summary);
  block.append(details);
  const id=g.id??(g.date && [g.date,g.away,g.home].join("-"));
  const source=modernParkSource(name,g.season,id);
  if(source)details.append(parkArchive(source));
  else if(id)attachModernVenuePhoto(details,name,g.season,{summary,gameId:id,compact:true,exactOnly});
  details.addEventListener("toggle",async()=>{
    if(!details.open || details.dataset.started)return;
    details.dataset.started="true";
    const facts=await loadFacts().catch(()=>null);
    const record=facts?.stadiums[name];
    if(current && record && record.opened<=g.season) {
      details.append(factCard(league,facts,current));
      return;
    }
    try {
      const {pastVenueStats,supplement}=await import("./stadium-history.js");
      sites??=pastSites(supplement).catch(error=>{sites=null;throw error;});
      const site=(await sites)[name];
      if(site) {
        details.append(await pastVenueStats(site,g.season));
        return;
      }
    } catch { /* Keep independently verified venue and media visible. */ }
    details.append("No verified stadium statistics for this season.");
  });
  return block;
}
