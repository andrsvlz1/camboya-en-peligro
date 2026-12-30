package co.camboya.juego;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Ventana al servidor de Camboya en peligro: no lleva el juego adentro. Si el servidor cambia de dirección, se escribe
 *  (o se comparte el enlace de una sala desde WhatsApp hacia la aplicación) y queda guardada. */
public class Principal extends Activity {
    private static final Pattern ENLACE = Pattern.compile("https?://[A-Za-z0-9.-]+(:\\d+)?(/[^\\s]*)?");
    /** Sin cifrar solo dentro de la red de la casa */
    private static final Pattern LOCAL = Pattern.compile("(192\\.168|10\\.\\d{1,3}|172\\.(1[6-9]|2\\d|3[01]))\\.\\d{1,3}\\.\\d{1,3}");
    private FrameLayout raiz;
    private WebView web;
    private View aviso;
    private SharedPreferences datos;
    private boolean fallo;
    private long atras;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        datos = getSharedPreferences("juego", MODE_PRIVATE);
        if (!getString(R.string.servidor).equals(datos.getString("deFabrica", ""))) datos.edit().putString("deFabrica", getString(R.string.servidor)).remove("servidor").apply();
        raiz = new FrameLayout(this); raiz.setBackgroundColor(Color.BLACK); setContentView(raiz);
        String sala = compartido(getIntent());
        abrir(sala != null ? sala : servidor());
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); String s = compartido(i); if (s != null) abrir(s); }

    private String servidor() { return datos.getString("servidor", getString(R.string.servidor)); }

    /** Enlace recibido con "Compartir": guarda el servidor y devuelve el enlace completo (con su sala) */
    private String compartido(Intent i) {
        if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return null;
        String t = i.getStringExtra(Intent.EXTRA_TEXT); return t == null ? null : guarda(t);
    }
    private String guarda(String t) {
        t = t.trim(); if (!t.isEmpty() && !t.contains("://")) t = (LOCAL.matcher(t.split("[:/]")[0]).matches() ? "http://" : "https://") + t;
        Matcher m = ENLACE.matcher(t); if (!m.find()) return null;
        Uri u = Uri.parse(m.group()); if (u.getHost() == null) return null;
        boolean segura = "https".equals(u.getScheme()); if (!segura && !LOCAL.matcher(u.getHost()).matches()) return null;
        String base = (segura ? "https://" : "http://") + u.getEncodedAuthority() + "/"; datos.edit().putString("servidor", base).apply();
        String sala = u.getQueryParameter("salon"); return sala != null && sala.matches("[A-Za-z0-9]{5}") ? base + "?salon=" + sala : base;
    }

    private void abrir(String url) {
        fallo = false; if (aviso != null) { raiz.removeView(aviso); aviso = null; }
        if (web == null) { web = nueva(); raiz.addView(web, 0, new FrameLayout.LayoutParams(-1, -1)); }
        web.setVisibility(View.VISIBLE); web.loadUrl(url); inmersivo();
    }

    private WebView nueva() {
        WebView w = new WebView(this); w.setBackgroundColor(Color.BLACK); w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        w.setVerticalScrollBarEnabled(false); w.setHorizontalScrollBarEnabled(false); w.setLongClickable(false); w.setOnLongClickListener(v -> true); w.setHapticFeedbackEnabled(false);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUseWideViewPort(true); s.setLoadWithOverviewMode(true); s.setSupportZoom(false); s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " CamboyaApp/1.0");
        w.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        w.addJavascriptInterface(new Puente(), "CamboyaApp");
        w.setWebChromeClient(new WebChromeClient());
        w.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl(), base = Uri.parse(servidor());
                if (u.getHost() != null && u.getHost().equals(base.getHost())) return false;
                if ("https".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* sin navegador */ }
                return true;
            }
            @Override public void onPageFinished(WebView v, String url) {
                if (!fallo) v.evaluateJavascript("navigator.share=navigator.share||function(d){CamboyaApp.compartir([d.text,d.url].filter(Boolean).join(' '));return Promise.resolve()}", null);
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) mostrar(); }
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) { if (r.isForMainFrame()) mostrar(); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { quitar(); mostrar(); return true; }
        });
        return w;
    }
    private void quitar() { if (web != null) { raiz.removeView(web); web.destroy(); web = null; } }

    public class Puente {
        @JavascriptInterface public void compartir(String t) {
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t == null ? "" : t.substring(0, Math.min(500, t.length())));
            runOnUiThread(() -> startActivity(Intent.createChooser(i, "Invitar a la sala")));
        }
    }

    /** Sin conexión con el servidor: reintentar o cambiar la dirección */
    private void mostrar() {
        fallo = true; if (web != null) web.setVisibility(View.INVISIBLE); if (aviso != null) return;
        float d = getResources().getDisplayMetrics().density; int p = (int) (20 * d);
        LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER); l.setPadding(3 * p, p, 3 * p, p); l.setBackgroundColor(Color.rgb(14, 17, 13));
        TextView t = new TextView(this); t.setText("El servidor no responde"); t.setTextSize(24); t.setTextColor(Color.WHITE); t.setGravity(Gravity.CENTER); l.addView(t);
        TextView q = new TextView(this); q.setText("Revisa que estés en el mismo wifi y que el computador esté encendido. Si la dirección cambió, escríbela aquí."); q.setTextSize(15); q.setTextColor(Color.LTGRAY); q.setGravity(Gravity.CENTER); q.setPadding(0, p / 2, 0, p / 2); l.addView(q);
        EditText c = new EditText(this); c.setSingleLine(true); c.setTextColor(Color.WHITE); c.setText(servidor()); c.setSelectAllOnFocus(true); c.setInputType(EditorInfo.TYPE_CLASS_TEXT | EditorInfo.TYPE_TEXT_VARIATION_URI); c.setImeOptions(EditorInfo.IME_ACTION_GO | EditorInfo.IME_FLAG_NO_EXTRACT_UI); l.addView(c, new LinearLayout.LayoutParams(-1, -2));
        Button b = new Button(this); b.setText("Conectar"); l.addView(b);
        View.OnClickListener ir = v -> { String u = guarda(c.getText().toString()); if (u == null) Toast.makeText(this, "Ese enlace no sirve. Copia el enlace completo del juego", Toast.LENGTH_LONG).show(); else abrir(u); };
        b.setOnClickListener(ir); c.setOnEditorActionListener((v, a, e) -> { ir.onClick(v); return true; });
        aviso = l; raiz.addView(l, new FrameLayout.LayoutParams(-1, -1)); b.requestFocus();
    }

    private void inmersivo() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false); WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) inmersivo(); }
    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); inmersivo(); }
    @Override protected void onDestroy() { quitar(); super.onDestroy(); }
    @Override public void onBackPressed() {
        long n = System.currentTimeMillis(); if (n - atras < 2500) { finish(); return; }
        atras = n; Toast.makeText(this, "Toca atrás otra vez para salir", Toast.LENGTH_SHORT).show();
    }
}
