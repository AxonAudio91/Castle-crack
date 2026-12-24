package it.torri.contese;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Mostra il gioco (assets/index.html) a tutto schermo.
 * Internet serve solo per controllare e scaricare gli aggiornamenti dalla repo del gioco.
 */
public class MainActivity extends Activity {
    private static final String REPO = "https://raw.githubusercontent.com/AxonAudio91/Castle-crack/main/update/";
    static MainActivity current;
    private WebView web;
    private volatile boolean busy;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        current = this;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setTextZoom(100);
        web.setBackgroundColor(0xFF1D2B3A);
        web.addJavascriptInterface(new Updater(), "Android");
        web.loadUrl("file:///android_asset/index.html");
        setContentView(web);
        immersive();
    }

    /** Funzioni che il gioco puo' chiamare. */
    private class Updater {
        @JavascriptInterface
        public void check() {
            new Thread(new Runnable() {
                @Override
                public void run() {
                    try {
                        InputStream in = open("version.json");
                        ByteArrayOutputStream out = new ByteArrayOutputStream();
                        copy(in, out);
                        JSONObject v = new JSONObject(out.toString("UTF-8"));
                        js("window.onVersion(" + v.getInt("code") + "," + JSONObject.quote(v.getString("name")) + ")");
                    } catch (Exception e) {
                        js("window.onVersion(0,'')");
                    }
                }
            }).start();
        }

        @JavascriptInterface
        public void install() {
            if (busy) return;
            busy = true;
            new Thread(new Runnable() {
                @Override
                public void run() {
                    try {
                        download();
                    } catch (Exception e) {
                        status("Download fallito: riprova");
                    }
                    busy = false;
                }
            }).start();
        }
    }

    /** Scarica il nuovo APK in una sessione di installazione: Android poi chiede conferma. */
    private void download() throws IOException {
        status("Scarico l'aggiornamento...");
        PackageInstaller installer = getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(
                PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(getPackageName());
        int id = installer.createSession(p);
        PackageInstaller.Session session = installer.openSession(id);
        boolean sent = false;
        try {
            InputStream in = open("CastleCrack.apk");
            OutputStream out = session.openWrite("gioco", 0, -1);
            try {
                copy(in, out);
                session.fsync(out);
            } finally {
                out.close();
            }
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 31) flags |= 0x02000000; // FLAG_MUTABLE
            PendingIntent done = PendingIntent.getBroadcast(this, id,
                    new Intent(this, InstallReceiver.class), flags);
            status("Conferma l'installazione");
            session.commit(done.getIntentSender());
            sent = true;
        } finally {
            if (!sent) session.abandon();
            session.close();
        }
    }

    private InputStream open(String file) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(REPO + file).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(20000);
        c.setUseCaches(false);
        if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
        return c.getInputStream();
    }

    private static void copy(InputStream in, OutputStream out) throws IOException {
        byte[] b = new byte[16384];
        try {
            for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
        } finally {
            in.close();
        }
    }

    void status(String text) { js("window.onUpdateStatus(" + JSONObject.quote(text) + ")"); }

    private void js(final String code) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() { web.evaluateJavascript(code, null); }
        });
    }

    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersive();
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() {
        if (current == this) current = null;
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.goBack()", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) finish();
            }
        });
    }
}
