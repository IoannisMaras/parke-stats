package gr.parea.parke;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.AtomicFile;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/** Κέλυφος: δείχνει την εφαρμογή (assets/www), κρατά την οθόνη ανοιχτή και γράφει τα δεδομένα σε αρχείο. */
public class MainActivity extends Activity {
    private WebView web;
    private String insets = "setInsets(0,0,0,0)";
    private boolean ready;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(8, 38, 47));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(true); // η σελίδα και τα αρχεία της είναι μέσα στο APK
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(this), "Native");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView v, String url) {
                ready = true;
                v.evaluateJavascript(insets, null);
            }
        });
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(8, 38, 47));
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        root.setOnApplyWindowInsetsListener((v, in) -> {
            applyInsets(v, in);
            return in;
        });
        setContentView(root);
        hideBars();
        web.loadUrl("file:///android_asset/www/index.html");
    }

    private void applyInsets(View v, WindowInsets in) {
        int l = 0, t = 0, r = 0, b = 0, ime = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            android.graphics.Insets c = in.getInsets(WindowInsets.Type.displayCutout());
            l = c.left; t = c.top; r = c.right; b = c.bottom;
            ime = in.getInsets(WindowInsets.Type.ime()).bottom;
        } else {
            if (Build.VERSION.SDK_INT >= 28 && in.getDisplayCutout() != null) {
                l = in.getDisplayCutout().getSafeInsetLeft(); t = in.getDisplayCutout().getSafeInsetTop();
                r = in.getDisplayCutout().getSafeInsetRight(); b = in.getDisplayCutout().getSafeInsetBottom();
            }
            int sys = in.getSystemWindowInsetBottom();
            if (sys > v.getRootView().getHeight() / 5) ime = sys;
        }
        v.setPadding(0, 0, 0, ime); // το πληκτρολόγιο δεν σκεπάζει τα πεδία
        float d = getResources().getDisplayMetrics().density;
        insets = String.format(Locale.US, "setInsets(%.1f,%.1f,%.1f,%.1f)", l / d, t / d, r / d, ime > 0 ? 0f : b / d);
        if (ready) web.evaluateJavascript(insets, null);
    }

    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideBars(); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    @SuppressLint("GestureBackNavigation")
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.onBack?onBack():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    /** Όσα καλεί η σελίδα από το κινητό. */
    public static class Bridge {
        private final Activity a;
        private final AtomicFile file;

        Bridge(Activity a) { this.a = a; file = new AtomicFile(new File(a.getFilesDir(), "parke.json")); }

        @JavascriptInterface
        public synchronized String load() {
            try { return new String(file.readFully(), StandardCharsets.UTF_8); } catch (IOException e) { return ""; }
        }

        @JavascriptInterface
        public synchronized void save(String json) throws IOException {
            FileOutputStream o = file.startWrite();
            try { o.write(json.getBytes(StandardCharsets.UTF_8)); file.finishWrite(o); } catch (IOException e) { file.failWrite(o); throw e; }
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            Vibrator v = (Vibrator) a.getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null) return;
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE)); else v.vibrate(ms);
        }

        @JavascriptInterface
        public void share(String text) {
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
            a.runOnUiThread(() -> a.startActivity(Intent.createChooser(i, "Κοινοποίηση στατιστικών")));
        }
    }
}
