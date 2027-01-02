package io.github.visualdevops7355.velora.preview;

import android.app.*;
import android.content.*;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.*;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.*;

/** The message port belongs to the local interface only. Sites run in distinct WebViews. */
public final class MainActivity extends Activity {
    private static final String ORIGIN="https://velora.invalid", HOME=ORIGIN+"/index.html";
    private static final int FILE=101,SAVE=102,CAMERA=103;
    private FrameLayout surface;
    private WebView shell;
    private WebMessagePort channel;
    private ValueCallback<Uri[]> picker;
    private String exportText,profile="";
    private JSONObject lastFrame;
    private final Map<Integer,Page> tabs=new LinkedHashMap<>();
    private Page current;

    private boolean allowed(String address){
        if(address==null||address.length()>65536||address.indexOf('\\')>=0)return false;
        try{
            java.net.URI uri=new java.net.URI(address);
            return "https".equals(uri.getScheme())&&uri.getHost()!=null&&uri.getRawUserInfo()==null&&
                !"velora.invalid".equalsIgnoreCase(uri.getHost());
        }catch(Exception ex){return false;}
    }
    private void toast(String msg){Toast.makeText(this,msg,Toast.LENGTH_SHORT).show();}
    private void emit(Object... pairs){
        if(channel==null)return;
        JSONObject msg=new JSONObject();
        try{
            for(int i=0;i<pairs.length;i+=2)msg.put((String)pairs[i],pairs[i+1]);
            channel.postMessage(new WebMessage(msg.toString()));
        }catch(JSONException | IllegalStateException ignored){}
    }
    private WebView createView(){
        WebView v=new WebView(this);
        WebSettings s=v.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setGeolocationEnabled(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSafeBrowsingEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(v,false);
        v.setBackgroundColor(0xff151930);
        return v;
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        WebView.setWebContentsDebuggingEnabled(false);
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(0xff161933);
        surface=new FrameLayout(this);
        root.addView(surface,new FrameLayout.LayoutParams(-1,-1));
        root.setOnApplyWindowInsetsListener((v,i)->{
            v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),
                         i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
            return i;
        });
        setContentView(root);
        shell=createView();
        surface.addView(shell,new FrameLayout.LayoutParams(-1,-1));
        shell.setWebViewClient(new ShellClient());
        shell.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(!HOME.equals(v.getUrl()))return false;
                if(picker!=null)picker.onReceiveValue(null);
                picker=cb;
                try{
                    if(params.isCaptureEnabled()){
                        startActivityForResult(new Intent(MediaStore.ACTION_IMAGE_CAPTURE),CAMERA);
                    }else{
                        Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                        intent.setType(Arrays.toString(params.getAcceptTypes()).contains("image")?"image/*":"*/*");
                        startActivityForResult(intent,FILE);
                    }
                }catch(ActivityNotFoundException ex){picker.onReceiveValue(null);picker=null;toast("No picker or camera available");}
                return true;
            }
        });
        shell.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->{
            if(lastFrame!=null&&(r!=or||b!=ob))paint(lastFrame);
        });
        shell.loadUrl(HOME);
    }
    private WebResourceResponse denied(){
        return new WebResourceResponse("text/plain","utf-8",403,"Blocked",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
    }
    private final class ShellClient extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
            return !HOME.equals(req.getUrl().toString());
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
            Uri uri=req.getUrl();
            if(!"https".equals(uri.getScheme()))return denied();
            String authority=uri.getAuthority();
            if("api.open-meteo.com".equals(authority)||"geocoding-api.open-meteo.com".equals(authority))
                return req.isForMainFrame()?denied():null;
            String path=uri.getPath();
            if(!"velora.invalid".equals(authority)||!"GET".equals(req.getMethod())||path==null||
               !path.matches("/[a-z0-9-]+\\.(html|css|js|svg|webp)"))return denied();
            String type=path.endsWith(".html")?"text/html":path.endsWith(".js")?"text/javascript":
                path.endsWith(".css")?"text/css":path.endsWith(".svg")?"image/svg+xml":"image/webp";
            try{return new WebResourceResponse(type,type.startsWith("text")?"utf-8":null,getAssets().open(path.substring(1)));}
            catch(IOException bad){return denied();}
        }
        @Override public void onPageStarted(WebView v,String url,Bitmap icon){
            if(channel!=null){channel.close();channel=null;}
            clearViews();lastFrame=null;
        }
        @Override public void onPageFinished(WebView v,String url){
            if(!HOME.equals(url)||!HOME.equals(v.getUrl())||channel!=null)return;
            WebMessagePort[] ports=v.createWebMessageChannel();
            channel=ports[0];
            channel.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
                @Override public void onMessage(WebMessagePort port,WebMessage msg){
                    if(port!=channel||shell==null||!HOME.equals(shell.getUrl()))return;
                    try{handle(new JSONObject(msg.getData()));}catch(JSONException ignored){}
                }
            });
            v.postWebMessage(new WebMessage("velora-channel",new WebMessagePort[]{ports[1]}),Uri.parse(ORIGIN));
        }
        @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail info){
            toast("The start page stopped. Please reopen Velora.");
            surface.removeView(v);v.destroy();shell=null;finish();return true;
        }
    }
    private void handle(JSONObject m){
        String action=m.optString("kind");
        if("draw".equals(action)){paint(m);return;}
        if("minimize".equals(action)){moveTaskToBack(true);return;}
        if("export".equals(action)){
            exportText=m.optString("text");boolean html=m.optBoolean("html");
            Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(html?"text/html":"application/json")
                .putExtra(Intent.EXTRA_TITLE,"Velora-bookmarks."+(html?"html":"json"));
            try{startActivityForResult(i,SAVE);}catch(ActivityNotFoundException e){exportText=null;toast("No document picker available");}
        }
        if("reload".equals(action)){
            Page page=tabs.get(m.optInt("key"));
            if(page!=null)page.go(page.url,"");
        }
        if(current==null)return;
        if("find".equals(action))current.view.findAllAsync(m.optString("text"));
        if("print".equals(action)){
            PrintManager mgr=(PrintManager)getSystemService(PRINT_SERVICE);
            if(mgr!=null)mgr.print("Velora",current.view.createPrintDocumentAdapter("Velora"),null);
        }
    }
    private void clearViews(){
        for(Page page:tabs.values())page.close();
        tabs.clear();current=null;
    }
    private void paint(JSONObject m){
        JSONArray list=m.optJSONArray("tabs"),bounds=m.optJSONArray("bounds");
        if(list==null||list.length()>64||bounds==null||bounds.length()!=4)return;
        String selected=m.optString("profile");
        if(!selected.equals(profile)){clearViews();profile=selected;}
        int width=surface.getWidth(),height=surface.getHeight();
        Map<Integer,String> urls=new HashMap<>();
        for(int i=0;i<list.length();i++){
            JSONObject tab=list.optJSONObject(i);if(tab==null)continue;
            if(!tab.optBoolean("sleep")&&allowed(tab.optString("url")))
                urls.put(tab.optInt("key"),tab.optString("url"));
        }
        int key=m.optInt("key"),pair=m.optInt("pair");
        for(int k:new ArrayList<>(tabs.keySet())){
            if(!urls.containsKey(k)){tabs.remove(k).close();continue;}
            if((k!=key&&k!=pair)||!m.optBoolean("visible"))tabs.get(k).hide();
        }
        current=null;
        int top=Math.max((int)Math.ceil(64*getResources().getDisplayMetrics().density),
                         (int)Math.ceil(height*bounds.optDouble(1,0.15)));
        int left=Math.max(0,(int)Math.round(width*bounds.optDouble(0,0)));
        int count=urls.containsKey(pair)&&pair!=key?2:1;
        int paneWidth=Math.max(1,(width-left)/count);
        for(int i=0;i<count;i++){
            int id=i==0?key:pair;
            String url=urls.get(id);if(url==null)continue;
            Page page=tabs.get(id);
            if(page==null){page=new Page(id);tabs.put(id,page);}
            if(i==0)current=page;
            page.touched=SystemClock.elapsedRealtime();
            FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(paneWidth,Math.max(1,height-top));
            lp.leftMargin=left+i*paneWidth;lp.topMargin=top;
            page.view.setLayoutParams(lp);
            page.view.getSettings().setTextZoom(m.optInt("zoom",100));
            if(!url.equals(page.url))page.go(url,i==0?m.optString("lens",""):"");
            if(m.optBoolean("visible")&&height>top&&!page.failed)page.show();else page.hide();
        }
        while(tabs.size()>4){
            Page oldest=null;
            for(Page p:tabs.values())if(p.key!=key&&p.key!=pair&&(oldest==null||p.touched<oldest.touched))oldest=p;
            if(oldest==null)break;
            tabs.remove(oldest.key);oldest.close();
        }
        m.remove("lens");lastFrame=m;
    }
    private final class Page extends WebViewClient {
        final WebView view;
        final int key;
        String url="";
        long touched;
        boolean failed,requested,disposed;
        Page(int id){
            key=id;view=createView();
            view.setVisibility(View.INVISIBLE);
            view.getSettings().setBuiltInZoomControls(true);
            view.getSettings().setDisplayZoomControls(false);
            view.setWebViewClient(this);
            view.setWebChromeClient(new WebChromeClient());
            view.setDownloadListener((address,userAgent,disposition,mime,length)->{
                if(current!=this||!allowed(address))return;
                new AlertDialog.Builder(MainActivity.this).setTitle("Open download in your system browser?")
                    .setMessage(Uri.parse(address).getHost()).setNegativeButton("Cancel",null)
                    .setPositiveButton("Open",(d,i)->{
                        try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(address)).addCategory(Intent.CATEGORY_BROWSABLE));}
                        catch(ActivityNotFoundException ex){toast("No browser available");}
                    }).show();
            });
            surface.addView(view);
        }
        void show(){if(view.getVisibility()!=View.VISIBLE){view.onResume();view.setVisibility(View.VISIBLE);}}
        void hide(){if(view.getVisibility()==View.VISIBLE){view.setVisibility(View.INVISIBLE);view.onPause();}}
        void close(){if(!disposed){disposed=true;surface.removeView(view);view.destroy();}}
        @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){
            return request.isForMainFrame()&&!allowed(request.getUrl().toString());
        }
        void go(String next,String lens){
            if(!allowed(next))return;
            failed=false;requested=true;url=next;
            if("https://lens.google.com/v3/upload?hl=en".equals(next)&&!lens.isEmpty()&&lens.length()<=6000000&&lens.matches("[a-zA-Z0-9+/]+=*")){
                // Transient form on an opaque origin. It never receives the shell message port.
                String page="<!doctype html><meta name=\"referrer\" content=\"no-referrer\">"+
                    "<form method=\"post\" enctype=\"multipart/form-data\" action=\"https://lens.google.com/v3/upload?hl=en\">"+
                    "<input type=\"file\" name=\"encoded_image\"></form><script>"+
                    "const bytes=Uint8Array.from(atob('"+lens+"'),c=>c.charCodeAt(0));"+
                    "const x=new DataTransfer();x.items.add(new File([bytes],'search.jpg',{type:'image/jpeg'}));"+
                    "document.querySelector('input').files=x.files;document.forms[0].submit();</script>";
                view.loadData(Base64.encodeToString(page.getBytes(StandardCharsets.UTF_8),Base64.NO_WRAP),"text/html","base64");
            }else view.loadUrl(next);
        }
        @Override public void onPageStarted(WebView v,String next,Bitmap icon){
            if(!disposed&&allowed(next)){
                failed=false;
                if(!next.equals(url))update(next,"",requested);
            }
        }
        void update(String next,String title,boolean replace){
            String old=url;url=next;
            emit("kind","page","key",key,"url",next,"title",title,"from",old,"replace",replace);
        }
        @Override public void onPageFinished(WebView v,String next){
            if(disposed||failed||!allowed(next)||!next.equals(v.getUrl()))return;
            update(next,v.getTitle(),requested);requested=false;
        }
        @Override public void doUpdateVisitedHistory(WebView v,String next,boolean reload){
            if(!disposed&&!failed&&allowed(next)&&!next.equals(url))update(next,v.getTitle(),requested||reload);
        }
        @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError error){
            if(!disposed&&r.isForMainFrame()&&url.equals(r.getUrl().toString())){
                failed=true;hide();emit("kind","failure","key",key,"from",url);
            }
        }
        @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail detail){
            if(!disposed){tabs.remove(key);close();if(current==this)current=null;
                emit("kind","failure","key",key,"from",url);}
            return true;
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent response){
        super.onActivityResult(code,result,response);
        boolean ok=result==RESULT_OK&&response!=null;
        Uri uri=ok?response.getData():null;
        if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
        if(code==SAVE){
            if(uri!=null&&exportText!=null)try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                if(out==null)throw new IOException();
                out.write(exportText.getBytes(StandardCharsets.UTF_8));toast("Bookmarks saved");
            }catch(Exception e){toast("Could not save file");}
            exportText=null;return;
        }
        if(picker==null)return;
        picker.onReceiveValue(code==FILE&&uri!=null?new Uri[]{uri}:null);picker=null;
        if(code==CAMERA&&ok&&response.getExtras()!=null&&shell!=null&&HOME.equals(shell.getUrl())){
            Object resultImage=response.getExtras().get("data");
            if(resultImage instanceof Bitmap){
                ByteArrayOutputStream buffer=new ByteArrayOutputStream();
                ((Bitmap)resultImage).compress(Bitmap.CompressFormat.JPEG,90,buffer);
                String image=Base64.encodeToString(buffer.toByteArray(),Base64.NO_WRAP);
                if(image.length()>2000000){toast("Try a smaller picture");return;}
                shell.evaluateJavascript("(()=>{const a=document.querySelector('#shotFile');"+
                    "const t=new DataTransfer();t.items.add(new File([Uint8Array.from(atob('"+image+"'),c=>c.charCodeAt(0))],"+
                    "'camera.jpg',{type:'image/jpeg'}));a.files=t.files;a.dispatchEvent(new Event('change'));})()",null);
            }else toast("Choose a photo from the gallery instead");
        }
    }
    @Override public void onBackPressed(){
        if(channel==null)super.onBackPressed();else emit("kind","action","name","dismiss");
    }
    @Override protected void onPause(){
        super.onPause();if(shell!=null)shell.onPause();
        for(Page p:tabs.values())p.view.onPause();
    }
    @Override protected void onResume(){
        super.onResume();if(shell!=null)shell.onResume();
        for(Page p:tabs.values())if(p.view.getVisibility()==View.VISIBLE)p.view.onResume();
    }
    @Override protected void onDestroy(){
        if(picker!=null)picker.onReceiveValue(null);
        if(channel!=null)channel.close();
        clearViews();if(shell!=null){surface.removeView(shell);shell.destroy();}
        super.onDestroy();
    }
}
