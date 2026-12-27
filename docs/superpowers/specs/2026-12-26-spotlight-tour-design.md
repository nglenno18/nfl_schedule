# Stadium Season spotlight walkthrough

Approved design: replace split narration/live preview with an interactive walkthrough over the real isolated app. On opening, immediately display the actual Stadium Map with a short welcome popup and Start tour. Each step will guide the user to the relevant control or section using an anchored highlight and nearby popup; no separate reproductions, no text-only pages. Back, Next, Exit and Copy link remain available. A target can still be interacted with. On narrow screens, dock the callout where it leaves the target unobstructed. Reposition on scrolling and resizing; missing or seasonal targets get a truthful fallback, not a fake view.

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
| Stadium Map | Welcome to Stadium Season! | Every stadium, every season. Ever wish you could see your team play in LA, catch Patrick Mahomes at Arrowhead, or visit Soldier Field before it changes? Now you can look years ahead. It's never too early to start a Game Plan! | Condensed original opening; added looking years ahead. |
| Google Sign In | Make it yours | Sign in with Google to keep your Game Plan and My Visits across your devices. | New reason to sign in. |
| Division Rotation | How the schedule works | See all the divisional matchups and learn how the NFL determines who plays whom. | Shortened original explanation. |
| Year arrows | Look years ahead | Swipe or click the arrows to go from year to year and see how the divisions rotate. Rivalries jersey release and debut game information is planned for this section too. | Kept explanation and labeled future feature. |
| Playoff Standings | The playoff race | Halfway through the season, Playoff Standings will appear. See who's in, who's leading their division and who's still in the hunt. | Conversational rewording. |
| Bears standings row | Your Playoff Picture | Select any team to see what it needs to make the playoffs, win its division or earn the number one seed. Swipe between seasons to explore past playoff brackets. | Added three actual goals. |
| Cheer Chart | Who should you root for? | The Cheer Chart shows which other matchups will impact your team's playoff chances. Pick a winner and see what changes! | Added interactive what-if feature. |
| Your Teams | Let's plan a trip | Back on the home page, let's select the Bears and find out when they're next traveling to Denver. | Action-oriented example. |
| Games at this stadium and Denver map pin | Pick a destination | Tap Denver on the map to find future games at Mile High. Switch to Games vs this team to include home games against the Broncos, too. | Reformatted explanation. |
| Empower Field at Mile High card | Get to know the stadium | Explore the stadium's capacity, ratings, field material, roof, average ticket price estimates and planned renovations or replacements. | Added ticket estimate. |
| 2027 season @DEN tile | Find your matchup | The Bears are projected to travel to Denver in 2027 and 2035. Tap a matchup in the timeline to see why they play and how the NFL's scheduling rotation works. | Clarified projected matchups; display actual years when different. |
| Favorite and Add to Game Plan controls | Make it a Game Plan | With a new Denver stadium planned for 2031, let's catch a game at the current Mile High. Favorite the Bears and add the 2027 game to your Game Plan. | First-person example retaining the original intent; qualify plan and projected dates. |
| Game Plan | Even the undecided matchups | Some future opponents depend on where teams finish in their divisions. Highlight one of these games and see all four potential destinations on the map. | Clarified conditional matchup. |
| Share Game Plan | Bring your friends | Send your Game Plan to friends. They can explore your games and choose which ones to save to their own Game Plan. | Condensed original. |
| Stadium List | See what's changing | Explore the stadiums and filter for upcoming renovations and replacements. Don't miss your chance to visit a stadium before it changes. | Added motivation. |
| My Visits | Every stadium, every season | Keep track of the stadiums you've visited. I've already found games I didn't clock and stadiums I didn't know were changing. Time to start your own Game Plan! | Combined closing and call to action. |
