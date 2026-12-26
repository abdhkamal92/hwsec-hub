package io.github.abdhkamal92.hwsechub;

import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Updates the app in place. Downloads the parts of a new APK, checks the whole file against its SHA-256, and hands it to
 * Android's own installer, which asks the user and keeps the app's data. Android refuses an APK signed with another key.
 * A finished part is kept, so an interrupted download continues from there.
 */
@CapacitorPlugin(name = "Updater")
public class UpdaterPlugin extends Plugin {
    private final AtomicBoolean busy = new AtomicBoolean(false);

    private File dir() {
        File d = new File(getContext().getCacheDir(), "updates");
        d.mkdirs();
        return d;
    }

    /** {urls: string[], size: number, sha256: string}; sends "progress" events {done, size}. */
    @PluginMethod
    public void download(PluginCall call) {
        final String sha = call.getString("sha256", "");
        final long size = call.getLong("size", 0L);
        final List<String> urls;
        try {
            JSArray a = call.getArray("urls");
            urls = a.toList();
        } catch (Exception e) {
            call.reject("No download links");
            return;
        }
        if (!sha.matches("[0-9a-f]{64}") || size <= 0 || urls.isEmpty()) {
            call.reject("Bad update record");
            return;
        }
        if (!busy.compareAndSet(false, true)) {
            call.reject("The update is already downloading");
            return;
        }
        new Thread(() -> {
            try {
                File apk = new File(dir(), sha + ".apk");
                File[] old = dir().listFiles((d, n) -> !n.startsWith(sha));
                if (old != null) for (File f : old) f.delete();
                if (!apk.exists()) {
                    if (dir().getUsableSpace() < size * 2 + 50_000_000L) throw new IOException("Not enough free space on the phone");
                    long done = 0;
                    for (int i = 0; i < urls.size(); i++) {
                        File part = new File(dir(), sha + "-" + i);
                        if (!part.exists()) fetch(urls.get(i), part, done, size);
                        done += part.length();
                    }
                    join(urls.size(), sha, apk);
                }
                call.resolve();
            } catch (Exception e) {
                call.reject(e.getMessage() != null ? e.getMessage() : "The download failed", e);
            } finally {
                busy.set(false);
            }
        }).start();
    }

    private void fetch(String url, File part, long before, long size) throws IOException {
        if (!url.startsWith("https://")) throw new IOException("Bad download link");
        File tmp = new File(part.getPath() + ".tmp");
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(20_000);
        c.setReadTimeout(30_000);
        try {
            if (c.getResponseCode() != 200) throw new IOException("The server answered " + c.getResponseCode());
            long expected = c.getContentLengthLong(), got = 0, shown = 0;
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(tmp)) {
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) {
                    out.write(buf, 0, n);
                    got += n;
                    if (got - shown > 500_000) {
                        shown = got;
                        JSObject p = new JSObject();
                        p.put("done", before + got);
                        p.put("size", size);
                        notifyListeners("progress", p);
                    }
                }
            }
            if (expected > 0 && got != expected) throw new IOException("The connection was lost");
            if (!tmp.renameTo(part)) throw new IOException("The phone could not save the file");
        } finally {
            c.disconnect();
        }
    }

    private void join(int parts, String sha, File apk) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        File tmp = new File(apk.getPath() + ".tmp");
        try (OutputStream out = new FileOutputStream(tmp)) {
            byte[] buf = new byte[65536];
            for (int i = 0; i < parts; i++) {
                try (InputStream in = new FileInputStream(new File(dir(), sha + "-" + i))) {
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                        md.update(buf, 0, n);
                    }
                }
            }
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : md.digest()) hex.append(String.format("%02x", b));
        for (int i = 0; i < parts; i++) new File(dir(), sha + "-" + i).delete();
        if (!hex.toString().equals(sha)) {
            tmp.delete();
            throw new IOException("The downloaded file is damaged. Please try again");
        }
        if (!tmp.renameTo(apk)) throw new IOException("The phone could not save the file");
    }

    /** {sha256}. Resolves {opened: false} when the user must first allow this app to install updates; the setting is then open. */
    @PluginMethod
    public void install(PluginCall call) {
        String sha = call.getString("sha256", "");
        File apk = new File(dir(), sha + ".apk");
        if (!sha.matches("[0-9a-f]{64}") || !apk.exists()) {
            call.reject("Download the update first");
            return;
        }
        JSObject r = new JSObject();
        try {
            if (!getContext().getPackageManager().canRequestPackageInstalls()) {
                getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName())));
                r.put("opened", false);
            } else {
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, "application/vnd.android.package-archive");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().startActivity(i);
                r.put("opened", true);
            }
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Android could not open the installer: " + e.getMessage(), e);
        }
    }
}
