package io.github.abdhkamal92.hwsechub;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import org.json.JSONObject;

/**
 * Home-screen widget: next PhD item, next milestone, Academy progress and the latest news headline.
 * Data comes from the web app through WidgetBridgePlugin; "days left" is recomputed on every
 * redraw (at least twice a day via updatePeriodMillis) so it never goes stale.
 */
public class HubWidgetProvider extends AppWidgetProvider {

    static final String PREFS = "hwsec_widget";
    static final String KEY = "data";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, HubWidgetProvider.class));
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    static String days(String iso) {
        if (iso == null || iso.isEmpty()) return "";
        try {
            long d = ChronoUnit.DAYS.between(LocalDate.now(), LocalDate.parse(iso.substring(0, 10)));
            if (d == 0) return "due today";
            if (d == 1) return "due tomorrow";
            if (d < 0) return (-d) + " d overdue";
            return "in " + d + " d";
        } catch (DateTimeParseException | IndexOutOfBoundsException e) {
            return "";
        }
    }

    static RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_hub);
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.widget_root, pi);

        String raw = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null);
        if (raw == null) {
            v.setTextViewText(R.id.next_title, "Open Hardware Security Hub once to sync");
            v.setTextViewText(R.id.next_due, "");
            v.setViewVisibility(R.id.milestone_row, View.GONE);
            v.setViewVisibility(R.id.news_title, View.GONE);
            v.setProgressBar(R.id.book_progress, 100, 0, false);
            v.setTextViewText(R.id.book_label, "Academy 0%");
            return v;
        }
        try {
            JSONObject j = new JSONObject(raw);
            JSONObject next = j.optJSONObject("next");
            if (next != null) {
                v.setTextViewText(R.id.next_title, next.optString("title"));
                v.setTextViewText(R.id.next_due, days(next.optString("due")));
            } else {
                v.setTextViewText(R.id.next_title, "No open PhD items");
                v.setTextViewText(R.id.next_due, "");
            }
            JSONObject ms = j.optJSONObject("milestone");
            if (ms != null) {
                v.setViewVisibility(R.id.milestone_row, View.VISIBLE);
                v.setTextViewText(R.id.milestone_title, "◆ " + ms.optString("title"));
                v.setTextViewText(R.id.milestone_due, days(ms.optString("due")));
            } else {
                v.setViewVisibility(R.id.milestone_row, View.GONE);
            }
            int read = j.optInt("read"), total = Math.max(1, j.optInt("total", 1));
            int pct = Math.round(100f * read / total);
            v.setProgressBar(R.id.book_progress, 100, pct, false);
            v.setTextViewText(R.id.book_label, "Academy " + pct + "% · " + read + "/" + total);
            JSONObject news = j.optJSONObject("news");
            if (news != null && !news.optString("title").isEmpty()) {
                v.setViewVisibility(R.id.news_title, View.VISIBLE);
                v.setTextViewText(R.id.news_title, news.optString("source") + " · " + news.optString("title"));
            } else {
                v.setViewVisibility(R.id.news_title, View.GONE);
            }
        } catch (Exception e) {
            v.setTextViewText(R.id.next_title, "Open Hardware Security Hub to refresh");
        }
        return v;
    }
}
