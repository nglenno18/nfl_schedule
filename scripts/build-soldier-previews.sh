#!/bin/sh
# Run from the repository root with ImageMagick 7.1.1-43 and the two
# original JPEGs in the directory passed as $1. See media/venues/README.md.
set -eu
src=${1:?Pass a directory containing the two verified original JPEG files}
preview() {
  printf '%s  %s\n' "$3" "$src/$1" | sha256sum --check -
  magick "$src/$1" -resize '960x>' -strip -quality 81 "media/venues/soldier-field-$2.webp"
}
preview Soldier_Field_Chicago_aerial_view.jpg 1988 a21371abe7d69a23871beb3fceab7282889db93c0d45dcb4bebe2ce3a4644b5a
preview 42-WHPO-P16964-05A.jpg 1994 7bd34dd215c19c20baabf79d609b968f9c6249e39f6e1773b86a957e8381830d
