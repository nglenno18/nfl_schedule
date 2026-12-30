# Super Bowl bracket artwork

Checked December 29, 2026 for Round 13G on `feature/r13-marks-2193` in `r13-marks`, based on `7479e9d`. The register in [super-bowl-marks.js](../js/super-bowl-marks.js) uses NFL season years, even for a final played in the next calendar year. The 1966–69 bracket records end with the separate NFL title game. Attaching Super Bowls I–IV to those games would identify the wrong event.

## Displayed artwork

Each row identifies a [local image](../data/super-bowl) by its edition and links to the reviewed Wikimedia Commons record. The register contains 16 full logos, the Super Bowl XLVI wordmark and a game-day photograph of the XLVII field logo. Each of the 17 SVG file pages carries the Commons `PD-textlogo` assessment for simple shapes or lettering and a separate trademark notice. Credits follow the file pages. Use these marks only to identify the historical game, consistent with the [historic team marks](historical-marks-6.json). The trademarks remain their owners’ property. The archive claims no affiliation or endorsement. Review other uses and jurisdictions separately.

| Season | Edition and source | Credited author |
| --- | --- | --- |
| 1970 | [V](https://commons.wikimedia.org/wiki/File:Super_Bowl_V.svg) | NFL |
| 1971 | [VI](https://commons.wikimedia.org/wiki/File:Super_Bowl_VI_Logo.svg) | Unknown |
| 1972 | [VII](https://commons.wikimedia.org/wiki/File:Super_Bowl_VII_Logo.svg) | Unknown |
| 1973 | [VIII](https://commons.wikimedia.org/wiki/File:Super_Bowl_VIII_Logo.svg) | NFL |
| 1974 | [IX](https://commons.wikimedia.org/wiki/File:Super_Bowl_IX_Logo.svg) | NFL |
| 1975 | [X](https://commons.wikimedia.org/wiki/File:Super_Bowl_X.svg) | NFL |
| 1976 | [XI](https://commons.wikimedia.org/wiki/File:Super_Bowl_XI_Logo.svg) | NFL |
| 1978 | [XIII](https://commons.wikimedia.org/wiki/File:Super_Bowl_XIII.svg) | NFL |
| 1979 | [XIV](https://commons.wikimedia.org/wiki/File:Super_Bowl_XIV_Logo.svg) | Super Bowl XIV / NFL |
| 1980 | [XV](https://commons.wikimedia.org/wiki/File:Super_Bowl_XV_Logo.svg) | NFL |
| 1981 | [XVI](https://commons.wikimedia.org/wiki/File:Super_Bowl_XVI_Logo.svg) | NFL |
| 1987 | [XXII](https://commons.wikimedia.org/wiki/File:Super_Bowl_XXII_Logo.svg) | Super Bowl XXII |
| 1989 | [XXIV](https://commons.wikimedia.org/wiki/File:Super_Bowl_XXIV_Logo.svg) | Super Bowl XXIV / NFL |
| 1990 | [XXV](https://commons.wikimedia.org/wiki/File:Super_Bowl_XXV.svg) | Super Bowl XXV / NFL |
| 2003 | [XXXVIII](https://commons.wikimedia.org/wiki/File:Super_Bowl_XXXVIII_Logo.svg) | Unknown |
| 2005 | [XL](https://commons.wikimedia.org/wiki/File:Super_Bowl_XL.svg) | NFL |
| 2011 | [XLVI wordmark](https://commons.wikimedia.org/wiki/File:Super_Bowl_XLVI_wordmark.svg) | NFL, lettering only |
| 2012 | [XLVII field logo](https://commons.wikimedia.org/wiki/File:Super_Bowl_logo_A72A9462.jpg) | J. Stevenson / Voice of America |

The XLVII image is the full 864 × 573 photograph from New Orleans on February 3, 2013. Commons identifies the Voice of America photograph as US public domain under `PD-VOA`. It shows the actual event marking on the turf. The archive leaves the original JPEG intact and credits the photographer on the image title. The same trademark caveat applies.

The review covered source credits, dates, visible edition, local decoding and SVG elements and references. Files preserve the source geometry, colors and lettering. They omit XML declarations, generator headers and external DTDs, normalize whitespace and set missing view boxes from the source dimensions. All references within the SVGs stay in the same file. The bracket uses an image element, keeps the accessible title and displays that title if loading fails.

## Remaining editions

Thirty-nine editions use their names pending review of displayable artwork. The XLVI trophy version and a standalone XLVII graphic also remain outstanding. The [reference index](https://www.sportslogos.net/logos/list_by_team/593/Super-Bowl-Logos/) is for identification only. NFL.com serves individual bracket graphics for 2010–26, but no embed grant was established for those files under sections 1, 6 and 8 of its [terms](https://www.nfl.com/legal/terms/). English Wikipedia’s [LX file](https://en.wikipedia.org/wiki/File:Super_Bowl_LX_Logo.svg) carries a use rationale specific to that encyclopedia. Keep those sources outside the app until the [project media review](nfl-history-design.md) supports display.

| Seasons | Remaining titles |
| --- | --- |
| 1977 | XII |
| 1982–86 | XVII, XVIII, XIX, XX, XXI |
| 1988 | XXIII |
| 1991–2002 | XXVI, XXVII, XXVIII, XXIX, XXX, XXXI, XXXII, XXXIII, XXXIV, XXXV, XXXVI, XXXVII |
| 2004 | XXXIX |
| 2006–10 | XLI, XLII, XLIII, XLIV, XLV |
| 2013–26 | XLVIII, XLIX, 50, LI, LII, LIII, LIV, LV, LVI, LVII, LVIII, LIX, LX, LXI |

Run `node scripts/test-super-bowl-marks.mjs` and `node scripts/test-playoff-tree.mjs`. With the project served on localhost port 8124, `python scripts/test-playoff-tree-ui.py` checks desktop and phone widths, logo placement and load failure, score access and the separate NFL title games.
