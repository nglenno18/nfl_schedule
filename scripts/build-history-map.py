"""Use a pinned MIT-licensed city CSV for approximate market areas, NOT stadiums.
See docs/history-playback.md. No historical records are changed."""
import csv,hashlib,json,math,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def read(f):return json.loads((root/'data'/f).read_text())
teams=read('teams.json')['teams']
mapdata=read('us-map.json')
# Albers parameters from D3 geoAlbers. Fit the map's affine scale/translation
# against existing stadium control points (rounded by build-map.js).
r=math.pi/180
n=(math.sin(29.5*r)+math.sin(45.5*r))/2
C=1+math.sin(29.5*r)*(2*n-math.sin(29.5*r))
def project(lat,lon):
    rho=math.sqrt(C-2*n*math.sin(lat*r))/n
    theta=n*(lon+96)*r
    return rho*math.sin(theta),rho*math.cos(theta)
controls=[(project(t['stadium']['lat'],t['stadium']['lon']),mapdata['stadiums'][t['stadium']['name']]) for t in teams]
def mean(x):return sum(x)/len(x)
mx=[mean([a[k] for a,b in controls]) for k in range(2)]
my=[mean([b[k] for a,b in controls]) for k in range(2)]
scale=sum(sum((a[k]-mx[k])*(b[k]-my[k]) for k in range(2)) for a,b in controls)/sum(sum((a[k]-mx[k])**2 for k in range(2)) for a,b in controls)
def xy(lat,lon):
    p=project(lat,lon)
    return [round(my[k]+scale*(p[k]-mx[k]),1) for k in range(2)]
assert max(math.dist(xy(t['stadium']['lat'],t['stadium']['lon']),mapdata['stadiums'][t['stadium']['name']]) for t in teams)<0.2
# State disambiguation; only market names with a defensible city interpretation.
states="""Akron:OH Atlanta:GA Baltimore:MD Boston:MA Brooklyn:NY Buffalo:NY Canton:OH Chicago:IL Cincinnati:OH Cleveland:OH Columbus:OH Dallas:TX Dayton:OH Decatur:IL Denver:CO Detroit:MI Duluth:MN Evansville:IN Green_Bay:WI Hammond:IN Hartford:CT Houston:TX Indianapolis:IN Jacksonville:FL Kansas_City:MO Kenosha:WI Las_Vegas:NV Los_Angeles:CA Louisville:KY Miami:FL Milwaukee:WI Minneapolis:MN Muncie:IN New_Orleans:LA New_York:NY Newark:NJ Oakland:CA Orange:NJ Philadelphia:PA Phoenix:AZ Pittsburgh:PA Portsmouth:OH Pottsville:PA Providence:RI Racine:WI Rochester:NY Rock_Island:IL San_Diego:CA San_Francisco:CA Seattle:WA St._Louis:MO Staten_Island:NY Toledo:OH Tonawanda:NY Washington:DC Memphis:TN Nashville:TN"""
wanted={item.split(':')[0].replace('_',' '):item.split(':')[1] for item in states.split()}
# Actual site cities are listed with their state in the source; never infer a state's market as a city.
for site in read('history/sites.json')['sites'].values():
    parts=site['city'].split(', ')
    if len(parts)==2 and len(parts[1])==2:wanted.setdefault(parts[0],parts[1])
for t in teams:
    city,state=t['stadium']['city'].rsplit(', ',1)
    wanted.setdefault(city,state)
assert hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest()=="5d048592002dc4d6f4f6d3c4b8130251a00b25d2c49426bb095e3862dc5bdf55","Unexpected city source revision"
with open(sys.argv[1],newline='') as f:rows=list(csv.DictReader(f))
out={}
for market,state in sorted(wanted.items()):
    aliases={'St. Louis':['St Louis','Saint Louis'],'New York':['New York City'],'Washington':['Washington'],'Tonawanda':['Tonawanda'],'Staten Island':['Staten Island']}
    names=[market,*aliases.get(market,[])]
    options=[r for r in rows if r['STATE_CODE']==state and r['CITY'].lower() in [x.lower() for x in names]]
    if not options:
        print('Not located:',market,state);continue
    # Multiple postal centroids within the same named city are not precise sites.
    lat=mean([float(x['LATITUDE']) for x in options]);lon=mean([float(x['LONGITUDE']) for x in options])
    out[market]={'state':state,'point':xy(round(lat,1),round(lon,1))}
# Frankford is a Philadelphia neighborhood; market-level marker only when local evidence exists.
(root/'data/history/city-areas.json').write_text(json.dumps({'source':'https://github.com/kelvins/US-Cities-Database/tree/ab0961970d41f43f731314ef6f91e36606aafaac','precision':'approximate modern city area, rounded to 0.1 degree; no historical venue inference','areas':out},indent=2)+'\n')
