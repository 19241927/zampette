package it.zampette.gioco;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebView;

/** Mostra il gioco (assets/index.html) a schermo intero. */
public class MainActivity extends Activity {
    private WebView web;
    private Updater updater;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true); // il salvataggio del cane
        web.getSettings().setTextZoom(100);
        setContentView(web);
        web.getSettings().setAllowFileAccess(true); // per il gioco scaricato in filesDir
        updater = new Updater(this, this::showUpdate);
        web.loadUrl(updater.gameUrl());
    }

    /** Un gioco nuovo è pronto: si passa subito solo dal menu, altrimenti al prossimo avvio. */
    private void showUpdate() {
        web.evaluateJavascript("window.canReload ? canReload() : false", free -> {
            if ("true".equals(free)) web.loadUrl(updater.gameUrl());
        });
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) hideBars();
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            getWindow().setDecorFitsSystemWindows(false);
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.onAndroidBack ? onAndroidBack() : false", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); updater.resume(); }
    @Override protected void onDestroy() { updater.close(); web.destroy(); super.onDestroy(); }
}
