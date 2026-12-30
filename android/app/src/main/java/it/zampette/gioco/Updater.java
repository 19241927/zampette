package it.zampette.gioco;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Log;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.json.JSONObject;

/**
 * Tiene il gioco aggiornato con l'ultima release su GitHub.
 * Se è cambiato solo il gioco lo scarica in silenzio; se è cambiata la parte Android
 * serve un nuovo APK, che il sistema installa con il consenso del giocatore.
 */
class Updater {
    private static final String RELEASES = "https://github.com/" + BuildConfig.REPO + "/releases/";
    private static final String LATEST = RELEASES + "latest/download/update.json";
    private static final long CHECK_EVERY = 10 * 60 * 1000;
    private static final String ACTION = BuildConfig.APPLICATION_ID + ".INSTALL";

    private final Activity activity;
    private final Runnable onGameReady;
    private final File games;
    private String waitingForPermission;
    private long lastCheck = -CHECK_EVERY;
    private volatile boolean busy;
    private int askedFor;

    private final BroadcastReceiver result = new BroadcastReceiver() {
        @SuppressWarnings("deprecation")
        @Override public void onReceive(Context context, Intent intent) {
            int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
                if (confirm != null) activity.startActivity(confirm);
            } else if (status != PackageInstaller.STATUS_SUCCESS && status != PackageInstaller.STATUS_FAILURE_ABORTED) {
                Log.w("Updater", "Installazione fallita: " + intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
                toast("Aggiornamento non riuscito");
            }
        }
    };

    Updater(Activity activity, Runnable onGameReady) {
        this.activity = activity;
        this.onGameReady = onGameReady;
        games = new File(activity.getFilesDir(), "games");
        IntentFilter filter = new IntentFilter(ACTION);
        if (Build.VERSION.SDK_INT >= 33) activity.registerReceiver(result, filter, Context.RECEIVER_NOT_EXPORTED);
        else activity.registerReceiver(result, filter);
    }

    void close() { activity.unregisterReceiver(result); }

    /** Il gioco più recente: quello scaricato oppure quello dentro l'APK. */
    String gameUrl() {
        int build = currentBuild();
        return build > BuildConfig.VERSION_CODE
            ? Uri.fromFile(new File(games, build + "/index.html")).toString()
            : "file:///android_asset/index.html";
    }

    private int currentBuild() {
        int best = BuildConfig.VERSION_CODE;
        String[] names = games.list();
        if (names != null) for (String n : names) if (n.matches("\\d{1,9}")) best = Math.max(best, Integer.parseInt(n));
        return best;
    }

    private void check() {
        long now = SystemClock.elapsedRealtime();
        if (BuildConfig.REPO.isEmpty() || busy || now - lastCheck < CHECK_EVERY) return;
        lastCheck = now;
        busy = true;
        new Thread(() -> {
            try {
                JSONObject latest = new JSONObject(new String(fetch(LATEST), StandardCharsets.UTF_8));
                int build = latest.getInt("build"), current = currentBuild();
                if (build <= current) Log.i("Updater", "Già aggiornato: build " + current);
                else if (latest.getString("shell").equals(BuildConfig.SHELL)) {
                    downloadGame(build, latest.getString("sha256"));
                    Log.i("Updater", "Gioco aggiornato: build " + build);
                    ui(onGameReady);
                } else {
                    Log.i("Updater", "Serve un nuovo APK: build " + build);
                    ui(() -> { if (askedFor != build) { askedFor = build; ask("v" + build); } });
                }
            } catch (Exception e) {
                Log.i("Updater", "Controllo aggiornamenti saltato", e); // senza rete si gioca lo stesso
            } finally {
                busy = false;
            }
        }).start();
    }

    /** Scarica, controlla ed estrae in una cartella provvisoria: diventa valida solo se completa. */
    private void downloadGame(int build, String sha256) throws Exception {
        byte[] zip = fetch(RELEASES + "download/v" + build + "/game.zip");
        StringBuilder hash = new StringBuilder();
        for (byte b : MessageDigest.getInstance("SHA-256").digest(zip)) hash.append(String.format("%02x", b));
        if (!hash.toString().equals(sha256)) throw new IOException("Download incompleto");
        int current = currentBuild();
        File tmp = new File(games, "tmp");
        delete(tmp);
        try (ZipInputStream in = new ZipInputStream(new ByteArrayInputStream(zip))) {
            for (ZipEntry e; (e = in.getNextEntry()) != null; ) {
                File f = new File(tmp, e.getName());
                if (!f.getCanonicalPath().startsWith(tmp.getCanonicalPath() + File.separator)) throw new IOException("Zip non valido");
                if (e.isDirectory()) continue;
                f.getParentFile().mkdirs();
                try (OutputStream out = new FileOutputStream(f)) { copy(in, out); }
            }
        }
        if (!new File(tmp, "index.html").exists() || !tmp.renameTo(new File(games, String.valueOf(build))))
            throw new IOException("Aggiornamento non valido");
        // Resta solo la versione nuova e quella che potrebbe essere aperta adesso.
        for (File f : games.listFiles())
            if (!f.getName().equals(String.valueOf(build)) && !f.getName().equals(String.valueOf(current))) delete(f);
    }

    private static void delete(File f) {
        File[] children = f.listFiles();
        if (children != null) for (File c : children) delete(c);
        f.delete();
    }

    private static byte[] fetch(String url) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (InputStream in = open(url)) { copy(in, out); }
        return out.toByteArray();
    }

    private void ask(String tag) {
        new AlertDialog.Builder(activity)
            .setTitle("Nuova versione disponibile")
            .setMessage("Vuoi aggiornare Zampette? Il tuo cane resta con te.")
            .setPositiveButton("Aggiorna", (d, w) -> install(tag))
            .setNegativeButton("Più tardi", null)
            .show();
    }

    private void install(String tag) {
        if (!activity.getPackageManager().canRequestPackageInstalls()) {
            waitingForPermission = tag;
            toast("Consenti a Zampette di installare app, poi torna indietro");
            activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + activity.getPackageName())));
            return;
        }
        toast("Scarico l'aggiornamento…");
        new Thread(() -> {
            try { download(tag); } catch (Exception e) {
                Log.w("Updater", "Download fallito", e);
                ui(() -> toast("Download non riuscito, riprova più tardi"));
            }
        }).start();
    }

    /** All'avvio e a ogni ritorno nell'app: controlla, e riprende un'installazione in attesa. */
    void resume() {
        check();
        String tag = waitingForPermission;
        waitingForPermission = null;
        if (tag != null && activity.getPackageManager().canRequestPackageInstalls()) install(tag);
    }

    private void download(String tag) throws IOException {
        PackageInstaller installer = activity.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params =
            new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(activity.getPackageName());
        // Da Android 12, dove il sistema lo permette, evita la seconda conferma.
        if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = installer.createSession(params);
        try (PackageInstaller.Session session = installer.openSession(id)) {
            try (InputStream in = open(RELEASES + "download/" + tag + "/zampette.apk"); OutputStream out = session.openWrite("apk", 0, -1)) {
                copy(in, out);
                session.fsync(out);
            }
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            Intent intent = new Intent(ACTION).setPackage(activity.getPackageName());
            session.commit(PendingIntent.getBroadcast(activity, id, intent, flags).getIntentSender());
        } catch (IOException | RuntimeException e) {
            try { installer.abandonSession(id); } catch (RuntimeException ignored) { /* già chiusa */ }
            throw e;
        }
    }

    private static InputStream open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(20000);
        c.setRequestProperty("User-Agent", "Zampette");
        if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
        return c.getInputStream();
    }

    private static void copy(InputStream in, OutputStream out) throws IOException {
        byte[] buffer = new byte[65536];
        for (int n; (n = in.read(buffer)) > 0; ) out.write(buffer, 0, n);
    }

    private void ui(Runnable r) {
        activity.runOnUiThread(() -> { if (!activity.isFinishing() && !activity.isDestroyed()) r.run(); });
    }

    private void toast(String text) { Toast.makeText(activity, text, Toast.LENGTH_LONG).show(); }
}
