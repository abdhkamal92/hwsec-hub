package io.github.abdhkamal92.hwsechub;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;

/**
 * Receives "Share to Hardware Security Hub" from other apps (browser, Gmail, Files, Drive):
 * shared text/links and PDF files. The web layer asks for the pending share on start-up and gets
 * a "shared" event when a share arrives while the app is open.
 */
@CapacitorPlugin(name = "ShareIntake")
public class ShareIntakePlugin extends Plugin {
    private static final long MAX_BYTES = 80L * 1024 * 1024;
    private JSObject pending;

    @Override
    public void load() {
        Intent i = getActivity().getIntent();
        if (isShare(i)) pending = read(i);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (!isShare(intent)) return;
        pending = read(intent);
        notifyListeners("shared", new JSObject(), true);
    }

    @PluginMethod
    public void getPending(PluginCall call) {
        JSObject out = pending != null ? pending : new JSObject();
        pending = null;
        call.resolve(out);
    }

    private boolean isShare(Intent i) {
        if (i == null || i.getAction() == null) return false;
        String a = i.getAction();
        return Intent.ACTION_SEND.equals(a) || Intent.ACTION_SEND_MULTIPLE.equals(a) || (Intent.ACTION_VIEW.equals(a) && i.getData() != null && "application/pdf".equals(i.getType()));
    }

    private JSObject read(Intent i) {
        JSObject o = new JSObject();
        String text = i.getStringExtra(Intent.EXTRA_TEXT);
        String subject = i.getStringExtra(Intent.EXTRA_SUBJECT);
        if (text != null) o.put("text", text);
        if (subject != null) o.put("subject", subject);
        ArrayList<Uri> uris = new ArrayList<>();
        if (Intent.ACTION_VIEW.equals(i.getAction())) uris.add(i.getData());
        else if (Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) {
            ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (l != null) uris.addAll(l);
        } else {
            Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
            if (u != null) uris.add(u);
        }
        JSArray files = new JSArray();
        for (Uri u : uris) {
            try {
                String mime = getContext().getContentResolver().getType(u);
                String name = "shared.pdf";
                try (Cursor c = getContext().getContentResolver().query(u, null, null, null, null)) {
                    if (c != null && c.moveToFirst()) {
                        int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                        if (idx >= 0) name = c.getString(idx);
                    }
                }
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                try (InputStream in = getContext().getContentResolver().openInputStream(u)) {
                    byte[] buf = new byte[65536];
                    int n;
                    long total = 0;
                    while (in != null && (n = in.read(buf)) > 0) {
                        total += n;
                        if (total > MAX_BYTES) throw new Exception("File larger than 80 MB");
                        bos.write(buf, 0, n);
                    }
                }
                JSObject f = new JSObject();
                f.put("name", name);
                f.put("mime", mime != null ? mime : "application/pdf");
                f.put("base64", Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP));
                files.put(f);
            } catch (Exception e) {
                JSObject f = new JSObject();
                f.put("error", String.valueOf(e.getMessage()));
                files.put(f);
            }
        }
        o.put("files", files);
        return o;
    }
}
