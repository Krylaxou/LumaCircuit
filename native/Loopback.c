#define COBJMACROS
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <initguid.h>
#include <mmdeviceapi.h>
#include <audioclient.h>
#include <ksmedia.h>
#include <math.h>
#include <stdio.h>
#include <stdint.h>
#include <string.h>

// Capture only the default playback endpoint. Only band magnitudes leave this process.
#define N 2048
#define BANDS 24
static double block[N],windowing[N],coeff[BANDS];
static int used;
static void emit(void){
 for(int b=0;b<BANDS;b++){
  double a=0,c=0;
  for(int j=0;j<N;j++){double next=block[j]*windowing[j]+coeff[b]*a-c;c=a;a=next;}
  double magnitude=sqrt(fmax(0,a*a+c*c-coeff[b]*a*c))*4/N;
  printf("%s%d",b?",":"",(int)(255*fmin(1,fmax(0,(20*log10(magnitude+1e-8)+72)/66))));
 }
 puts("");fflush(stdout);
}
#define CHECK(call) do{HRESULT hr=(call);if(FAILED(hr)){fprintf(stderr,"WASAPI error 0x%08lx\n",(unsigned long)hr);return 1;}}while(0)
int main(void){
 IMMDeviceEnumerator *enumerator; IMMDevice *device; IAudioClient *audio; IAudioCaptureClient *capture; WAVEFORMATEX *mix;
 CHECK(CoInitializeEx(NULL,COINIT_MULTITHREADED));
 CHECK(CoCreateInstance(&CLSID_MMDeviceEnumerator,NULL,CLSCTX_ALL,&IID_IMMDeviceEnumerator,(void**)&enumerator));
 CHECK(IMMDeviceEnumerator_GetDefaultAudioEndpoint(enumerator,eRender,eConsole,&device));
 CHECK(IMMDevice_Activate(device,&IID_IAudioClient,CLSCTX_ALL,NULL,(void**)&audio));
 CHECK(IAudioClient_GetMixFormat(audio,&mix));
 int tag=mix->wFormatTag,bytes=mix->wBitsPerSample/8;
 if(tag==WAVE_FORMAT_EXTENSIBLE&&mix->cbSize>=22)tag=((WAVEFORMATEXTENSIBLE*)mix)->SubFormat.Data1;
 if(!((tag==3&&bytes==4)||(tag==1&&(bytes==2||bytes==3||bytes==4))))return 2;
 CHECK(IAudioClient_Initialize(audio,AUDCLNT_SHAREMODE_SHARED,AUDCLNT_STREAMFLAGS_LOOPBACK,1000000,0,mix,NULL));
 CHECK(IAudioClient_GetService(audio,&IID_IAudioCaptureClient,(void**)&capture));
 CHECK(IAudioClient_Start(audio));
 for(int i=0;i<N;i++)windowing[i]=0.5-0.5*cos(6.283185307*i/(N-1));
 for(int b=0;b<BANDS;b++)coeff[b]=2*cos(6.283185307*35*pow(12000.0/35,(b+0.5)/BANDS)/mix->nSamplesPerSec);
 puts("ready");fflush(stdout);
 for(;;){UINT32 frames;CHECK(IAudioCaptureClient_GetNextPacketSize(capture,&frames));if(!frames){Sleep(8);continue;}
 BYTE *buf; DWORD flags;CHECK(IAudioCaptureClient_GetBuffer(capture,&buf,&frames,&flags,NULL,NULL));
 for(UINT32 i=0;i<frames;i++){double sum=0;
 if(!(flags&AUDCLNT_BUFFERFLAGS_SILENT))for(int ch=0;ch<mix->nChannels;ch++){BYTE *p=buf+i*mix->nBlockAlign+ch*bytes;
 if(tag==3){float x;memcpy(&x,p,4);sum+=isfinite(x)?x:0;}else{uint32_t x=0;memcpy(&x,p,bytes);sum+=(int32_t)(x<<(32-bytes*8))/2147483648.0;}}
 block[used++]=sum/mix->nChannels;if(used==N){emit();used=0;}}
 CHECK(IAudioCaptureClient_ReleaseBuffer(capture,frames));}
}
