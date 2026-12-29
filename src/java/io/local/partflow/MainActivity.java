package io.local.partflow;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.ImageDecoder;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import com.google.zxing.RGBLuminanceSource;
import com.google.zxing.WriterException;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://partflow.invalid";
    private static final String HOME = ORIGIN + "/index.html";
    private static final int PICK = 22, SAVE = 23, PICK_QR = 24, MAX_BACKUP = 64 * 1024 * 1024;
    private static final int MAX_LEGACY_BASE64 = ((8 * 1024 * 1024 + 2) / 3) * 4;
    private static final Map<String, String> RESPONSE_HEADERS = Map.of(
        "X-Content-Type-Options", "nosniff", "Cache-Control", "no-store", "Referrer-Policy", "no-referrer");
    private static final Map<String, String> ASSETS = Map.ofEntries(
        Map.entry("/index.html", "text/html"),
        Map.entry("/offline.html", "text/html"),
        Map.entry("/style.css", "text/css"),
        Map.entry("/tokens.css", "text/css"),
        Map.entry("/model.js", "text/javascript"),
        Map.entry("/app.js", "text/javascript"),
        Map.entry("/theme.js", "text/javascript"),
        Map.entry("/tokens.js", "text/javascript"),
        Map.entry("/nav.js", "text/javascript"),
        Map.entry("/sw.js", "text/javascript"),
        Map.entry("/manifest.webmanifest", "application/manifest+json"),
        Map.entry("/mark.svg", "image/svg+xml"),
        Map.entry("/icons/favicon.svg", "image/svg+xml"),
        Map.entry("/icons/icon.svg", "image/svg+xml"),
        Map.entry("/icons/icon-maskable.svg", "image/svg+xml"),
        Map.entry("/icons/icon-monochrome.svg", "image/svg+xml"),
        Map.entry("/icons/icon-16.png", "image/png"),
        Map.entry("/icons/icon-32.png", "image/png"),
        Map.entry("/icons/icon-48.png", "image/png"),
        Map.entry("/icons/icon-72.png", "image/png"),
        Map.entry("/icons/apple-touch-180.png", "image/png"),
        Map.entry("/icons/icon-192.png", "image/png"),
        Map.entry("/icons/icon-512.png", "image/png"),
        Map.entry("/icons/icon-1024.png", "image/png"),
        Map.entry("/icons/maskable-192.png", "image/png"),
        Map.entry("/icons/maskable-512.png", "image/png"),
        Map.entry("/icons/monochrome-512.png", "image/png"));
    private WebView web;
    private FrameLayout root;
    private ValueCallback<Uri[]> picker;
    private boolean resumed, scanRequested, scanBoost, scanDisplayActive;
    private final ExecutorService qrWorker = Executors.newSingleThreadExecutor();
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
        // Local assets are served from the APK; never let an old WebView cache mask an app update.
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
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
                    && path != null && "GET".equals(request.getMethod())) {
                    try {
                        if ("/qr.svg".equals(path) && uri.getEncodedQuery() != null && uri.getEncodedQuery().length() <= 3 * QrCode.MAX_TEXT_BYTES + 5) {
                            byte[] svg = QrCode.svg(uri.getQueryParameter("text")).getBytes(StandardCharsets.UTF_8);
                            // Content-addressed by text: safe to cache in WebView memory, avoids repeated SVG decode.
                            Map<String, String> qrHeaders = Map.of(
                                "X-Content-Type-Options", "nosniff", "Cache-Control", "public, max-age=86400, immutable",
                                "Referrer-Policy", "no-referrer");
                            return new WebResourceResponse("image/svg+xml", "UTF-8", 200, "OK", qrHeaders, new ByteArrayInputStream(svg));
                        }
                        if (ASSETS.containsKey(path)) return new WebResourceResponse(ASSETS.get(path), "UTF-8", 200, "OK",
                            RESPONSE_HEADERS, getAssets().open(path.substring(1)));
                    } catch (IOException | WriterException ignored) {}
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage message) {
                Log.e("PartFlowWeb", message.message() + " @ " + message.sourceId() + ":" + message.lineNumber());
                return true;
            }
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = callback;
                // Some document providers register JSON as plain text or as binary data.
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES,
                        new String[]{"application/json", "text/plain", "application/octet-stream"});
                try { startActivityForResult(pick, PICK); }
                catch (RuntimeException e) { picker = null; callback.onReceiveValue(null); message("无法打开系统文件选择器。"); }
                return true;
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        applyDark((getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES);
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::routeBack);
        // Drop any cached copy of the previous version's HTML/JS before loading this one.
        web.clearCache(true);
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
        if (request == PICK_QR) {
            if (uri == null) qrResult(null, null);
            else {
                Uri photo = uri;
                scanPhoto(() -> ImageDecoder.createSource(getContentResolver(), photo));
            }
        } else if (request == PICK && picker != null) {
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

    private void pickQrImage() {
        try { startActivityForResult(new Intent(MediaStore.ACTION_PICK_IMAGES).setType("image/*"), PICK_QR); }
        catch (RuntimeException e) {
            try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), PICK_QR); }
            catch (RuntimeException unavailable) { qrResult(null, "无法打开系统照片选择器。"); }
        }
    }

    private interface PhotoSource { ImageDecoder.Source open(); }

    private void scanPhoto(PhotoSource source) {
        qrWorker.execute(() -> {
            String text = null, error = null;
            try {
                ImageDecoder.Source photo = source.open();
                int[] originalSize = {0};
                text = scanAtSize(photo, 1200, originalSize);
                if (text == null && originalSize[0] > 1200) text = scanAtSize(photo, 2800, originalSize);
                if (text == null) error = "没有识别到二维码。可换一张清晰照片，也可直接输入或编辑二维码原文。";
            } catch (QrCode.Invalid e) { error = e.getMessage(); }
            catch (IOException | RuntimeException e) { error = "无法读取这张照片，请换一张再试。"; }
            qrResult(text, error);
        });
    }

    private static String scanAtSize(ImageDecoder.Source source, int maxSide, int[] originalSize) throws IOException, QrCode.Invalid {
        var bitmap = ImageDecoder.decodeBitmap(source, (decoder, info, ignored) -> {
            int w = info.getSize().getWidth(), h = info.getSize().getHeight();
            int longest = originalSize[0] = Math.max(w, h);
            decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
            if (longest > maxSide) {
                double scale = (double) maxSide / longest;
                decoder.setTargetSize(Math.max(1, (int) Math.round(w * scale)), Math.max(1, (int) Math.round(h * scale)));
            }
        });
        int w = bitmap.getWidth(), h = bitmap.getHeight();
        int[] pixels = new int[w * h];
        try { bitmap.getPixels(pixels, 0, w, 0, 0, w, h); }
        finally { bitmap.recycle(); }
        // QR PNGs sometimes use transparent white space, which getPixels may report as black.
        for (int i = 0; i < pixels.length; i++) if ((pixels[i] >>> 24) == 0) pixels[i] = Color.WHITE;
        return QrCode.recognize(new RGBLuminanceSource(w, h, pixels));
    }

    private void qrResult(String text, String error) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript("window.partFlowQrResult?.(" + (text == null ? "null" : JSONObject.quote(text))
                + "," + (error == null ? "null" : JSONObject.quote(error)) + ")", null);
        });
    }

    private void message(String text) {
        if (web != null) web.evaluateJavascript("window.partFlowNativeMessage?.(" + JSONObject.quote(text) + ")", null);
    }

    private void applyDark(boolean dark) { applyDark(dark, dark ? "#0A0E07" : "#F3F7EE"); }

    private void applyDark(boolean dark, String background) {
        String fallback = dark ? "#0A0E07" : "#F3F7EE";
        int color;
        try {
            color = Color.parseColor(background != null && background.matches("#[0-9A-Fa-f]{6}") ? background : fallback);
        } catch (IllegalArgumentException e) {
            color = Color.parseColor(fallback);
        }
        root.setBackgroundColor(color);
        web.setBackgroundColor(color);
        var controller = getWindow().getInsetsController();
        int appearance = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        if (controller != null) controller.setSystemBarsAppearance(dark ? 0 : appearance, appearance);
    }

    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        updateScanDisplay();
    }

    @Override protected void onPause() {
        resumed = false;
        updateScanDisplay();
        super.onPause();
    }

    private void updateScanDisplay() {
        boolean active = resumed && scanRequested;
        var window = getWindow();
        var attr = window.getAttributes();
        // Override this window only. NONE follows the current system policy, including adaptive brightness.
        float brightness = active && scanBoost ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_FULL
            : WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
        if (attr.screenBrightness != brightness) { attr.screenBrightness = brightness; window.setAttributes(attr); }
        if (active == scanDisplayActive) return;
        scanDisplayActive = active;
        if (active) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        var controller = window.getInsetsController();
        if (controller != null) {
            if (active) {
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsets.Type.systemBars());
            } else {
                controller.show(WindowInsets.Type.systemBars());
            }
        }
    }

    @Override protected void onDestroy() {
        qrWorker.shutdownNow();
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

        @JavascriptInterface public void pickQrImage() { runOnUiThread(() -> { if (web != null) MainActivity.this.pickQrImage(); }); }
        @JavascriptInterface public void recognizeSavedQr(String base64) {
            runOnUiThread(() -> {
                if (web == null) return;
                if (base64 == null || base64.isEmpty() || base64.length() > MAX_LEGACY_BASE64) {
                    qrResult(null, "已存原图无法读取，原图未更改。"); return;
                }
                scanPhoto(() -> ImageDecoder.createSource(ByteBuffer.wrap(Base64.decode(base64, Base64.DEFAULT))));
            });
        }

        @JavascriptInterface public void setDark(boolean dark, String background) { runOnUiThread(() -> { if (web != null) applyDark(dark, background); }); }
        @JavascriptInterface public void scanMode(boolean on, boolean brighten) {
            runOnUiThread(() -> {
                if (web == null) return;
                scanRequested = on;
                scanBoost = brighten;
                updateScanDisplay();
            });
        }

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
