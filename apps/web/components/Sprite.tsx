"use client";

// Drawn in the browser even on pages from the server (Fun): as part of the page the
// drawings are sent as long texts, and React sometimes started before they arrived.
import { draw, type Picture } from "@/lib/pixels";
import { itemOf, pictureOf } from "@/lib/room";

const ART = {
  camera: draw(27, 18, "V0,3,19,15 v0,3,19,2 k@9,11,5 b@9,11,3.6 w7,8,2,2 P2,0,7,3 r15,6,2,2 E19,8,2,5 V21,6,3,9 V24,4,3,13"),
  chat: draw(27, 24, "w0,0,20,12 w3,12,4,3 P4,5,3,3 P9,5,3,3 P14,5,3,3 l8,11,19,9 l20,20,4,3 w8,11,12,1 V12,15,3,2 V17,15,3,2 V22,15,3,2"),
  crown: draw(15, 11, "y0,2,3,9 y6,0,3,11 y12,2,3,9 y2,5,11,6 o0,9,15,2 P7,6,1,2 b3,7,1,1 b11,7,1,1"),
  stick: draw(15, 26, "l@7,7,7 P@7,7,5.4 w5,4,2,2 w8,4,2,2 w4,6,7,2 w5,8,5,1 w6,9,3,1 w7,10,1,1 V5,14,5,2 w6,16,3,9 e6,20,3,1 V6,25,3,1"),
  coin: draw(13, 13, "y@6,6,6 o@6,6,4.4 y@6,6,3.6 o6,3,1,7 o4,5,5,1 c3,2,2,1"),
  letter: draw(26, 18, "w0,0,26,18 e0,1,2,1 e2,3,2,1 e4,5,2,1 e6,7,2,1 e8,9,2,1 e24,1,2,1 e22,3,2,1 e20,5,2,1 e18,7,2,1 e16,9,2,1 P@12.5,9.5,3 l11,8,2,1"),
  mirror: draw(24, 28, "P2,0,20,26 P0,3,24,20 b4,3,16,20 w6,5,2,8 w9,5,1,5 y1,1,2,2 y21,1,2,2 y0,8,2,2 y22,8,2,2 y0,15,2,2 y22,15,2,2 y1,22,2,2 y21,22,2,2 V6,26,12,2"),
  read: draw(26, 24, "l0,8,26,16 l3,6,20,3 l7,4,12,3 l10,2,6,3 w4,5,18,12 e7,8,12,1 e7,10,12,1 e7,12,8,1 p0,10,3,3 p23,10,3,3 p2,13,4,3 p20,13,4,3 p5,16,16,2 p0,18,26,6"),
};
export const Pixels = ({ picture }: { picture: Picture }) => (
  <svg className="pixels" viewBox={`-1 -1 ${picture.w + 2} ${picture.h + 2}`} shapeRendering="crispEdges" aria-hidden="true">
    {picture.paths.map(({ color, d }) => (
      <path key={color} fill={color} d={d} />
    ))}
  </svg>
);
export const Sprite = ({ art, item }: { art?: keyof typeof ART; item?: string }) => <Pixels picture={item ? pictureOf(itemOf(item)!) : ART[art!]} />;
