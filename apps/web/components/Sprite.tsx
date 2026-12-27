"use client";

// Drawn in the browser even on pages from the server (Fun): as part of the page the
// drawings are sent as long texts, and React sometimes started before they arrived.
import { draw, type Picture } from "@/lib/pixels";
import { itemOf, pictureOf } from "@/lib/room";

const ART = {
  camera: draw(27, 18, "V0,3,19,15 v0,3,19,2 k@9,11,5 b@9,11,3.6 w7,8,2,2 P2,0,7,3 r15,6,2,2 E19,8,2,5 V21,6,3,9 V24,4,3,13"),
  scooter: draw(26, 19, "k@5,15,3 e@5,15,1 k@21,15,3 e@21,15,1 P5,10,14,4 P17,4,3,9 P19,11,3,3 k15,3,5,1 y20,5,2,2 k8,9,6,2 y0,1,9,8 o0,1,9,2 r3,4,3,3"),
  house: draw(20, 20, "r9,0,2,1 r7,1,6,2 r5,3,10,2 r3,5,14,2 r1,7,18,2 c3,9,14,11 n8,13,4,7 b13,11,3,3 b4,11,3,3 y11,16,1,1"),
  washer: draw(18, 20, "w0,0,18,20 e0,0,18,4 P2,1,3,2 m12,1,4,2 E@8.5,12,6 b@8.5,12,4.600 w6,9,3,2 B7,13,5,2 P9,11,3,2"),
  basket: draw(20, 13, "P3,1,6,4 b9,0,7,5 t0,4,20,9 n0,4,20,1 n2,7,16,1 n2,10,16,1"),
  broom: draw(12, 24, "n5,0,2,13 r2,12,8,3 y1,15,10,8 o3,17,1,6 o6,17,1,6 o8,17,1,6"),
  door: draw(14, 22, "n0,0,14,22 N2,2,10,8 N2,12,10,8 y10,10,2,2"),
  stopwatch: draw(16, 20, "E6,0,4,2 E7,2,2,2 E13,3,2,2 y@7.5,12,7 w@7.5,12,5 k7,8,1,5 r8,12,3,1"),
  flag: draw(15, 20, "E0,0,2,20 w2,1,13,9 k2,1,3,3 k8,1,3,3 k5,4,3,3 k11,4,4,3 k2,7,3,3 k8,7,3,3"),
  bulb: draw(15, 20, "y@7,7,6.4 o9,4,2,5 w4,3,2,4 e4,14,7,2 E4,16,7,2 e5,18,5,1"),
  phone: draw(18, 26, "V2,0,14,26 V1,1,16,24 b3,3,12,18 p3,14,12,7 w6,6,6,6 w5,8,8,3 k7,8,1,2 k10,8,1,2 P6,15,2,2 P10,15,2,2 P5,16,8,1 P6,17,6,1 P7,18,4,1 P8,19,2,1 w7,22,4,2"),
  boot: draw(24, 22, "P4,0,10,14 P4,10,18,7 p6,2,6,2 w4,17,19,3 r12,8,3,2 w13,11,3,1 w16,12,3,1 y4,6,10,1"),
  vinyl: draw(24, 24, "k@12,12,11 E@12,12,8 k@12,12,7 P@12,12,4 w11,11,2,2 w5,5,2,2 w17,17,2,2"),
  wallet: draw(26, 20, "V0,3,24,16 v2,5,20,2 g4,0,16,5 G6,1,12,2 V0,5,24,3 P17,9,9,6 y19,11,2,2"),
  sofa: draw(28, 17, "P3,0,22,9 p5,2,8,5 p15,2,8,5 V0,5,4,10 V24,5,4,10 V4,9,20,5 k2,15,2,2 k24,15,2,2"),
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
