// Primary-logo reference IDs, credited to Chris Creamer's SportsLogos.Net.
// https://www.sportslogos.net/logos/list_by_team/593/Super-Bowl-Logos/
// Research references only. These URLs are never fetched by the bracket.
// The 1966–69 results contain the separate NFL title games, not Super Bowls I–IV.
const records = {
  1966: ["I","59362791966"],
  1967: ["II","59340681967"],
  1968: ["III","59367751968"],
  1969: ["IV","59368341969"],
  1970: ["V","wtfcdgrbaub40gnozit3xdfho"],
  1971: ["VI","shnso978q6bthqhhnyfbxhxop"],
  1972: ["VII","hjtxyvv1ge5beg7wr43ubuod0"],
  1973: ["VIII","rnjmteklnzh896zlgdilqeeoe"],
  1974: ["IX","2fr6ny75lwf5n8sh3zng77b7t"],
  1975: ["X","yu7nclf0lsedn5jupfuhvmftz"],
  1976: ["XI","g8nr0uysrxauxgbh8teh9kc0e"],
  1977: ["XII","mltag1h443hb1ewphfvembcgf"],
  1978: ["XIII","2369"],
  1979: ["XIV","2368"],
  1980: ["XV","2367"],
  1981: ["XVI","2366"],
  1982: ["XVII","2365"],
  1983: ["XVIII","2364"],
  1984: ["XIX","2363"],
  1985: ["XX","2362"],
  1986: ["XXI","2361"],
  1987: ["XXII","2360"],
  1988: ["XXIII","2359"],
  1989: ["XXIV","2358"],
  1990: ["XXV","2357"],
  1991: ["XXVI","2356"],
  1992: ["XXVII","2355"],
  1993: ["XXVIII","2354"],
  1994: ["XXIX","2353"],
  1995: ["XXX","2352"],
  1996: ["XXXI","2351"],
  1997: ["XXXII","2350"],
  1998: ["XXXIII","2349"],
  1999: ["XXXIV","2348"],
  2000: ["XXXV","2347"],
  2001: ["XXXVI","2346"],
  2002: ["XXXVII","2344"],
  2003: ["XXXVIII","2343"],
  2004: ["XXXIX","2342"],
  2005: ["XL","mimeefyh11lc05r1agke"],
  2006: ["XLI","vgehj2k0esq6g6vkrfxg"],
  2007: ["XLII","1e7w3getgpeoqilhfseu"],
  2008: ["XLIII","z66bs2koscvht90i2vmj4e3gx"],
  2009: ["XLIV","nde1rgd7aw5b8eusd7zplkd2x"],
  2010: ["XLV","fmdf6rwvy8syuhcwvtjek55fd"],
  2011: ["XLVI","dmwp5m8hle1ain9n53bajt1er"],
  2012: ["XLVII","59327772012"],
  2013: ["XLVIII","59388062013"],
  2014: ["XLIX","59338462014"],
  2015: ["50","59341892015"],
  2016: ["LI","59354252016"],
  2017: ["LII","59331212017"],
  2018: ["LIII","59363842017"],
  2019: ["LIV","59333522019"],
  2020: ["LV","59397962020"],
  2021: ["LVI","59361682021"],
  2022: ["LVII","59322412022"],
  2023: ["LVIII","59322162023"],
  2024: ["LIX","59383752024"],
  2025: ["LX","59364212025"],
  2026: ["LXI","59326552026"],
};

// The local archive is intentionally explicit. See docs/super-bowl-marks.md
// for edition-specific credits, display review and missing artwork.
const artwork = new Set([
  "V","VI","VII","VIII","IX","X","XI","XIII","XIV","XV","XVI","XXII","XXIV","XXV","XXXVIII","XL","XLVI"
]);

export function superBowlRecord(season) {
  if (!Object.hasOwn(records,season)) return null;
  const [edition, id] = records[season];
  const image = edition==="XLVII" ? "data/super-bowl/XLVII.jpg"
    : artwork.has(edition) ? "data/super-bowl/"+edition+".svg" : null;
  return {edition,image,url:"https://www.sportslogos.net/logos/view/"+id+"/Super-Bowl-Logo/"+season+"/Primary-Logo"};
}

export function superBowlMark(season) {
  const record = superBowlRecord(season);
  const mark = document.createElement("div");
  mark.className = "super-bowl-mark";
  if (!record || season<1970) return mark;
  const name = "Super Bowl "+record.edition;
  const title = document.createElement("strong");
  title.textContent = name;
  mark.append(title);
  if (record.image) {
    const image = document.createElement("img");
    image.alt = ""; // The title supplies the accessible name in both states.
    image.setAttribute("aria-hidden","true");
    if(record.edition==="XLVII") {
      image.className = "field-logo";
      image.title = "Super Bowl XLVII · New Orleans, Feb 3, 2013 · J. Stevenson / Voice of America";
    }
    image.hidden = true;
    image.onload = () => { image.hidden = false; };
    image.onerror = () => image.remove();
    mark.prepend(image);
    image.src = record.image;
  }
  return mark;
}
