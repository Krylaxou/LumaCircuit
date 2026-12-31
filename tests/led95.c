#include <assert.h>
#include "../native/LedLayout.h"
int main(void){
 int count=0;
 for(unsigned y=0;y<6;y++)for(unsigned x=0;x<24;x++)if(layout[y][x]){
  unsigned char frame[18]={0};
  illuminate(frame,layout[y][x]);count++;
  for(unsigned i=0;i<18;i++)assert(frame[i]==(i==3*y+x/8?(1<<(x%8)):0));
 }
 assert(count==104);
 unsigned char both[18]={0};
 illuminate(both,76);illuminate(both,156);
 assert(both[10]==64&&both[14]==2);
 return 0;
}
