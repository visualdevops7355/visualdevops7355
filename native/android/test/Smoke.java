package io.github.visualdevops7355.velora.test;

import android.app.*;
import android.content.*;
import android.os.*;
import android.view.*;
import android.webkit.WebView;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

/** This instrumentation is packaged separately. It is never part of the public APK. */
public final class Smoke extends Instrumentation {
    private static final String APP="io.github.visualdevops7355.velora.preview";
    private boolean restart;
    private Activity activity;
    private WebView shell;
    private ViewGroup container;

    @Override public void onCreate(Bundle args){
        super.onCreate(args);
        restart=args!=null&&"restart".equals(args.getString("phase"));
        start();
    }

    private WebView find(View v){
        if(v instanceof WebView)return (WebView)v;
        if(v instanceof ViewGroup){
            ViewGroup g=(ViewGroup)v;
            for(int i=0;i<g.getChildCount();i++){
                WebView found=find(g.getChildAt(i));
                if(found!=null)return found;
            }
        }
        return null;
    }
    private String eval(String expression)throws Exception{
        AtomicReference<String> result=new AtomicReference<>();
        CountDownLatch finished=new CountDownLatch(1);
        runOnMainSync(()->shell.evaluateJavascript(expression,value->{
            result.set(value);
            finished.countDown();
        }));
        if(!finished.await(12,TimeUnit.SECONDS))throw new AssertionError("UI not responding");
        return result.get();
    }
    private void check(String expression)throws Exception{
        for(int i=0;i<45;i++){
            if("true".equals(eval("Boolean("+expression+")")))return;
            Thread.sleep(400);
        }
        String debug=eval("[document.readyState, location.href, document.title, document.body?.innerText?.slice(0,180)]");
        throw new AssertionError(expression+" failed in "+debug);
    }
    private void verifyWebPage()throws Exception{
        AtomicReference<String> info=new AtomicReference<>("no page");
        AtomicBoolean ok=new AtomicBoolean();
        for(int i=0;i<80;i++){
            runOnMainSync(()->{
                for(int j=0;j<container.getChildCount();j++){
                    View v=container.getChildAt(j);
                    if(v==shell||!(v instanceof WebView))continue;
                    WebView site=(WebView)v;
                    info.set(site.getUrl()+" title "+site.getTitle()+" visible "+site.isShown());
                    if(site.isShown()&&"https://example.org/".equals(site.getUrl())
                        &&"Example Domain".equals(site.getTitle())&&site.getProgress()==100)ok.set(true);
                }
            });
            if(ok.get())return;
            Thread.sleep(500);
        }
        throw new AssertionError("Failed to display example.org: "+info.get()+" UI "+eval("document.body.innerText.slice(0,240)"));
    }
    @Override public void onStart(){
        Bundle results=new Bundle();
        try{
            Intent open=new Intent(Intent.ACTION_MAIN).setClassName(APP,APP+".MainActivity");
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TASK);
            activity=startActivitySync(open);
            runOnMainSync(()->{
                shell=find(activity.getWindow().getDecorView());
                if(shell!=null)container=(ViewGroup)shell.getParent();
            });
            if(shell==null)throw new AssertionError("Missing local WebView");
            check("window.VeloraHost && window.aster && document.querySelector('#query')?.offsetWidth>0");
            check("!document.querySelector('#home').hidden");
            if(!restart){
                eval("document.querySelector('#more').click()");
                check("document.querySelector('#vMenu[open]')?.innerText.includes('Bookmarks')");
                eval("document.querySelector('#vMenu [aria-label=\"Close menu\"]').click()");
                check("!document.querySelector('#vMenu').open");
                eval("document.querySelector('#url').value='https://example.org/';document.querySelector('#location').requestSubmit()");
                check("document.querySelector('#url').value==='https://example.org/' && document.querySelector('#home').hidden");
                verifyWebPage();
                runOnMainSync(()->activity.onBackPressed());
                check("!document.querySelector('#home').hidden && document.querySelector('#url').value===''");
                eval("document.querySelector('#add').click()");
                check("document.querySelectorAll('#tabs .tab').length===2");
            }else{
                check("document.querySelectorAll('#tabs .tab').length===2");
            }
            results.putString("velora",restart?"RESTART_OK":"NAVIGATION_OK");
            finish(Activity.RESULT_OK,results);
        }catch(Throwable e){
            results.putString("failure",e.toString());
            finish(Activity.RESULT_CANCELED,results);
        }
    }
}
