# Soldier Field previews

These 960-pixel WebP files preserve the full frame of the two public-domain photographs below. The card crops its thumbnail to fit. The viewer includes the original record, photographer and a full-resolution link. No endorsement is implied.

- [October 10, 1988 aerial](https://commons.wikimedia.org/wiki/File:Soldier_Field_Chicago_aerial_view.jpg). Dale Fisher, U.S. Army Corps of Engineers. Public domain in the United States per the Commons record. [Original JPEG](https://upload.wikimedia.org/wikipedia/commons/a/a9/Soldier_Field_Chicago_aerial_view.jpg).
- [June 17, 1994 World Cup opening ceremony](https://www.clintonlibrary.gov/galleries/1994-fifa-world-cup-photo-gallery). Bob McNeely, Courtesy, William J. Clinton Presidential Library, White House Photo Office, P16964-5a. [Public-domain statement](https://www.clintonlibrary.gov/research/audio-visual-research). [Original JPEG](https://www.clintonlibrary.gov/sites/default/files/catalog/42-WHPO-P16964-05A.jpg).

Keep the two originals outside the checkout with the filenames in the links. Run `sh scripts/build-soldier-previews.sh /path/to/originals` to check their SHA-256 hashes and regenerate both previews. The active photo register controls the verified dates. The app labels out-of-period views as references, preserves the actual event context and never uses either file for the rebuilt stadium.

# Wisconsin State Fair Park

[USDA frame WX-8-728, July 26, 1937](https://web.s3.wisc.edu/rml-aerial-imagery/counties/WI/Milwaukee/1937/Milwaukee_WI_WX_8_728_19370726.jpg) shows the grandstand and racetrack in West Allis. The [UW–Madison Robinson Map Library](https://www.sco.wisc.edu/2025/02/07/new-historic-aerial-imagery-finder-now-available/) provides the public-domain frame through WHAIFinder. The local detail isolates the oval. Keep it in 1937 only. The seating and field position changed in subsequent seasons.

The original JPEG has SHA-256 `e48e8269687c478f2d7a6a7b9684edbe2001e0ebfb9b263760f9c8fef4ba9464`. To regenerate from that file outside the checkout, run this from the repository root.

```sh
magick /path/to/Milwaukee_WI_WX_8_728_19370726.jpg -crop 960x1040+3590+1070 +repage -strip -quality 83 media/venues/state-fair-1937.webp
```
