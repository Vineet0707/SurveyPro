package io.github.vineet0707.surveypro.basic;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;
import org.json.JSONException;

/** Local-only host. No server, Internet permission, or access to arbitrary phone files. */
public final class SurveyActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final int OPEN = 1, SAVE = 2;
    private WebView web;
    private WebMessagePort exportPort;
    private ValueCallback<Uri[]> selecting;
    private String pendingCsv;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout bars = new FrameLayout(this);
        bars.setBackgroundColor(Color.WHITE);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundResource(R.drawable.launch);
        bars.addView(frame);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            // Give Android's dark navigation buttons a light surface, including
            // when the bar moves to the side of a landscape display.
            getWindow().setNavigationBarContrastEnforced(false);
            bars.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets nav = insets.getInsets(WindowInsets.Type.navigationBars());
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(nav.left, 0, nav.right, nav.bottom);
                frame.setPadding(safe.left - nav.left, safe.top,
                    safe.right - nav.right, safe.bottom - nav.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(bars);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().getInsetsController().setSystemBarsAppearance(
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
        }
        try {
            web = new WebView(this);
            // The offline field book is a 2D document. Draw this view into a bitmap
            // so the initial page need not compile a full set of GPU shaders.
            // Keep the window and the rest of Android hardware accelerated.
            web.setLayerType(android.view.View.LAYER_TYPE_SOFTWARE, null);
            web.setBackgroundColor(Color.TRANSPARENT);
            frame.addView(web);
            WebSettings settings = web.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setBlockNetworkLoads(true);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
            web.setWebChromeClient(new Picker());
            web.setWebViewClient(new LocalPage());
            // A fixed HTTPS origin keeps DOM storage stable across launches and updates.
            web.loadDataWithBaseURL(ORIGIN + "/", asset("index.html"), "text/html", "UTF-8", null);
            if (Build.VERSION.SDK_INT >= 33) {
                getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::navigateBack);
            }
        } catch (RuntimeException | IOException failure) {
            TextView error = new TextView(this);
            error.setPadding(60, 120, 60, 60);
            error.setTextColor(Color.WHITE);
            error.setText("SurveyPro could not start. Update Android System WebView and reopen the app. "
                + "Do not uninstall or clear storage if you have saved projects.");
            frame.removeAllViews();
            frame.setBackgroundColor(Color.rgb(6, 78, 70));
            frame.addView(error);
        }
    }

    private String asset(String name) throws IOException {
        try (InputStream stream = getAssets().open(name);
             ByteArrayOutputStream data = new ByteArrayOutputStream()) {
            byte[] buf = new byte[16384];
            int count;
            while ((count = stream.read(buf)) != -1) data.write(buf, 0, count);
            return data.toString("UTF-8");
        }
    }

    private final class LocalPage extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            String url = request.getUrl().toString();
            for (String file : new String[]{"LICENSE.txt", "THIRD-PARTY-NOTICES.txt"}) {
                if (url.equals(ORIGIN + "/" + file)) {
                    try {
                        new AlertDialog.Builder(SurveyActivity.this)
                            .setTitle(file.equals("LICENSE.txt") ? "MIT License" : "Third-party notices")
                            .setMessage(asset(file)).setPositiveButton("Close", null).show();
                    } catch (IOException ex) { notice("Could not open this notice."); }
                }
            }
            return true; // Never navigate away from the bundled application.
        }

        @Override public void onPageFinished(WebView view, String url) {
            view.postDelayed(() -> {
                if (isFinishing() || isDestroyed()) return;
                view.evaluateJavascript("Boolean(document.querySelector('.shell'))", loaded -> {
                    if ("false".equals(loaded) && !isFinishing() && !isDestroyed()) {
                        new AlertDialog.Builder(SurveyActivity.this)
                            .setTitle("SurveyPro could not start")
                            .setMessage("Update Android System WebView and reopen the app. Keep your app data to preserve saved projects.")
                            .setPositiveButton("Close", (dialog, button) -> finish()).show();
                    }
                });
            }, 6000);
            if (exportPort != null) exportPort.close();
            WebMessagePort[] pair = view.createWebMessageChannel();
            exportPort = pair[0];
            exportPort.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
                @Override public void onMessage(WebMessagePort port, WebMessage msg) {
                    chooseExport(msg.getData());
                }
            });
            view.postWebMessage(new WebMessage("surveypro:csv", new WebMessagePort[]{pair[1]}),
                Uri.parse(ORIGIN));
        }
    }

    private final class Picker extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                   FileChooserParams params) {
            if (selecting != null) selecting.onReceiveValue(null);
            selecting = callback;
            // CSV files also appear as text/plain or generic documents on Android.
            Intent choose = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            try { startActivityForResult(choose, OPEN); }
            catch (RuntimeException ex) {
                selecting.onReceiveValue(null);
                selecting = null;
                notice("No document picker available.");
            }
            return true;
        }
    }

    private void chooseExport(String message) {
        if (pendingCsv != null || message == null) return;
        try {
            JSONObject data = new JSONObject(message);
            String name = data.getString("filename");
            String csv = data.getString("text");
            if (!name.endsWith(".csv") || name.contains("/") || name.contains("\\")
                || name.length() > 150 || !csv.startsWith("\uFEFF")) {
                notice("Invalid CSV export.");
                return;
            }
            pendingCsv = csv;
            Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("text/csv")
                .putExtra(Intent.EXTRA_TITLE, name);
            startActivityForResult(create, SAVE);
        } catch (JSONException | RuntimeException ex) {
            pendingCsv = null;
            notice("Could not open the save dialog. Try exporting again.");
        }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (code == OPEN) {
            if (selecting != null) selecting.onReceiveValue(uri == null ? null : new Uri[]{uri});
            else if (uri != null) notice("Reopen Import CSV and select the file again.");
            selecting = null;
        } else if (code == SAVE) {
            String csv = pendingCsv;
            pendingCsv = null;
            if (uri == null) return;
            if (csv == null) {
                notice("Export interrupted. Open the project and export again.");
                return;
            }
            final Uri destination = uri;
            new Thread(() -> {
                try {
                    try (OutputStream out = getContentResolver().openOutputStream(destination, "wt")) {
                        if (out == null) throw new IOException();
                        out.write(csv.getBytes(StandardCharsets.UTF_8));
                    }
                    runOnUiThread(() -> notice("CSV saved."));
                } catch (IOException | RuntimeException ex) {
                    runOnUiThread(() -> notice("CSV was not saved. Choose another location."));
                }
            }, "SurveyPro CSV").start();
        }
    }

    private void notice(String text) {
        Toast.makeText(getApplicationContext(), text, Toast.LENGTH_LONG).show();
    }

    private void navigateBack() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("Boolean(window.surveyBack && window.surveyBack())", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }
    @Override public void onBackPressed() { navigateBack(); }
    @Override protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }
    @Override protected void onDestroy() {
        if (selecting != null) selecting.onReceiveValue(null);
        if (exportPort != null) exportPort.close();
        if (web != null) {
            if (web.getParent() instanceof FrameLayout) ((FrameLayout) web.getParent()).removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }
}
