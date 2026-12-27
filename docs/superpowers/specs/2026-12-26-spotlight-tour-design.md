# Stadium Season spotlight walkthrough

Approved design: replace split narration/live preview with an interactive walkthrough over the real isolated app. On opening, immediately display the actual Stadium Map with the author's full introductory pitch and Start tour. Each step will guide the user to the relevant control or section using an anchored highlight and nearby popup; no separate reproductions, no text-only pages. Back, Next, Exit and Copy link remain available. A target can still be interacted with. On narrow screens, dock the callout where it leaves the target unobstructed. Reposition on scrolling and resizing; missing or seasonal targets get a truthful fallback, not a fake view.

## Scope and choices
- Keep the existing isolated same-origin preview and its in-memory storage. Do not change real preferences, sign-in, Game Plans or visits.
- Use real controls and dialogs, including the same timeline/calendar, Playoff Picture, Cheer Chart, stadium cards, Game Plan, Stadium List and My Visits.
- Alternatives: a side-by-side narration panel is the current rejected design; injecting a tour directly into the real personal session makes practice actions affect real data. The selected approach uses the existing isolated app with parent-owned spotlight and callouts.
- Version the preview URL against the actual loaded asset manifest, not the static query alone, so a deployment does not reuse a cached older iframe.
- Review-only copy annotations below identify edited/new wording. Do not mix them into production narration. Remove parentheses everywhere in tour copy. Preserve the original first-person tone, Denver example, and explicit projection qualification. If the real future schedule differs, make the text truthful.
- No unrelated app redesign, new dependencies, fabricated examples or automatic merge/deploy.

## Approved popup script and target

| Target | Title | Narration | Review-only changes |
|---|---|---|---|
| Stadium Map | Welcome to Stadium Season! | Every stadium, every season. A visualization of the NFL Schedule, with a special focus on stadiums and locations. Ever thought to yourself, “Wow, I would love to see my team play in LA”, but you never see that matchup on the schedule? “I want to see Patrick Mahomes at Arrowhead”, but the Chiefs aren't in your division? “We should go to Soldier Field before the Bears move to Indiana!”, but you're not sure when your team travels to Chicago? Well, now you know! With Stadium Season, every stadium is just a click away. Every potential matchup, every season, right at your fingertips. It's never too early to start a Game Plan! | Author's original pitch restored verbatim, with paragraph breaks and no parentheses around slogan. Existing welcome heading retained. |
| Google Sign In | Make it yours | Sign in with Google to keep your Game Plan and My Visits across your devices. | New reason to sign in. |
| Division Rotation year arrows in actual dialog | How the schedule works | See all division matchups and learn why each type of matchup appears. Swipe or click the arrows to go from year to year and see how the divisions rotate. Rivalries jersey release and debut game information is planned for this section too. | Consolidated the two rotation callouts; opens the real rotation dialog directly. |
| Playoff Standings | The playoff race | Halfway through the season, Playoff Standings will appear. See who's in, who's leading their division and who's still in the hunt. | Conversational rewording. |
| Bears standings row | Your Playoff Picture | Select any team to see what it needs to make the playoffs, win its division or earn the number one seed. Swipe between seasons to explore past playoff brackets. | Added three actual goals. |
| Cheer Chart | Who should you root for? | The Cheer Chart shows which other matchups will impact your team's playoff chances. Pick a winner and see what changes! | Added interactive what-if feature. |
| Your Teams | Let's plan a trip | Back on the home page, let's select the Bears and find out when they're next traveling to Denver. | Action-oriented example. |
| Games at this stadium and Denver map pin | Pick a destination | Tap Denver on the map to find future games at Mile High. Switch to Games vs this team to include home games against the Broncos, too. | Reformatted explanation. |
| Empower Field at Mile High card | Get to know the stadium | Explore the stadium's capacity, ratings, field material, roof, average ticket price estimates and planned renovations or replacements. | Added ticket estimate. |
| Real timeline matchup details, Favorite and Add to Game Plan controls | Find a matchup and make a Game Plan | The Bears are projected to travel to Denver in 2027 and 2035. Tap a matchup in the timeline to see why they play and how the NFL's scheduling rotation works. With a new Denver stadium planned for 2031, let's catch a game at the current Mile High. Favorite the Bears and add the 2027 game to your Game Plan. | Consolidated the two matchup callouts; live narration uses actual projected years and stadium plans. |
| Game Plan | Even the undecided matchups | Some future opponents depend on where teams finish in their divisions. Highlight one of these games and see all four potential destinations on the map. | Clarified conditional matchup. |
| Share Game Plan | Bring your friends | Send your Game Plan to friends. They can explore your games and choose which ones to save to their own Game Plan. | Condensed original. |
| Stadium List | See what's changing | Explore the stadiums and filter for upcoming renovations and replacements. Don't miss your chance to visit a stadium before it changes. | Added motivation. |
| My Visits | Every stadium, every season | Keep track of the stadiums you've visited. I've already found games I didn't clock and stadiums I didn't know were changing. Time to start your own Game Plan! | Combined closing and call to action. |

## Follow-up: 14-step tour

The owner requested the two consolidations above and restoration of the exact original opening examples after deployment of the sixteen-step version. All other targets stay unchanged, including the separate conditional-matchup Game Plan step. The welcome popup is wider on large screens, with separated paragraphs and the same scrolling/docked behavior on small screens so the actual map stays visible.
