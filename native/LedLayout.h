// ISO physical LED rows, in the order of electron/keys.json.
// High bit denotes the extended bank. 0 is an unaddressable Fn LED.
static const unsigned char layout[6][24]={
 {1,59,60,61,62,63,64,65,66,67,68,87,88,183,70,197},
 {41,2,3,4,5,6,7,8,9,10,11,12,13,14,210,199,201,69,181,55,74},
 {15,16,17,18,19,20,21,22,23,24,25,26,27,28,211,207,209,71,72,73,78},
 {58,30,31,32,33,34,35,36,37,38,39,40,43,75,76,77},
 {42,86,44,45,46,47,48,49,50,51,52,53,54,200,79,80,81,156},
 {29,219,56,57,184,0,221,157,203,208,205,82,83}
};
static void illuminate(unsigned char *mask,unsigned char cell){
 if(!cell)return;
 for(int y=0;y<6;y++)for(int x=0;x<24;x++)if(layout[y][x]==cell){
   mask[y*3+x/8]|=(1u<<(x%8));return;
 }
}
