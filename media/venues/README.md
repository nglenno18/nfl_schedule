# Soldier Field previews

These 960-pixel WebP files preserve the full frame of the two public-domain photographs below. The card crops its thumbnail to fit. The viewer includes the original record, photographer and a full-resolution link. No endorsement is implied.

- [October 10, 1988 aerial](https://commons.wikimedia.org/wiki/File:Soldier_Field_Chicago_aerial_view.jpg). Dale Fisher, U.S. Army Corps of Engineers. Public domain in the United States per the Commons record. [Original JPEG](https://upload.wikimedia.org/wikipedia/commons/a/a9/Soldier_Field_Chicago_aerial_view.jpg).
- [June 17, 1994 World Cup opening ceremony](https://www.clintonlibrary.gov/galleries/1994-fifa-world-cup-photo-gallery). Bob McNeely, Courtesy, William J. Clinton Presidential Library, White House Photo Office, P16964-5a. [Public-domain statement](https://www.clintonlibrary.gov/research/audio-visual-research). [Original JPEG](https://www.clintonlibrary.gov/sites/default/files/catalog/42-WHPO-P16964-05A.jpg).

Keep the two originals outside the checkout with the filenames in the links. Run `sh scripts/build-soldier-previews.sh /path/to/originals` to check their SHA-256 hashes and regenerate both previews. The active photo register controls the verified dates. The app labels out-of-period views as references, preserves the actual event context and never uses either file for the rebuilt stadium.
