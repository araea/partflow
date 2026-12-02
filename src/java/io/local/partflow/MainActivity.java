package io.local.partflow;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Map;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://partflow.invalid";
    private static final String HOME = ORIGIN + "/index.html";
    private static final int PICK = 22, SAVE = 23, MAX_BACKUP = 64 * 1024 * 1024;
    private static final Map<String, String> ASSETS = Map.of(
        "/index.html", "text/html", "/style.css", "text/css", "/model.js", "text/javascript",
        "/app.js", "text/javascript", "/mark.svg", "image/svg+xml");
    private WebView web;
    private FrameLayout root;
    private ValueCallback<Uri[]> picker;
    private final LocalBridge bridge = new LocalBridge();

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setDecorFitsSystemWindows(false);
        getWindow().setStatusBarContrastEnforced(false);
        getWindow().setNavigationBarContrastEnforced(false);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        root = new FrameLayout(this);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            Insets ime = insets.getInsets(WindowInsets.Type.ime());
            root.setPadding(bars.left, bars.top, bars.right, Math.max(ime.bottom, bars.bottom));
            return WindowInsets.CONSUMED;
        });
        web = new WebView(this);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true); // For files explicitly selected in the system picker.
        s.setGeolocationEnabled(false);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setAlgorithmicDarkeningAllowed(false);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        web.addJavascriptInterface(bridge, "PartFlowAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String path = uri.getPath();
                if ("https".equals(uri.getScheme()) && "partflow.invalid".equals(uri.getEncodedAuthority())
                    && path != null && ASSETS.containsKey(path) && "GET".equals(request.getMethod())) {
                    try {
                        return new WebResourceResponse(ASSETS.get(path), "UTF-8", 200, "OK",
                            Map.of("X-Content-Type-Options", "nosniff"), getAssets().open(path.substring(1)));
                    } catch (IOException ignored) {}
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = callback;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                String[] supported = params.getAcceptTypes();
                boolean images = false;
                if (supported != null) for (String type : supported) if (type != null && type.contains("image/")) images = true;
                if (images) {
                    pick.setType("image/*").putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/png", "image/jpeg", "image/webp"});
                } else {
                    // Some document providers register JSON as plain text or as binary data.
                    pick.setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES,
                        new String[]{"application/json", "text/plain", "application/octet-stream"});
                }
                try { startActivityForResult(pick, PICK); }
                catch (RuntimeException e) { picker = null; callback.onReceiveValue(null); message("无法打开系统文件选择器。"); }
                return true;
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        applyDark((getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES);
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::routeBack);
        web.loadUrl(HOME);
    }

    @Override public void onBackPressed() { routeBack(); }

    private void routeBack() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("typeof partFlowBack === 'function' && partFlowBack()", result -> {
            if (!"true".equals(result) && !isFinishing()) finish();
        });
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (request == PICK && picker != null) {
            ValueCallback<Uri[]> callback = picker; picker = null;
            callback.onReceiveValue(uri == null ? null : new Uri[]{uri});
        } else if (request == SAVE) {
            File file = bridge.takePending();
            if (file == null) return;
            if (uri == null) { file.delete(); message("已取消导出。"); return; }
            Uri dest = uri;
            new Thread(() -> {
                boolean done = false;
                try (FileInputStream in = new FileInputStream(file);
                     OutputStream out = getContentResolver().openOutputStream(dest, "wt")) {
                    if (out == null) throw new IOException("null output");
                    byte[] buf = new byte[65536];
                    int read;
                    while ((read = in.read(buf)) >= 0) out.write(buf, 0, read);
                    out.flush();
                    done = true;
                } catch (Exception e) { done = false; }
                finally { file.delete(); }
                String status = done ? "料号库备份已保存。" : "备份保存失败，请重新导出。";
                runOnUiThread(() -> message(status));
            }, "partflow-export").start();
        }
    }

    private void message(String text) {
        if (web != null) web.evaluateJavascript("window.partFlowNativeMessage?.(" + JSONObject.quote(text) + ")", null);
    }

    private void applyDark(boolean dark) {
        int background = Color.parseColor(dark ? "#141710" : "#F5F6EE");
        root.setBackgroundColor(background);
        web.setBackgroundColor(background);
        var controller = getWindow().getInsetsController();
        int appearance = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        if (controller != null) controller.setSystemBarsAppearance(dark ? 0 : appearance, appearance);
    }

    private void applyScan(boolean on, boolean brighten) {
        var window = getWindow();
        if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        var attr = window.getAttributes();
        float brightness = on && brighten ? 1f : -1f;
        if (attr.screenBrightness != brightness) { attr.screenBrightness = brightness; window.setAttributes(attr); }
        var controller = window.getInsetsController();
        if (controller != null) {
            controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            if (on) controller.hide(WindowInsets.Type.systemBars()); else controller.show(WindowInsets.Type.systemBars());
        }
    }

    @Override protected void onDestroy() {
        bridge.cleanup();
        if (picker != null) { picker.onReceiveValue(null); picker = null; }
        if (web != null) {
            root.removeView(web);
            web.removeJavascriptInterface("PartFlowAndroid");
            web.destroy(); web = null;
        }
        super.onDestroy();
    }

    public final class LocalBridge {
        private File temp;
        private FileOutputStream stream;
        private File pending;
        private int backupSize;

        @JavascriptInterface public void copy(String value) {
            if (value == null || value.length() > 60000) return;
            runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("顺码", value)));
        }

        @JavascriptInterface public String paste() {
            try {
                var clipboard = getSystemService(ClipboardManager.class);
                ClipData data = clipboard.getPrimaryClip();
                if (data == null || data.getItemCount() == 0) return "";
                // Do not resolve clipboard content URIs.
                CharSequence text = data.getItemAt(0).getText();
                return text == null ? "" : text.toString();
            } catch (RuntimeException e) { return ""; }
        }

        @JavascriptInterface public void setDark(boolean dark) { runOnUiThread(() -> { if (web != null) applyDark(dark); }); }
        @JavascriptInterface public void scanMode(boolean on, boolean brighten) { runOnUiThread(() -> applyScan(on, brighten)); }

        @JavascriptInterface public synchronized boolean backupBegin() {
            if (temp != null || pending != null) return false;
            try {
                temp = File.createTempFile("partflow-", ".json", getCacheDir());
                stream = new FileOutputStream(temp); backupSize = 0; return true;
            } catch (IOException e) { backupAbort(); return false; }
        }
        @JavascriptInterface public synchronized boolean backupAppend(String text) {
            if (stream == null || text == null || text.length() > 131072) return false;
            byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
            if (bytes.length > MAX_BACKUP - backupSize) return false;
            try { stream.write(bytes); backupSize += bytes.length; return true; }
            catch (IOException e) { return false; }
        }
        @JavascriptInterface public synchronized boolean backupFinish(String suggestedName) {
            if (stream == null || pending != null) return false;
            try { stream.close(); } catch (IOException e) { return false; }
            stream = null; pending = temp; temp = null;
            String name = suggestedName != null && suggestedName.matches("partflow-[0-9-]{10}\\.json") ? suggestedName : "partflow-backup.json";
            runOnUiThread(() -> {
                Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(create, SAVE); }
                catch (RuntimeException e) {
                    File file = takePending(); if (file != null) file.delete();
                    message("无法打开系统保存窗口。");
                }
            });
            return true;
        }
        @JavascriptInterface public synchronized void backupAbort() {
            if (stream != null) { try { stream.close(); } catch (IOException ignored) {} stream = null; }
            if (temp != null) { temp.delete(); temp = null; }
        }
        synchronized File takePending() { File file = pending; pending = null; return file; }
        synchronized void cleanup() {
            backupAbort();
            File file = takePending(); if (file != null) file.delete();
        }
    }
}
