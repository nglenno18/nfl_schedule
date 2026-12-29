// The final column is neutral in the early extract and overtime in the modern archive.
export function normalize(rows, {sites, events, eventSources={}, eventEvidence={}}) {
  // Only match registered spellings, never a home team or a market.
  const key = s => s.trim().replace(/\s+/g," ").replace(/[–—]/g,"-").replace(/’/g,"'").toLowerCase()
  const aliases = new Map()
  for (const label of Object.keys(sites)) {
    const k = key(label)
    aliases.set(k,aliases.has(k) ? null : label)
  }
  return rows.map(([season,date,round,away,as,home,hs,venue,flag])=>{
    const id = [date,away,home].join("-")
    const raw = (events[id] || venue || "").trim()
    const name = Object.hasOwn(sites,raw) ? raw : aliases.get(key(raw)) ?? raw
    const site = name ? {name,...(Object.hasOwn(sites,name) ? sites[name] : {id:"unlisted:"+name})} : null
    const venueEvidence = eventEvidence[id] ?? null
    // Keep the registry key stable for visits and filters. The two Green Bay
    // sites can have the same display name without becoming the same building.
    if (site && venueEvidence) {
      if (venueEvidence.historicalName) site.name = venueEvidence.historicalName
      // New evidence authorizes a venue link only. Keep existing curated photos.
      site.referenceOnly = true
    }
    // An early zero flag gives no independent evidence of neutral status.
    const neutral = venueEvidence ? venueEvidence.neutral ?? (flag === 1 ? true : null)
      : season < 1999 ? Boolean(flag) : round === "SB" ? true : null
    // A documented postponement changes the displayed date, never the saved key.
    return {id,season,date:venueEvidence?.playedDate??date,
      ...(venueEvidence?.playedDate?{scheduledDate:date}:{}),
      round,away,as,home,hs,site,neutral,venueEvidence,venueSource:eventSources[id]??null}
  })
}

export function meetings(games,a,b) {
  return games.filter(g=>(g.home===a && g.away===b)||(g.away===a && g.home===b))
}

export function records(games) {
  const table = {}
  for (const g of games) {
    if (g.round !== "REG") continue
    for (const [id,x,y] of [[g.home,g.hs,g.as],[g.away,g.as,g.hs]]) {
      const line = table[id] ??= {w:0,l:0,t:0}
      line[x===y?"t":x>y?"w":"l"]++
    }
  }
  return table
}

export function roster(year,periods,alignments) {
  const active = p => p.start <= year && year < p.end
  const groups = Object.entries(alignments.find(active)?.groups ?? {})
  return periods.filter(active).map(p=>({
    id:p.id, name:[p.market,p.nickname].filter(Boolean).join(" "),
    alternative:p.dispute?.alternative,
    division:groups.find(([,ids])=>ids.includes(p.id))?.[0] ?? ""
  }))
}

// Unplayed teams and pre-1972 all-tie records have no percentage.
export function percentage(line,year) {
  if(!line)return null
  const {w,l,t}=line
  const ties=year>=1972?t:0
  return w+l+ties ? (w+ties/2)/(w+l+ties) : null
}

// Chronological rounds, with no assumed seed or invented next opponent.
export function postseason(games) {
  const post=games.filter(g=>g.round!=="REG")
  if(!post.length)return []
  const y=post[0].season
  const groups=[]
  function take(label,count){
    if(count)groups.push({label,games:post.splice(0,count)})
  }
  if(y<1967)take("Division / conference tiebreak",post.length-1)
  else if(y<1970)take("Conference championships",2)
  else {
    take(y===1982?"First round":"Wild card",post.length-7)
    take("Divisional",4)
    take("Conference championships",2)
  }
  take(y<1970?"NFL championship":"Super Bowl",1)
  return groups
}
