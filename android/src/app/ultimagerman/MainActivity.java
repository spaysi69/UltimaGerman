package app.ultimagerman;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONObject;

/** Shows the course, which lies in assets/www, and lends it the phone's microphone, voice, files and back button. */
public class MainActivity extends Activity {
    /** Reserved by Google for content inside an app, so no real website can ever live here. */
    private static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
    private static final int MIC = 1, SAVE = 2, OPEN = 3, OLDEST_WEBVIEW = 123;
    private static final Map<String, String> TYPES = new HashMap<>();
    static {
        String[] t = {"html", "text/html", "js", "text/javascript", "mjs", "text/javascript", "css", "text/css", "json", "application/json",
            "wasm", "application/wasm", "mp3", "audio/mpeg", "jpg", "image/jpeg", "png", "image/png", "webp", "image/webp", "svg", "image/svg+xml",
            "woff2", "font/woff2", "txt", "text/plain", "webmanifest", "application/manifest+json"};
        for (int i = 0; i < t.length; i += 2) TYPES.put(t[i], t[i + 1]);
    }

    private final Handler ui = new Handler(Looper.getMainLooper());
    private final Runnable sleep = () -> getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    private FrameLayout root;
    private View foot;
    private WebView web;
    private Runnable micYes, micNo;
    private ValueCallback<Uri[]> picked;
    private String toSave;
    private SpeechRecognizer ear;
    private boolean listening;
    private long earStart;
    private TextToSpeech voice;
    private int voiceState = -1; // -1 not started, 0 starting, 1 ready, 2 no German voice

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        root = new FrameLayout(this);
        foot = new View(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        root.addView(foot, new FrameLayout.LayoutParams(-1, 0, Gravity.BOTTOM));
        int bg = getColor(R.color.bg);
        root.setBackgroundColor(bg);
        web.setBackgroundColor(bg);
        setContentView(root);
        fitBars();
        setUpWeb();
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
        if (saved == null || web.restoreState(saved) == null) web.loadUrl(HOME);
        checkWebView();
    }

    /** The page stays clear of the status bar, the navigation bar, the camera cut-out and the keyboard. */
    private void fitBars() {
        if (Build.VERSION.SDK_INT < 30) return; // older versions do this by themselves
        getWindow().setDecorFitsSystemWindows(false);
        root.setOnApplyWindowInsetsListener((v, in) -> {
            Insets bars = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            int keyboard = in.getInsets(WindowInsets.Type.ime()).bottom;
            FrameLayout.LayoutParams w = (FrameLayout.LayoutParams) web.getLayoutParams(), f = (FrameLayout.LayoutParams) foot.getLayoutParams();
            w.setMargins(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard));
            f.height = bars.bottom;
            web.setLayoutParams(w);
            foot.setLayoutParams(f);
            return WindowInsets.CONSUMED;
        });
    }

    private void setUpWeb() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "UG");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return HOST.equals(r.getUrl().getHost()) ? asset(r.getUrl()) : null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (HOST.equals(r.getUrl().getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                } catch (ActivityNotFoundException e) {
                    tell("toast", "No app on this phone can open this link.");
                }
                return true;
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                root.removeView(web); // the system took the memory back: start again, the progress is saved
                web.destroy();
                web = null;
                recreate();
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) {
                boolean mic = false;
                for (String x : r.getResources()) mic |= PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x);
                if (!mic || !HOST.equals(r.getOrigin().getHost())) {
                    r.deny();
                    return;
                }
                withMic(() -> r.grant(new String[] {PermissionRequest.RESOURCE_AUDIO_CAPTURE}), r::deny);
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picked != null) picked.onReceiveValue(null);
                picked = cb;
                try { // "*/*", because many file apps don't know the type of a backup
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OPEN);
                } catch (ActivityNotFoundException e) {
                    picked = null;
                    return false;
                }
                return true;
            }
        });
    }

    private WebResourceResponse asset(Uri u) {
        String p = u.getPath() == null || u.getPath().equals("/") ? "/index.html" : u.getPath();
        String type = TYPES.get(p.substring(p.lastIndexOf('.') + 1));
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", "no-cache");
        try {
            boolean text = type != null && (type.startsWith("text/") || type.endsWith("json") || type.endsWith("xml"));
            return new WebResourceResponse(type == null ? "application/octet-stream" : type, text ? "utf-8" : null, 200, "OK", h, getAssets().open("www" + p));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
        }
    }

    /** The course needs a WebView from 2024 or later. Phones update it through the Play Store. */
    private void checkWebView() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        if (p == null || p.versionName == null) return;
        int v;
        try {
            v = Integer.parseInt(p.versionName.split("\\.")[0]);
        } catch (NumberFormatException e) {
            return;
        }
        if (v >= OLDEST_WEBVIEW) return;
        new AlertDialog.Builder(this).setTitle("One update is needed")
            .setMessage("The course needs a newer version of “" + p.applicationInfo.loadLabel(getPackageManager()) + "”, a part of Android. Update it in the Play Store, then open UltimaGerman again.")
            .setPositiveButton("Open the Play Store", (d, w) -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + p.packageName)));
                } catch (ActivityNotFoundException e) {
                    d.dismiss();
                }
            }).setNegativeButton("Later", null).show();
    }

    /** Sends an event to the page: addEventListener('ug:native', e => e.detail.k, e.detail.v). */
    private void tell(String k, Object v) {
        ui.post(() -> {
            if (web == null) return;
            try {
                web.evaluateJavascript("dispatchEvent(new CustomEvent('ug:native',{detail:" + new JSONObject().put("k", k).put("v", v) + "}))", null);
            } catch (org.json.JSONException e) {
                throw new IllegalStateException(e);
            }
        });
    }

    private boolean isDark() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    private void withMic(Runnable yes, Runnable no) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            yes.run();
            return;
        }
        if (micNo != null) micNo.run();
        micYes = yes;
        micNo = no;
        requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, MIC);
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] got) {
        if (code != MIC) return;
        Runnable r = got.length > 0 && got[0] == PackageManager.PERMISSION_GRANTED ? micYes : micNo;
        micYes = micNo = null;
        if (r != null) r.run();
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        Uri u = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == OPEN && picked != null) {
            picked.onReceiveValue(u == null ? null : new Uri[] {u});
            picked = null;
        }
        if (code == SAVE && u != null && toSave != null) {
            try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) {
                o.write(toSave.getBytes(StandardCharsets.UTF_8));
                tell("toast", "Saved.");
            } catch (IOException e) {
                tell("toast", "The file couldn’t be saved. Choose another folder.");
            }
        }
        if (code == SAVE) toSave = null;
    }

    /** The page may use the back button first, to close a window. Then it goes back one page, and from the first page out of the app. */
    private void back() {
        web.evaluateJavascript("!!(window.ugBack&&window.ugBack())", r -> {
            if ("true".equals(r)) return;
            if (web.canGoBack()) web.goBack();
            else moveTaskToBack(true);
        });
    }

    @Override public void onBackPressed() { // Android 12 and older
        back();
    }

    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        tell("dark", isDark());
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
        hush();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override protected void onDestroy() {
        ui.removeCallbacksAndMessages(null);
        if (ear != null) ear.destroy();
        if (voice != null) voice.shutdown();
        if (web != null) web.destroy();
        super.onDestroy();
    }

    // Speech to text with the recogniser of the phone. It stops after every pause, so it is started again until the learner stops it.
    private void listen() {
        if (ear == null) {
            ear = SpeechRecognizer.createSpeechRecognizer(this);
            ear.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle b) { tell("ear", "on"); }
                @Override public void onPartialResults(Bundle b) { send("part", b); }
                @Override public void onResults(Bundle b) {
                    send("text", b);
                    again();
                }
                @Override public void onError(int e) {
                    boolean pause = e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT;
                    if (pause && System.currentTimeMillis() - earStart > 500) {
                        again();
                        return;
                    }
                    listening = false;
                    tell("ear", "off");
                }
                private void send(String k, Bundle b) {
                    ArrayList<String> t = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (t != null && !t.isEmpty() && !t.get(0).isEmpty()) tell(k, t.get(0));
                }
                private void again() {
                    if (listening) ui.postDelayed(MainActivity.this::startEar, 60);
                    else tell("ear", "off");
                }
                @Override public void onBeginningOfSpeech() { }
                @Override public void onRmsChanged(float v) { }
                @Override public void onBufferReceived(byte[] b) { }
                @Override public void onEndOfSpeech() { }
                @Override public void onEvent(int t, Bundle b) { }
            });
        }
        listening = true;
        startEar();
    }

    private void startEar() {
        if (!listening) return;
        earStart = System.currentTimeMillis();
        ear.startListening(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "de-AT")
            .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true));
    }

    private void hush() {
        if (listening) {
            listening = false;
            ear.stopListening();
        }
        if (voice != null) voice.stop();
    }

    // Reads a text without a recording aloud, with the German voice of the phone.
    private void say(String text, float rate, String id) {
        if (voiceState < 1) {
            if (voiceState == 0) return;
            voiceState = 0;
            voice = new TextToSpeech(getApplicationContext(), st -> ui.post(() -> {
                int l = st == TextToSpeech.SUCCESS ? voice.setLanguage(new Locale("de", "AT")) : TextToSpeech.LANG_NOT_SUPPORTED;
                if (l < 0 && st == TextToSpeech.SUCCESS) l = voice.setLanguage(Locale.GERMANY);
                voiceState = l < 0 ? 2 : 1;
                voice.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String u) { }
                    @Override public void onDone(String u) { tell("said", u); }
                    @Override public void onError(String u) { tell("mute", u); }
                });
                say(text, rate, id);
            }));
            return;
        }
        voice.stop();
        voice.setSpeechRate(rate);
        int max = Math.min(text.length(), TextToSpeech.getMaxSpeechInputLength() - 1);
        if (voiceState == 2 || voice.speak(text.substring(0, max), TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) tell("mute", id);
    }

    /** What the page can ask the phone for. Only pages from inside the app are ever shown here. */
    private final class Bridge {
        @JavascriptInterface public boolean dark() { return isDark(); }
        @JavascriptInterface public boolean canListen() { return SpeechRecognizer.isRecognitionAvailable(MainActivity.this); }
        @JavascriptInterface public void listen() { ui.post(() -> withMic(MainActivity.this::listen, () -> tell("ear", "off"))); }
        @JavascriptInterface public void hush() { ui.post(MainActivity.this::hush); }
        @JavascriptInterface public void speak(String text, float rate, String id) { ui.post(() -> say(text, rate, id)); }

        /** Colours behind the status bar and the navigation bar, taken from the page. */
        @JavascriptInterface public void bars(String top, String bottom, boolean dark) {
            int t = Color.parseColor(top), b = Color.parseColor(bottom);
            ui.post(() -> {
                root.setBackgroundColor(t);
                foot.setBackgroundColor(b);
                if (web != null) web.setBackgroundColor(t);
                if (Build.VERSION.SDK_INT >= 30) {
                    int m = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    getWindow().getInsetsController().setSystemBarsAppearance(dark ? 0 : m, m);
                } else {
                    getWindow().setStatusBarColor(t);
                    getWindow().setNavigationBarColor(b);
                    getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                }
            });
        }

        /** The screen stays on for two minutes after the last sign of work. */
        @JavascriptInterface public void awake() {
            ui.post(() -> {
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                ui.removeCallbacks(sleep);
                ui.postDelayed(sleep, 120_000);
            });
        }

        @JavascriptInterface public void save(String name, String text) {
            ui.post(() -> {
                toSave = text;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), SAVE);
                } catch (ActivityNotFoundException e) {
                    toSave = null;
                    tell("toast", "This phone has no app for files.");
                }
            });
        }

        @JavascriptInterface public void share(String text) {
            ui.post(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
        }
    }
}
