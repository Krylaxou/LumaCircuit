// Local lighting only. Anonymous by default. With explicit opt-in, aggregate
// active LED cells in a short frame. No character conversion, file or network.
#include "LedLayout.h"
#include <string.h>
static int spatial;
static unsigned char mask[18],held[256];
static int pending;
#define _WIN32_WINNT 0x0601
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
static BOOL notify(char token){
 DWORD written=0;
 return WriteFile(GetStdHandle(STD_OUTPUT_HANDLE),&token,1,&written,NULL)&&written==1;
}
static LRESULT CALLBACK pulseProc(HWND w,UINT msg,WPARAM wp,LPARAM lp){
 if(msg==WM_TIMER&&wp==1){
   KillTimer(w,1);
   DWORD n=0;
   if(!WriteFile(GetStdHandle(STD_OUTPUT_HANDLE),mask,sizeof(mask),&n,NULL)||n!=sizeof(mask))PostQuitMessage(0);
   SecureZeroMemory(mask,sizeof(mask));pending=0;
   return 0;
 }
 if(msg==WM_INPUT){
  RAWINPUT event;
  UINT bytes=sizeof(event);
  BOOL valid=GetRawInputData((HRAWINPUT)lp,RID_INPUT,&event,&bytes,sizeof(RAWINPUTHEADER))!=(UINT)-1
    &&event.header.dwType==RIM_TYPEKEYBOARD; 
  BOOL down=valid&&!(event.data.keyboard.Flags&RI_KEY_BREAK);
  if(spatial&&valid){
    RAWKEYBOARD k=event.data.keyboard;
    if(k.MakeCode>0&&k.MakeCode<128&&k.VKey!=255){
      unsigned char led=k.VKey==VK_PAUSE?197:k.VKey==VK_NUMLOCK?69:k.MakeCode|((k.Flags&RI_KEY_E0)?128:0);
      if(down&&!held[led]){
        illuminate(mask,led);
        if(!pending){
          pending=1;
          if(!SetTimer(w,1,12,NULL))PostQuitMessage(7);
        }
      }
      held[led]=down&&led!=197;
    }
    SecureZeroMemory(&k,sizeof(k));
  }
  SecureZeroMemory(&event,sizeof(event));
  if(down&&!spatial){
   static ULONGLONG next=0;
   ULONGLONG now=GetTickCount64();
   if(now>=next){next=now+35;if(!notify('.'))PostQuitMessage(0);}
  }
 }
 return DefWindowProcW(w,msg,wp,lp);
}
int main(int argc,char **argv){
 spatial=argc==2&&!strcmp(argv[1],"--led-mask");
 // The parent owns the other end of stdin. Exit on parent shutdown, even on a crash.
 HANDLE pipe=GetStdHandle(STD_INPUT_HANDLE);
 DWORD available;
 if(!PeekNamedPipe(pipe,NULL,0,NULL,&available,NULL))return 1;
 WNDCLASSW cls={0};cls.lpfnWndProc=pulseProc;cls.lpszClassName=L"LumaCircuitPulse";
 cls.hInstance=GetModuleHandleW(NULL);
 if(!RegisterClassW(&cls))return 2;
 HWND w=CreateWindowExW(0,cls.lpszClassName,L"",0,0,0,0,0,HWND_MESSAGE,NULL,cls.hInstance,NULL);
 if(!w)return 3;
 RAWINPUTDEVICE dev={1,6,RIDEV_INPUTSINK,w};
 if(!RegisterRawInputDevices(&dev,1,sizeof(dev))||!notify('+'))return 4;
 for(;;){
  if(!PeekNamedPipe(pipe,NULL,0,NULL,&available,NULL))break;
  DWORD wait=MsgWaitForMultipleObjectsEx(0,NULL,1000,QS_ALLINPUT,MWMO_INPUTAVAILABLE);
  if(wait==WAIT_FAILED)return 5;
  MSG msg;
  while(PeekMessageW(&msg,NULL,0,0,PM_REMOVE)){
   if(msg.message==WM_QUIT)return 0;
   DispatchMessageW(&msg);
  }
 }
 return 0;
}
