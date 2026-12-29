// The pictures of the daily puzzle, 10 by 10. A letter is a color from lib/pixels.ts and a
// dot is empty. Every one can be solved step by step without guessing: after changing or
// adding one, run t-puzzle0.js, which solves them all.
export interface Art {
  id: string;
  name: string;
  rows: string[];
}
const art = (id: string, name: string, rows: string): Art => ({ id, name, rows: rows.trim().split(/\s+/) });
export const ART: Art[] = [
  art("carrot", "A carrot", ".....G.G.. ....GGGGG. .....GGG.. ...ooooG.. ..oooooo.. ..ooooo... .ooooo.... .oooo..... ooo....... oo........"),
  art("heart", "A heart", "..PP..PP.. .PlPPPPPP. PlPPPPPPPP PPPPPPPPPP PPPPPPPPPP .PPPPPPPP. ..PPPPPP.. ...PPPP... ....PP.... .........."),
  art("bunny", "A bunny", "..ww..ww.. ..wp..pw.. ..wp..pw.. ..wwwwww.. .wwwwwwww. .wkwwwwkw. .wwwppwww. .wwwwwwww. ..wwwwww.. .........."),
  art("boba", "Boba", "......VV.. ......V... .wwwwwwww. .tttttttt. .tttttttt. ..tttttt.. ..tttttt.. ..tNtNtt.. ..NtNtNt.. ...NNNN..."),
  art("mushroom", "A mushroom", "...rrrr... ..rr..rr.. .rrr..rrr. .rrrrrrrr. r..rrrr..r r..rrrr..r rrrrrrrrrr ...cccc... ...cccc... ..cccccc.."),
  art("moon", "The moon", "...yyyy... ..yyy..... .yyy...... .yyy...... yyy....... yyy....... .yyy...... .yyyy...y. ..yyyyyyy. ...yyyyy.."),
  art("cat", "A cat", "oo......oo ooo....ooo oooooooooo oooooooooo oo.oooo.oo oooooooooo oooo..oooo .oooooooo. ..oooooo.. ..oo..oo.."),
  art("strawberry", "A strawberry", "....G..... ..GGGGGG.. .rrGGGGrr. rrrrrrrrrr rr.rrr.rrr rrrrrrrrrr .rr.rr.rr. .rrrrrrrr. ..rrrrrr.. ....rr...."),
  art("ghost", "A ghost", "...wwww... ..wwwwww.. .wwwwwwww. .w..ww..w. .w..ww..w. .wwwwwwww. .wwwwwwww. .wwwwwwww. .wwwwwwww. .w.ww.ww.w"),
  art("crown", "A crown", ".......... y...yy...y yy..yy..yy yyy.yy.yyy yyyyyyyyyy yyyyyyyyyy yPyybbyyPy yyyyyyyyyy oooooooooo .........."),
  art("frog", "A frog", ".gg....gg. gggg..gggg g.gg..gg.g gggggggggg gggggggggg gggggggggg g........g gg......gg .gggggggg. .gg....gg."),
  art("lightstick", "A lightstick", "...PPPP... ..PlPPPP.. ..PPwwPP.. ..PPwwPP.. ..PPPPPP.. ...PPPP... ....ww.... ....ww.... ....ww.... ....VV...."),
  art("cherry", "Two cherries", ".....GGGGG ....GGGGG. ...GG.G... ..GG..G... .GG...GG.. rrrr..rrr. rwrr.rrrrr rrrr.rwrrr rrrr.rrrrr .rr...rrr."),
  art("cactus", "A cactus", "....GG.... ....GG.GG. GG..GG.GG. GG..GGGGG. GG..GGGG.. GGGGGG.... .GGGGG.... ....GG.... ..oooooo.. ...oooo..."),
  art("umbrella", "An umbrella", "....PP.... ..PPPPPP.. .PPPppPPP. PPPPppPPPP PPPPppPPPP PP..nn..PP ....nn.... ....nn.... .nn.nn.... .nnnnn...."),
  art("fish", "A fish", ".......... ...oooo... o.oooooo.. ooooooo.oo oowoowoooo oowoowoooo oooooooooo o.oooooo.. ...oooo... .........."),
  art("house", "A house", "....rr.... ...rrrr..n ..rrrrrr.n .rrrrrrrrn rrrrrrrrrr .cccccccc. .c..ccccc. .c..cc..c. .cccccnnc. .cccccnnc."),
  art("star", "A star", "....yy.... ....yy.... ...yyyy... yyyyyyyyyy .yyyyyyyy. ..yyyyyy.. ..yyyyyy.. .yyyyyyyy. .yyy..yyy. .y......y."),
  art("ramen", "Hot ramen", "..e..e..e. ...e..e... ..e..e..e. .......... wwwwwwwwww rryyyyyyrr rrrrrrrrrr .rrrrrrrr. ..rrrrrr.. ...eeee..."),
  art("yurt", "A yurt", "....rr.... ...wwww... ..wwwwww.. .wwwwwwww. rrrrrrrrrr w.w.ww.w.w wwwwwwwwww www....www www.nn.www www.nn.www"),
  art("penguin", "A penguin", "...kkkk... ..kkkkkk.. ..kwkkwk.. ..kkookk.. .kkwwwwkk. kkwwwwwwkk k.wwwwww.k ..wwwwww.. ..kwwwwk.. ..oo..oo.."),
  art("duck", "A duck", "...yyy.... ..yyyyy... ..ykyyy... ooyyyyy... ..yyyy...y ..yyyyyyyy .yyyyyyyyy .yyyyyyyy. ..yyyyyy.. ...o..o..."),
  art("cupcake", "A cupcake", "....rr.... ...pppp... ..pppppp.. .pplppppp. .pppppplp. pppppppppp .nnnnnnnn. .nNnNnNnn. ..nNnNnn.. ..nnnnnn.."),
  art("balloon", "A balloon", "...bbbb... ..bwbbbb.. .bwbbbbbb. .bbbbbbbb. .bbbbbbbb. ..bbbbbb.. ...bbbb... ....bb.... ....e..... .....e...."),
  art("bear", "A teddy bear", ".nn....nn. nttnnnnttn nnnnnnnnnn .nnnnnnnn. .n.nnnn.n. .nnttttnn. .nntkktnn. ..nttttn.. ..nnnnnn.. ...nnnn..."),
  art("tulip", "A tulip", "..P.PP.P.. ..PPPPPP.. ..PPPPPP.. ..PPPPPP.. ...PPPP... GG..GG..GG GGG.GG.GGG .GGGGGGGG. ...GGGG... ....GG...."),
  art("gift", "A present", ".PP....PP. .PPP..PPP. ...PPPP... bbbbPPbbbb bbbbPPbbbb .bbbPPbbb. .bbbPPbbb. .bbbPPbbb. .bbbPPbbb. .bbbPPbbb."),
  art("headphones", "Headphones", "...VVVV... ..VVVVVV.. .VV....VV. .V......V. VV......VV PPP....PPP PPP....PPP PPP....PPP PPP....PPP .P......P."),
  art("snail", "A snail", "..oooo.... .oooooo..g oonnnnoo.g oonoonoo.g oonoonoogg oonnoooogg oooooooggg .ooooogggg gggggggggg gggggggggg"),
  art("robot", "A robot", "....rr.... ....ee.... .eeeeeeee. .e..ee..e. .e..ee..e. .eeeeeeee. ..e....e.. ..eeeeee.. .EE....EE. .EE....EE."),
  art("burger", "A burger", "..oooooo.. .oo.oo.oo. oooooooooo oooooooooo .......... gggggggggg NNNNNNNNNN yy.yyyy.yy oooooooooo .oooooooo."),
  art("butterfly", "A butterfly", "VV..kk..VV VVV.kk.VVV VvVVkkVVvV VvvVkkVvvV .VVVkkVVV. ..PPkkPP.. .PlPkkPlP. .PPPkkPPP. .PPP..PPP. .........."),
  art("ufo", "A UFO", "...bbbb... ..bbwbbb.. ..bbbbbb.. .eeeeeeee. eyeeyeeyee eeeeeeeeee ...yyyy... ...yyyy... ..yyyyyy.. ..yyyyyy.."),
  art("banana", "A banana", "........N. .......yy. .......yy. ......yyy. .....yyyy. ....yyyy.. ..yyyyyy.. Nyyyyyy... .yyyyy.... .........."),
];
